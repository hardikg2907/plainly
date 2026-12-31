# Starts the shop server, asks what it has, and calls it. No model, no network.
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
