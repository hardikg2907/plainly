# The numbers of the lesson on attention: the small example by hand, and what a real open model does.
# Writes src/data/inside.json. Run: python3 scripts/measure_inside.py
# The results of the model stay as they are in the file. To run it again:
#   uv run --python 3.13 --with torch --with transformers --with jinja2 python scripts/measure_inside.py --ask
# It downloads the model once (1.5 GB) into ~/.cache/plainly-measure/inside.
import hashlib, json, math, pathlib, random, struct, sys, urllib.request
from math import exp, sqrt

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src/data/inside.json"
FOLDER = pathlib.Path.home() / ".cache/plainly-measure/inside/model"
MODEL = "Qwen/Qwen3-0.6B"
REVISION = "c1899de289a04d12100db370d81485cdf75e47ca"
SHA256 = "f47f71177f32bcd101b7573ec9171e6a57f4f4d31148d38e382306f42996874b"
FILES = ["config.json", "generation_config.json", "merges.txt", "model.safetensors", "tokenizer.json", "tokenizer_config.json", "vocab.json"]

# ---- the small model of the lesson. The build in the page has the same tables.
TOKENS = {
    "The": [0, 0, 0, 0], "the": [0, 0, 0, 0], "box": [0, 0, 2, 0], "room": [1, -1, 0, 0], "is": [0, 0, 0, 2], "light": [1, 1, 0, 0],
    "customer": [1, 0, 1, 0], "shop": [0, 1, 1, 0], "owes": [0, 0, 0, 1], "money": [1, 0, 0, 1],
}
W_QUERY = [[1, 1, 0, 0], [1, -1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
W_KEY = [[1, 0, 1, 0], [0, 0, 0, 1], [0, 0, 0, 0], [0, 0, 0, 0]]
W_VALUE = [[0, 0, 2, 0], [2, 2, 0, 0], [2, -2, 0, 0], [0, 0, 0, 0]]
OWES_SENTENCES = ["The customer owes the shop money", "The shop owes the customer money"]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def softmax(scores):
    raised = [exp(s) for s in scores]
    return [r / sum(raised) for r in raised]


def times(table, vector):
    return [dot(row, vector) for row in table]


def mix(weights, values):
    return [sum(w * v[i] for w, v in zip(weights, values)) for i in range(len(values[0]))]


def layer(vectors):
    queries = [times(W_QUERY, v) for v in vectors]
    keys = [times(W_KEY, v) for v in vectors]
    values = [times(W_VALUE, v) for v in vectors]
    out = []
    for t, (own, query) in enumerate(zip(vectors, queries)):
        weights = softmax([dot(query, k) / sqrt(len(query)) for k in keys[: t + 1]])
        out.append([a + b for a, b in zip(own, mix(weights, values[: t + 1]))])
    return out


def last(sentence, layers=1, positions=False):
    vectors = [TOKENS[word] for word in sentence.split()]
    if positions:
        vectors = [[v[0] + place / 10] + v[1:] for place, v in enumerate(vectors)]
    for _ in range(layers):
        vectors = layer(vectors)
    return [round(n, 2) for n in vectors[-1]]


def by_hand(words):
    query = times(W_QUERY, TOKENS["light"])
    keys = [times(W_KEY, TOKENS[w]) for w in words]
    values = [times(W_VALUE, TOKENS[w]) for w in words]
    products = [dot(query, k) for k in keys]
    scores = [p / sqrt(len(query)) for p in products]
    weights = softmax(scores)
    average = mix(weights, values)
    return {
        "words": words, "query": query, "keys": keys, "values": values, "products": products, "scores": scores,
        "raised": [round(exp(s), 3) for s in scores], "total": round(sum(exp(s) for s in scores), 3),
        "percent": [round(100 * w, 1) for w in weights], "average": [round(n, 2) for n in average],
        "new": [round(a + b, 2) for a, b in zip(TOKENS["light"], average)],
        "percent_without_division": [round(100 * w, 1) for w in softmax(products)],
    }


def toy():
    return {
        "vector": TOKENS["light"], "query_rows": W_QUERY[:2],
        "box": by_hand(["box", "is", "light"]), "room": by_hand(["room", "is", "light"]),
        "sentences": OWES_SENTENCES,
        "one_layer": [last(s) for s in OWES_SENTENCES],
        "two_layers": [last(s, layers=2) for s in OWES_SENTENCES],
        "positions": [last(s, positions=True) for s in OWES_SENTENCES],
    }


# ---- the real model. The sentences were written before the model ran.
FRAMES = ["The {} is very light", "My {} was so light", "This {} is quite light", "Our {} was really light"]
NOT_HEAVY = ["box", "bag", "suitcase", "parcel", "backpack", "chair", "laptop", "package", "bicycle", "tent",
             "stool", "ladder", "basket", "crate", "bucket", "tray", "pillow", "drone", "phone", "table"]
BRIGHT = ["room", "kitchen", "office", "hall", "studio", "bedroom", "hallway", "attic", "classroom", "lounge",
          "library", "sky", "porch", "corridor", "garage", "church", "gallery", "cafe", "lobby", "bathroom"]
CLUE_NOUNS = ["tent", "cabin", "boat", "shed", "van", "hut", "booth", "shelter", "trailer", "stall", "cart", "box", "carriage", "caravan", "wagon"]
CLUES = [["Easy to carry,", "Easy to lift,", "Made of foam,"], ["Full of sun,", "Full of windows,", "Lit by lamps,"]]
PAIRS = [("customer", "shop"), ("tenant", "owner"), ("driver", "company"), ("student", "school"),
         ("guest", "hotel"), ("buyer", "seller"), ("patient", "clinic"), ("member", "club")]
LAYER = 14  # half of the 28 layers, chosen before any result
HEAD = (7, 0)  # layer and head, picked after the first run: the most weight on "box" of all heads
LONG = [1_000, 10_000, 100_000]


def download():
    for name in FILES:
        path = FOLDER / name
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            request = urllib.request.Request(f"https://huggingface.co/{MODEL}/resolve/{REVISION}/{name}", headers={"user-agent": "research-reader"})
            with urllib.request.urlopen(request, timeout=900) as answer:
                path.write_bytes(answer.read())
    digest = hashlib.sha256((FOLDER / "model.safetensors").read_bytes()).hexdigest()
    assert digest == SHA256, f"another model file: {digest}"


def parameters(config):
    """Counted from the header of the model file."""
    with open(FOLDER / "model.safetensors", "rb") as f:
        header = json.loads(f.read(struct.unpack("<Q", f.read(8))[0]))
    header.pop("__metadata__", None)
    parts = {"embedding": 0, "attention": 0, "feed_forward": 0, "norms": 0}
    for name, tensor in header.items():
        if name == "lm_head.weight":
            continue  # a second copy of the embedding table
        kind = "embedding" if "embed_tokens" in name else "feed_forward" if ".mlp." in name else "attention" if ".self_attn." in name else "norms"
        parts[kind] += math.prod(tensor["shape"])
    total = sum(parts.values())
    return {"total": total, "parts": parts, "percent": {k: round(100 * v / total, 1) for k, v in parts.items()},
            "heads": config["num_attention_heads"], "key_value_heads": config["num_key_value_heads"], "layers": config["num_hidden_layers"],
            "vector": config["hidden_size"], "head_size": config["head_dim"]}


def cost(c):
    """Multiplications to read a prompt once, in matrix products only. A time was not measured."""
    d, heads, kv, size, ff, layers, vocabulary = (c[k] for k in ["hidden_size", "num_attention_heads", "num_key_value_heads",
                                                                 "head_dim", "intermediate_size", "num_hidden_layers", "vocab_size"])
    per_token = layers * (d * heads * size + 2 * d * kv * size + heads * size * d + 3 * d * ff)
    rows = []
    for n in LONG:
        pairs = n * (n + 1) // 2  # each token with itself and each token before it
        attention = layers * 2 * heads * size * pairs
        rest = per_token * n + d * vocabulary
        # A program that computes all n × n pairs and then hides the later ones does more work.
        square = layers * 2 * heads * size * n * n
        rows.append({"tokens": n, "pairs": pairs, "for_pairs": attention, "for_rest": rest, "percent": round(100 * attention / (attention + rest), 1),
                     "percent_all_pairs": round(100 * square / (square + rest), 1)})
    a = layers * heads * size
    b = a - per_token
    return {"rows": rows, "half_at": round((-b + sqrt(b * b + 4 * a * d * vocabulary)) / (2 * a))}


def measure():
    import torch, transformers
    from transformers import AutoModelForCausalLM, AutoTokenizer

    download()
    torch.set_num_threads(6)
    torch.manual_seed(0)
    tok = AutoTokenizer.from_pretrained(FOLDER, local_files_only=True)
    model = AutoModelForCausalLM.from_pretrained(FOLDER, local_files_only=True, dtype=torch.float32, attn_implementation="eager").eval()
    config = json.loads((FOLDER / "config.json").read_text())

    def ids(text):
        return tok(text, add_special_tokens=False)["input_ids"]

    @torch.no_grad()
    def forward(text, **more):
        return model(torch.tensor([ids(text)]), use_cache=False, **more)

    def states(texts):
        """(texts, layers + 1, numbers): the vector of the last token after each layer. Layer 0 is the table row."""
        return torch.stack([torch.stack([h[0, -1] for h in forward(t, output_hidden_states=True).hidden_states]) for t in texts])

    def compare(vectors, labels, texts, shuffles=0):
        """Takes away the average vector, then cosine similarity."""
        v = vectors.double() - vectors.double().mean(0)
        v = v / v.norm(dim=1, keepdim=True)
        c = v @ v.T
        n = len(labels)
        lab = torch.tensor(labels)
        same, off = lab[:, None] == lab[None, :], ~torch.eye(n, dtype=bool)
        nearest = c.masked_fill(~off, -9).argmax(1)
        within, between = c[same & off].mean().item(), c[~same].mean().item()
        result = {"of": n, "within": round(within, 3), "between": round(between, 3), "nearest_own_group": int((lab[nearest] == lab).sum()),
                  "misses": [[texts[i], texts[int(nearest[i])]] for i in range(n) if labels[nearest[i]] != labels[i]]}
        if shuffles:
            rng, order, gaps, hits = random.Random(0), labels[:], [], []
            for _ in range(shuffles):
                rng.shuffle(order)
                other = torch.tensor(order)
                sm = other[:, None] == other[None, :]
                gaps.append((c[sm & off].mean() - c[~sm].mean()).item())
                hits.append(int((other[nearest] == other).sum()))
            result["shuffled"] = {"runs": shuffles, "largest_gap": round(max(gaps), 3), "real_gap": round(within - between, 3),
                                  "best_nearest": max(hits), "mean_nearest": round(sum(hits) / len(hits), 1)}
        return result, nearest

    out = {"torch": torch.__version__, "transformers": transformers.__version__}
    out["light_id"] = ids(" light")[0]

    # ---- does the vector of the last token depend on the words before it?
    labels = [0] * 80 + [1] * 80
    frames = [i for _ in range(40) for i in range(4)]
    for word in ["light", "new"]:
        texts = [frame.format(noun)[: -len("light")] + word for noun in NOT_HEAVY + BRIGHT for frame in FRAMES]
        # One frame for each noun, in turn, so that both groups have all four frames.
        texts, frame_of = [texts[4 * i + i % 4] for i in range(40)], [frames[i] for i in range(40)]
        assert all(len(ids(t)) == 5 and ids(t)[4] == ids(" " + word)[0] for t in texts)
        h = states(texts)
        group = [0] * 20 + [1] * 20
        result, nearest = compare(h[:, LAYER], group, texts, shuffles=10_000)
        result["same_frame_nearest"] = sum(frame_of[i] == frame_of[int(nearest[i])] for i in range(40))
        result["start_largest_difference"] = (h[:, 0] - h[0, 0]).abs().max().item()
        raw = torch.nn.functional.normalize(h[:, LAYER].double(), dim=1)
        u = raw @ raw.T
        sm = torch.tensor(group)[:, None] == torch.tensor(group)[None, :]
        result["raw_within"] = round(u[sm & ~torch.eye(40, dtype=bool)].mean().item(), 3)
        result["raw_between"] = round(u[~sm].mean().item(), 3)
        result["nearest_own_group_by_layer"] = [compare(h[:, l], group, texts)[0]["nearest_own_group"] for l in range(1, h.shape[1])]
        out[word] = result
    nouns = [CLUE_NOUNS[i] for _ in range(2) for i in range(15)]
    texts = [f"{clues[i % 3]} the {noun} is light" for clues in CLUES for i, noun in enumerate(CLUE_NOUNS)]
    result, nearest = compare(states(texts)[:, LAYER], [0] * 15 + [1] * 15, texts, shuffles=10_000)
    result["nearest_has_same_noun"] = sum(nouns[i] == nouns[int(nearest[i])] for i in range(30))
    out["clues"] = result

    # ---- the attention weights of the last token
    out["attention"] = []
    for before in ["", "Hello. "]:
        for noun in ["box", "room"]:
            text = f"{before}The {noun} is light"
            a = torch.stack([x[0, :, -1, :] for x in forward(text, output_attentions=True).attentions]).double()  # layers, heads, tokens
            most = a.argmax(-1).flatten()
            out["attention"].append({
                "text": text, "tokens": [tok.decode([i]) for i in ids(text)],
                "mean_of_heads": [round(100 * float(x), 1) for x in a[LAYER - 1].mean(0)],
                "one_head": [round(100 * float(x), 1) for x in a[HEAD[0] - 1, HEAD[1]]],
                "heads_with_most_on": [int((most == i).sum()) for i in range(a.shape[-1])],
            })

    # ---- weak results: does the model use the meaning? The lesson says none of these.
    def next_probs(text):
        return forward(text, logits_to_keep=1).logits[0, -1].float().softmax(0)

    heavy, dark = ids(" heavy")[0], ids(" dark")[0]
    forty = [FRAMES[i % 4].format(noun) for i, noun in enumerate(NOT_HEAVY + BRIGHT)]
    higher = [bool(next_probs(t + ", so it is not")[heavy] > next_probs(t + ", so it is not")[dark]) for t in forty]
    out["so_it_is_not"] = {"not_heavy_right": sum(higher[:20]), "bright_right": sum(not h for h in higher[20:]), "of": 20}

    @torch.no_grad()
    def answer(question):
        prompt = tok.apply_chat_template([{"role": "user", "content": question}], add_generation_prompt=True,
                                         enable_thinking=False, return_tensors="pt", return_dict=True)
        got = model.generate(**prompt, max_new_tokens=8, do_sample=False, temperature=None, top_p=None, top_k=None)
        return tok.decode(got[0, prompt["input_ids"].shape[1]:], skip_special_tokens=True).strip()

    out["forced_choice"] = []
    for order in ["weight or brightness", "brightness or weight"]:
        first, second = ("low in weight", "full of brightness") if order.startswith("weight") else ("full of brightness", "low in weight")
        for group, right, rows in [("not heavy", "weight", forty[:20]), ("bright", "brightness", forty[20:])]:
            answers = [answer(f'In the sentence "{t}.", does the word "light" mean {first} or {second}? Answer with one word: {order}.') for t in rows]
            said = ["weight" if "weight" in a.lower() and "bright" not in a.lower() else "brightness" if "bright" in a.lower() and "weight" not in a.lower() else "?" for a in answers]
            out["forced_choice"].append({"order": order, "group": group, "right": sum(s == right for s in said), "of": 20, "answers": answers})

    rows = []
    for a, b in PAIRS:
        for first, second in [(a, b), (b, a)]:
            p = next_probs(f"The {first} owes the {second} money. The person who must pay is the")
            rows.append({"owes": first, "owed": second, "p_owes": round(float(p[ids(" " + first)[0]]), 4), "p_owed": round(float(p[ids(" " + second)[0]]), 4)})
    chat = []
    for a, b in PAIRS:
        for first, second in [(a, b), (b, a)]:
            for x, y in [(a, b), (b, a)]:
                got = answer(f"The {first} owes the {second} money. Who has to pay money, the {x} or the {y}? Answer with one word.")
                chat.append({"owes": first, "owed": second, "asked_first": x, "answer": got})
    money = states(OWES_SENTENCES)
    out["owes"] = {
        "completion_right": sum(r["p_owes"] > r["p_owed"] for r in rows), "completion": rows,
        "chat_right": sum(r["owes"] in r["answer"].lower() and r["owed"] not in r["answer"].lower() for r in chat), "chat": chat,
        "money_cosine_by_layer": {str(l): round(torch.nn.functional.cosine_similarity(money[0, l], money[1, l], dim=0).item(), 3) for l in (1, 14, 28)},
    }
    out["parameters"] = parameters(config)
    out["cost"] = cost(config)
    return out


old = json.loads(OUT.read_text()) if OUT.exists() else {}
data = {"model": {"name": MODEL, "revision": REVISION, "sha256": SHA256, "layer": LAYER, "head": list(HEAD)},
        "toy": toy(), "real": measure() if "--ask" in sys.argv else old["real"]}
OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
print("wrote", OUT.relative_to(ROOT))
