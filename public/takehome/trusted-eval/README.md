# An eval that a team can trust

A support assistant of Deskly, a small shop for desk gear, answered customers. You grade 159 of its replies by your own rules. Then you test a model as a judge against your grades, and you say what this judge may decide alone.

It can be that no judge is good enough. That is a full result: a person keeps grading, and you can show why.

You need Python 3.10 or newer and no packages. A judge of your own also needs [Ollama](https://ollama.com), a free program that runs models on your computer. Without it, you use our recorded verdicts. Nothing leaves your computer.

On Windows, write `py` in place of `python3`.

## Before you start

- Do not open `recorded.json` or `our-grades.json` before your labels are done. They would shape your grades.
- By our grades, 57 replies are good and 102 are bad. A real app has a far smaller share of bad ones. So this share is no pass rate of a real app.
- Plan to label all 159. The test needs 30 passes and 30 fails in its second part.

## 1. Write your rules

Fill `rules.md`. For each criterion, write when a reply passes, when it fails, and one example. `label.py` does not start without them.

## 2. Label the replies

```sh
python3 label.py          # goes on with the next reply without a label
python3 label.py r012     # shows one reply again, to change its label
```

Each reply stands next to its help page, its order and the message of the customer. You give:

- `p` for pass or `f` for fail.
- For a fail, the name of the failure mode.
- A note, if you want one.
- The right answer to the message, in a few words from the page, such as “yes, 11 days are left”. It is only needed for a judge that gets a right answer.

Everything is saved in `labels.csv` after each reply. Stop with `q` at any time.

## 3. Make the two parts

```sh
python3 split.py
```

It puts the messages, and not the replies, into two parts. Two replies to one message stay together, because a copy in both parts makes the test too easy. On the first part you shape your judge. On the second part you measure it, once.

## 4. Set your limits

In `limits.json`, write two percents: the least TPR and the least TNR that a judge needs to decide alone. TPR is the share of your passes that the judge passes. TNR is the share of your fails that it fails. The lesson on the LLM judge used 85 and 70. Choose yours by the harm that each mistake does.

## 5. Shape your judge on the first part

Write the instruction for your judge into a new file, `prompt.txt`. Ask it to end with one word on the last line: `PASS` or `FAIL`. A line such as `VERDICT: FAIL` also works. Anything else counts as “can’t read”.

```sh
ollama pull qwen3.5:2b
python3 judge.py first
```

The judge gets the help page, the order, the message and the reply. It prints each reply where it differs from your label. Change the prompt, and run it again.

- `--model llama3.2:3b` takes another model.
- `--right-answer` also sends the right answer that you wrote for each reply.

**Without Ollama**, take a recorded judge: two models, each with three prompts.

```sh
python3 judge.py first --recorded qwen3.5:2b ref
```

- `page` compares the reply with the help page.
- `ref` also gets a right answer to the message. We wrote these answers.
- `reason` is like `ref`, and writes one sentence of reason before its verdict.

## 6. Measure on the second part, once

```sh
python3 judge.py second                                # your prompt, with the same options as before
python3 judge.py second --recorded qwen3.5:2b ref      # or the recorded judge that you chose
```

The first run writes `opened.json`: the time, your judge, your limits and your labels. From then on, the judge and the limits stay as they are.

## 7. Write the report

```sh
python3 check.py
```

It tells you how many of your passes the judge passed, and how many of your fails it failed. Calculate TPR and TNR yourself, and write them into `report.json` as percents. For a 95% range:

```sh
python3 check.py range 31 38
```

Then write the decision:

- `"no"`: one whole range is under its limit.
- `"yes"`: both whole ranges are at or over their limits.
- `"too few labels"`: all other cases. A person still decides.

Under `may_decide`, say in your words what this judge may decide, and what a person still does. Run `python3 check.py` until each line has a ✓.

## 8. Compare with our grades

```sh
python3 check.py --compare
```

It shows the agreement, Cohen’s kappa and each reply where you and we differ. It also shows how our recorded judges did.

AI agents made our grades and checked each other. So you may be right and we wrong. For each difference, write in `differences.csv` who is right, with the sentence of the page.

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
- A 95% range shows how far luck in the choice of replies can move a share. It does not show mistakes in your grades.
- These replies are not the replies of your app. A judge needs a new test for each new app, and after each large change.
