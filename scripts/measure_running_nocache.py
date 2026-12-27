# The same greedy answer with and without a KV cache, in Transformers: the tokens that are read, the time, and the answer.
# Run: python3 scripts/measure_running_nocache.py          reads src/data/running.json and prints it.
#      uv run --python 3.13 --with torch --with transformers python scripts/measure_running_nocache.py --ask <folder with Qwen3-0.6B>
# Qwen3-0.6B has the same layers, key-value heads and head size as Qwen3-1.7B, so its KV cache has the same size for each token.
import pathlib, random, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from running_common import SYSTEM, load, save, help_text, middle, short

NEW = 100


def ask(folder):
    import torch, transformers

    torch.set_grad_enabled(False)
    tok = transformers.AutoTokenizer.from_pretrained(folder)
    device = "mps" if torch.backends.mps.is_available() else "cpu"
    model = transformers.AutoModelForCausalLM.from_pretrained(folder, dtype=torch.float16).to(device).eval()

    def ids_for(n):
        ids = tok(f"{SYSTEM}\n\n{help_text()}\n\nExplain the refund rule.\n", return_tensors="pt").input_ids[0]
        return ids[-n:].unsqueeze(0).to(device)

    def answer(ids, new, use_cache):
        """A plain loop, so that nothing hides what is read in each step."""
        past, seq, out, read = None, ids, [], 0
        start = time.perf_counter()
        for _ in range(new):
            read += seq.shape[1]
            step = model(input_ids=seq, past_key_values=past, use_cache=use_cache)
            token = step.logits[0, -1].argmax()
            out.append(int(token))
            if use_cache:
                past, seq = step.past_key_values, token.view(1, 1)
            else:
                seq = torch.cat([seq, token.view(1, 1)], dim=1)
        return out, time.perf_counter() - start, read, past

    series = []
    for _ in range(3):
        runs, same, held = [], True, None
        for prompt in [100, 1000]:
            ids = ids_for(prompt)
            answer(ids, 3, True), answer(ids, 3, False)  # warm up
            order = [True, False] * 5
            random.Random(prompt).shuffle(order)
            texts = set()
            for use_cache in order:
                out, seconds, read, past = answer(ids, NEW, use_cache)
                texts.add(tuple(out))
                runs.append({"prompt": prompt, "cache": use_cache, "seconds": short(seconds), "read": read})
                if past is not None:
                    layers = past.layers
                    held = {"tokens": layers[0].keys.shape[2], "bytes": sum(t.numel() * t.element_size() for l in layers for t in (l.keys, l.values))}
            same = same and len(texts) == 1
        series.append({"same_ids": same, "held": held, "runs": runs})
    return series


def main():
    data = load()
    if "--ask" in sys.argv:
        data["nocache"] = ask(sys.argv[sys.argv.index("--ask") + 1])
        save(data)
    for s in data["nocache"]:
        for prompt in [100, 1000]:
            rows = [r for r in s["runs"] if r["prompt"] == prompt]
            t = {c: middle([r["seconds"] for r in rows if r["cache"] == c]) for c in [True, False]}
            read = {c: next(r["read"] for r in rows if r["cache"] == c) for c in [True, False]}
            print(f"prompt {prompt}: reads {read[False]:,} without and {read[True]:,} with the cache, {t[False] / t[True]:.1f} times the time, same answer {s['same_ids']}")


main()
