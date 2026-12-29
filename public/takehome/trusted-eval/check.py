"""Checks your eval. It calculates everything again from your labels and the raw answers of the judge.

    python3 check.py              what is done, and what is missing
    python3 check.py range 31 38  the 95% range of 31 out of 38
    python3 check.py --compare    your labels next to our grades. Only when your labels are done.
"""
import csv
import io
import textwrap

from common import (COLUMNS, DECISIONS, ENOUGH_LABELS, ENOUGH_OF_EACH, HERE, Problem, check_rules, counts, may_decide,
                    percent, range_of, read_json, read_labels, read_limits, read_split, read_text, replies, run,
                    short_hash, tally, write_text)

DIFFERENCES = HERE / "differences.csv"


class Missing(Exception):
    pass


def step(problems, check):
    """Runs one check, prints its line, and gives back what the later checks need."""
    try:
        line, value = check()
    except (Missing, Problem) as problem:
        print(f"✗ {problem}")
        problems.append(str(problem))
        return None
    print(f"✓ {line}")
    return value


def rules():
    return f"rules.md is filled. Criteria: {check_rules()}.", True


def labelled():
    labels = read_labels()
    if len(labels) < ENOUGH_LABELS:
        raise Missing(f"You have {len(labels)} labels, and {ENOUGH_LABELS} is the least. Run: python3 label.py")
    return f"{len(labels)} replies labelled.", labels


def named(labels):
    without = [key for key, row in sorted(labels.items()) if row["label"] == "fail" and not row["failure"]]
    if without:
        raise Missing(f"{len(without)} of your fails have no failure mode, such as {without[0]}. Run: python3 label.py {without[0]}")
    return "Each fail has the name of its failure mode.", True


def two_parts():
    parts = read_split()
    found = replies()
    if {found[i]["group"] for i in parts["first"]} & {found[i]["group"] for i in parts["second"]}:
        raise Missing("A message is in both parts. Run: python3 split.py")
    return "No message is in both parts.", parts


def enough(labels, ids):
    passed, failed = tally(labels, ids)
    line = f"The second part has {passed} passes and {failed} fails."
    if min(passed, failed) >= ENOUGH_OF_EACH:
        return line, True
    if len(labels) == len(replies()):
        return f"{line} That is under {ENOUGH_OF_EACH} of one, and no reply is left to label. Say it in your report.", True
    raise Missing(f"{line} It needs {ENOUGH_OF_EACH} of each. Label more replies.")


def opened_second():
    path = HERE / "opened.json"
    if not path.exists():
        raise Missing("Your judge has not seen the second part yet. When its prompt is final, run: python3 judge.py second")
    opened = read_json(path)
    if not isinstance(opened.get("limits"), dict) or not isinstance(opened.get("labels"), dict) or "judge" not in opened:
        raise Missing("opened.json is not as judge.py wrote it.")
    limits, then = read_limits(), opened["limits"]
    if limits != then:
        raise Missing(f"limits.json changed. When you opened the second part, it held tpr {then.get('tpr')} and tnr {then.get('tnr')}. "
                      "A limit that moves after a result can always be met. Put the old numbers back.")
    return f"Your limits stood before the first run on the second part, on {opened.get('time')}: TPR {limits['tpr']}%, TNR {limits['tnr']}%.", opened


def answers_of(opened, labels, ids):
    """The raw answers of the judge that opened the second part, for each labelled reply of it."""
    # A recorded judge is “recorded <model> <prompt>”.
    words = str(opened["judge"]).split()
    if opened.get("prompt"):
        path = HERE / "prompt.txt"
        if not path.exists() or short_hash(read_text(path).strip()) != opened["prompt"]:
            raise Missing("prompt.txt changed after you opened the second part. Put the old prompt back.")
        stored = read_json(HERE / "answers-second.json")
        if any(stored.get(name) != opened.get(name) for name in ("judge", "prompt", "right_answer")):
            raise Missing("answers-second.json is from another judge. Run again: python3 judge.py second")
        answers = {key: value.get("text") for key, value in stored.get("answers", {}).items() if isinstance(value, dict)}
    else:
        # A recorded judge: read its answers from our file, and not from a copy.
        answers = read_json(HERE / "recorded.json")["answers"].get(words[1] if len(words) == 3 else "", {}).get(words[2] if len(words) == 3 else "", {})
    without = [i for i in ids if i in labels and not isinstance(answers.get(i), str)]
    if without:
        raise Missing(f"{len(without)} replies of the second part have no verdict yet. Run again: python3 judge.py second")
    return f"The judge did not change after you opened the second part: {opened['judge']}.", answers


