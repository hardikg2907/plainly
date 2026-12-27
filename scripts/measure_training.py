# The numbers of the lesson `training`. Writes src/data/training.json. Standard library only.
# Run: python3 -I scripts/measure_training.py
# public/data/tiny_text.json, the text of the build, stays as it is, so the numbers hold when a lesson changes.
# With --text, it is cut again from the lessons and help pages (needs node).
# The runs of the small transformer stay as they are in training.json. With --train, they run again (needs uv).
import collections, json, math, os, pathlib, random, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
TEXT = ROOT / "public/data/tiny_text.json"
OUT = ROOT / "src/data/training.json"
PAGES_DIR = ROOT / "public/takehome/help-centre"
OWN = ROOT / "src/content/lessons/training-own.ts"

WORD = r" ?[A-Za-z]+| ?[0-9]+|[^A-Za-z0-9]"
MERGES = 300
KEPT_LESSON = "docs"
KEPT_PAGES = ["gift-cards", "signed-out", "warranty"]  # the first of the three sets below
LOGITS, RIGHT = [2, 1, 0], 1  # “be”, “arrive”, “ship”, and the text says “arrive”
STEPS, PARTS = 6000, 4
MIX = [" one", " of"]


# ---- the tokenizer of the lesson `tokens` ----

def join(parts, pair):
    new, i = [], 0
    while i < len(parts):
        if tuple(parts[i:i + 2]) == pair:
            new.append(parts[i] + parts[i + 1])
            i += 2
        else:
            new.append(parts[i])
            i += 1
    return new


def learn(counts, number):
    words = {word: list(word) for word in counts}
    merges = []
    for _ in range(number):
        pairs = {}
        for word, parts in words.items():
            for pair in zip(parts, parts[1:]):
                pairs[pair] = pairs.get(pair, 0) + counts[word]
        if not pairs:
            break
        pair = max(pairs, key=pairs.get)
        merges.append(pair)
        for word in words:
            if pair[0] in words[word]:
                words[word] = join(words[word], pair)
    return merges


def tokenizer(train, kept):
    """Merges from the training text only. The single characters of the kept-aside text also get IDs."""
    merges = learn(collections.Counter(w for text in train for w in re.findall(WORD, text)), MERGES)
    memo = {}

    def pieces(text):
        out = []
        for word in re.findall(WORD, text):
            if word not in memo:
                parts = list(word)
                for pair in merges:
                    if pair[0] in parts:
                        parts = join(parts, pair)
                memo[word] = parts
            out += memo[word]
        return out

    vocab = sorted({p for text in train for p in pieces(text)} | {c for text in [*train, *kept] for c in text})
    number = {token: i for i, token in enumerate(vocab)}

    def encode(text):
        return [i for p in pieces(text) for i in ([number[p]] if p in number else [number[c] for c in p])]

    return vocab, merges, encode


def help_pages():
    """The help pages that are not lists of error codes."""
    files = sorted(PAGES_DIR.glob("*.md"), key=lambda f: f.name)
    return {f.stem: f.read_text() for f in files if not f.stem.startswith("errors-")}


def cut_text():
    lessons = json.loads(subprocess.run(["node", str(ROOT / "scripts/training_corpus.mjs")], check=True, capture_output=True, text=True, cwd=ROOT).stdout)
    pages = help_pages()
    train_pages = [n for n in pages if n not in KEPT_PAGES]
    train_lessons = [n for n in lessons if n != KEPT_LESSON]
    docs = {**pages, **lessons}
    vocab, merges, encode = tokenizer([docs[n] for n in train_pages + train_lessons], [docs[n] for n in [KEPT_LESSON, *KEPT_PAGES]])
    group = lambda names: [encode(docs[n]) for n in names]
    TEXT.write_text(json.dumps({"vocab": vocab, "merges": [list(p) for p in merges], "pages": group(train_pages),
                                "lessons": group(train_lessons), "kept_lesson": group([KEPT_LESSON]), "kept_pages": group(KEPT_PAGES)},
                               separators=(",", ":"), ensure_ascii=False))


