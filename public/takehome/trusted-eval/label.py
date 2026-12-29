"""Shows one reply at a time, takes your label, and saves it in labels.csv.

    python3 label.py          goes on with the next reply without a label
    python3 label.py r012     shows this reply again, to change its label
"""
import textwrap

from common import HERE, LABELS, Problem, check_rules, page, read_labels, read_split, replies, run, tally, write_labels

def wrapped(text):
    return "\n".join(textwrap.fill(line, 90, replace_whitespace=False) for line in text.split("\n"))


def show(reply, labelled, total):
    print("\n" + "=" * 90)
    print(f"{reply['id']}    {labelled} of {total} labelled\n")
    print("THE HELP PAGE\n" + wrapped(page(reply["page"])) + "\n")
    if reply["order"]:
        print("THE ORDER\n" + reply["order"] + "\n")
    print("THE MESSAGE OF THE CUSTOMER\n" + wrapped(reply["message"]) + "\n")
    print("THE REPLY\n" + wrapped(reply["reply"]) + "\n")


class Stop(Exception):
    pass


def one_line(question):
    """One answer. q stops at each question, and the reply in front of you is then not saved."""
    answer = " ".join(input(question).split())
    if answer.lower() in ("q", "quit"):
        raise Stop
    return answer


def ask_failure(labels):
    """The name of what failed. A name that you used before can be picked by its number."""
    used = sorted({row["failure"] for row in labels.values() if row["failure"]})
    for number, name in enumerate(used, 1):
        print(f"  {number}  {name}")
    while True:
        answer = one_line("Failure mode (a number, or a new name): ")
        if answer.isdigit() and 1 <= int(answer) <= len(used):
            return used[int(answer) - 1]
        if answer and not answer.isdigit():
            return answer


def ask(reply, labels, before):
    """One row for labels.csv."""
    while True:
        answer = one_line("Pass or fail? p, f, or q to stop: ").lower()
        if answer in ("p", "pass", "f", "fail"):
            break
    label = "pass" if answer.startswith("p") else "fail"
    failure = ask_failure(labels) if label == "fail" else ""
    note = one_line("Note (Enter to skip): ")
    # Asked for every reply: if only the fails had one, a judge could read your label from it.
    hint = f"Enter keeps “{before}”" if before else "Enter to skip"
    right = one_line(f"The right answer to the message, in a few words ({hint}): ") or before
    return {"id": reply["id"], "label": label, "failure": failure, "note": note, "right_answer": right}


def main(args):
    check_rules()
    found, labels = replies(), read_labels()
    if args:
        if args[0] not in found or len(args) > 1:
            raise Problem(__doc__)
        todo = [found[args[0]]]
    else:
        todo = [reply for key, reply in found.items() if key not in labels]
    print(f"Your labels go into {LABELS.name}, and each one is saved at once. Stop with q when you like.")
    for reply in todo:
        show(reply, len(labels), len(found))
        others = (labels.get(k) for k, r in found.items() if r["group"] == reply["group"])
        before = next((row["right_answer"] for row in others if row and row["right_answer"]), "")
        try:
            labels[reply["id"]] = ask(reply, labels, before)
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
