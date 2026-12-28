# Fine-tunes Qwen3-0.6B with LoRA to sort the messages of customers, with the lines of TRL and PEFT that the lesson shows,
# once for every run that the lesson counts. Also trains a small classifier on embeddings of the same messages.
# Writes src/data/tune-answers.json. scripts/measure_tune.py counts it, and needs none of this.
# Run: uv run --python 3.13 --with torch==2.16.0 --with transformers==5.27.1 --with peft==0.22.0 --with trl==1.20.0
#      --with datasets==5.2.0 --with scikit-learn==1.10.0 python scripts/train_tune.py
# It downloads the model (1.5 GB), needs Ollama with `embeddinggemma`, and takes about three hours on a Mac with 16 GB.
# Every answer is the model's own. Another machine can give other answers.
import json, pathlib, random, tempfile, time, urllib.request

import peft, torch, transformers, trl
from datasets import Dataset
from peft import LoraConfig, PeftModel
from sklearn.linear_model import LogisticRegression
from transformers import AutoModelForCausalLM, AutoTokenizer, TrainerCallback
from trl import SFTConfig, SFTTrainer

from measure_prompts import TEAMS, chat

ROOT = pathlib.Path(__file__).resolve().parent.parent
MESSAGES = ROOT / "src/data/tune-messages.json"
ANSWERS = ROOT / "src/data/tune-answers.json"
SORTED = ROOT / "src/data/prompts-answers.json"
# The adapters are large, so they stay outside the repo.
WORK = pathlib.Path(tempfile.gettempdir()) / "tune-adapters"

MODEL, REVISION = "Qwen/Qwen3-0.6B", "c1899de289a04d12100db370d81485cdf75e47ca"
DEVICE = "mps" if torch.backends.mps.is_available() else "cuda" if torch.cuda.is_available() else "cpu"
RANK, ALPHA, BATCH = 8, 16, 8
TARGETS = ["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"]
STEPS, RATE, LONG = 100, 2e-4, 400
SIZES, SEEDS = [25, 50, 100, 200, 400], [0, 1, 2]
SEVEN = TEAMS + ["furniture"]
EMBEDDER = "embeddinggemma:latest"
# The maker's page gives this form for classification. The other setting is the message alone.
PREFIX = {"bare": "", "classification": "task: classification | query: "}
CS = [0.3, 1, 3, 10, 30, 100, 300]

data = json.loads(MESSAGES.read_text())
sorted_ = json.loads(SORTED.read_text())
TRAIN = [{"id": f"tr-{i:03d}", "team": team, "kind": kind, "text": text} for i, (team, kind, text) in enumerate(data["train"])]
VAL = [{"team": team, "text": text} for team, _, text in data["val"]]
TEST = [{"id": m[0], "team": m[2], "text": m[3]} for m in sorted_["messages"]]
NEW = [{"text": r[3]} for r in data["new60"]]
MORE_SAFETY = [{"team": team, "text": text} for team, text in data["train_h"]]
FURNITURE = [{"team": "furniture", "text": text} for text in data["train_i"]]
ASSEMBLY = [{"text": text} for text in data["assembly"]]


def ordered(seed):
    """All training examples in one order, so that each first N holds the six teams in equal parts."""
    rng = random.Random(seed)
    piles = {t: rng.sample([r for r in TRAIN if r["team"] == t], sum(r["team"] == t for r in TRAIN)) for t in TEAMS}
    out = []
    while any(piles.values()):
        for t in rng.sample(TEAMS, len(TEAMS)):
            if piles[t]:
                out.append(piles[t].pop())
    return out


def wrong_labels(seed):
    """400 examples of which 40 get a random other team."""
    rows = [dict(r) for r in ordered(seed)[:400]]
    rng = random.Random(100 + seed)
    labels = {}
    for i in rng.sample(range(400), 40):
        rows[i]["team"] = rng.choice([t for t in TEAMS if t != rows[i]["team"]])
        labels[rows[i]["id"]] = rows[i]["team"]
    return rows, labels


