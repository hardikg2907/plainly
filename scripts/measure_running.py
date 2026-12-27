# How long a small model takes to start and to write, what it reads again, its file sizes and its answers in three formats.
# Run: python3 scripts/measure_running.py          reads src/data/running.json and prints the numbers of the lesson.
#      python3 scripts/measure_running.py --ask    measures again, with Ollama. Pull the three tags in running_common.py first.
# Start Ollama for --ask with OLLAMA_KV_CACHE_TYPE=f16 OLLAMA_FLASH_ATTENTION=1 OLLAMA_NUM_PARALLEL=1, and stop it after.
# The answers and times stay in running.json. llama-server and Transformers have their own scripts.
import json, os, pathlib, random, re, struct, sys, time, urllib.request
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from running_common import TAGS, SYSTEM, load, save, post, pages, help_text, middle, short

OLLAMA = os.environ.get("OLLAMA_HOST", "127.0.0.1:11434")
OLLAMA = OLLAMA if OLLAMA.startswith("http") else "http://" + OLLAMA
MODEL = TAGS["q4_K_M"]
# Public model configs at fixed revisions.
CONFIGS = {"1.7b": ("Qwen/Qwen3-1.7B", "70d244cc86ccca08cf5af4e1e306ecf908b1ad5e"), "8b": ("Qwen/Qwen3-8B", "b968826d9c46dd6066d109eabc6255188de91218")}
BANDWIDTH = 153e9  # bytes a second, from Apple's page on the M5

LENGTHS = [100, 500, 1000, 2000, 4000]
LONG_ASK = "Explain every rule about delivery, one after the other, in full sentences."
ASK = "How long does a refund take? Answer in one sentence."
# General facts, written before any format answered them.
FACTS = [
    ("What is the capital of Australia?", ["canberra"]), ("What is the capital of Canada?", ["ottawa"]), ("How many days are in a leap year?", ["366"]),
    ("What is the chemical symbol for gold?", ["au"]), ("Which planet is closest to the Sun?", ["mercury"]), ("Who wrote the play Romeo and Juliet?", ["shakespeare"]),
    ("What is 17 times 6?", ["102"]), ("In which year did the first person walk on the Moon?", ["1969"]),
    ("What gas do plants take in from the air for photosynthesis?", ["carbon dioxide", "co2", "co₂"]), ("How many sides does a hexagon have?", ["six", "6"]),
    ("What is the largest ocean on Earth?", ["pacific"]), ("What is the square root of 144?", ["12", "twelve"]),
    ("Which language has the most native speakers in Brazil?", ["portuguese"]), ("What is the freezing point of water in degrees Fahrenheit?", ["32"]),
    ("Who painted the Mona Lisa?", ["leonardo", "da vinci"]), ("What is the hardest natural material?", ["diamond"]),
    ("How many bytes are in one kilobyte in the decimal (SI) sense?", ["1000", "1,000"]), ("What is the capital of Japan?", ["tokyo"]),
    ("Which organ pumps blood through the human body?", ["heart"]), ("What is 15% of 200?", ["30"]),
]
HARD = [
    ("What is the capital of Burkina Faso?", ["ouagadougou"]), ("What is the capital of Mongolia?", ["ulaanbaatar", "ulan bator"]),
    ("What is 23 times 47?", ["1081", "1,081"]), ("What is 1234 plus 5678?", ["6912", "6,912"]), ("In which year did the Berlin Wall fall?", ["1989"]),
    ("What is the atomic number of iron?", ["26"]), ("Who wrote the novel Crime and Punishment?", ["dostoevsky", "dostoyevsky"]),
    ("What is the smallest prime number larger than 50?", ["53"]), ("Which river flows through Baghdad?", ["tigris"]),
    ("What is the currency of Poland?", ["zloty", "złoty"]), ("In which year was the Magna Carta sealed?", ["1215"]),
    ("What is the capital of New Zealand?", ["wellington"]), ("How many bones does an adult human have?", ["206"]),
    ("What does the HTTP status code 409 mean?", ["conflict"]), ("What is 2 to the power of 12?", ["4096", "4,096"]),
    ("Who proposed the theory of general relativity?", ["einstein"]), ("What is the longest bone in the human body?", ["femur", "thigh"]),
    ("Which element has the chemical symbol K?", ["potassium"]), ("What is the capital of Kazakhstan?", ["astana", "nur-sultan"]),
    ("A train travels 180 km in 1.5 hours. What is its speed in km per hour?", ["120"]),
]


