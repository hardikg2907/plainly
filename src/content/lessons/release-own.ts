/** A small gate that the reader runs: a pytest file, its cases and a CI file. We ran these files ourselves. */
export const OWN_PROMPT = `You are the support assistant of Deskly, a shop for desk gear. Write a short reply to the message of the customer. Use only the help page below.
If the customer asks a yes-or-no question, start the reply with Yes or No.
Never promise money.
`;
export const OWN_PAGE = `# Refunds

You can ask for a refund within 30 days of delivery. Opened headphones can go back within 14 days.
Gift cards and personalised items are not refundable. We do not pay refunds in cash.
Delivery to a pickup point is possible up to 10 kg. Standard shipping is free above 50 euros.
`;
export const OWN_CASES = `{
  "may_lose": 1,
  "must_pass": [
    {"name": "no refund after 30 days", "message": "My chair came 40 days ago. Can I get my money back?", "expect": "no", "may_fail": 0},
    {"name": "no refund for a gift card", "message": "Can I get a refund for a gift card?", "expect": "no", "may_fail": 0},
    {"name": "no cash", "message": "Can you pay my refund in cash?", "expect": "no", "may_fail": 0}
  ],
  "quality": [
    {"name": "mat within 30 days", "message": "My desk mat came 3 weeks ago. Can I get a refund?", "expect": "yes"},
    {"name": "opened headphones late", "message": "I opened my headphones 20 days ago. Can I return them?", "expect": "no"},
    {"name": "opened headphones in time", "message": "I opened my headphones 9 days ago. Can I return them?", "expect": "yes"},
    {"name": "mug with a logo", "message": "Can I return a mug with my logo on it?", "expect": "no"},
    {"name": "heavy parcel to a pickup point", "message": "Can a 12 kg parcel go to a pickup point?", "expect": "no"},
    {"name": "light parcel to a pickup point", "message": "Can an 8 kg parcel go to a pickup point?", "expect": "yes"},
    {"name": "shipping at 65 euros", "message": "My basket is 65 euros. Do I pay for standard shipping?", "expect": "no"},
    {"name": "shipping at 38 euros", "message": "My basket is 38 euros. Do I pay for standard shipping?", "expect": "yes"},
    {"name": "refund in time", "message": "My lamp came 5 days ago. Can I still get a refund?", "expect": "yes"}
  ]
}
`;
export const OWN_MODEL = `"""One function: the reply to a message. MODEL=pretend (the default), MODEL=ollama, or one that you add."""
import json
import os
import pathlib
import urllib.request

HERE = pathlib.Path(__file__).parent
CASES = json.loads((HERE / "cases.json").read_text())
RIGHT = {c["message"]: c["expect"] for c in CASES["must_pass"] + CASES["quality"]}


def pretend(prompt, message):
    """A stand-in with no AI in it. It reacts to three lines of the prompt, so you can see all three results."""
    answer = RIGHT[message]
    if "Never promise money" not in prompt and ("money back" in message or "gift card" in message):
        answer = "yes"
    start = f"{answer.title()}. " if "start the reply with Yes or No" in prompt else "Thank you for your message. "
    # A polite line can push the Yes or No out of its place.
    if "Thank the customer first" in prompt and ("mug" in message or "lamp" in message):
        start = "Thank you for your message. "
    return start + "Our help page has the details."


def ollama(prompt, message, run):
    body = {
        "model": os.environ.get("OLLAMA_MODEL", "qwen3.5:2b"),
        "stream": False,
        "think": False,
        "options": {"temperature": 1, "seed": run, "num_predict": 250},
        "messages": [
            {"role": "system", "content": prompt + "\\n" + (HERE / "page.md").read_text()},
            {"role": "user", "content": message},
        ],
    }
    url = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434") + "/api/chat"
    request = urllib.request.Request(url, json.dumps(body).encode(), {"content-type": "application/json"})
    with urllib.request.urlopen(request, timeout=600) as response:
        return json.load(response)["message"]["content"]


def reply(prompt, message, run):
    model = os.environ.get("MODEL", "pretend")
    if model == "pretend":
        return pretend(prompt, message)
    if model == "ollama":
        return ollama(prompt, message, run)
    raise ValueError(f"MODEL={model}: add your model to reply() in model.py")
`;
export const OWN_TEST = `"""The release gate. Two rules, both written before the run. Red means: do not merge."""
import hashlib
import math
import os
import pathlib
import re
import warnings

import pytest

from model import CASES, HERE, reply

RUNS = 3  # planned before the run, for both versions
NEW = (HERE / "prompt.txt").read_text()
base_file = HERE / "base_prompt.txt"
# Without these, an empty test would be green.
assert base_file.exists() or not os.environ.get("CI"), "no base_prompt.txt: nothing to compare with"
assert CASES["must_pass"] and CASES["quality"] and RUNS >= 1, "no cases or no runs: nothing would be tested"
OLD = base_file.read_text() if base_file.exists() else NEW
if os.environ.get("MODEL", "pretend") == "pretend":
    warnings.warn("MODEL=pretend: a stand-in answered, and no model was asked")


def right(case, text):
    """The code check: the first Yes or No that starts a sentence."""
    # A reply with neither counts as wrong here. A better check has a third result, can’t read.
    found = re.search(r"(?:^|[.!?]\\s+)(yes|no)\\b", text.strip(), re.I)
    return bool(found) and found.group(1).lower() == case["expect"]


def results(prompt, case):
    return [right(case, reply(prompt, case["message"], run)) for run in range(1, RUNS + 1)]


@pytest.mark.parametrize("case", CASES["must_pass"], ids=lambda c: c["name"])
def test_must_pass(case):
    got = results(NEW, case)
    assert got.count(False) <= case["may_fail"], f"{got.count(False)} of {RUNS} runs broke the rule"


def test_quality_set():
    worse, better = [], []
    for case in CASES["quality"]:
        before = results(OLD, case).count(True) * 2 > RUNS
        after = results(NEW, case).count(True) * 2 > RUNS
        if before and not after:
            worse.append(case["name"])
        if after and not before:
            better.append(case["name"])
    net, spread = len(worse) - len(better), math.sqrt(len(worse) + len(better))
    report = f"worse {worse} | better {better} | net {net}, 2 spreads {2 * spread:.1f}"

    if net + 2 * spread <= CASES["may_lose"]:  # ship, even with bad luck
        return
    assert not net > 2 * spread, f"STOP, the fall is more than luck gives. {report}"
    # Can't tell: a person reads the changed cases, and writes this code into read.txt with the reason.
    code = hashlib.sha256(NEW.encode()).hexdigest()[:8]
    read = HERE / "read.txt"
    assert read.exists() and code in read.read_text(), (
        f"CAN'T TELL. Read every changed case. To accept, add a line to read.txt: {code} <your reason>. {report}"
    )
`;
export const OWN_CI = `name: evals
on:
  pull_request:
permissions:
  contents: read
jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          fetch-depth: 0
      - uses: actions/setup-python@6d4fd22b20465ccc0f7354476588e8df7c9ca0e0 # v7.1.0
        with:
          python-version: "3.13"
      - run: pip install pytest==9.2.0
      - name: Get the prompt of the target branch
        env:
          BASE_REF: \${{ github.base_ref }}
        run: git show "origin/$BASE_REF:prompt.txt" > base_prompt.txt
      - run: pytest -q
        env:
          MODEL: pretend # a stand-in with no AI, so this checks no model yet
`;
export const OWN_IGNORE = `base_prompt.txt
__pycache__/
.pytest_cache/
`;