def report_numbers(found):
    """What report.json should hold, or None where this set has no rate."""
    if not found["good"] or not found["bad"]:
        raise Missing("The second part needs at least one pass and one fail, or it has no TPR or no TNR.")
    tpr, tnr = range_of(found["passed"], found["good"]), range_of(found["caught"], found["bad"])
    return {"tpr": found["passed"] / found["good"], "tpr_range": tpr, "tnr": found["caught"] / found["bad"], "tnr_range": tnr}


def near(typed, share):
    """Right to the nearest percent, rounded either way."""
    return isinstance(typed, (int, float)) and not isinstance(typed, bool) and 0 <= typed <= 100 and abs(typed - share * 100) < 1


def numbers(report, found):
    expected = report_numbers(found)
    wrong = []
    for name, value in expected.items():
        typed = report.get(name)
        if isinstance(value, tuple):
            right = isinstance(typed, list) and len(typed) == 2 and near(typed[0], value[0]) and near(typed[1], value[1])
        else:
            right = near(typed, value)
        if not right:
            wrong.append(name)
    if wrong:
        unread = f" {found['unread']} of its answers can't be read, and count as not right." if found["unread"] else ""
        raise Missing(f"report.json: {', '.join(wrong)} {'is' if len(wrong) == 1 else 'are'} missing, or not what your labels give. "
                      f"Your judge passed {found['passed']} of your {found['good']} passes, and failed {found['caught']} of your {found['bad']} fails.{unread} "
                      "Write percent, such as 80. For a range, run: python3 check.py range 31 38")
    return "report.json holds the TPR, the TNR and both 95% ranges that your labels give.", expected


def decision(report, found, limits):
    typed = " ".join(str(report.get("decision") or "").lower().replace("’", "'").split()).rstrip(".")
    if typed not in DECISIONS:
        raise Missing("report.json: decision is “yes”, “no” or “too few labels”.")
    report_numbers(found)
    if typed != may_decide(found, limits):
        raise Missing("Your decision does not fit your ranges and your limits. No: one whole range is under its limit. "
                      "Yes: both whole ranges are at or over their limits. Else: too few labels.")
    return f"Your decision fits your limits: “{typed}”.", typed


def own_words(report):
    text = str(report.get("may_decide") or "").strip()
    if len(text.split()) < 10:
        raise Missing("report.json: under may_decide, say in your words what this judge may decide, and what a person still does.")
    return "report.json says what the judge may decide.", True


def check():
    problems = []
    step(problems, rules)
    labels = step(problems, labelled)
    if labels is None:
        return problems
    step(problems, lambda: named(labels))
    parts = step(problems, two_parts)
    if parts is None:
        return problems
    step(problems, lambda: enough(labels, parts["second"]))
    opened = step(problems, opened_second)
    if opened is None:
        return problems
    answers = step(problems, lambda: answers_of(opened, labels, parts["second"]))
    if answers is None:
        return problems
    changed = sum(1 for key, then in opened["labels"].items() if key in labels and [labels[key]["label"], labels[key]["right_answer"]] != then)
    if changed:
        print(f"  Note: rows of labels.csv that changed after you opened the second part: {changed}. Say why in your report.")
    found = counts(labels, answers, parts["second"])
    report = step(problems, lambda: ("report.json can be read.", read_json(HERE / "report.json")))
    if report is None:
        return problems
    step(problems, lambda: numbers(report, found))
    step(problems, lambda: decision(report, found, opened["limits"]))
    step(problems, lambda: own_words(report))
    return problems


# Comparison with our grades