def chat(tag, system, user, predict):
    """One streamed call. The time to the first token is the clock of this program. The counts and the other times come from Ollama."""
    body = {"model": tag, "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}], "think": False, "stream": True,
            "keep_alive": "10m", "options": {"temperature": 0, "num_ctx": 8192, "num_predict": predict}}
    request = urllib.request.Request(OLLAMA + "/api/chat", json.dumps(body).encode(), {"content-type": "application/json"})
    start, first, text, last = time.perf_counter(), None, [], {}
    with urllib.request.urlopen(request, timeout=600) as answer:
        for line in answer:
            last = json.loads(line)
            piece = last.get("message", {}).get("content", "")
            if piece:
                first = first or time.perf_counter() - start
                text.append(piece)
    return {"ttft": first, "text": "".join(text), "server": last}


def ask_ttft():
    """A new number stands in the first line of each prompt, so that nothing of an earlier one can be used."""
    words = help_text().split(" ") * 2
    rng = random.Random(1)

    def system_for(n):
        return f"Request {rng.randrange(10**8, 10**9)}.\n{SYSTEM}\n\n" + " ".join(words[:n])

    def count(n):
        return chat(MODEL, system_for(n), LONG_ASK, 1)["server"]["prompt_eval_count"]

    base = count(0)
    per_word = (count(1500) - base) / 1500
    size = {t: max(0, round((t - base) / per_word)) for t in LENGTHS}
    order = [t for t in LENGTHS for _ in range(5)]
    rng.shuffle(order)
    rows = []
    for target in order:
        r = chat(MODEL, system_for(size[target]), LONG_ASK, 40)
        s = r["server"]
        rows.append({"target": target, "prompt_tokens": s["prompt_eval_count"], "ttft": short(r["ttft"]), "ms_per_token": short(s["eval_duration"] / s["eval_count"] / 1e6)})
    return rows, size[4000]


def ask_cache(words_in_prompt):
    """The same prompt again, a change of the time at the end, and the same change in the first line too."""
    words = (help_text() + "\n\n" + help_text()).split(" ")
    page_text = " ".join(words[:words_in_prompt])

    def system_for(ticket, clock):
        return f"Time: {clock}. Ticket {ticket}.\n{SYSTEM}\n\n{page_text}"

    rng = random.Random(7)
    rows = []
    for _ in range(6):
        ticket = rng.randrange(10**8, 10**9)
        for case, first, last in [("new", "10:41", "10:41"), ("same", "10:41", "10:41"), ("end", "10:41", "10:42"), ("start", "10:42", "10:42")]:
            r = chat(MODEL, system_for(ticket, first), f"{ASK} The time is {last}.", 12)
            rows.append({"case": case, "prompt_tokens": r["server"]["prompt_eval_count"], "cached": r["server"].get("prompt_eval_cached_count", 0), "ttft": short(r["ttft"])})
    return rows


def ask_speed():
    words = help_text().split(" ")
    rows = []
    for series in ["s1", "s2"]:
        rng = random.Random(int(series.encode().hex(), 16) % 10**6 + 1)
        for _ in range(5):
            order = list(TAGS)
            rng.shuffle(order)
            for name in order:
                chat(TAGS[name], "Say hello.", "Hello", 4)
                if series == "s2":
                    chat(TAGS[name], "Count.", "Count from 1 to 80 in words.", 128)
                s = chat(TAGS[name], f"Request {rng.randrange(10**8, 10**9)}.\n{SYSTEM}\n\n" + " ".join(words[:700]), LONG_ASK, 128)["server"]
                rows.append({"series": series, "format": name, "tokens_per_s": short(s["eval_count"] / s["eval_duration"] * 1e9),
                             "prefill_tokens_per_s": short(s["prompt_eval_count"] / s["prompt_eval_duration"] * 1e9)})
    return rows


def hit(text, words):
    text = text.lower().replace("’", "'")
    return any(re.search(r"(?<![\w,.])" + re.escape(w.lower()) + r"(?![\w]|[,.]\d)", text) for w in words)


def ask_answers():
    """24 help questions, each with its whole right page in the prompt, and 40 facts with no page."""
    search = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src/data/search.json").read_text())
    page_of = {p["id"]: p for p in pages()}

    def must(q):
        # For an error code, the answer needs the reason that the page gives, because the code stands in the question.
        if not q["must"][0].startswith("E-"):
            return q["must"]
        line = next(l for l in page_of[q["page"]]["body"].splitlines() if q["must"][0] in l and ":" in l)
        return [line.split(":", 1)[1].split(".")[0].strip()]

    out = {}
    for name, tag in TAGS.items():
        rows = []
        for q in search["questions"][:24]:
            page = page_of[q["page"]]
            r = chat(tag, f"You are the support assistant of Deskly. Answer from this page, in one or two sentences.\n\n# {page['title']}\n{page['body']}", q["question"], 80)
            rows.append({"set": "page", "question": q["question"], "must": must(q), "text": r["text"]})
        for group, items in [("facts", FACTS), ("hard", HARD)]:
            for question, words in items:
                rows.append({"set": group, "question": question, "must": words, "text": chat(tag, "Answer in one short sentence.", question, 40)["text"]})
        out[name] = [{**r, "ok": hit(r["text"], r["must"])} for r in rows]
    return out


