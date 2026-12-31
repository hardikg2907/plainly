# The order tools of the shop as an MCP server. The client starts it over stdio.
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
