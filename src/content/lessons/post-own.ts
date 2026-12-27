/** A whole program for the reader's own computer. */
export const OWN_TEMPLATE = String.raw`# Sends one question to a model in Ollama two ways: as bare text, and inside its chat template.
import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

MODEL = "qwen3.5:2b"
QUESTION = "How do I boil an egg?"
# The template of this model. The empty think block at the end switches its thinking off.
TEMPLATE = "<|im_start|>user\n{question}<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n"

def complete(text):
    # "raw" tells Ollama to add no template of its own.
    body = {"model": MODEL, "prompt": text, "raw": True, "stream": False,
            "options": {"temperature": 0, "seed": 1, "num_predict": 100}}
    request = Request("http://localhost:11434/api/generate", json.dumps(body).encode(), {"Content-Type": "application/json"})
    try:
        with urlopen(request) as answer:
            return json.load(answer)["response"]
    except HTTPError:
        raise SystemExit("Ollama does not have the model. Run: ollama pull " + MODEL)
    except URLError:
        raise SystemExit("Ollama does not answer. Is it running?")

for name, text in [("The question alone", QUESTION), ("Inside the template", TEMPLATE.format(question=QUESTION))]:
    print("--- " + name + " ---")
    print(complete(text))
`;