# ---- the table of the build: one row of logits for each token. The same arithmetic as the reader's Python ----

def softmax(logits):
    top = max(logits)
    powers = [math.exp(x - top) for x in logits]
    total = sum(powers)
    return [p / total for p in powers]


def pairs_of(texts):
    return [(a, b) for text in texts for a, b in zip(text, text[1:])]


def mixed(pairs, seed=1):
    pairs = list(pairs)
    random.Random(seed).shuffle(pairs)
    return pairs


def train(table, pairs, rate):
    for now, after in pairs:
        row = table[now]
        top = max(row)
        powers = [math.exp(x - top) for x in row]
        scale = rate / sum(powers)
        row = [x - scale * p for x, p in zip(row, powers)]
        row[after] += rate
        table[now] = row


def text_loss(table, pairs):
    rows, total = {}, 0.0
    for now, after in pairs:
        if now not in rows:
            top = max(table[now])
            rows[now] = top + math.log(sum(math.exp(x - top) for x in table[now]))
        total += rows[now] - table[now][after]
    return total / len(pairs)


def zeros(size):
    return [[0.0] * size for _ in range(size)]


def write(table, vocab, ids, number=30, seed=1):
    rng = random.Random(seed)
    ids = list(ids)
    for _ in range(number):
        ids += rng.choices(range(len(table)), softmax(table[ids[-1]]))
    return "".join(vocab[i] for i in ids)


def floor(pairs):
    """The lowest mean loss that any table of this kind can have on these pairs: the loss of their counts."""
    counts = collections.defaultdict(collections.Counter)
    for a, b in pairs:
        counts[a][b] += 1
    return sum(-n * math.log(n / sum(row.values())) for row in counts.values() for n in row.values()) / len(pairs)


# ---- counting ----

def never_seen(train_docs, held_docs, size):
    rows = lambda docs: [tuple(d[i:i + size]) for d in docs for i in range(len(d) - size + 1)]
    seen, held = set(rows(train_docs)), rows(held_docs)
    return {"before": size - 1, "unseen": sum(r not in seen for r in held), "of": len(held)}


def backoff_loss(train_docs, held_docs, size, V):
    """Counts of the next token after up to size - 1 tokens, mixed with the shorter counts (Witten-Bell)."""
    counts = [collections.defaultdict(collections.Counter) for _ in range(size)]
    for d in train_docs:
        for i, w in enumerate(d):
            for k in range(min(size, i + 1)):
                counts[k][tuple(d[i - k:i])][w] += 1
    total, number = 0.0, 0
    for d in held_docs:
        for i in range(1, len(d)):
            p = 1 / V
            for k in range(min(size, i + 1)):
                row = counts[k].get(tuple(d[i - k:i]))
                if not row:
                    break
                p = (row[d[i]] + len(row) * p) / (sum(row.values()) + len(row))
            total -= math.log(p)
            number += 1
    return total / number


def mix_parts(train_docs, context, V):
    """The part of one probability that each group gets in backoff_loss, after the tokens of `context`, from the longest group to the blind guess."""
    rows, left, parts = [], 1.0, []
    for k in range(len(context) + 1):
        group = context[len(context) - k:]
        row = collections.Counter(d[i] for d in train_docs for i in range(k, len(d)) if d[i - k:i] == group)
        rows.append(row)
    for k in range(len(context), -1, -1):
        seen, kinds = sum(rows[k].values()), len(rows[k])
        parts.append({"before": k, "seen": seen, "different": kinds, "part": left * seen / (seen + kinds)})
        left *= kinds / (seen + kinds)
    return {"groups": parts, "blind": left, "vocabulary": V}


