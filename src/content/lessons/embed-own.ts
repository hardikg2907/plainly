/** A whole program for the reader's own computer. Run it in the folder of public/takehome/help-centre-pack.zip. */
export const OWN_SEARCH = `# Searches 40 help pages by meaning, with the embedding model of the lesson.
import json
from math import sqrt
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

# Asks Ollama for the numbers of each text.
def numbers_of(texts):
    body = json.dumps({"model": "embeddinggemma", "input": texts}).encode()
    request = Request("http://localhost:11434/api/embed", body, {"Content-Type": "application/json"})
    try:
        with urlopen(request) as answer:
            return json.load(answer)["embeddings"]
    except URLError:
        raise SystemExit("Ollama does not answer. Is it running, and did you run: ollama pull embeddinggemma")

# These three are the functions from the lesson.
def dot(a, b):
    total = 0
    for x, y in zip(a, b):
        total = total + x * y
    return total

def length(a):
    return sqrt(dot(a, a))

def cosine(a, b):
    return dot(a, b) / (length(a) * length(b))

# Reads the pages. The first line of each file is its title.
pages = {}
for file in sorted(Path("help-centre").glob("*.md")):
    title, text = file.read_text(encoding="utf-8").split("\\n", 1)
    pages[title.strip("# \\r")] = text.replace("## ", "").strip()

if not pages:
    raise SystemExit("There are no pages here. Put search.py next to the folder help-centre.")

# Each page gets its numbers once, before the first question.
texts = [f"title: {title} | text: {text}" for title, text in pages.items()]
vectors = dict(zip(pages, numbers_of(texts)))

while True:
    question = input("\\nYour question (press Enter alone to stop): ")
    if question == "":
        break
    q = numbers_of([f"task: search result | query: {question}"])[0]
    found = [(cosine(q, numbers), name) for name, numbers in vectors.items()]
    found.sort(reverse=True)
    for score, name in found[:5]:
        print(f"{score:.2f}  {name}")
`;
