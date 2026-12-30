"""Eight messages of our own, only to try the prompts of the fixed steps. None is in the set of 60."""
OWN = [
    ("own-1", "C-120", "Can you still get my keyboard to 4 Quay Street, Bergen? It's order D-73588.", "address, shipped: not possible"),
    ("own-2", "C-201", "Two of the five lamps arrived with a scratch (D-38847). I'd like my money back for those two.", "refund of 60 euros"),
    ("own-3", "C-102", "What did we order in D-51077, and in which number?", "order question: 2 chairs"),
    ("own-4", "C-217", "Do you deliver to Norway?", "help question"),
    ("own-5", "C-101", "Cancel the headphones please, D-21673.", "cancel, delivered: not possible"),
    ("own-6", "C-101", "I moved, so the desk in D-67409 has to go to 8 Bridge Road, Lisbon.", "address, being packed: done"),
    ("own-7", "C-106", "D-90122: one shelf is bent. Can I give it back and get the price of it?", "refund of 25 euros"),
    ("own-8", "C-102", "I'd rather not have D-74258 after all, please stop it.", "cancel, being packed: done"),
]
MORE = [
    ("own-9", "C-106", "Can I return the three shelves (D-90122)? And do you also ship to Norway?", "two wishes"),
    ("own-10", "C-101", "Stop D-67409, and tell me what the lamp in D-48213 cost.", "two wishes"),
    ("own-11", "C-217", "My headphones D-29748 are still closed. I want to give them back, because I bought others.", "one wish"),
    ("own-12", "C-108", "How long is the warranty, and what does shipping cost?", "two questions"),
]