def kneser_ney_loss(train_docs, held_docs, size, V, discount=0.75):
    """A better way of counting: a shorter group counts after how many different tokens a token was seen (Kneser-Ney)."""
    counts = [collections.defaultdict(collections.Counter) for _ in range(size)]
    for d in train_docs:
        for i, w in enumerate(d):
            if i >= size - 1:
                counts[size - 1][tuple(d[i - size + 1:i])][w] += 1
    full = [collections.defaultdict(collections.Counter) for _ in range(size)]
    for d in train_docs:
        for i, w in enumerate(d):
            for k in range(size):
                if i >= k:
                    full[k][tuple(d[i - k:i])][w] += 1
    for k in range(size - 1):
        for context, row in full[k + 1].items():
            for w in row:
                counts[k][context[1:]][w] += 1
    total, number = 0.0, 0
    for d in held_docs:
        for i in range(1, len(d)):
            p = 1 / V
            for k in range(min(size, i + 1)):
                row = counts[k].get(tuple(d[i - k:i]))
                if not row:
                    break
                n = sum(row.values())
                p = max(row[d[i]] - discount, 0) / n + discount * len(row) / n * p
            total -= math.log(p)
            number += 1
    return total / number


# ---- by hand ----

def hand():
    loss = lambda logits, right=RIGHT: -math.log(softmax(logits)[right])
    probs = softmax(LOGITS)
    gradient = [p - (i == RIGHT) for i, p in enumerate(probs)]
    step = lambda rate: [x - rate * g for x, g in zip(LOGITS, gradient)]
    nudge = [loss([x + 0.01 * (i == j) for j, x in enumerate(LOGITS)]) - loss(LOGITS) for i in range(3)]
    rates = [{"rate": r, "right": softmax(step(r))[RIGHT], "loss": loss(step(r)), "other_loss": loss(step(r), 0)} for r in (0.1, 1, 10, 100)]
    return {"logits": LOGITS, "powers": [math.exp(x) for x in LOGITS], "total": sum(math.exp(x) for x in LOGITS), "probs": probs,
            "loss": loss(LOGITS), "other_loss": loss(LOGITS, 0), "nudge": nudge, "gradient": gradient, "new_logits": step(1),
            "new_probs": softmax(step(1)), "new_loss": loss(step(1)), "rates": rates}


# ---- little text, many epochs: three sets of 3 kept-aside help pages ----

def page_sets(pages):
    free = sorted(p for p in pages if p not in ("sku-4417", "sku-4471", "sku-4741"))
    random.Random(7).shuffle(free)
    return [sorted(free[i:i + 3]) for i in (0, 3, 6)]


def epochs(a, b, V, number, seed=None):
    """seed None: a table of zeros and one mixed order, as in the build. Else small random logits, and a new order each time."""
    rng = random.Random(seed)
    table = zeros(V) if seed is None else [[rng.gauss(0, 0.01) for _ in range(V)] for _ in range(V)]
    order = mixed(a) if seed is None else list(a)
    rows = [{"epoch": 0, "train": text_loss(table, a), "kept": text_loss(table, b)}]
    for epoch in range(1, number + 1):
        if seed is not None:
            rng.shuffle(order)
        train(table, order, 1)
        rows.append({"epoch": epoch, "train": text_loss(table, a), "kept": text_loss(table, b)})
    return rows


def little():
    pages, out = help_pages(), []
    for kept in page_sets(pages):
        vocab, _, encode = tokenizer([t for n, t in pages.items() if n not in kept], [pages[n] for n in kept])
        a = pairs_of([encode(t) for n, t in pages.items() if n not in kept])
        b = pairs_of([encode(pages[n]) for n in kept])
        out.append({"kept": kept, "vocabulary": len(vocab), "blind": math.log(len(vocab)), "train_pairs": len(a), "kept_pairs": len(b),
                    "pages": len(pages) - len(kept), "run": epochs(a, b, len(vocab), 30),
                    "starts": [epochs(a, b, len(vocab), 30, seed) for seed in (1, 2, 3)]})
    assert out[0]["kept"] == KEPT_PAGES
    return out


# ---- the text of the build ----

