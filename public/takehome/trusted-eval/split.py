"""Puts the replies into two parts, and writes split.json.

On the first part you shape the prompt of your judge. On the second part you measure it, once.

    python3 split.py
"""
from common import ENOUGH_OF_EACH, HERE, read_labels, run, second_part_ready, split, tally, write_json


def main(args):
    parts, labels = split(), read_labels()
    write_json(HERE / "split.json", parts)
    for name, ids in parts.items():
        passed, failed = tally(labels, ids)
        print(f"The {name} part: {len(ids)} replies. Your labels there: {passed} pass, {failed} fail.")
    if not second_part_ready(labels, parts["second"]):
        print(f"The second part needs {ENOUGH_OF_EACH} passes and {ENOUGH_OF_EACH} fails. Label more replies.")


if __name__ == "__main__":
    run(main)
