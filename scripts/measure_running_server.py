# Three things that need llama-server itself: the next-token test of three formats, chats that run together, and the size of its KV cache.
# Run: python3 scripts/measure_running_server.py          reads src/data/running.json and prints them.
#      python3 scripts/measure_running_server.py --ask    measures again with the llama-server that Ollama ships. Pull the tags first.
# It starts its own server on a free port, and stops only that one.
import contextlib, json, math, pathlib, random, re, socket, subprocess, sys, tempfile, threading, time, urllib.request
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from running_common import TAGS, SYSTEM, load, save, post, help_text, middle, short

SERVER = "/opt/homebrew/opt/ollama/libexec/lib/ollama/llama-server"
STORE = pathlib.Path.home() / ".ollama/models"
PLACES, TOP, ANSWER = 1500, 1000, 128


def blob(tag):
    model, version = tag.split(":")
    manifest = json.loads((STORE / "manifests/registry.ollama.ai/library" / model / version).read_text())
    layer = next(l for l in manifest["layers"] if l["mediaType"].endswith("image.model"))
    return STORE / "blobs" / layer["digest"].replace(":", "-")


@contextlib.contextmanager
def server(tag, *flags):
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    url = f"http://127.0.0.1:{port}"
    with tempfile.NamedTemporaryFile("w+", delete=False, suffix=".log") as log:
        process = subprocess.Popen([SERVER, "-m", str(blob(tag)), "--port", str(port), "--host", "127.0.0.1", "--no-webui", *flags], stdout=log, stderr=subprocess.STDOUT)
        try:
            for _ in range(240):
                if process.poll() is not None:
                    raise RuntimeError(f"llama-server stopped, see {log.name}")
                with contextlib.suppress(OSError):
                    if urllib.request.urlopen(url + "/health", timeout=2).status == 200:
                        break
                time.sleep(0.25)
            yield url, pathlib.Path(log.name)
        finally:
            process.terminate()
            process.wait(timeout=30)


def ask_next():
    """At each place of the same text, how likely was the real next token, and which token was on top?"""
    text = help_text()
    rows = {}
    for name, tag in TAGS.items():
        with server(tag, "-c", "2048", "-np", "1", "--cache-ram", "0") as (url, _):
            ids = post(url + "/tokenize", {"content": text})["tokens"][:PLACES + 1]
            rows[name] = []
            for i in range(1, len(ids)):
                r = post(url + "/completion", {"prompt": ids[:i], "n_predict": 4, "n_probs": TOP, "temperature": 1.0, "top_k": 0,
                                               "top_p": 1.0, "min_p": 0.0, "cache_prompt": True, "seed": 1, "ignore_eos": True})
                top = r["completion_probabilities"][0]["top_logprobs"]
                best = max(top, key=lambda t: t["logprob"])
                rows[name].append((ids[i], next((t["logprob"] for t in top if t["id"] == ids[i]), None), best["id"]))
    logs = {name: [r[1] if r[1] is not None else min(x[1] for x in places if x[1] is not None) for r in places] for name, places in rows.items()}
    perplexity = lambda name, pick: math.exp(-sum(logs[name][i] for i in pick) / len(pick))
    out = {}
    for name, places in rows.items():
        # Places next to each other depend on each other, so whole blocks of 50 are drawn again.
        rng = random.Random(1)
        blocks = [list(range(i, min(i + 50, len(places)))) for i in range(0, len(places), 50)]
        drawn = ([i for _ in blocks for i in rng.choice(blocks)] for _ in range(4000))
        change = sorted(perplexity(name, pick) / perplexity("fp16", pick) - 1 for pick in drawn)
        out[name] = {"places": len(places), "perplexity": short(perplexity(name, range(len(places)))),
                     "same_top_as_fp16": sum(a[2] == b[2] for a, b in zip(places, rows["fp16"])), "change_95": [short(change[100]), short(change[-101])]}
    return out


def qwen(system, user):
    """The chat template of Qwen3 with thinking off, written out."""
    return f"<|im_start|>system\n{system}<|im_end|>\n<|im_start|>user\n{user}<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n"


