/** A whole program for the reader's own computer. It reads public/data/tiny_text.json. */
export const OWN_LM = `"""A tiny language model: a small transformer, trained on the same text as the table of the build.
It runs on the CPU of a laptop. Put tiny_text.json next to it.

    pip install torch numpy
    python3 tiny_lm.py              (or: python3 tiny_lm.py --seed 2)
"""
import argparse, json, math, pathlib, re, sys, time

try:
    import torch
except ImportError:
    raise SystemExit("PyTorch is missing. Run: pip install torch numpy")
from torch import nn
from torch.nn import functional as F

CONTEXT = 64      # how many tokens the model can look back
SIZE = 64         # numbers in the vector of one token
HEADS = 4
LAYERS = 2
BATCH = 32        # windows of text in one step
STEPS = 1500
RATE = 0.003      # the learning rate
DROPOUT = 0.1     # switches off 1 number in 10 while training, so that the model learns the text less by heart


class Layer(nn.Module):
    """One transformer layer: attention, then a small neural network for each token. Both results are added."""

    def __init__(self):
        super().__init__()
        self.norm1 = nn.LayerNorm(SIZE)
        self.tables = nn.Linear(SIZE, 3 * SIZE)          # the tables for query, key and value
        self.join = nn.Linear(SIZE, SIZE)                # puts the heads together
        self.norm2 = nn.LayerNorm(SIZE)
        self.network = nn.Sequential(nn.Linear(SIZE, 4 * SIZE), nn.GELU(), nn.Linear(4 * SIZE, SIZE))
        self.drop = nn.Dropout(DROPOUT)

    def attention(self, x):
        texts, length, _ = x.shape
        head = SIZE // HEADS
        query, key, value = self.tables(x).view(texts, length, 3, HEADS, head).permute(2, 0, 3, 1, 4)
        scores = query @ key.transpose(-2, -1) / math.sqrt(head)
        later = torch.ones(length, length, dtype=torch.bool).triu(1)
        weights = scores.masked_fill(later, -math.inf).softmax(-1)      # the causal mask: a token looks only back
        out = self.drop(weights) @ value
        return self.join(out.transpose(1, 2).reshape(texts, length, SIZE))

    def forward(self, x):
        x = x + self.drop(self.attention(self.norm1(x)))
        return x + self.drop(self.network(self.norm2(x)))


class TinyLM(nn.Module):
    def __init__(self, tokens):
        super().__init__()
        self.token = nn.Embedding(tokens, SIZE)          # one vector for each token
        self.place = nn.Embedding(CONTEXT, SIZE)         # one vector for each position
        self.layers = nn.Sequential(*[Layer() for _ in range(LAYERS)])
        self.norm = nn.LayerNorm(SIZE)
        self.logits = nn.Linear(SIZE, tokens)
        for part in self.modules():                      # start with small random parameters
            if isinstance(part, (nn.Linear, nn.Embedding)):
                nn.init.normal_(part.weight, std=0.02)
                if getattr(part, "bias", None) is not None:
                    nn.init.zeros_(part.bias)

    def forward(self, ids):
        x = self.token(ids) + self.place(torch.arange(ids.shape[1]))
        return self.logits(self.norm(self.layers(x)))


def batch(text):
    """BATCH windows from random places. The wanted token at each place is simply the next one."""
    starts = torch.randint(len(text) - CONTEXT - 1, (BATCH,)).tolist()
    inputs = torch.stack([text[i:i + CONTEXT] for i in starts])
    wanted = torch.stack([text[i + 1:i + CONTEXT + 1] for i in starts])
    return inputs, wanted


@torch.no_grad()
def text_loss(model, documents):
    """The mean loss over each next token of these documents. Nothing is learned here."""
    model.eval()
    total, count = 0.0, 0
    for doc in documents:
        for start in range(0, len(doc) - 1, CONTEXT):
            inputs = torch.tensor(doc[start:start + CONTEXT + 1])
            logits = model(inputs[None, :-1])[0]
            total += F.cross_entropy(logits, inputs[1:], reduction="sum").item()
            count += len(inputs) - 1
    model.train()
    return total / count


@torch.no_grad()
def write(model, vocab, ids, seed, number=40):
    """'number' more tokens, each sampled by its probability."""
    model.eval()
    random = torch.Generator().manual_seed(seed)
    ids = list(ids)
    for _ in range(number):
        logits = model(torch.tensor([ids[-CONTEXT:]]))[0, -1]
        ids.append(torch.multinomial(logits.softmax(-1), 1, generator=random).item())
    model.train()
    return "".join(vocab[i] for i in ids)


def token_ids(text, data):
    """The tokenizer of the lesson “Tokens and tokenization”, with the merges of the data file."""
    number = {token: i for i, token in enumerate(data["vocab"])}
    ids = []
    for word in re.findall(r" ?[A-Za-z]+| ?[0-9]+|[^A-Za-z0-9]", text):
        parts = list(word)
        for left, right in data["merges"]:
            i = 0
            while i < len(parts) - 1:
                if parts[i] == left and parts[i + 1] == right:
                    parts[i:i + 2] = [left + right]
                i += 1
        ids += [number[part] for part in parts if part in number]
    return ids


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("data", nargs="?", default=str(pathlib.Path(__file__).with_name("tiny_text.json")))
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--start", default="Your lamp")
    parser.add_argument("--out", help="also write the results to this file")
    args = parser.parse_args()
    if not pathlib.Path(args.data).exists():
        raise SystemExit("There is no tiny_text.json here. Put it next to tiny_lm.py.")
    torch.manual_seed(args.seed)

    data = json.loads(pathlib.Path(args.data).read_text())
    vocab = data["vocab"]
    text = torch.tensor([i for doc in data["pages"] + data["lessons"] for i in doc])
    kept = {name: data[name] for name in ("kept_lesson", "kept_pages") if data[name]}
    start = token_ids(args.start, data)

    model = TinyLM(len(vocab))
    optimizer = torch.optim.AdamW(model.parameters(), lr=RATE)
    result = {"seed": args.seed, "threads": torch.get_num_threads(), "torch": torch.__version__,
              "parameters": sum(p.numel() for p in model.parameters()), "tokens": len(vocab),
              "training_tokens": len(text), "blind": math.log(len(vocab)), "curve": [],
              "before": [write(model, vocab, start, seed) for seed in range(1, 9)]}

    best = {"loss": math.inf}

    def measure(step, seconds):
        row = {"step": step, "seconds": round(seconds, 1), **{name: text_loss(model, docs) for name, docs in kept.items()}}
        row["train"] = text_loss(model, data["pages"] + data["lessons"])
        result["curve"].append(row)
        line = f"step {step:4}  training loss {row['train']:.2f}  validation loss: kept-aside lesson {row['kept_lesson']:.2f}"
        if "kept_pages" in row:
            line += f", kept-aside pages {row['kept_pages']:.2f}"
        print(line, flush=True)
        if row["kept_lesson"] < best["loss"]:               # keep a copy of the model that did best on the lesson
            copy = {name: value.clone() for name, value in model.state_dict().items()}
            best.update(loss=row["kept_lesson"], step=step, copy=copy)

    spent = 0.0
    measure(0, spent)
    for step in range(1, STEPS + 1):
        began = time.perf_counter()
        inputs, wanted = batch(text)
        loss = F.cross_entropy(model(inputs).flatten(0, 1), wanted.flatten())
        optimizer.zero_grad()
        loss.backward()                                  # backpropagation: the gradient of each parameter
        if step == 1:
            moved = sum((p.grad != 0).sum().item() for p in model.parameters())
            result["moved"] = moved / result["parameters"]
        optimizer.step()                                 # one step: each parameter moves a little
        spent += time.perf_counter() - began
        if step % 100 == 0:
            measure(step, spent)

    result["last"] = [write(model, vocab, start, seed) for seed in range(1, 9)]
    model.load_state_dict(best["copy"])
    result["best_step"] = best["step"]
    result["after"] = [write(model, vocab, start, seed) for seed in range(1, 9)]
    print("\\nbefore the training:", *map(repr, result["before"]), sep="\\n  ")
    print(f"\\nafter the training, from the copy of step {best['step']}, which had the lowest validation loss:",
          *map(repr, result["after"]), sep="\\n  ")
    if args.out:
        pathlib.Path(args.out).write_text(json.dumps(result, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
`;
