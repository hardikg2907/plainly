/** Three programs for the reader's own computer, as we ran them. They need uv, which also gets Python and the MCP library. */
export const OWN_SERVER = String.raw`# The order tools of the shop as an MCP server. The client starts it over stdio.
# Made with mcp==2.4.1.
import json
import os

from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

ORDERS = {
    "D-73588": {"customer": "C-120", "items": "1 keyboard", "status": "shipped", "day": "expected 2027-06-17"},
    "D-48213": {"customer": "C-101", "items": "1 lamp", "status": "delivered", "day": "delivered 2027-06-10"},
}
# Over stdio, the login comes from the environment, and never from the model.
CUSTOMER = os.environ.get("SHOP_CUSTOMER", "")

shop = MCPServer("toy-shop", version="1.0.0")


@shop.tool()
def my_orders() -> str:
    """List all orders of the customer who is logged in: number, items, status."""
    mine = [{"order": n, "items": o["items"], "status": o["status"]} for n, o in ORDERS.items() if o["customer"] == CUSTOMER]
    return json.dumps(mine)


@shop.tool()
def get_order(order: str) -> str:
    """Read one order: status, day, items. The order number is D- and five digits."""
    row = ORDERS.get(order)
    if row is None or row["customer"] != CUSTOMER:
        raise ToolError(f"There is no order {order} for this customer.")
    return json.dumps({"order": order, "items": row["items"], "status": row["status"], "day": row["day"]})


shop.run("stdio")
`;

export const OWN_CLIENT = String.raw`# Starts the shop server, asks what it has, and calls it. No model, no network.
import asyncio
import os
import sys

from mcp import Client, StdioServerParameters


async def main():
    here = os.path.dirname(os.path.abspath(__file__))
    command = [sys.executable, os.path.join(here, "shop_server.py")]
    if len(sys.argv) > 1:  # record every line in this file
        command = [sys.executable, os.path.join(here, "wire.py"), sys.argv[1], *command]
    server = StdioServerParameters(command=command[0], args=command[1:], env={"SHOP_CUSTOMER": "C-120"})
    async with Client(server, mode=os.environ.get("MODE", "auto")) as client:
        print("protocol:", client.protocol_version)
        for tool in (await client.list_tools()).tools:
            print("tool:", tool.name, "-", tool.description)
        for name, args in [("my_orders", {}), ("get_order", {"order": "D-73588"}),
                           ("get_order", {"order": "D-48213"}), ("cancel_everything", {})]:
            try:
                result = await client.call_tool(name, args)
                print(name, args, "->", "ERROR" if result.is_error else "ok", result.content[0].text)
            except Exception as error:
                print(name, args, "-> protocol error:", type(error).__name__, error)


asyncio.run(main())
`;

export const OWN_WIRE = String.raw`# Stands between client and server, and writes each line down: > to the server, < from the server.
import subprocess
import sys
import threading

log = open(sys.argv[1], "w", encoding="utf-8")
server = subprocess.Popen(sys.argv[2:], stdin=subprocess.PIPE, stdout=subprocess.PIPE)


def pump(source, target, mark):
    for line in source:
        log.write(f"{mark} {line.decode()}")
        log.flush()
        target.write(line)
        target.flush()
    target.close()


back = threading.Thread(target=pump, args=(server.stdout, sys.stdout.buffer, "<"))
back.start()
pump(sys.stdin.buffer, server.stdin, ">")
server.wait()
back.join()
`;
