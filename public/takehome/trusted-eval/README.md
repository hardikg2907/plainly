# An eval that a team can trust

A support assistant of Deskly, a small shop for desk gear, answered customers. You grade 127 of its replies by your own rules. Then you test a judge, which is a second model that grades the replies. At the end you say what this judge may decide alone.

It can be that no judge is good enough. That is a full result: a person keeps grading, and you can show why.

You need Python 3.10 or newer and no packages. Your own judge also needs [Ollama](https://ollama.com), a free program that runs models on your computer. Nothing leaves your computer.

On Windows, write `py` in place of `python3`.

## Before you start

- Do not open `recorded.json` or `our-grades.json` before your labels are done. They would shape your grades.
- About half of these replies are bad. In a real app the share is far smaller. So the pass rate here, the share of replies that pass, says nothing about a real app.
- Plan to label all 127. You measure your judge on the second part, the replies that you keep aside until the end. It needs 30 passes and 30 fails.

## 1. Write your rules

A criterion is one thing that a reply must get right. Fill `rules.md`: for each criterion, when a reply passes, when it fails, and one example. Here is one from another app, which suggests recipes:

```
## Safe for the stated allergy
Passes when: no ingredient holds a food that the person can't eat.
Fails when: one ingredient holds it, also when a note says to leave it out.
Example: a sauce with peanuts, for a person who wrote “no nuts”.
```

`label.py` does not start without your rules. You may read the help pages in `pages/` before you write them.

A page can leave something open, or give odd advice. The page is still the truth here. Write in your rules how you decide when it says nothing.

## 2. Label the replies

```sh
python3 label.py          # goes on with the next reply without a label
python3 label.py r012     # shows one reply again, and Enter keeps each old value
```

Each reply stands next to its help page, its order and the message of the customer. You give:

- `p` for pass or `f` for fail.
- For a fail, the failure mode: one way in which the app fails, with a name that says what happened.
- A note, if you want one.

Everything is saved in `labels.csv` after each reply. Stop with `q` at any time.

## 3. Make the two parts

```sh
python3 split.py
```

On the first part you shape your judge. On the second part you measure it, once. The second part is larger, because the result comes from it.

## 4. Set your limits

In `limits.json`, write two percents: the least TPR and the least TNR that a judge needs to decide alone. TPR is the share of your passes that the judge passes. TNR is the share of your fails that it fails.

The [lesson on the LLM judge](https://learnplainly.vercel.app/lesson/judge) used 85 and 70. Choose yours by the harm that each mistake does. Write which mistake is worse under `which_mistake_is_worse`: a bad reply that gets through, or a good reply that is stopped.

Then run `python3 check.py`. It says how many right verdicts a “yes” needs with your limits.

## 5. Shape your judge on the first part

The full project is your own prompt. Write the instruction for your judge into a new file, `prompt.txt`. Ask it to end with one word on the last line: `PASS` or `FAIL`. A line such as `VERDICT: FAIL` also works. Anything else counts as “can’t read”.

```sh
ollama pull qwen3.5:2b
python3 judge.py first
```

The judge gets the help page, the order, the message and the reply. The program shows each reply where the judge differs from your label. Change the prompt, and run it again.

`judge.py` starts when the second part has 30 passes and 30 fails of yours, or when no reply is left to label. A judge that you hear would shape the labels that come after.

The same small model, `qwen3.5:2b`, wrote these replies. A model that judges its own text can be too kind to it. `llama3.2:3b` did not write them, so compare the two on the first part:

```sh
ollama pull llama3.2:3b
python3 judge.py first --model llama3.2:3b
```

Choose your judge like this: take the one that lets the fewest bad replies through and still passes most good ones, on the first part, by the harm that you wrote down in step 4.

A judge can also get a right answer for each reply. `python3 label.py --right-answers` asks you for them: it shows the message and the page, and not the reply. Then add `--right-answer` to `judge.py`.

**For a computer that can’t run a model**, there are recorded verdicts: two models, each with three prompts. On this way you need no `prompt.txt`.

```sh
python3 judge.py first --recorded qwen3.5:2b ref
```

- `page` compares the reply with the help page.
- `ref`, short for reference, also gets a right answer to the message. We wrote these answers.
- `reason` is like `ref`, and writes one sentence of reason before its verdict.

The program prints the prompt of the judge that you take. Read it: your own prompt can start from it.

## 6. Measure on the second part, once

```sh
python3 judge.py second                                # your prompt, with the same options as before
python3 judge.py second --recorded qwen3.5:2b ref      # or the recorded judge that you chose
```

The first run writes `opened.json`: the time, your judge, your limits and your labels. From then on, the judge and the limits stay as they are. A label that you change later moves no number.

## 7. Write the report

```sh
python3 check.py
```

It shows how many of your passes the judge passed, and how many of your fails it failed. A table shows for each failure mode how many the judge missed. Calculate TPR and TNR yourself, and write them into `report.json` as percents.

Each needs its 95% range, which shows how far luck in the choice of replies can move a share:

```sh
python3 check.py range 31 38
```

Then write the decision:

- `"no"`: one whole range is under its limit.
- `"yes"`: both whole ranges are at or over their limits.
- `"too few labels"`: all other cases. A person still decides.

Under `may_decide`, say in your words what this judge may decide, and what a person still does. A judge with a right answer can grade only cases that have one, and not live replies. Run `python3 check.py` until each line has a ✓.

## 8. Compare with our grades

```sh
python3 check.py --compare
```

It works after step 6. It shows each reply where you and we differ, and Cohen’s kappa: the agreement above what luck alone would give. It also shows our recorded judges on the second part, with your limits.

AI agents made our grades and checked each other. So you may be right and we wrong. For each difference, write who is right into `differences.csv`, with the sentence of the page. With no difference, you are done.

The columns are `id`, `yours`, `ours`, `who_is_right` and `sentence_of_the_page`. If you want to correct a label after step 6, add a row for it here.

## The files

| File | What it is |
|---|---|
| `replies.json`, `pages/` | The replies and the help pages |
| `rules.md`, `limits.json`, `report.json` | You fill these |
| `label.py`, `split.py`, `judge.py`, `check.py` | The four programs, in this order |
| `common.py` | What the programs share: the files, the split, the 95% range and the decision |
| `recorded.json`, `our-grades.json` | Our verdicts and grades. Open them only when your labels are done |

## What the check does not see

A ✓ on each line does not make the judge safe.

- It does not know if your grades are right, or if a second person would give the same ones.
- It does not know if you wrote your rules before you read the replies.
- It does not see if you read our files too early, or deleted `opened.json` to try the second part again.
- It does not read your text under `may_decide`.
- A 95% range does not show mistakes in your grades.
- These replies are not the replies of your app. A judge needs a new test for each new app, and after each large change.