def free():
    """Gives cached memory back, and stops before the run hurts other programs."""
    if DEVICE != "mps":
        return
    if torch.mps.driver_allocated_memory() > 4.5e9:
        torch.mps.empty_cache()
    if torch.mps.driver_allocated_memory() > 7e9:
        raise SystemExit("stopped: more than 7 GB of GPU memory")


class Guard(TrainerCallback):
    def on_step_end(self, *args, **kwargs):
        free()


tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
END = tok.eos_token_id


def prompt_ids(messages):
    text = tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=True, enable_thinking=False)
    return tok(text, add_special_tokens=False)["input_ids"]


def example(row, names):
    return {"prompt": chat(row["text"], order=names), "completion": [{"role": "assistant", "content": row["team"]}],
            "chat_template_kwargs": {"enable_thinking": False}}


def train(rows, seed, names=TEAMS, steps=STEPS, watch=(), save=None):
    """The lines that the lesson shows. The last adapter is kept, and saved where the returned path says."""
    lora = LoraConfig(r=RANK, lora_alpha=ALPHA, task_type="CAUSAL_LM", target_modules=TARGETS)
    # Padding is masked, so `pad_to_multiple_of` changes no result. It keeps the number of shapes on the GPU small.
    config = SFTConfig(output_dir=str(WORK / "run"), max_steps=steps, per_device_train_batch_size=BATCH, learning_rate=RATE,
                       lr_scheduler_type="constant", eval_strategy="steps", eval_steps=20, seed=seed, report_to="none",
                       save_strategy="steps" if save else "no", save_steps=save or 500, disable_tqdm=True, pad_to_multiple_of=32)
    trainer = SFTTrainer(model=MODEL, args=config, train_dataset=Dataset.from_list([example(r, names) for r in rows]),
                         eval_dataset=Dataset.from_list([example(r, names) for r in VAL]), peft_config=lora, callbacks=[Guard(), *watch])
    trainer.train()
    path = WORK / "last"
    trainer.save_model(str(path))
    del trainer
    if DEVICE == "mps":
        torch.mps.empty_cache()
    return path


def load():
    return AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.bfloat16).to(DEVICE).eval()


def tuned(path):
    """Every adapter is scored in the same way: the model in bf16, with the adapter on it."""
    return PeftModel.from_pretrained(load(), str(path)).eval()


@torch.no_grad()
def generate(model, chats, new=40, batch=16):
    """The greedy answer to each chat."""
    ids = [prompt_ids(c) for c in chats]
    out = [None] * len(ids)
    order = sorted(range(len(ids)), key=lambda i: len(ids[i]))
    for k in range(0, len(order), batch):
        part = order[k:k + batch]
        width = (max(len(ids[i]) for i in part) + 31) // 32 * 32
        x = torch.tensor([[END] * (width - len(ids[i])) + ids[i] for i in part], device=DEVICE)
        m = torch.tensor([[0] * (width - len(ids[i])) + [1] * len(ids[i]) for i in part], device=DEVICE)
        y = model.generate(input_ids=x, attention_mask=m, max_new_tokens=new, do_sample=False, temperature=None,
                           top_p=None, top_k=None, eos_token_id=END, pad_token_id=END)
        for row, i in enumerate(part):
            got = y[row, width:].tolist()
            out[i] = tok.decode(got[:got.index(END)] if END in got else got, skip_special_tokens=True).strip()
        free()
    return out


def sorts(model, rows, names=TEAMS):
    return generate(model, [chat(r["text"], order=names) for r in rows])


def facts(model):
    """Questions outside the job, without the prompt of the sorter."""
    return generate(model, [[{"role": "user", "content": q}] for q, _ in data["facts"]], 160)