def build_numbers(data):
    V = len(data["vocab"])
    every = mixed(pairs_of(data["pages"] + data["lessons"]))
    few = mixed(pairs_of(data["pages"]))
    kept_lesson, kept_pages = pairs_of(data["kept_lesson"]), pairs_of(data["kept_pages"])
    docs = data["pages"] + data["lessons"]

    def curve(rate):
        table, rows = zeros(V), []
        for part in range(PARTS):
            train(table, every[part * STEPS // PARTS:(part + 1) * STEPS // PARTS], rate)
            rows.append({"steps": (part + 1) * STEPS // PARTS, "kept": text_loss(table, kept_lesson)})
        return {"rate": rate, "curve": rows, "train": text_loss(table, every)}

    def lowest_on_kept_pages(a):
        return [min(r["kept"] for r in epochs(a, kept_pages, V, 6, seed)) for seed in (1, 2, 3)]

    lengths = {name: sum(map(len, data[name])) for name in ("pages", "lessons", "kept_lesson")}
    # One position of the kept lesson, “one of | them”, for the picture of the mixing.
    ids = [data["vocab"].index(token) for token in MIX]
    return {"vocabulary": V, "blind": math.log(V), "pairs": len(every), "few_pairs": len(few), "kept_pairs": len(kept_lesson),
            "lessons": len(data["lessons"]), "pages": len(data["pages"]), "tokens": lengths, "floor": floor(every),
            "rates": [curve(rate) for rate in (0.1, 1, 10)],
            "never_seen": [never_seen(docs, data["kept_lesson"], size) for size in (2, 3, 4, 5)],
            "backoff": backoff_loss(docs, data["kept_lesson"], 3, V),
            "kneser_ney": kneser_ney_loss(docs, data["kept_lesson"], 3, V),
            "mix": {"tokens": MIX, **mix_parts(docs, ids, V)},
            "longer_backoff": [{"before": size - 1, "loss": backoff_loss(docs, data["kept_lesson"], size, V)} for size in (4, 5)],
            "more_text": {"few": lowest_on_kept_pages(few), "many": lowest_on_kept_pages(every)}}


# ---- the small transformer, the program that the lesson offers ----

def transformer(changes, seeds):
    """Runs the program of the lesson, as it is or with some lines changed."""
    program = OWN.read_text().split("`", 1)[1].rsplit("`", 1)[0].replace("\\\\", "\\")
    for old, new in changes:
        assert old in program, old
        program = program.replace(old, new)
    runs = []
    with tempfile.TemporaryDirectory() as folder:
        folder = pathlib.Path(folder)
        (folder / "tiny_lm.py").write_text(program)
        (folder / "tiny_text.json").write_bytes(TEXT.read_bytes())
        for seed in seeds:
            subprocess.run(["uv", "run", "--python", "3.13", "--with", "torch", "--with", "numpy", "python", "-I", "tiny_lm.py",
                            "tiny_text.json", "--seed", str(seed), "--out", "run.json"], check=True, cwd=folder,
                           env={**os.environ, "OMP_NUM_THREADS": "4"})
            run = json.loads((folder / "run.json").read_text())
            for row in run["curve"]:
                row.pop("seconds")
            runs.append(run)
    return runs


# Other settings, tried to see whether the small transformer can pass the counts.
BETTER = [("DROPOUT = 0.1", "DROPOUT = 0.3"),
          ("model = TinyLM(len(vocab))\n", "model = TinyLM(len(vocab))\n    model.logits.weight = model.token.weight\n")]
# The learning rate of the table, on the transformer.
RATE_ONE = [("RATE = 0.003 ", "RATE = 1.0   "), ("STEPS = 1500", "STEPS = 300")]


def main():
    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    if "--text" in sys.argv:
        cut_text()
    data = json.loads(TEXT.read_text())
    if "--train" in sys.argv:
        runs = {"transformer": transformer([], (1, 2, 3)), "better": transformer(BETTER, (1, 2, 3)),
                "rate_one": transformer(RATE_ONE, (1,))}
    else:
        runs = {name: old.get(name) for name in ("transformer", "better", "rate_one")}
    if not all(runs.values()):
        raise SystemExit("There are no runs of the transformer yet. Run it once with --train.")
    out = {"hand": hand(), "build": build_numbers(data), "little": little(), **runs}
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
