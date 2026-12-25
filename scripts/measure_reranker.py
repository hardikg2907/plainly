"""Lets a small reranker sort the best 20 pages of the joined list for our 38 questions. Writes src/data/rerank.json.

It reads the lists of scripts/joined_lists.mjs, so it sorts exactly what the lessons show.
The reranker in the lessons is ms-marco-MiniLM-L6-v2. A second model and a second text show if the result holds.
The first run downloads about 385 MB into ~/.cache/plainly-measure.

Run: node scripts/joined_lists.mjs && uv run --with onnxruntime,'tokenizers<1',numpy scripts/measure_reranker.py
"""
import json
import time
from math import comb
from pathlib import Path
from urllib.request import urlretrieve

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

CACHE = Path.home() / ".cache/plainly-measure"
OUT = Path(__file__).resolve().parent.parent / "src/data/rerank.json"
MODELS = {
    "minilm": ("cross-encoder/ms-marco-MiniLM-L6-v2", "233902d25c440f23af6f7d6e94d2946bac0bee0a"),
    "mxbai": ("mixedbread-ai/mxbai-rerank-xsmall-v1", "b5c6e9da73abc3711f593f705371cdbe9e0fe422"),
}


class Reranker:
    def __init__(self, short):
        repo, revision = MODELS[short]
        folder = CACHE / "hf" / short
        folder.mkdir(parents=True, exist_ok=True)
        for name, remote in [("model.onnx", "onnx/model.onnx"), ("tokenizer.json", "tokenizer.json")]:
            if not (folder / name).exists():
                urlretrieve(f"https://huggingface.co/{repo}/resolve/{revision}/{remote}", folder / name)
        options = ort.SessionOptions()
        options.intra_op_num_threads = 4
        self.model = ort.InferenceSession(str(folder / "model.onnx"), options, providers=["CPUExecutionProvider"])
        self.words = Tokenizer.from_file(str(folder / "tokenizer.json"))
        self.words.enable_truncation(512)
        self.words.enable_padding(pad_id=self.words.token_to_id("[PAD]"), pad_token="[PAD]")
        self.needs = {i.name for i in self.model.get_inputs()}

    def scores(self, question, texts):
        read = self.words.encode_batch([(question, t) for t in texts])
        every = {"input_ids": [r.ids for r in read], "attention_mask": [r.attention_mask for r in read], "token_type_ids": [r.type_ids for r in read]}
        return self.model.run(None, {k: np.array(v, dtype=np.int64) for k, v in every.items() if k in self.needs})[0].reshape(-1)


def place(pages, right):
    return pages.index(right) + 1 if right in pages else 0


def luck(before, after):
    """The two-sided sign test: how often would a coin give a split at least this uneven? Only questions that changed count."""
    better = sum(a and not b for b, a in zip(before, after))
    worse = sum(b and not a for b, a in zip(before, after))
    n = better + worse
    return better, worse, min(1, 2 * sum(comb(n, i) for i in range(min(better, worse) + 1)) / 2**n) if n else 1


def report(name, rows, before, after):
    for kind in ["plain", "code", "all"]:
        pick = [i for i, r in enumerate(rows) if kind in ("all", r["kind"])]
        b, a = [0 < before[i] <= 3 for i in pick], [0 < after[i] <= 3 for i in pick]
        better, worse, p = luck(b, a)
        print(f"{name}, {kind}: {sum(b)} -> {sum(a)} of {len(pick)}. {better} better, {worse} worse, p = {p:.3f}")


def main():
    rows = json.loads((CACHE / "joined.json").read_text())
    vector = [place(r["vector"], r["right"]) for r in rows]
    joined = [place([p["page"] for p in r["pages"]], r["right"]) for r in rows]
    report("vector to joined", rows, vector, joined)
    saved = {}
    for short in MODELS:
        reranker = Reranker(short)
        # The whole page is only a check that the result does not depend on the text that the reranker gets.
        for text, runs in [("piece", 3), ("whole", 1)][: 2 if short == "minilm" else 1]:
            after, times = [], []
            for r in rows:
                texts = [p[text] for p in r["pages"]]
                for _ in range(runs):
                    start = time.perf_counter()
                    scores = reranker.scores(r["question"], texts)
                    times.append(1000 * (time.perf_counter() - start))
                after.append(place([r["pages"][i]["page"] for i in np.argsort(-scores, kind="stable")], r["right"]))
            report(f"joined to {short}, {text}, {np.median(times):.0f} ms, fastest {min(times):.0f}", rows, joined, after)
            report(f"vector to {short}, {text}", rows, vector, after)
            print("  places:", [(r["question"], v, j, a) for r, v, j, a in zip(rows, vector, joined, after) if (j <= 3) != (a <= 3) or a > 3], flush=True)
            if text == "piece":
                saved[short] = {"model": MODELS[short][0], "ms": round(float(np.median(times))), "places": after}
    OUT.write_text(json.dumps({"read": len(rows[0]["pages"]), **saved}) + "\n")


if __name__ == "__main__":
    main()