def header(path):
    """The number of parameters, from the header of a model file."""
    with open(path, "rb") as f:
        def num(c):
            return struct.unpack("<" + c, f.read(struct.calcsize("<" + c)))[0]

        def text():
            return f.read(num("Q")).decode("utf-8", "replace")

        def value(t):
            if t == 8:
                return text()
            if t == 9:
                sub, n = num("I"), num("Q")
                return [value(sub) for _ in range(n)]
            return num({0: "B", 1: "b", 2: "H", 3: "h", 4: "I", 5: "i", 6: "f", 7: "?", 10: "Q", 11: "q", 12: "d"}[t])

        assert f.read(4) == b"GGUF"
        num("I")
        tensors, pairs = num("Q"), num("Q")
        for _ in range(pairs):
            text()
            value(num("I"))
        total = 0
        for _ in range(tensors):
            text()
            count = 1
            for _ in range(num("I")):
                count *= num("Q")
            num("I"), num("Q")
            total += count
    return total


def ask_files():
    store = pathlib.Path.home() / ".ollama/models"
    out = {}
    for name, tag in TAGS.items():
        model, version = tag.split(":")
        manifest = json.loads((store / "manifests/registry.ollama.ai/library" / model / version).read_text())
        layer = next(l for l in manifest["layers"] if l["mediaType"].endswith("image.model"))
        chat(tag, "Say hello.", "Hello", 4)
        loaded = json.loads(urllib.request.urlopen(OLLAMA + "/api/ps").read())["models"]
        out[name] = {"file_bytes": layer["size"], "parameters": header(store / "blobs" / layer["digest"].replace(":", "-")), "memory_bytes": loaded[0]["size"]}
    return out


def ask_models():
    out = {}
    for name, (repo, revision) in CONFIGS.items():
        def get(url):
            request = urllib.request.Request(url, headers={"user-agent": "research-reader"})
            with urllib.request.urlopen(request, timeout=60) as answer:
                return json.load(answer)

        config = get(f"https://huggingface.co/{repo}/raw/{revision}/config.json")
        parameters = get(f"https://huggingface.co/api/models/{repo}/revision/{revision}")["safetensors"]["total"]
        out[name] = {"name": repo.split("/")[1], "revision": revision, "layers": config["num_hidden_layers"], "heads": config["num_attention_heads"],
                     "kv_heads": config["num_key_value_heads"], "head_size": config["head_dim"], "parameters": parameters}
    return out


def report(data):
    for tokens in sorted({r["target"] for r in data["ttft"]}):
        rows = [r for r in data["ttft"] if r["target"] == tokens]
        print(f"{rows[0]['prompt_tokens']} tokens: first token {middle([r['ttft'] for r in rows]):.3f} s, then {middle([r['ms_per_token'] for r in rows]):.1f} ms for each")
    for case in ["new", "same", "end", "start"]:
        rows = [r for r in data["cache"] if r["case"] == case]
        print(f"{case}: reads {middle([r['prompt_tokens'] - r['cached'] for r in rows]):.0f} of {rows[0]['prompt_tokens']}, first token {middle([r['ttft'] for r in rows]):.3f} s")
    for name in TAGS:
        speed = {s: middle([r["tokens_per_s"] for r in data["speed"] if r["series"] == s and r["format"] == name]) for s in ["s1", "s2"]}
        rows = data["answers"][name]
        size = data["files"][name]["file_bytes"]
        print(f"{name}: {size / 1e9:.2f} GB, {size * 8 / data['files'][name]['parameters']:.2f} bits for each parameter, {sum(r['ok'] for r in rows)} of {len(rows)} answers right, "
              f"{speed['s1']:.0f} and {speed['s2']:.0f} tokens/s, ceiling {data['bandwidth'] / size:.0f}")


def main():
    data = load()
    if "--ask" in sys.argv:
        data["bandwidth"] = BANDWIDTH
        data["ttft"], words_in_prompt = ask_ttft()
        data.update(cache=ask_cache(words_in_prompt), speed=ask_speed(), answers=ask_answers(), files=ask_files(), models=ask_models())
    save(data)
    report(data)


main()
