# Fine-tunes Qwen3-0.6B with LoRA to sort the messages of customers, and keeps what each model answers.
# Writes src/data/tune-answers.json. scripts/measure_tune.py counts it, and needs none of this.
# Run: uv run --python 3.13 --with torch --with transformers --with peft python scripts/train_tune.py
# It downloads the model (1.5 GB), and takes about an hour on a Mac with 16 GB. The kept answers came from torch 2.16.0,
# transformers 5.27.1 and peft 0.22.0 on the Mac GPU. Another machine can give other answers.
import json, pathlib, random, time

import peft, torch, transformers
from peft import LoraConfig, get_peft_model
from transformers import AutoModelForCausalLM, AutoTokenizer

from measure_prompts import TEAMS, chat, read_team

ROOT = pathlib.Path(__file__).resolve().parent.parent
MESSAGES = ROOT / "src/data/tune-messages.json"
ANSWERS = ROOT / "src/data/tune-answers.json"
SORTED = ROOT / "src/data/prompts-answers.json"

MODEL, REVISION = "Qwen/Qwen3-0.6B", "c1899de289a04d12100db370d81485cdf75e47ca"
DEVICE = "mps" if torch.backends.mps.is_available() else "cuda" if torch.cuda.is_available() else "cpu"
RANK, ALPHA, BATCH = 8, 16, 8
TARGETS = ["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"]
# Steps and learning rate were chosen on the validation messages, before the first run on the test.
STEPS, RATE, LONG = 100, 2e-4, 400
SIZES, SEEDS = [25, 50, 100, 200, 400], [0, 1, 2]
ASSIST = "You are a helpful assistant."

data = json.loads(MESSAGES.read_text())
sorted_ = json.loads(SORTED.read_text())
TRAIN = [{"id": f"tr-{i:03d}", "team": team, "text": text} for i, (team, _, text) in enumerate(data["train"])]
VAL = [(text, team) for team, _, text in data["val"]]
TEST = [{"id": m[0], "team": m[2], "text": m[3]} for m in sorted_["messages"]]

tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
END = tok.eos_token_id


def prompt_ids(messages):
    text = tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=True, enable_thinking=False)
    return tok(text, add_special_tokens=False)["input_ids"]


def width_of(n):
    """Few different widths: the Mac GPU builds its graph again for each new shape, which is slow."""
    return (n + 31) // 32 * 32 if n <= 128 else (n + 127) // 128 * 128


# Every training batch has one width, unless a message is longer. Padding is masked, so it changes no result.
WIDTH = width_of(max(len(prompt_ids(chat(text))) for text in [r["text"] for r in TRAIN] + [t for t, _ in VAL]) + 4)


def free():
    """Gives cached memory back, and stops before the run hurts other programs."""
    if DEVICE != "mps":
        return
    if torch.mps.driver_allocated_memory() > 4.5e9:
        torch.mps.empty_cache()
    if torch.mps.driver_allocated_memory() > 7e9:
        raise SystemExit("stopped: more than 7 GB of GPU memory")


def load():
    return AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.bfloat16).to(DEVICE).eval()


def add_lora(model, seed):
    torch.manual_seed(seed)
    return get_peft_model(model, LoraConfig(r=RANK, lora_alpha=ALPHA, target_modules=TARGETS, task_type="CAUSAL_LM"))


@torch.no_grad()
def generate(model, chats, new, batch=16):
    """The greedy answer to each chat."""
    model.eval()
    ids = [prompt_ids(c) for c in chats]
    out = [None] * len(ids)
    order = sorted(range(len(ids)), key=lambda i: len(ids[i]))
    for k in range(0, len(order), batch):
        part = order[k:k + batch]
        width = width_of(max(len(ids[i]) for i in part))
        x = torch.tensor([[END] * (width - len(ids[i])) + ids[i] for i in part], device=DEVICE)
        m = torch.tensor([[0] * (width - len(ids[i])) + [1] * len(ids[i]) for i in part], device=DEVICE)
        y = model.generate(input_ids=x, attention_mask=m, max_new_tokens=new, do_sample=False, temperature=None,
                           top_p=None, top_k=None, eos_token_id=END, pad_token_id=END)
        for row, i in enumerate(part):
            got = y[row, width:].tolist()
            out[i] = tok.decode(got[:got.index(END)] if END in got else got, skip_special_tokens=True).strip()
        del y, x, m
        free()
    return out