@torch.no_grad()
def loss_on(model, rows):
    """The mean loss on the answer alone: the team and the end token."""
    total, count = 0.0, 0
    for k in range(0, len(rows), 16):
        seqs = [(prompt_ids(chat(r["text"])), tok(r["team"], add_special_tokens=False)["input_ids"] + [END]) for r in rows[k:k + 16]]
        width = (max(len(a) + len(b) for a, b in seqs) + 31) // 32 * 32
        x, y, m = (torch.full((len(seqs), width), fill, dtype=torch.long) for fill in (END, -100, 0))
        for i, (a, b) in enumerate(seqs):
            n = len(a) + len(b)
            x[i, :n] = torch.tensor(a + b)
            y[i, len(a):n] = torch.tensor(b)
            m[i, :n] = 1
        counted = int((y[:, 1:] != -100).sum())
        total += float(model(input_ids=x.to(DEVICE), attention_mask=m.to(DEVICE), labels=y.to(DEVICE), use_cache=False).loss) * counted
        count += counted
        free()
    return total / count


class Watch(TrainerCallback):
    """Notes the validation and training loss at step 1 and every 20 steps."""

    def __init__(self, rows):
        self.rows, self.notes = rows, []

    def on_step_end(self, args, state, control, model=None, **kwargs):
        step = state.global_step
        if step % 20 == 0 or step == 1:
            model.eval()
            self.notes.append([step, round(loss_on(model, VAL), 4), round(loss_on(model, self.rows), 4)])
            model.train()


def adapter_numbers(model, path):
    shapes = [[m.get_base_layer().in_features, m.get_base_layer().out_features] for _, m in model.named_modules() if hasattr(m, "lora_A") and len(m.lora_A)]
    return {"trained_numbers": sum(p.numel() for name, p in model.named_parameters() if "lora_" in name), "tables": len(shapes),
            "numbers_in_those_tables": sum(i * o for i, o in shapes), "files": {f.name: f.stat().st_size for f in path.iterdir() if f.is_file()}}