def kappa(pairs):
    """Cohen's kappa: the agreement above what luck alone would give."""
    agree = sum(a == b for a, b in pairs) / len(pairs)
    luck = sum((sum(a == x for a, _ in pairs) / len(pairs)) * (sum(b == x for _, b in pairs) / len(pairs)) for x in ("pass", "fail"))
    return None if luck == 1 else (agree - luck) / (1 - luck)


def filled_columns():
    """What you wrote into differences.csv before."""
    if not DIFFERENCES.exists():
        return {}
    text = read_text(DIFFERENCES)
    delimiter = max(",;\t", key=text.split("\n", 1)[0].count)
    try:
        rows = list(csv.DictReader(io.StringIO(text), delimiter=delimiter))
    except csv.Error as error:
        raise Problem(f"differences.csv can't be read: {error}.") from None
    return {row.get("id"): (row.get("who_is_right") or "", row.get("sentence_of_the_page") or "") for row in rows}


def indented(label, text):
    return textwrap.fill(f"{label}: {text}", 90, initial_indent="  ", subsequent_indent="    ")


def compare():
    labels = read_labels()
    if len(labels) < ENOUGH_LABELS:
        raise Problem(f"Not yet: you have {len(labels)} labels, and {ENOUGH_LABELS} is the least. Our grades would shape the labels that come after.")
    ours, found = read_json(HERE / "our-grades.json"), replies()
    keys = [key for key in found if key in labels]
    pairs = [(labels[key]["label"], ours["grades"][key]["grade"]) for key in keys]
    different = [key for key, (a, b) in zip(keys, pairs) if a != b]
    for key in different:
        grade, mine, reply = ours["grades"][key], labels[key], found[key]
        print(f"\n{key}   you: {mine['label']}   we: {grade['grade']}")
        print(indented("Message", reply["message"]))
        print(indented("Reply", " ".join(reply["reply"].split())))
        for name, value in (("Your failure mode", mine["failure"]), ("Your note", mine["note"]),
                            ("Our reason", grade.get("reason")), ("Words of the reply", grade.get("reply_words")),
                            ("Page or order", grade.get("page_or_order_words")), ("Our right answer", grade["right_answer"])):
            if value:
                print(indented(name, value))
    same = len(keys) - len(different)
    value = kappa(pairs)
    print(f"\nAgreement: {same} of {len(keys)} replies = {percent(same / len(keys))}%.")
    print(f"Cohen’s kappa: {'no value, as one side has only one label' if value is None else format(value, '.2f')}.")
    print("\n" + textwrap.fill(ours["note"], 90))

    if different:
        before = filled_columns()
        out = io.StringIO()
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(["id", "yours", "ours", "who_is_right", "sentence_of_the_page"])
        for key in different:
            writer.writerow([key, labels[key]["label"], ours["grades"][key]["grade"], *before.get(key, ("", ""))])
        write_text(DIFFERENCES, out.getvalue())
        answered = sum(all(before.get(key, ("", ""))) for key in different)
        print(f"\n{answered} of {len(different)} differences have your answer in {DIFFERENCES.name}. "
              "For each one, write who is right, with the sentence of the page.")

    print("\nOur judges on these replies, against our grades:")
    for line in ours["our_judges"]:
        print("  " + line)


def main(args):
    if args == ["--compare"]:
        compare()
        return 0
    if len(args) == 3 and args[0] == "range" and args[1].isdigit() and args[2].isdigit():
        right, total = int(args[1]), int(args[2])
        if not 0 <= right <= total or not total:
            raise Problem("The first number is at most the second one, and the second one is above 0.")
        low, high = range_of(right, total)
        print(f"{right} of {total} = {percent(right / total)}%, 95% range {percent(low)}% to {percent(high)}%")
        return 0
    if args:
        raise Problem(__doc__)
    problems = check()
    if problems:
        print(f"\nStill to do: {len(problems)}. Start with the first ✗.")
        return 1
    print("\nYour eval is complete. Now compare your labels with ours: python3 check.py --compare")
    return 0


if __name__ == "__main__":
    run(main)