def batch_of(pairs):
    """A training row is the short prompt, the message, and the team with the end token. Only the answer counts."""
    seqs = [(prompt_ids(chat(text)), tok(team, add_special_tokens=False)["input_ids"] + [END]) for text, team in pairs]
    width = max(WIDTH, width_of(max(len(a) + len(b) for a, b in seqs)))
    x = torch.full((len(seqs), width), END)
    y = torch.full((len(seqs), width), -100)
    m = torch.zeros((len(seqs), width), dtype=torch.long)
    for i, (a, b) in enumerate(seqs):
        n = len(a) + len(b)
        x[i, :n] = torch.tensor(a + b)
        y[i, len(a):n] = torch.tensor(b)
        m[i, :n] = 1
    return x.to(DEVICE), m.to(DEVICE), y.to(DEVICE)


@torch.no_grad()
def loss_on(model, pairs):
    model.eval()
    total, count = 0.0, 0
    for k in range(0, len(pairs), 16):
        x, m, y = batch_of(pairs[k:k + 16])
        n = int((y[:, 1:] != -100).sum())
        total += float(model(input_ids=x, attention_mask=m, labels=y, use_cache=False).loss) * n
        count += n
        free()
    return total / count


def train(model, pairs, seed, steps=STEPS, watch=False):
    """Trains the adapter. With `watch`, it notes the validation and training loss every 20 steps."""
    model.train()
    opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=RATE)
    rng = random.Random(seed)
    queue, notes = [], []
    for step in range(1, steps + 1):
        while len(queue) < BATCH:
            queue += rng.sample(pairs, len(pairs))
        part, queue = queue[:BATCH], queue[BATCH:]
        x, m, y = batch_of(part)
        model(input_ids=x, attention_mask=m, labels=y, use_cache=False).loss.backward()
        opt.step()
        opt.zero_grad()
        free()
        if watch and (step % 20 == 0 or step == 1):
            seen = pairs if len(pairs) <= 100 else random.Random(0).sample(pairs, 100)
            notes.append([step, round(loss_on(model, VAL), 4), round(loss_on(model, seen), 4)])
            model.train()
    model.eval()
    return notes


def ordered(seed):
    """All training rows in one order, so that each first N holds the six teams in equal parts."""
    rng = random.Random(seed)
    piles = {t: rng.sample([r for r in TRAIN if r["team"] == t], sum(r["team"] == t for r in TRAIN)) for t in TEAMS}
    out = []
    while any(piles.values()):
        for t in rng.sample(TEAMS, len(TEAMS)):
            if piles[t]:
                out.append(piles[t].pop())
    return out


def pairs_of(rows):
    return [(r["text"], r["team"]) for r in rows]


def test_answers(model):
    return generate(model, [chat(r["text"]) for r in TEST], 40)


def facts(model):
    """Questions outside the job, without the prompt of the sorter."""
    return generate(model, [[{"role": "user", "content": q}] for q, _ in data["facts"]], 160)


def with_teams(model, names, texts):
    """The short prompt with another list of teams."""
    system = chat("", order=names)[0]
    return generate(model, [[system, {"role": "user", "content": text}] for text in texts], 40)


def other_lists(model, key, kept):
    """A seventh team, on messages that only it fits and on the test messages. Then four names that are all new."""
    seven = TEAMS + ["furniture"]
    kept["assembly"][key] = with_teams(model, seven, data["assembly"])
    kept["furniture_test"][key] = with_teams(model, seven, [r["text"] for r in TEST])
    kept["new_list"][key] = with_teams(model, ["sales", "support", "billing", "legal"], [r["text"] for r in TEST[:30]])