def base(kept):
    model = load()
    kept["meta"]["numbers_in_model"] = sum(p.numel() for p in model.parameters())
    described = dict(described=True, rules=True, examples=sorted_["examples"], marks=True)
    for name, spec in (("short", {}), ("full", described)):
        chats = [chat(r["text"], **spec) for r in TEST]
        lengths = sorted(len(prompt_ids(c)) for c in chats)
        kept["base"][name] = {"input_tokens": lengths[len(lengths) // 2], "test": generate(model, chats, 300, batch=8)}
    kept["facts"]["base"] = facts(model)
    kept["assembly"]["base"] = sorts(model, ASSEMBLY, SEVEN)
    kept["seven_on_test"]["base"] = sorts(model, TEST, SEVEN)


def sizes(kept, seed, n):
    start = time.time()
    path = train(ordered(seed)[:n], seed)
    seconds = round(time.time() - start, 1)
    model = tuned(path)
    kept["runs"][f"{n}-{seed}"] = {"test": sorts(model, TEST), "seconds": seconds}
    if n == 400:
        key = str(seed)
        kept["facts"][key] = facts(model)
        kept["assembly"][key] = sorts(model, ASSEMBLY, SEVEN)
        kept["seven_on_test"][key] = sorts(model, TEST, SEVEN)
        kept["new60"][key] = sorts(model, NEW)
        if seed == 0:
            kept["meta"]["adapter"] = adapter_numbers(model, path)


def variations(kept, seed):
    """Runs with something changed: wrong labels, copies of test messages, more examples of one case, or a new team."""
    key = str(seed)
    rows, labels = wrong_labels(seed)
    kept["wrong_labels"][f"400-{seed}"] = {"test": sorts(tuned(train(rows, seed)), TEST), "labels": labels}
    teams = {r["id"]: r["team"] for r in TEST}
    copies = [{"team": teams[i], "text": text} for i, text in data["copies"]]
    kept["leak"][f"100-{seed}"] = {"test": sorts(tuned(train(ordered(seed)[:100 - len(copies)] + copies, seed)), TEST)}
    for name, rows in (("more_safety", ordered(seed)[:400] + MORE_SAFETY), ("more_ordinary", ordered(seed)[:440])):
        model = tuned(train(rows, seed))
        kept[name][key] = {"new60": sorts(model, NEW), "test": sorts(model, TEST)}
    # With a new team, every example and every question lists seven teams.
    model = tuned(train(ordered(seed)[:400] + FURNITURE, seed, SEVEN))
    kept["more_furniture"][key] = {"assembly": sorts(model, ASSEMBLY, SEVEN), "test": sorts(model, TEST, SEVEN)}


def long_run(kept):
    """100 examples for four times as many steps, and the run of 400 examples stopped 20 steps early."""
    rows = ordered(0)[:100]
    watch = Watch(rows)
    train(rows, 0, steps=LONG, watch=[watch], save=STEPS)
    kept["long"] = {"steps": LONG, "test_at_100": sorts(tuned(WORK / "run" / f"checkpoint-{STEPS}"), TEST),
                    "test": sorts(tuned(WORK / "run" / f"checkpoint-{LONG}"), TEST), "notes": watch.notes}
    kept["step80"] = {"assembly": sorts(tuned(train(ordered(0)[:400], 0, steps=80)), ASSEMBLY, SEVEN)}


def embed(texts):
    body = json.dumps({"model": EMBEDDER, "input": texts}).encode()
    request = urllib.request.Request("http://127.0.0.1:11434/api/embed", body, {"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=600) as reply:
        return json.loads(reply.read())["embeddings"]


def classifier():
    """Logistic regression on the embeddings, with its two settings chosen on the validation examples."""
    texts = [r["text"] for r in TRAIN + VAL + TEST]
    embed(["warm up"])
    vectors, seconds = {}, {}
    for kind, prefix in PREFIX.items():
        start = time.time()
        got = [v for k in range(0, len(texts), 32) for v in embed([prefix + x for x in texts[k:k + 32]])]
        seconds[kind], vectors[kind] = round(time.time() - start, 2), dict(zip(texts, got))

    def fit(kind, c, rows):
        return LogisticRegression(C=c, max_iter=5000).fit([vectors[kind][r["text"]] for r in rows], [r["team"] for r in rows])

    def predict(model, kind, rows):
        return [str(team) for team in model.predict([vectors[kind][r["text"]] for r in rows])]

    sets = [ordered(seed)[:400] for seed in SEEDS]

    def right_on_val(setting):
        return sum(p == r["team"] for rows in sets for p, r in zip(predict(fit(*setting, rows), setting[0], VAL), VAL))

    kind, c = max(((kind, c) for kind in PREFIX for c in CS), key=right_on_val)
    runs = {}
    for seed, rows in zip(SEEDS, sets):
        start = time.perf_counter()
        model = fit(kind, c, rows)
        took = round(time.perf_counter() - start, 3)
        runs[str(seed)] = {"test": predict(model, kind, TEST), "fit_seconds": took}
    return {"model": EMBEDDER, "chosen": {"kind": kind, "C": c}, "texts": len(texts), "embed_seconds": seconds[kind], "runs": runs}


def main():
    model_file = pathlib.Path(transformers.utils.cached_file(MODEL, "model.safetensors", revision=REVISION))
    meta = {"model": MODEL, "revision": REVISION, "device": DEVICE, "torch": torch.__version__, "transformers": transformers.__version__,
            "peft": peft.__version__, "trl": trl.__version__, "rank": RANK, "alpha": ALPHA, "batch": BATCH, "targets": TARGETS,
            "steps": STEPS, "rate": RATE, "model_bytes": model_file.stat().st_size}
    parts = ("base", "runs", "wrong_labels", "leak", "long", "assembly", "seven_on_test", "step80", "facts", "new60",
             "more_safety", "more_ordinary", "more_furniture", "classifier")
    kept = {"meta": meta, **{name: {} for name in parts}}

    def keep():
        ANSWERS.write_text(json.dumps(kept, ensure_ascii=False, separators=(",", ":")) + "\n")

    kept["classifier"] = classifier()
    base(kept)
    keep()
    for seed in SEEDS:
        for n in SIZES:
            sizes(kept, seed, n)
            keep()
            print("size", n, seed, flush=True)
        variations(kept, seed)
        keep()
        print("variations", seed, flush=True)
    long_run(kept)
    keep()


if __name__ == "__main__":
    main()
