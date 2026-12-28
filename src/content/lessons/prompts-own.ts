/** The program that the reader runs: it scores a prompt on messages with labels. */
export const OWN_SCORE = `# Scores a prompt on messages with labels, with a small model in Ollama.
# It reads the instructions from template.txt, and "team | message" lines from messages.txt.
# Use: python3 score.py
import json
import re
from urllib.error import URLError
from urllib.request import Request, urlopen

MODEL = "qwen3.5:2b"
TEAMS = ["delivery", "returns", "repairs", "payments", "safety", "other"]


def read_team(answer):
    words = re.findall("[a-z]+", answer.lower())
    found = [team for team in TEAMS if team in words]
    return found[0] if len(found) == 1 else None


def ask(template, message):
    while "</message>" in message:
        message = message.replace("</message>", "")
    body = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": template},
            {"role": "user", "content": f"<message>\\n{message}\\n</message>"},
        ],
        "stream": False,
        "think": False,
        # The settings of this model punish words that stand in the prompt, such as a team name.
        "options": {"temperature": 0, "seed": 1, "num_ctx": 4096, "num_predict": 600, "presence_penalty": 0, "repeat_penalty": 1},
    }
    request = Request("http://localhost:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urlopen(request, timeout=300) as reply:
        return json.load(reply)["message"]["content"]


with open("template.txt", encoding="utf-8") as file:
    template = file.read().strip()
with open("messages.txt", encoding="utf-8") as file:
    lines = [line.strip() for line in file if line.strip()]

right = 0
for line in lines:
    label, _, message = line.partition("|")
    label, message = label.strip(), message.strip()
    try:
        answer = ask(template, message)
    except URLError:
        raise SystemExit("No answer from Ollama. Start it, and get the model first.")
    if read_team(answer) == label:
        right += 1
    else:
        print(f"wrong: {message}\\n  label {label}, answer {answer!r}")
print(f"{right} of {len(lines)} right")
`;
