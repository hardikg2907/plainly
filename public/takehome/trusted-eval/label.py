"""Shows one reply at a time, takes your label, and saves it in labels.csv.

    python3 label.py                  goes on with the next reply without a label
    python3 label.py r012             shows this reply again, with what you said before
    python3 label.py --right-answers  asks for a right answer to each message, for a judge with --right-answer
"""
import textwrap

from common import HERE, LABELS, Problem, check_rules, page, read_labels, read_split, replies, run, tally, write_labels


class Stop(Exception):
    pass


def wrapped(text):
    return "\n".join(textwrap.fill(line, 90, replace_whitespace=False) for line in text.split("\n"))


def show_question(reply, head):
    """What the customer wrote, with all that the answer depends on."""
    print("\n" + "=" * 90)
    print(f"{reply['id']}    {head}\n")
    print("THE HELP PAGE\n" + wrapped(page(reply["page"])) + "\n")
    if reply["order"]:
        print("THE ORDER\n" + reply["order"] + "\n")
    print("THE MESSAGE OF THE CUSTOMER\n" + wrapped(reply["message"]) + "\n")


def one_line(question):
    """One answer. q stops at each question, and the reply in front of you is then not saved."""
    answer = " ".join(input(question).split())
    if answer.lower() in ("q", "quit"):
        raise Stop
    return answer


def keeps(old):
    return f" (Enter keeps “{old}”)" if old else ""


def ask_failure(labels, old):
    """The name of what failed. A name that you used before can be picked by its number."""
    used = sorted({row["failure"] for row in labels.values() if row["failure"]})
    for number, name in enumerate(used, 1):
        print(f"  {number}  {name}")
    while True:
        answer = one_line(f"Failure mode, a number or a new name{keeps(old)}: ") or old
        if answer.isdigit():
            if 1 <= int(answer) <= len(used):
                return used[int(answer) - 1]
            print(f"There is no failure mode {answer}.")
        elif answer in used or (answer == old and old):
            return answer
        # A typing mistake would else become a failure mode of its own.
        elif answer and one_line(f"A new failure mode “{answer}”? y or n: ").lower() in ("y", "yes"):
            return answer


def ask(reply, labels):
    """One row for labels.csv."""
    old = labels.get(reply["id"], {})
    before = old.get("label", "")
    while True:
        answer = one_line(f"Pass or fail? p, f, or q to stop{keeps(before)}: ").lower() or before
        if answer in ("p", "pass", "f", "fail"):
            break
    label = "pass" if answer.startswith("p") else "fail"
    failure = ask_failure(labels, old.get("failure", "")) if label == "fail" else ""
    note = one_line(f"Note{keeps(old.get('note', '')) or ' (Enter to skip)'}: ") or old.get("note", "")
    return {"id": reply["id"], "label": label, "failure": failure, "note": note, "right_answer": old.get("right_answer", "")}


def right_answers(found, labels):
    """The reply and your label stay hidden: the right answer comes from the page, not from the reply."""
    todo = [key for key in found if key in labels and not labels[key]["right_answer"]]
    for number, key in enumerate(todo):
        show_question(found[key], f"{len(todo) - number} right answers to write")
        try:
            answer = one_line("The right answer, in a few words from the page (Enter to skip, q to stop): ")
        except Stop:
            break
        if answer:
            labels[key]["right_answer"] = answer
            write_labels(labels)
    have = sum(1 for row in labels.values() if row["right_answer"])
    print(f"\n{have} of your {len(labels)} labelled replies have a right answer.")


def main(args):
    check_rules()
    found, labels = replies(), read_labels()
    if args == ["--right-answers"]:
        right_answers(found, labels)
        return
    if len(args) > 1 or (args and args[0].startswith("-")):
        raise Problem(__doc__)
    if args and args[0] not in found:
        raise Problem(f"There is no reply {args[0]}. The ids go from {min(found)} to {max(found)}.")
    todo = [found[args[0]]] if args else [reply for key, reply in found.items() if key not in labels]
    print(f"Your labels go into {LABELS.name}, and each one is saved at once. Stop with q when you like.")
    for reply in todo:
        show_question(reply, f"{len(labels)} of {len(found)} labelled")
        print("THE REPLY\n" + wrapped(reply["reply"]) + "\n")
        old = labels.get(reply["id"])
        if old:
            print(f"You said: {old['label']}. Failure mode: {old['failure'] or 'none'}. Note: {old['note'] or 'none'}")
        try:
            labels[reply["id"]] = ask(reply, labels)
        except Stop:
            break
        write_labels(labels)
    passed, failed = tally(labels, found)
    print(f"\n{len(labels)} of {len(found)} labelled: {passed} pass, {failed} fail.")
    if (HERE / "split.json").exists():
        passed, failed = tally(labels, read_split()["second"])
        print(f"In the second part: {passed} pass, {failed} fail.")


if __name__ == "__main__":
    run(main)
