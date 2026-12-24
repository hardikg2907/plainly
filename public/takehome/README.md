# Help centre pack

Data for the take-homes. The shop and its pages are invented.

- `help-centre/`: 40 short help pages in Markdown. The file name is the page id.
- `questions.json`: 38 questions and the page that answers each one. `plain` questions use normal words. `code` questions ask about an error code.
- `check.py`: scores your search. It prints recall@3 and MRR for each group. Run `python3 check.py results.json`.

Do not tune your search on single questions from this file. Add your own questions too.