def trained_numbers(model):
    """The size of the adapter, counted and saved."""
    shapes = [[m.get_base_layer().in_features, m.get_base_layer().out_features] for _, m in model.named_modules() if hasattr(m, "lora_A") and len(m.lora_A)]
    folder = ROOT / "tune-adapter"
    model.save_pretrained(folder)
    return {"trained_numbers": sum(p.numel() for name, p in model.named_parameters() if "lora_" in name), "tables": len(shapes),
            "numbers_in_those_tables": sum(i * o for i, o in shapes),
            "files": {f.name: f.stat().st_size for f in folder.iterdir()}}


def base(kept):
    model = load()
    kept["meta"]["numbers_in_model"] = sum(p.numel() for p in model.parameters())
    described = dict(described=True, rules=True, examples=sorted_["examples"], marks=True)
    for name, spec, new in (("short", {}, 300), ("full", described, 300)):
        chats = [chat(r["text"], **spec) for r in TEST]
        lengths = sorted(len(prompt_ids(c)) for c in chats)
        kept["base"][name] = {"input_tokens": lengths[len(lengths) // 2], "test": generate(model, chats, new, batch=8)}
    kept["facts"]["base"] = facts(model)
    other_lists(model, "base", kept)


def one_run(rows, seed):
    """A fresh model, trained on these rows."""
    model = add_lora(load(), seed)
    start = time.time()
    train(model, pairs_of(rows), seed)
    return model, round(time.time() - start, 1)


def main():
    model_file = pathlib.Path(transformers.utils.cached_file(MODEL, "model.safetensors", revision=REVISION))
    kept = {"meta": {"model": MODEL, "revision": REVISION, "device": DEVICE, "torch": torch.__version__,
                     "transformers": transformers.__version__, "peft": peft.__version__, "rank": RANK, "alpha": ALPHA,
                     "batch": BATCH, "targets": TARGETS, "steps": STEPS, "rate": RATE, "model_bytes": model_file.stat().st_size},
            "base": {}, "runs": {}, "wrong_labels": {}, "leak": {}, "long": {}, "assembly": {}, "furniture_test": {}, "new_list": {}, "facts": {}}

    def keep():
        ANSWERS.write_text(json.dumps(kept, ensure_ascii=False, separators=(",", ":")) + "\n")

    base(kept)
    keep()
    for seed in SEEDS:
        for n in SIZES:
            model, seconds = one_run(ordered(seed)[:n], seed)
            kept["runs"][f"{n}-{seed}"] = {"test": test_answers(model), "seconds": seconds}
            if n == 400:
                kept["facts"][str(seed)] = facts(model)
                other_lists(model, str(seed), kept)
                if seed == 0:
                    kept["meta"]["adapter"] = trained_numbers(model)
            keep()
            print(n, seed, sum(read_team(a) == r["team"] for a, r in zip(kept["runs"][f"{n}-{seed}"]["test"], TEST)), flush=True)

    # 40 of 400 rows get a random other team.
    for seed in SEEDS:
        rows = [dict(r) for r in ordered(seed)[:400]]
        rng = random.Random(100 + seed)
        labels = {}
        for i in rng.sample(range(400), 40):
            rows[i]["team"] = rng.choice([t for t in TEAMS if t != rows[i]["team"]])
            labels[rows[i]["id"]] = rows[i]["team"]
        model, _ = one_run(rows, seed)
        kept["wrong_labels"][f"400-{seed}"] = {"test": test_answers(model), "labels": labels}
        keep()

    # Near copies of 30 test messages take the place of 30 training rows.
    teams = {r["id"]: r["team"] for r in TEST}
    copies = [{"text": text, "team": teams[i]} for i, text in data["copies"]]
    for n in (400, 100):
        for seed in SEEDS:
            model, _ = one_run(ordered(seed)[:n - len(copies)] + copies, seed)
            kept["leak"][f"{n}-{seed}"] = {"test": test_answers(model)}
            keep()

    # One run of 100 rows that goes on four times as long.
    model = add_lora(load(), 0)
    notes = train(model, pairs_of(ordered(0)[:100]), 0, LONG, watch=True)
    wall = "".join("1" if read_team(a) == r["team"] else "0" for a, r in zip(test_answers(model), TEST))
    kept["long"] = {"right": wall.count("1"), "wall": wall, "steps": LONG, "notes": notes}
    keep()


if __name__ == "__main__":
    main()
