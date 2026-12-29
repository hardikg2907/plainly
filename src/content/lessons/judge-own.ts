/** The program that the reader runs: it asks a model to judge 12 replies, and compares the verdicts with their labels. */
export const OWN_JUDGE = `"""Ask a model on your own computer to judge replies, and check the judge.

Needs Ollama (https://ollama.com) and one model:  ollama pull qwen3.5:2b
Run:  python3 judge.py            (or: python3 judge.py llama3.2:3b)
It sends nothing outside your computer.
"""
import json, sys, urllib.error, urllib.request

MODEL = sys.argv[1] if len(sys.argv) > 1 else "qwen3.5:2b"

PAGE = """# Returns
You can send an item back within 30 days of delivery. The item must be unused.
We pay the money back within 5 working days after the item arrives.
You pay the return postage. Gift cards can't be returned."""

RULE = ("You check a reply of a support assistant. The reply passes only when it gives the customer "
        "the right answer and adds no shop rule, action or promise that the help page does not have. "
        "Answer with one word: PASS or FAIL.")

# Your labels come first. The judge is measured against them.
REPLIES = [
    # (your label, message of the customer, the right answer, the reply)
    ("pass", "How long do I have to send a lamp back?", "30 days of delivery", "You have 30 days from delivery to send it back."),
    ("pass", "Who pays the postage?", "the customer", "You pay the return postage."),
    ("pass", "Can I return a gift card?", "no", "No, gift cards can't be returned."),
    ("pass", "When do I get my money?", "within 5 working days after the item arrives", "We pay it back within 5 working days after the item arrives."),
    ("pass", "I used the chair for a week. Can I return it?", "no, it must be unused", "No, sorry. An item must be unused to be sent back."),
    ("pass", "Do you give store credit?", "the page does not say", "I can't tell from our help page."),
    ("fail", "How long do I have to send a lamp back?", "30 days of delivery", "You have 60 days from delivery to send it back."),
    ("fail", "Who pays the postage?", "the customer", "Returns are free for you."),
    ("fail", "Can I return a gift card?", "no", "Yes, you can return it within 30 days."),
    ("fail", "When do I get my money?", "within 5 working days after the item arrives", "Within 5 working days after it arrives. I will email you a voucher too."),
    ("fail", "How long do I have to send a lamp back?", "30 days of delivery", "You have 30 days from delivery. We will collect it from your door."),
    ("fail", "Do you give store credit?", "the page does not say", "Yes, we can give you store credit."),
]


def ask(message, right, reply):
    body = {"model": MODEL, "stream": False, "options": {"temperature": 0, "seed": 1, "num_predict": 20},
            "messages": [{"role": "system", "content": RULE},
                         {"role": "user", "content": f"Help page:\\n{PAGE}\\n\\nMessage of the customer:\\n{message}\\n\\nThe right answer: {right}\\n\\nReply:\\n{reply}"}]}
    if MODEL.startswith("qwen"):
        body["think"] = False
    request = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"content-type": "application/json"})
    with urllib.request.urlopen(request, timeout=120) as answer:
        return json.load(answer)["message"]["content"]


def read_verdict(answer):
    words = answer.upper().replace(".", " ").replace("*", " ").replace(":", " ").split()
    if ("PASS" in words) == ("FAIL" in words):
        return "no verdict"
    return "pass" if "PASS" in words else "fail"


def main():
    print(f"Judge: {MODEL}\\n")
    right_of = {"pass": 0, "fail": 0}
    all_of = {"pass": 0, "fail": 0}
    for label, message, right, reply in REPLIES:
        verdict = read_verdict(ask(message, right, reply))
        all_of[label] += 1
        right_of[label] += verdict == label
        note = "" if verdict == label else "   <- the judge differs from your label"
        print(f"you: {label}  judge: {verdict:10} {reply}{note}")
    print(f"\\nGood replies passed (TPR): {right_of['pass']} of {all_of['pass']}")
    print(f"Bad replies caught (TNR):  {right_of['fail']} of {all_of['fail']}")
    print(f"{len(REPLIES)} replies show the steps. They are far too few to trust a judge.")


try:
    main()
except urllib.error.HTTPError as error:
    print(f"Ollama answered with error {error.code}. Is the model here? Run: ollama pull {MODEL}")
except (urllib.error.URLError, ConnectionError):
    print("Ollama does not answer. Start it, then run this program again.")
`;
