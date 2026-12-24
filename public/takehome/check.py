"""Scores your search. No packages needed.

Write results.json first: for each question id, the pages your search returned, best first.
    {"1": ["lost-deliveries", "parcel-size", "warranty"], "2": [...]}

Run:  python3 check.py results.json
"""
import json
import pathlib
import sys


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 1
    here = pathlib.Path(__file__).resolve().parent
    questions = json.loads((here / "questions.json").read_text(encoding="utf-8"))
    results = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))

    groups: dict[str, list[tuple[bool, float]]] = {}
    missed = []
    for q in questions:
        pages = list(dict.fromkeys(results.get(str(q["id"]), [])))
        rank = pages.index(q["page"]) + 1 if q["page"] in pages else 0
        found = 0 < rank <= 3
        for name in (q["kind"], "all"):
            groups.setdefault(name, []).append((found, 1 / rank if rank else 0.0))
        if not found:
            missed.append(f'  {q["id"]:>2}  {q["question"]}  (right page: {q["page"]})')

    print(f'{"group":<8}{"recall@3":>12}{"MRR":>8}')
    for name in sorted(groups, key=lambda n: (n == "all", n)):
        rows = groups[name]
        hits = sum(found for found, _ in rows)
        print(f'{name:<8}{f"{hits} of {len(rows)}":>12}{sum(r for _, r in rows) / len(rows):>8.2f}')
    if missed:
        print("\nNot in your first three pages:")
        print("\n".join(missed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
