/** A whole program for the reader's own computer. It needs only Python and Ollama. */
export const OWN_CALL = `# Sends one question to a model in Ollama, in the form of the Anthropic Messages API.
# Use: python3 call.py       limits the answer to 40 tokens
#      python3 call.py 500   gives it room
import json
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

MODEL = "qwen3.5:2b"
SYSTEM = """You are the support assistant of Deskly, a small shop. Answer the customer from the help page below.

# Lost deliveries
## When an order does not arrive
Wait two working days after the expected date, because couriers often scan late. Then tell us from the Orders page. We open a search with the courier, and it takes up to five working days.

## What you get
If the courier cannot find it, you choose between a free replacement and your money back."""
QUESTION = "My desk has not arrived. What should I do?"
limit = int(sys.argv[1]) if len(sys.argv) > 1 else 40

body = {
    "model": MODEL,
    "max_tokens": limit,
    "system": SYSTEM,
    "messages": [{"role": "user", "content": QUESTION}],
    # Some newer models refuse "temperature" and "disabled".
    "temperature": 0,
    "thinking": {"type": "disabled"},
    "stream": False,
}
request = Request("http://localhost:11434/v1/messages", json.dumps(body).encode(), {"Content-Type": "application/json"})
try:
    with urlopen(request) as answer:
        reply = json.load(answer)
except HTTPError as error:
    raise SystemExit("Ollama refused the call: " + error.read().decode() + " Update Ollama, or run: ollama pull " + MODEL)
except URLError:
    raise SystemExit("Ollama does not answer. Is it running?")

for part in reply["content"]:
    print("--- a part of the type " + part["type"] + " ---")
    print(part.get("text") or part.get("thinking"))
print()
print("stop reason:", reply["stop_reason"])
usage = reply["usage"]
# This API form counts cached tokens apart.
cached = usage.get("cache_read_input_tokens", 0)
print("input tokens:", usage["input_tokens"] + cached)
print("output tokens:", usage["output_tokens"])
`;
