/** A whole program for the reader's own computer. Run it in the folder of public/takehome/help-centre-pack.zip. */
export const OWN_ASSISTANT = String.raw`# Answers questions from 40 help pages: search, prompt, model, and the check of the quote.
import json
import re
from math import sqrt
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

INSTRUCTIONS = """You are the support assistant of Deskly, a shop for desk gear. Use only the pages below.
Write two lines. Line 1 starts with "Quote:" and copies the sentence from the pages that has the answer, word for word.
Line 2 starts with "Answer:" and gives your short answer.
If the pages do not answer the question, do not write these two lines. Write only: I don't know."""

# Sends one request to Ollama, which runs both models.
def ask_ollama(route, body):
    request = Request("http://localhost:11434/api/" + route, json.dumps(body).encode(), {"Content-Type": "application/json"})
    try:
        with urlopen(request) as answer:
            return json.load(answer)
    except HTTPError:
        raise SystemExit("Ollama does not have the model. Run: ollama pull " + body["model"])
    except URLError:
        raise SystemExit("Ollama does not answer. Is it running?")

# Step 1, the search: the embedding of each text, and how alike two of them are.
def embed(texts):
    return ask_ollama("embed", {"model": "embeddinggemma", "input": texts})["embeddings"]

def dot(a, b):
    return sum(x * y for x, y in zip(a, b))

def cosine(a, b):
    return dot(a, b) / (sqrt(dot(a, a)) * sqrt(dot(b, b)))

def search(query, k=3):
    query_vector = embed(["task: search result | query: " + query])[0]
    return sorted(pages, key=lambda title: cosine(query_vector, vectors[title]), reverse=True)[:k]

# Step 2, the system prompt: the instructions, and then the pages.
def build_prompt(titles):
    return INSTRUCTIONS + "\n\n" + "\n\n".join("# " + title + "\n" + pages[title] for title in titles)

# Step 3, the model. Temperature 0 takes the likeliest token each time.
def ask_model(prompt, question):
    messages = [{"role": "system", "content": prompt}, {"role": "user", "content": question}]
    body = {"model": "qwen3.5:2b", "messages": messages, "stream": False, "think": False, "options": {"temperature": 0}}
    return ask_ollama("chat", body)["message"]["content"].strip()

# Step 4, the check from the lesson.
def tidy(text):
    for curly, straight in (("’", "'"), ("‘", "'"), ("“", '"'), ("”", '"')):
        text = text.replace(curly, straight)
    return " ".join(text.lower().split())

def sentences(text):
    parts = re.split(r"(?<=[.!?])\s+|\n+", text)
    return [tidy(part).rstrip(".!?") for part in parts if part.strip()]

def find_quote(quote, page):
    wanted, have = sentences(tidy(quote).strip("\"' ")), sentences(page)
    count = len(wanted)
    return count > 0 and any(have[i:i + count] == wanted for i in range(len(have)))

# Reads the pages. The first line of each file is its title.
pages = {}
for file in sorted(Path("help-centre").glob("*.md")):
    title, text = file.read_text(encoding="utf-8").split("\n", 1)
    pages[title.strip("# \r")] = text.replace("## ", "").strip()

if not pages:
    raise SystemExit("There are no pages here. Put assistant.py next to the folder help-centre.")

vectors = dict(zip(pages, embed(["title: " + title + " | text: " + text for title, text in pages.items()])))

while True:
    question = input("\nYour question (press Enter alone to stop): ").strip()
    if question == "":
        break
    titles = search(question)
    print("Found:  " + ", ".join(titles))
    reply = ask_model(build_prompt(titles), question)
    parts = re.search(r"Quote:(.*?)Answer:(.*)", reply, re.S | re.I)
    if not parts:
        if tidy(reply).strip(' ."!') == "i don't know":
            print("Answer: " + reply)
        else:
            print("Check:  STOP. The reply has no quote")
        continue
    quote, answer = parts[1].strip(), parts[2].strip()
    source = next((title for title in titles if find_quote(quote, pages[title])), None)
    print("Quote:  " + quote)
    print("Answer: " + answer)
    print("Check:  the quote stands on the page " + source if source else "Check:  STOP. This quote is on none of the pages")
`;
