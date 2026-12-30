"""Tokens of our tool definitions, calls and results. No model. Tokenizer files that are already on this Mac.
uv run --offline --python 3.13 --with "tokenizers<1" --with tiktoken --with jinja2 python -B count.py > "$PLAINLY_AGENTS/tools/raw/tokens.txt"
Also writes tools/raw/row40.json."""
import copy, json, os, pathlib, sys
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
CACHE = pathlib.Path.home() / ".cache/plainly-measure/tokens"
os.environ.setdefault("TIKTOKEN_CACHE_DIR", str(CACHE / "tiktoken"))
sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "agents_shop"))
import tiktoken
from jinja2.sandbox import ImmutableSandboxedEnvironment
from tokenizers import Tokenizer
from world import DEFINITIONS, SHOP, World, definitions, for_ollama, system

qwen, o200k = Tokenizer.from_file(str(CACHE / "qwen3.5-2b/tokenizer.json")), tiktoken.get_encoding("o200k_base")
q = lambda t: len(qwen.encode(t, add_special_tokens=False).ids)
o = lambda t: len(o200k.encode_ordinary(t))
env = ImmutableSandboxedEnvironment(trim_blocks=True, lstrip_blocks=True)
env.globals["raise_exception"] = lambda m: (_ for _ in ()).throw(ValueError(m))
template = env.from_string((CACHE / "qwen3.5-2b/chat_template.jinja").read_text())
short = lambda d: json.dumps(d, separators=(",", ":"), ensure_ascii=False)


def prompt(tools, messages=None):
    return q(template.render(messages=messages or [{"role": "system", "content": system()}, {"role": "user", "content": "Where is my order D-73588?"}], tools=for_ollama(tools) or None, add_generation_prompt=True, enable_thinking=False))


none = prompt([])
print(f"system prompt with the rules: {q(system())} tokens; whole prompt without tools: {none}")
print("\nour seven definitions, as bare JSON (qwen, o200k), and what each adds inside the template of qwen3.5")
base = prompt([DEFINITIONS["my_orders"]]) - none
for n in SHOP:
    d = DEFINITIONS[n]
    adds = prompt([DEFINITIONS["my_orders"], {**d, "name": n + "_2"}]) - none - base
    print(f"  {n:15} {q(short(d)):4} {o(short(d)):4} {adds:5}")
bare = [q(short(DEFINITIONS[n])) for n in SHOP]
print(f"  sum {sum(bare)}, mean {sum(bare) / len(bare):.0f} (qwen)")
for names in (("my_orders",), ("my_orders", "get_order"), SHOP):
    print(f"  {len(names)} tools inside the template: {prompt(definitions(names)) - none} tokens more than no tools")
fixed = base - (prompt([DEFINITIONS["my_orders"], {**DEFINITIONS["my_orders"], "name": "my_orders_2"}]) - none - base)
print(f"  of this, the template's own fixed text: about {fixed}")

print("\nan own definition with 3 to 4 sentences, as the provider advises")
long = copy.deepcopy(DEFINITIONS["get_order"])
long["description"] = "Read one order of the customer who is logged in. Returns the status, the dates, the items with the price of one, and the delivery address. Use it when the customer names an order number, or after my_orders gave you one. It does not say if a refund is possible. When the number is not an order of this customer, it says that there is no such order."
print(f"  get_order, long: {q(short(long))} qwen, {o(short(long))} o200k")

w = World("C-120")
call = {"type": "tool_use", "id": "toolu_01", "name": "get_order", "input": {"order": "D-73588"}}
text = w.run("get_order", {"order": "D-73588"})
print(f"\none call as JSON: {q(short(call))}; the result of get_order: {q(text)} tokens: {text}")
print(f"my_orders of Eva: {q(w.run('my_orders', {}))} tokens; of Ana: {q(World('C-101').run('my_orders', {}))}")

print("\none question, two calls, with our seven tools (qwen template)")
first = [{"role": "system", "content": system()}, {"role": "user", "content": "Where is my order D-73588?"}]
second = first + [{"role": "assistant", "content": "", "tool_calls": [{"function": {"name": "get_order", "arguments": {"order": "D-73588"}}}]}, {"role": "tool", "content": text}]
a, b = prompt(definitions(SHOP), first), prompt(definitions(SHOP), second)
print(f"  call 1 reads {a}, call 2 reads {b}, together {a + b}; without any tools, call 1 would read {none}")

print("\nmany tools: our seven definitions again and again, each under a new name")
for n in (7, 20, 40, 60):
    tools = [{**DEFINITIONS[SHOP[i % 7]], "name": f"{SHOP[i % 7]}_{i}"} for i in range(n)]
    bare = q(short(tools))
    p = prompt(tools) - none
    print(f"  {n:3} tools: bare {bare:6}, inside the template {p:6}, for two calls {2 * p:6}")

print("\na result with all fields of a real shop row, and one with the four fields that the answer needs")
full = {"id": 9912834, "uuid": "7c1f0a52-6c3e-4c1c-9d2b-4a1b7f0f4b11", "order": "D-73588", "status": "shipped", "status_code": 40, "status_changed_at": "2027-06-14T09:12:44Z", "day": "expected 2027-06-17", "created_at": "2027-06-10T18:03:10Z", "updated_at": "2027-06-14T09:12:44Z", "customer_id": "C-120", "currency": "EUR", "subtotal": 45, "tax_rate": 0.25, "tax_amount": 9, "discount": 0, "discount_code": None, "shipping_cost": 0, "total": 45, "payment_provider": "card", "payment_reference": "pay_8Hk2Jd0qLm", "payment_status": "captured", "warehouse_id": 3, "warehouse_zone": "B-14", "picker_id": 118, "carrier": "parcel", "carrier_service": "standard", "tracking_id": "PX4410023988SE", "tracking_url": "https://deskly.example/track/PX4410023988SE", "weight_grams": 840, "length_mm": 460, "width_mm": 160, "height_mm": 50, "customs_code": None, "gift_wrap": False, "gift_message": None, "source": "web", "items": "1 keyboard", "locale": "en", "risk_score": 0.02, "notes": None}
need = {k: full[k] for k in ("order", "items", "status", "day")}
print(f"  {len(full)} fields: {q(short(full))} qwen, {o(short(full))} o200k; {len(need)} fields: {q(short(need))} qwen, {o(short(need))} o200k")
print("  the row is an example that we wrote. The words before it must be “Say”.")
(AGENTS / "tools/raw/row40.json").write_text(json.dumps(full, indent=1))
