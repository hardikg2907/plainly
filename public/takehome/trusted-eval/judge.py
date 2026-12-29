"""Asks a judge for a verdict on each reply of one part, and saves the raw answers.

    python3 judge.py first                          your prompt.txt, on a model in Ollama
    python3 judge.py first --model llama3.2:3b      another model (without this: qwen3.5:2b)
    python3 judge.py first --right-answer           also sends the right answers that you wrote
    python3 judge.py first --recorded qwen3.5:2b ref    our recorded verdicts, no Ollama needed

Write second in place of first only when your prompt is final. The second part is opened once.
"""
import datetime
import http.client
import json
import os
import textwrap
import urllib.error
import urllib.request

from common import (ENOUGH_OF_EACH, HERE, Problem, keep_limits, page, read_json, read_labels, read_limits, read_opened,
                    read_split, read_text, replies, run, second_part_ready, short_hash, tally, verdict, write_json)


def options(args):
    part, model, recorded, right = None, "qwen3.5:2b", None, False
    rest = list(args)
    while rest:
        word = rest.pop(0)
        if word in ("first", "second") and part is None:
            part = word
        elif word == "--model" and rest:
            model = rest.pop(0)
        elif word == "--right-answer":
            right = True
        elif word == "--recorded" and len(rest) >= 2:
            recorded = (rest.pop(0), rest.pop(0))
        else:
            raise Problem(__doc__)
    if part is None:
        raise Problem(__doc__)
    return part, model, recorded, right


def recorded_judge(model, prompt_name):
    stored = read_json(HERE / "recorded.json")
    answers = stored["answers"].get(model, {}).get(prompt_name)
    if answers is None:
        choices = "\n".join(f"  --recorded {m} {p}" for m, found in stored["answers"].items() for p in found)
        raise Problem("We recorded these judges:\n" + choices)
    print(f"The prompt of this judge:\n\n{textwrap.fill(stored['prompts'][prompt_name], 90)}\n")
    return {"judge": f"recorded {model} {prompt_name}", "prompt": "", "right_answer": False}, answers


def own_judge(model, right):
    path = HERE / "prompt.txt"
    if not path.exists() or not read_text(path).strip():
        raise Problem("There is no prompt yet. Write the instruction for your judge into a file prompt.txt, next to this program.")
    name = f"prompt.txt on {model}" + (" with --right-answer" if right else "")
    return {"judge": name, "prompt": short_hash(read_text(path).strip()), "right_answer": right}


def message_for(reply, label, right):
    order = f"\n\nOrder:\n{reply['order']}" if reply["order"] else ""
    answer = f"\n\nThe right answer: {label['right_answer']}" if right else ""
    return f"Help page:\n{page(reply['page'])}{order}\n\nMessage of the customer:\n{reply['message']}{answer}\n\nReply:\n{reply['reply']}"


