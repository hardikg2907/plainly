# The messages between a small MCP client and the shop's MCP server, and the output of the client.
# Writes src/data/mcp.json (what the lesson shows). Run: python3 scripts/measure_mcp.py
# It asks no model. The run was made with mcp 2.4.1 and Python 3.13, over stdio, by the programs in scripts/agents_runs/mcp.
# The two programs stand in src/content/lessons/mcp-own.ts. Without the folder, the script writes the file again as it is.
import json, os, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOWN = ROOT / "src/data/mcp.json"
FOLDER = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
RAW = FOLDER / "mcp/final"


def read_raw():
    lines = (RAW / "wire.txt").read_text(encoding="utf-8").splitlines()
    return {
        "sdk": "2.4.1",
        "wire": [{"from": "client" if line[0] == ">" else "server", "message": json.loads(line[2:])} for line in lines],
        "client": (RAW / "client.txt").read_text(encoding="utf-8"),
    }


kept = read_raw() if RAW.exists() else json.loads(SHOWN.read_text(encoding="utf-8"))
SHOWN.write_text(json.dumps(kept, indent=1) + "\n", encoding="utf-8")
print(len(kept["wire"]), "messages")
