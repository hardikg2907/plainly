"""The check of idea 4: does each number of the answer stand on a page that the agent opened? No model."""
import re

WORDS = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12, "fourteen": 14, "thirty": 30, "forty-eight": 48, "fifty": 50}
SENTENCE = "A check of your answer: no page that you opened has these numbers: {}. Search further, or say that you could not find the answer."


def value(t):
    """9.90, 9,90 and 9.9 are one number. 1,620 is 1620."""
    if re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d+)?", t):
        return float(t.replace(",", ""))
    return float(t.replace(",", "."))


def found(text):
    """The numbers in digits, as they are written."""
    return re.findall(r"\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+[.,]\d+|\d+", text)


def numbers(text, words=False):
    n = {value(t) for t in found(text)}
    return n | {v for w, v in WORDS.items() if re.search(rf"\b{w}\b", text, re.I)} if words else n


def opened(log):
    """The text of each page that read_page gave back."""
    return {c["args"]["page"].strip(): c["result"] for c in log if c["tool"] == "read_page" and not c["result"].startswith("There is no page") and c["result"].startswith("#")}


def without_place(answer, pages, message="", strict=False):
    have = set().union(*(numbers(p, words=True) for p in pages)) if pages else set()
    if not strict:
        have |= numbers(message, words=True)
    out = []
    for t in found(answer):
        if value(t) not in have and t not in out:
            out.append(t)
    return out


def open_leads(pages):
    """The part names (such as G-72) that stand on an opened page, and that no opened page has in its title."""
    code = lambda text: set(re.findall(r"\b[A-Z]+-\d+\b", text))
    pages = list(pages)
    return sorted(set().union(*map(code, pages)) - set().union(*(code(p.split("\n")[0]) for p in pages))) if pages else []


if __name__ == "__main__":
    assert open_leads(["# Nord office chair\nIt works with gas spring G-72."]) == ["G-72"]
    assert open_leads(["# Nord office chair\nIt works with gas spring G-72.", "# Gas spring G-72\n156 kg"]) == []
    assert open_leads([]) == []
    nord, g72 = "The Nord works with gas spring G-72.", "It can carry a person of up to 156 kg."
    assert without_place("It can carry 100 kg (220 pounds).", [nord]) == ["100", "220"]
    assert without_place("The G-72 carries 156 kg.", [nord, g72]) == []
    assert without_place("It carries 72 kg.", [nord]) == []  # the gap: the number of the part passes
    assert without_place("9.90 euros", ["Fast shipping costs 9.9 euros"]) == []
    assert without_place("2 years", ["a two-year guarantee"]) == []
    assert without_place("For 30 euros you pay 4.90.", ["4.90 euros"], "I order for 30 euros") == []
    assert without_place("For 30 euros you pay 4.90.", ["4.90 euros"], "I order for 30 euros", strict=True) == ["30"]
    assert without_place("1,620 euros", ["1620"]) == []
    print("ok")