def together(url, chats, words, rng):
    """Sends the chats at the same moment. Each has its own part of the help pages, and no KV cache from before."""
    results = [None] * chats
    begin = time.perf_counter()

    def one(i):
        prompt = qwen(f"Request {rng.randrange(10**8, 10**9)}.\n{SYSTEM}\n\n" + " ".join(words[300 * i:300 * i + 350]),
                      "Explain every rule on these pages, one after the other, in full sentences.")
        body = {"prompt": prompt, "n_predict": ANSWER, "temperature": 0, "ignore_eos": True, "cache_prompt": False, "stream": True}
        request = urllib.request.Request(url + "/completion", json.dumps(body).encode(), {"content-type": "application/json"})
        first, last = None, {}
        with urllib.request.urlopen(request, timeout=600) as answer:
            for line in answer:
                if line.startswith(b"data: "):
                    first = first or time.perf_counter() - begin
                    last = json.loads(line[6:])
        results[i] = (first, last["timings"]["predicted_per_second"])

    threads = [threading.Thread(target=one, args=(i,)) for i in range(chats)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    return time.perf_counter() - begin, results


def ask_batch():
    """With 4 slots the chats run in one batch. With 1 slot they wait in a queue."""
    words = help_text().split(" ")
    rows = []
    for series in ["s1", "s2", "s3"]:
        rng = random.Random(int(series.encode().hex(), 16) % 10**6 + 2)
        for slots in ([1, 4] if series == "s3" else [4, 1]):
            with server(TAGS["q4_K_M"], "-c", "8192", "-np", str(slots), "-fa", "on", "--cache-ram", "0") as (url, _):
                together(url, 1, words, rng)
                order = [1, 2, 4] * 5
                rng.shuffle(order)
                for chats in order:
                    wall, each = together(url, chats, words, rng)
                    rows.append({"series": series, "slots": slots, "chats": chats, "tokens_per_s": short(chats * ANSWER / wall),
                                 "first_s": [short(f) for f, _ in each], "chat_tokens_per_s": [short(s) for _, s in each]})
    return rows


def ask_kv():
    """The size of the KV cache that llama-server says it allocated, and how much memory the GPU may use."""
    rows, gpu = [], 0
    for cells, kind in [(4096, "f16"), (8192, "f16"), (4096, "q8_0")]:
        with server(TAGS["q4_K_M"], "-c", str(cells), "-np", "1", "-ctk", kind, "-ctv", kind, "-fa", "on", "--cache-ram", "0", "--log-verbosity", "4") as (_, log):
            text = log.read_text()
            mib = float(re.search(r"KV buffer size =\s+([\d.]+) MiB", text).group(1))
            gpu = round(float(re.search(r"recommendedMaxWorkingSetSize\s+=\s+([\d.]+) MB", text).group(1)) * 1e6)
        rows.append({"cells": cells, "kind": kind, "mib": mib})
    return rows, gpu


def main():
    data = load()
    if "--ask" in sys.argv:
        kv_log, gpu = ask_kv()
        data.update(next=ask_next(), batch=ask_batch(), kv_log=kv_log, gpu_limit_bytes=gpu)
        save(data)
    for name, r in data["next"].items():
        print(f"{name}: perplexity {r['perplexity']}, same top token as fp16 at {r['same_top_as_fp16']} of {r['places']} places")
    for series in ["s1", "s2", "s3"]:
        rows = [r for r in data["batch"] if r["series"] == series]
        total = {n: middle([r["tokens_per_s"] for r in rows if r["slots"] == 4 and r["chats"] == n]) for n in [1, 4]}
        each = {n: middle([s for r in rows if r["slots"] == 4 and r["chats"] == n for s in r["chat_tokens_per_s"]]) for n in [1, 4]}
        last = {slots: middle([max(r["first_s"]) for r in rows if r["slots"] == slots and r["chats"] == 4]) for slots in [1, 4]}
        print(f"{series}: 4 chats in a batch write {total[4] / total[1]:.2f} times as much, each {each[4] / each[1]:.2f} times as fast. Last first token: queue {last[1]:.1f} s, batch {last[4]:.1f} s")
    for r in data["kv_log"]:
        print(f"{r['cells']} tokens, {r['kind']}: {r['mib']} MiB")
    print(f"the GPU may use {data['gpu_limit_bytes'] / 1e9:.1f} GB")


main()
