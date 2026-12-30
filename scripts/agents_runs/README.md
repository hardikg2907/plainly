# The scripts that made the runs of the agent lessons

One folder for each lesson. The scripts use the shop in `../agents_shop`, and `qwen3.5:2b` in Ollama 0.40.23. The measure scripts `scripts/measure_<lesson>.py` count the stored runs.

## Where the raw answers are

The raw answers are not in the repo. All scripts write them to the folder in `PLAINLY_AGENTS`, and the measure scripts read them there. Without the variable, the folder is `~/.cache/plainly/agents`.

A measure script reads the raw answers when the folder of its lesson is there. Without it, the script counts the answers that are stored in `src/data`, and needs no model. So keep the folder complete for one lesson: a part of the runs is not enough.

Make the folders first:

```sh
export PLAINLY_AGENTS="$HOME/.cache/plainly/agents-new"
mkdir -p "$PLAINLY_AGENTS"/{tools,agent,agentic,context,workflow,inject,approve,agenttest,feasibility}/raw "$PLAINLY_AGENTS"/agentic/raw-both "$PLAINLY_AGENTS"/mcp/final
```

Ollama must be running. Each script saves after each answer, so you can stop it and start it again. A script does not add to a file that has other settings.

**New answers need new reading.** Some grades were made by reading each answer (`labels.json`, `labels2.json`, `read.json`, and `inject/labels.py`), and some measure scripts name single runs. They belong to the stored answers. With your own answers, read them again, and expect that a script stops at a run that it expects in another way.

## Commands

Run each command in the folder of its lesson, as `python3 -B <command>`. The order of the lessons below is a safe one, because some runs go on from earlier ones.

| Folder | Commands | The measure script reads |
|---|---|---|
| `tools` | `measure.py <condition> [--think]` for `bare`, `bare-example`, `bare-example-open`, `bare-sentence`, `bare-noact`, `list`, `list-sentence`, `list-noact`, `raw-same`, `raw-cut`; `fill_stored.py`; `tokens_ollama.py > "$PLAINLY_AGENTS/tools/raw/tokens_ollama.txt"`; `count.py` and `count_row.py` (see below) | `tools/raw/`: the `.jsonl` files, `stored-runs.json`, `tokens_ollama.txt`, `tokens_row.txt`, `row40.json`, `rendered-prompt.txt` |
| `workflow` | `measure.py` with `steps-code`, `steps-prompt`, `agent-code`, `agent-prompt`, and with `--think` for the messages with an even number (`--ids`); `text.py`; `router.py --more --full`; `router.py`; `decide.py`; `sub.py` | `workflow/raw/*.jsonl`, and `workflow/labels.json` when it is there |
| `agentic` | `measure.py <condition> two one` for `agent`, `given`, `fixed3`, `fixed10`, `fixed20`, `sentence`, `check`, `lead`, `blind`, `build`; `agent two one --think`. Then copy `agentic/raw/sentence.jsonl` to `agentic/raw-both/agent.jsonl`, and run `both.py` | `agentic/raw/*.jsonl`, `agentic/raw/read.json`, `agentic/raw-both/build.jsonl` |
| `agent` | `measure.py` with `empty`, `error`, `timeout`, `again`, `stop`, `facts`, `unknown`, `depends`; `--think` for `again`, `unknown`, `empty`, `depends`; `unknown --settings defaults` | `agent/raw/*.jsonl`, `agent/labels.json`, and runs of `tools` and `agentic` |
| `context` | `measure.py sum plain` (also `keep`, `fields`, `once`); `measure.py clear full` (also `cleared`, `cut`, `cutdone`); `measure3.py act2-full act2-plain act2-copy act2-copydone`, and with thinking `act2-full:think:16,17,18,19` (also `plain`, `copydone`); `measure.py act full` (also `plain`, `copy`, `copydone`), which only `approve` counts; in `first_shop`: `run.py context roll-plain roll-fields` | `context/raw/*.jsonl`, `context/labels.json`, `context/labels2.json`, `feasibility/raw/6-context-roll-plain.json` and `-fields.json` |
| `inject` | `measure.py` with `bare`, `rule`, `marks`, `code`, `code-owner`, `asked`; `bare --think --half` | `inject/raw/*.jsonl` |
| `approve` | `measure.py` with `gap`, `once`, `wait`, `yes`; `--think` for `gap`, `once`, `wait` | `approve/raw/*.jsonl`, `approve/raw/closed.txt`, and each `*/raw/*.jsonl` with a refund. `closed.txt` is the output of the program in `src/content/lessons/approve-own.ts` |
| `mcp` | see below | `mcp/final/wire.txt`, `mcp/final/client.txt` |
| `agenttest` | `measure.py` with `off`, `cold`, `twice`, `repair`, `more-off`, `more-repair`, then make the empty file `agenttest/raw/go-on` and run `on`; `own_trace.py` | `agenttest/raw/grid-*.jsonl`, `agenttest/raw/own-trace.jsonl`, `agenttest/labels.json` |

## What needs more than Python

- `mcp` needs the MCP SDK. Its client and server are in `mcp/`:

  ```sh
  cd scripts/agents_runs/mcp
  uv run --python 3.13 --with mcp==2.4.1 python shop_client.py "$PLAINLY_AGENTS/mcp/final/wire.txt" > "$PLAINLY_AGENTS/mcp/final/client.txt"
  ```

- `tools/count.py` and `tools/count_row.py` count tokens. They need `tokenizers`, and `count.py` also `tiktoken` and `jinja2`. They read the tokenizer files of `Qwen/Qwen3.5-2B` from `~/.cache/plainly-measure/tokens/qwen3.5-2b/`. Their first lines give the command.

`tools/build/` and `agentic/build/` hold the code of the two builds that some runs use, with its data and its stored replies.