def ask_ollama(model, system, message):
    port = os.environ.get("OLLAMA_PORT", "11434")
    body = {"model": model, "stream": False,
            "options": {"temperature": 0, "seed": 1, "num_ctx": 4096, "num_predict": 150, "presence_penalty": 0, "repeat_penalty": 1},
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": message}]}
    if model.startswith("qwen"):
        body["think"] = False
    # Only this computer, also when a proxy is set.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        request = urllib.request.Request(f"http://127.0.0.1:{int(port)}/api/chat", json.dumps(body).encode(), {"content-type": "application/json"})
        with opener.open(request, timeout=300) as answer:
            return str(json.load(answer)["message"]["content"])
    except urllib.error.HTTPError as error:
        raise Problem(f"Ollama answered with error {error.code}. Is the model here? Run: ollama pull {model}") from None
    except TimeoutError:
        raise Problem("Ollama did not answer in 5 minutes. A smaller model, or --recorded, is faster.") from None
    except (urllib.error.URLError, ConnectionError):
        raise Problem("Ollama does not answer. Start it, then run this again. Or use --recorded.") from None
    except (ValueError, KeyError, TypeError, http.client.HTTPException):
        raise Problem("Ollama sent an answer that this program can't read.") from None


def open_second(judge, labels, ids):
    """The first run on the second part: what to write down, so that none of it moves after."""
    limits = read_limits()
    time = datetime.datetime.now().astimezone().isoformat(timespec="seconds")
    kept = {i: {name: labels[i][name] for name in ("label", "failure", "right_answer")} for i in ids}
    return {"time": time, **judge, "limits": limits, "labels": kept}


def same_as_opened(opened, judge):
    keep_limits(opened)
    if any(opened.get(name) != value for name, value in judge.items()):
        raise Problem(f"You opened the second part on {opened.get('time')} with another judge: {opened.get('judge')}.\n"
                      "A changed judge would be measured on replies that helped to change it. Put the old one back.")


def show_first(ids, labels, answers):
    """Where the judge differs on the first part, with what it wrote. This is what you change the prompt from."""
    different = [i for i in ids if verdict(answers[i]["text"]) != labels[i]["label"]]
    print(f"On the first part, the judge differs from your label on {len(different)} of {len(ids)} replies:")
    for key in different:
        text = " ".join(answers[key]["text"].split())
        print(f"  {key}  you: {labels[key]['label']}, judge: {verdict(answers[key]['text'])}")
        if len(text.split()) > 2:
            print(textwrap.fill(text, 90, initial_indent="      ", subsequent_indent="      "))
    for label, verb in (("pass", "passes"), ("fail", "fails")):
        of = [i for i in ids if labels[i]["label"] == label]
        right = sum(verdict(answers[i]["text"]) == label for i in of)
        print(f"Your {verb}: {right} of {len(of)} judged the same.")


def main(args):
    part, model, recorded, right = options(args)
    labels, parts = read_labels(), read_split()
    if not second_part_ready(labels, parts["second"]):
        passed, failed = tally(labels, parts["second"])
        raise Problem(f"Label first. The second part, which measures your judge, has {passed} passes and {failed} fails, "
                      f"and needs {ENOUGH_OF_EACH} of each. A judge that you hear now would shape the labels that come after.")
    opened = read_opened() if part == "second" else None
    if opened:
        # A second run of the second part sees the labels of the first one.
        labels = opened["labels"]
    ids = [i for i in parts[part] if i in labels]
    if recorded:
        judge, stored = recorded_judge(*recorded)
    else:
        judge = own_judge(model, right)
        missing = [i for i in ids if not labels[i].get("right_answer")] if right else []
        if missing:
            raise Problem(f"--right-answer needs one for each reply of this part. Missing: {len(missing)}. Run: python3 label.py --right-answers")
    opening = None
    if opened:
        same_as_opened(opened, judge)
    elif part == "second":
        opening = open_second(judge, labels, ids)
    path = HERE / f"answers-{part}.json"
    kept = read_json(path).get("answers", {}) if path.exists() else {}
    found, answers = replies(), {}
    system = "" if recorded else read_text(HERE / "prompt.txt").strip()
    for number, key in enumerate(ids, 1):
        if recorded:
            answers[key] = {"text": stored[key]}
        else:
            message = message_for(found[key], labels[key], right)
            asked = short_hash(f"{model}\n{system}\n{message}")
            old = kept.get(key)
            if isinstance(old, dict) and old.get("asked") == asked:
                answers[key] = old
            else:
                print(f"{number} of {len(ids)}: {key}", flush=True)
                answers[key] = {"asked": asked, "text": ask_ollama(model, system, message)}
        # Only now, with a verdict there: a wrong model name or a closed Ollama opens nothing.
        if opening:
            write_json(HERE / "opened.json", opening)
            opening = None
        # Saved after each answer, so that a stopped run goes on. The answers not asked again yet stay too.
        write_json(path, {**judge, "answers": {**kept, **answers} if not recorded else answers})
    print(f"\nSaved {len(ids)} answers of {judge['judge']} in {path.name}.")
    if part == "second":
        print("Now run: python3 check.py")
    else:
        show_first(ids, labels, answers)


if __name__ == "__main__":
    run(main)
