/** A whole program for the reader's own computer. It needs only Python and Ollama. */
export const OWN_TIMING = `# Sends one long prompt three times, and shows what the start of each answer costs.
import json
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

MODEL = "qwen3:1.7b"
RULES = " ".join(f"Rule {n}: answer question {n} in one short sentence." for n in range(1, 201))

def ask(clock, question):
    messages = [{"role": "system", "content": f"Time: {clock}. {RULES}"}, {"role": "user", "content": question}]
    body = {"model": MODEL, "messages": messages, "think": False, "options": {"num_predict": 20, "temperature": 0}}
    request = Request("http://localhost:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
    start, first, last = time.perf_counter(), None, {}
    try:
        with urlopen(request) as answer:
            # Ollama sends one line of JSON for each piece of the answer.
            for line in answer:
                last = json.loads(line)
                if first is None and last.get("message", {}).get("content"):
                    first = time.perf_counter() - start
    except HTTPError:
        raise SystemExit("Ollama does not have the model. Run: ollama pull " + MODEL)
    except URLError:
        raise SystemExit("Ollama does not answer. Is it running?")
    if first is None:
        raise SystemExit("No answer came.")
    cached = last.get("prompt_eval_cached_count", "not reported by this version of Ollama")
    load = last.get("load_duration", 0) / 1e9
    print(f"first token after {first:.2f} s (loading the model: {load:.2f} s)")
    print(f"  prompt tokens: {last.get('prompt_eval_count')}, from the KV cache: {cached}")

print("A new prompt")
ask("10:41", "How long does a refund take?")
print("The same prompt again")
ask("10:41", "How long does a refund take?")
print("Another time in the first line")
ask("10:42", "How long does a refund take?")
`;
