# What happens to one piece when more sections go into it, and when a text is longer than the model reads.
# Needs Ollama with embeddinggemma. Run: python3 scripts/measure_chunk.py
import datetime, json, math, pathlib, random, urllib.error, urllib.request

MODEL = "embeddinggemma"
ROOT = pathlib.Path(__file__).resolve().parent.parent
OTHERS = [0, 1, 3, 7, 15]
LONG_WORDS = [300, 1000, 1400, 2000, 3000]
FACT = "Opened earbuds can be returned within 14 days."
QUESTION = "How many days do I have to return opened earbuds?"


def embed(texts, **more):
    body = json.dumps({"model": MODEL, "input": texts, **more}).encode()
    request = urllib.request.Request("http://127.0.0.1:11434/api/embed", body, {"content-type": "application/json"})
    with urllib.request.urlopen(request, timeout=600) as answer:
        return json.load(answer)


def refusal(text):
    """The message that comes back when the program may not cut the end of a text."""
    try:
        embed([text], truncate=False)
    except urllib.error.HTTPError as error:
        return f"{error.code} {error.read().decode()}"
    return "no error"


def cos(a, b):
    return sum(x * y for x, y in zip(a, b)) / math.sqrt(sum(x * x for x in a) * sum(y * y for y in b))


def query(q):
    return f"task: search result | query: {q}"


def body(piece):
    return (piece["head"] + ". " if piece.get("head") else "") + piece["text"]


def measure():
    search = json.loads((ROOT / "src/data/search.json").read_text())
    pieces = search["sets"]["section"]["chunks"]
    title = {p["id"]: p["title"] for p in search["pages"]}
    plain = [i for i, q in enumerate(search["questions"]) if q["kind"] == "plain"]
    normal = [j for j, p in enumerate(pieces) if not p["page"].startswith("errors-")]
    questions = embed([query(search["questions"][i]["question"]) for i in plain])["embeddings"]
    saved = embed([f"title: {title[p['page']]} | text: {body(p)}" for p in pieces])["embeddings"]

    # For each question: the right section first, then other sections picked at random from the normal pages.
    mixed = []
    for vector, i in zip(questions, plain):
        q = search["questions"][i]
        right = next(j for j, p in enumerate(pieces) if p["page"] == q["page"] and any(m in p["text"] for m in q["must"]))
        others = random.Random(i).sample([j for j in normal if j != right], max(OTHERS))
        rest = [cos(vector, s) for j, s in enumerate(saved) if j != right]
        row = {}
        for k in OTHERS:
            made = embed(["title: Deskly help | text: " + "\n\n".join(body(pieces[j]) for j in [right, *others[:k]])])
            score = cos(vector, made["embeddings"][0])
            row[str(k)] = {"cos": score, "rank": 1 + sum(x > score for x in rest), "tokens": made["prompt_eval_count"]}
        mixed.append(row)

    # One fact at the end of a long text made from the help pages. The same text without it shows if it was read.
    words = " ".join(body(pieces[j]) for j in normal).split()
    asked = embed([query(QUESTION)])["embeddings"][0]
    long = []
    for n in LONG_WORDS:
        filler = " ".join((words * (n // len(words) + 1))[:n])
        with_it, without = embed([filler + " " + FACT]), embed([filler])
        a, b = with_it["embeddings"][0], without["embeddings"][0]
        long.append({"filler_words": n, "tokens": with_it["prompt_eval_count"], "same_with_and_without_end": round(cos(a, b), 6), "q_end": round(cos(asked, a), 3), "q_without": round(cos(asked, b), 3), "no_truncate": refusal(filler + " " + FACT)})
    return mixed, long


def summary(mixed, long):
    n = len(mixed)
    sections = [{"sections": k + 1, "cos": round(sum(r[str(k)]["cos"] for r in mixed) / n, 4), "top3": sum(r[str(k)]["rank"] <= 3 for r in mixed), "tokens": round(sum(r[str(k)]["tokens"] for r in mixed) / n)} for k in OTHERS]
    keep = ["filler_words", "tokens", "same_with_and_without_end", "q_end", "q_without"]
    error = json.loads(long[-1]["no_truncate"].split(" ", 1)[1])["error"]
    return {"model": MODEL, "questions": n, "error": error, "question": QUESTION, "fact": FACT, "sections": sections, "long": [{key: row[key] for key in keep} for row in long]}


def write(mixed, long, day):
    (ROOT / "src/data/chunk-deep.json").write_text(json.dumps({"day": day, **summary(mixed, long)}, indent=1) + "\n")


if __name__ == "__main__":
    write(*measure(), datetime.date.today().isoformat())
