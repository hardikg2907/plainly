import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";
import { APPS, CAPACITY, TRIES, FIXED, DOUBLED, JITTER, SEEDS, UNLIMITED, DOUBLED_BUSY, DOUBLED_IDLE, JITTER_BUSY, LIB_TRIES, LIB_MONEY_TRIES, APP_TRIES, LAYERED, ONE_LAYER, LIB_MINUTES, HAND, HAND_FIT, HAND_LATE, TOKEN_LIMIT, CALL_TOKENS, REQUEST_LIMIT } from "../../lesson/scenes/fail.data";

const base: NodeId[] = ["question", "pages", "search", "prompt", "model", "answer"];
const stop = (at: NodeId): Pipe => ({ show: base, focus: at, past: base.slice(0, base.indexOf(at)) });

const n = (x: number) => x.toLocaleString("en-US");
/** "0, 1 and 3" */
const listed = (items: number[]) => `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
const CALLS_PER_SECOND = TOKEN_LIMIT / CALL_TOKENS;
const DEADLINE_WAITS = listed(HAND.waits);

const GIVEN = `import math
import random

# error codes that mean: your money or your quota is used up
money_codes = {"enforced_spend_limit_reached", "credit_balance_exhausted", "project_spend_limit_exceeded"}
`;

const PLAY = `def herd(way):
    # ${n(APPS)} apps call in second 0. The server answers ${CAPACITY} calls a second. Each app has at most ${TRIES} tries.
    chances = random.Random(1)
    waiting = {0: [1] * ${APPS}}
    served = 0
    load = {}
    second = 0
    while waiting:
        calls = waiting.pop(second, [])
        if calls:
            chances.shuffle(calls)
            load[second] = len(calls)
            served += min(${CAPACITY}, len(calls))
            for tried in calls[${CAPACITY}:]:
                if tried == ${TRIES}:
                    continue
                if way == "fixed wait":
                    pause = 1
                elif way == "exponential backoff":
                    pause = wait_time(tried, 1.0, 0)
                else:
                    pause = max(1, math.ceil(wait_time(tried, chances.random(), 0)))
                waiting.setdefault(second + int(pause), []).append(tried + 1)
        second += 1
    return served, load

for way in ["fixed wait", "exponential backoff", "exponential backoff with jitter"]:
    served, load = herd(way)
    print(way)
    for second in range(${JITTER.load.length}):
        calls = load.get(second, 0)
        print(f"{second:2} s {'#' * math.ceil(calls / 50):20} {calls}")
    print(served, "of ${APPS} got an answer,", sum(load.values()), "calls")
    print()

result, tried, seconds = send([(503, "server_is_overloaded", 0, 2)] * 3, [0.5, 0.5, 0.5], 3, 2, ${HAND.deadline})
print(f"One customer: {result} after {tried} tries and {seconds} seconds")
print("We can’t answer this right now. A person will reply.")`;

export const lesson: Lesson = {
  id: "fail", chapter: "basics", title: "Errors, retries and fallbacks", line: "What your app does when a call fails", minutes: 33, question: "fail",
  see: "Which failed calls to try again, how long to wait, and what your app does when the tries end.",
  builds: "The logic around a failed call in Python: try again or not, the wait, one deadline, and an action that runs once.",
  steps: [
    {
      id: "kinds", kind: "show", title: "Not every error passes",
      keep: "Some errors pass with time and some never do. A 429 can be either, so your code reads the error code too.",
      beats: [
        { say: "Say a customer of Deskly asks for a refund. Your app calls the model API, and after 30 seconds there is still no answer.\nDo you call again?", pic: "The customer’s message “I want my money back”, your app, and a call to the model API with a clock at 30 seconds. No reply.", panel: scene("failKinds", 0) },
        { say: "The obvious way is to call again at once, a few times.\nSometimes that works. But when does it help, and when does it only make things worse?", pic: "The same call goes out three times, one right after the other.", panel: scene("failKinds", 1) },
        { say: "Say too many calls reach the provider in one minute, and it refuses yours with status 429.\nA little later, the same call can work.", pic: "Yours comes back from the provider with the status 429. Later, the same call gets an answer.", panel: scene("failKinds", 2) },
        { say: "A provider limits what you may send in a minute.\nThis is its [[rate-limit|rate limit]], and one reason for a 429 is that you reached it.", pic: "The calls of one minute fill a box up to its limit. The next call is refused with 429.", panel: scene("failKinds", 3) },
        { say: "Sometimes no reply comes at all, and after a set time your app stops waiting.\nThis is a [[timeout|timeout]].", pic: "A call goes out, a clock runs to its end, and your app stops waiting.", panel: scene("failKinds", 4) },
        { say: "A timeout can pass too. So can a server error, such as 500, or an overloaded server, such as 503 or 529.", pic: "A group “can pass”: 429, a timeout, 500, 503 and 529.", panel: scene("failKinds", 5) },
        { say: "Other errors never pass. A wrong key fails each time, and so does a prompt that is too long.\nWaiting changes nothing, so stop and tell your team.", pic: "A second group, “never passes”: a wrong key with 401, and a prompt that is too long with 400.", panel: scene("failKinds", 6) },
        { say: "Now look at 429 again. It can say that you call too fast.\nIt can also say that your money is used up, and then no wait helps.", pic: "One status, 429, with two arrows: “too fast”, and “no money left”.", panel: scene("failKinds", 7) },
        { say: "So your code reads more than the status. The reply also holds an error code, a short name for what went wrong.\nThe code says whether to wait or to stop.", pic: "Two replies with status 429. The code rate_limit_exceeded leads to “wait”, and credit_balance_exhausted to “stop”.", panel: scene("failKinds", 8) },
        { say: "Money problems can also come with status 400 or 402.\nSo don’t look for them under 429 only.", pic: "In the group “never passes”, a used-up balance with 400, 402 and 429.", panel: scene("failKinds", 9) },
        { say: "Last, a call can work, with status 200, and still give no full answer: cut at the limit, or refused.\nThe [[stop-reason|stop reason]] tells you.", pic: "A third group, “200 OK, no full answer”: a reply with the stop reason max_tokens, and one with refusal.", panel: scene("failKinds", 10) },
      ],
    },
    {
      id: "askkind", kind: "choice",
      ask: "Your team changes a setting, and now each call names a model that does not exist. The reply is status 404. What should your code do?",
      options: ["Try again at once, as it may be a short fault", "Stop, and report that the request is wrong", "Wait longer each time, until the model is there"], ok: 1,
      miss: {
        0: "The next call names the same model, so it fails in the same way.",
        2: "Nothing changes while your code waits. Somebody has to repair the name.",
      },
      hint: "Can this call work later, when the request stays the same?",
      then: ["The request itself is wrong, so each try fails. Stop, and let your team see it."],
    },
    {
      id: "herd", kind: "show", title: "Everybody tries again at once",
      keep: `With a fixed wait of 1 second, only ${FIXED.served} of ${n(APPS)} apps got an answer. Exponential backoff waits longer before each new try.`,
      beats: [
        { say: "So some errors pass. How long should your app wait before it calls again?\nEach time your app sends the request, that is one try.", pic: "One call with a gap before the next try, and a question mark in the gap.", panel: scene("failHerd", 0) },
        { say: `Think of the server too. Say it can answer ${CAPACITY} calls a second, and it refuses all others.\nSay a refusal costs it nothing.`, pic: `A server with ${CAPACITY} places for one second. Calls above them bounce back.`, panel: scene("failHerd", 1) },
        { say: `Now say ${n(APPS)} apps call it in the same second.\nIt answers ${CAPACITY} of them, and ${n(APPS - CAPACITY)} get an error.`, pic: `A bar for second 0 with ${n(APPS)} calls. The part that the server answers, ${CAPACITY}, is marked.`, panel: scene("failHerd", 2) },
        { say: `Say each app has at most ${TRIES} tries, and waits 1 second after each refusal.\nSo the ${n(APPS - CAPACITY)} all come back together.`, pic: `A second bar for second 1, with ${n(FIXED.load[1]!)} calls.`, panel: scene("failHerd", 3) },
        { say: `The server answers ${CAPACITY} again, and ${n(FIXED.load[2]!)} come back. This goes on for ${FIXED.load.length} seconds.\nThen all the others have used their ${TRIES} tries.`, pic: `Bars for the seconds 0 to ${FIXED.last}: ${FIXED.load.map(n).join(", ")}. After them, nothing.`, panel: scene("failHerd", 4) },
        { say: `Only ${FIXED.served} of the ${n(APPS)} got an answer.\nThe other ${APPS - FIXED.served} got an error every time, and gave up.`, pic: `Under the bars: ${FIXED.served} answered, ${APPS - FIXED.served} gave up.`, panel: scene("failHerd", 5) },
        { say: "All the refused apps came back at the same moment.\nPeople call such a crowd a [[thundering-herd|thundering herd]].", pic: "The bars again. An arrow shows one large group that moves from each second to the next.", panel: scene("failHerd", 6) },
        { say: "So give the server more time: wait 1 second, then 2, then 4, then 8.\nThis is [[exponential-backoff|exponential backoff]]: each wait is twice the one before.", pic: "One app with its tries on a line of time. The gaps between them are 1, 2, 4 and 8 seconds.", panel: scene("failHerd", 7) },
      ],
    },
    {
      id: "guessbackoff", kind: "choice", guess: true,
      ask: `With exponential backoff, the ${n(APPS)} apps wait 1, 2, 4 and 8 seconds. How many get an answer now?`,
      options: [`About ${FIXED.served}, as with the fixed wait`, "About 750, as the server gets more time", `All ${n(APPS)}, as the waits are long enough`], ok: 0,
      miss: {},
      hint: "In which seconds do the apps call, and who calls then?",
      then: [`Again ${DOUBLED.served}. The apps that were refused together wait the same time, so they still come back together.`],
    },
    {
      id: "jitter", kind: "show", title: "Spread the tries",
      keep: "A random part in each wait, the jitter, spreads the tries. Your app never waits less than the server asks.",
      beats: [
        { say: `Here are the calls of each second with exponential backoff.\nApps call in seconds ${listed(DOUBLED_BUSY)}, and in no other second.`, pic: `Bars at the seconds ${listed(DOUBLED_BUSY)}: ${DOUBLED_BUSY.map((s) => n(DOUBLED.load[s]!)).join(", ")} calls. The seconds between them are empty.`, panel: scene("failJitter", 0) },
        { say: `The server can answer only in a second when somebody calls.\nThat is ${DOUBLED_BUSY.length} seconds, and ${DOUBLED_BUSY.length} × ${CAPACITY} is ${DOUBLED.served}.`, pic: `Each of the ${DOUBLED_BUSY.length} bars has a marked part of ${CAPACITY} answers. Together: ${DOUBLED.served}.`, panel: scene("failJitter", 1) },
        { say: "So longer waits are not enough. The apps must stop moving together.\nHow can they spread out, when they all failed at the same moment?", pic: "A crowd of apps at one point, with a question mark.", panel: scene("failJitter", 2) },
        { say: "Let chance pick each wait: some number of seconds, up to the doubled wait.\nThis random part is [[jitter|jitter]].", pic: "A longest wait of 8 seconds, and five apps that each pick a different wait below it.", panel: scene("failJitter", 3) },
        { say: `Now apps call in each of ${JITTER_BUSY} seconds, with no gap.\nAnd ${JITTER.served} of the ${n(APPS)} apps get an answer.`, pic: `Bars for the seconds 0 to ${JITTER.last}, with no gap: ${JITTER.load.map(n).join(", ")}. Under them: ${JITTER.served} answered.`, panel: scene("failJitter", 4) },
        { say: `The longest waits are still 1, 2, 4 and 8 seconds, and each app still has ${TRIES} tries.\nOnly one thing is new: chance picks each wait.`, pic: `Both sets of bars, one above the other: ${DOUBLED.served} and ${JITTER.served} answered.`, panel: scene("failJitter", 5) },
        { say: "One more rule. A refusal can say how long to wait, in a header such as `retry-after`.\nWait at least that long.", pic: "A reply with status 429 and the header retry-after: 2. The next try starts after 2 seconds or later.", panel: scene("failJitter", 6) },
      ],
    },
    {
      id: "askjitter", kind: "choice",
      ask: "A server refuses 300 of your calls at once, each with `retry-after: 20`. Your code waits exactly 20 seconds for each. What do you change?",
      options: ["Wait 10 seconds, so your calls come before others", "Add a short random time to the 20 seconds", "Nothing, as the server chose this time itself"], ok: 1,
      miss: {
        0: "That is less than the server asked for. The early try can be refused, and can count toward your limit.",
        2: "All 300 come back in the same second, and many can be refused again.",
      },
      hint: "When do the 300 calls arrive?",
      then: ["Wait at least 20 seconds, and spread the calls after that. Then they don’t all arrive in one second."],
    },
    {
      id: "twice", kind: "show", title: "Was it done or not?",
      keep: "After a timeout, you don’t know if the work was done. An action gets one idempotency key for all its tries.",
      beats: [
        { say: "A timeout differs from a refusal. Your app stopped waiting, but the server may still be working.\nYou don’t know if the work was done.", pic: "A call goes out. Your app stops waiting, and at the server a question mark stands.", panel: scene("failTwice", 0) },
        { say: "For a model call that only writes text, a new try does no harm, but you may pay twice.\nAnthropic charges a call that you cut off, if it was going to succeed.", pic: "Two tries of one model call, each with a price tag.", panel: scene("failTwice", 1) },
        { say: "Now the refund itself. Say Deskly’s app books it with a call to a payment service: 40 euros.", pic: "Your app, a call “refund 40 euros”, and a payment service.", panel: scene("failTwice", 2) },
        { say: "The service pays the 40 euros, but its answer gets lost on the way back.\nYour app sees only a timeout.", pic: "The payment service has paid 40 euros. Its reply stops halfway to your app.", panel: scene("failTwice", 3) },
        { say: "So the app tries again. The service sees a new request, and pays again.\nThe customer now has 80 euros.", pic: "A second request arrives. Two payments of 40 euros stand at the service.", panel: scene("failTwice", 4) },
        { say: "A longer wait would not repair this.\nThe service must know that both tries mean one and the same refund.", pic: "The two requests side by side, with “the same refund?” between them.", panel: scene("failTwice", 5) },
        { say: "So your code makes an id for this one refund, before the first try.\nThis is an [[idempotency-key|idempotency key]].", pic: "A tag with an id is made in your app, before any request goes out.", panel: scene("failTwice", 6) },
        { say: "Every try sends the same key. The service saves the key with the result.\nWhen the key comes again, it returns that result, and does not pay again.", pic: "Both tries carry the same tag. The service has one payment, and sends the saved result back.", panel: scene("failTwice", 7) },
        { say: "Your code makes the key and saves it, so it is still there after your app restarts.\nDon’t ask the model for it, as it can write another one each time.", pic: "The key is saved in your app, next to the refund that it belongs to.", panel: scene("failTwice", 8) },
        { say: "Payment services such as Stripe accept such a key.\nA call that only writes text needs none.", pic: "A request to a payment service with a key, and a request to a model without one.", panel: scene("failTwice", 9) },
      ],
    },
    {
      id: "asktwice", kind: "choice",
      ask: "One order has two lamps of 40 euros. The customer returns them one at a time. Your code makes the key from the order number and the amount. What happens?",
      options: ["Only one refund is paid, as both have one key", "Both are paid, as they are two separate requests", "The service returns an error and pays neither"], ok: 0,
      miss: {
        1: "The service can’t know that these are two refunds. It sees a key that it saved, and does not pay again.",
        2: "The first request brings a key that is new, so the service pays it.",
      },
      hint: "How does the service know that it has seen a refund before?",
      then: ["The second request has the same key, so the service returns the first result. Make each key name one return."],
    },
    {
      id: "ladder", kind: "show", title: "When the tries end",
      keep: "One deadline holds all tries and waits. When they run out, a fallback still gives the customer something true.",
      beats: [
        { say: `Think of the refund at the start. Your app waited 30 seconds, and that was only the first try.\nSay your customer waits ${HAND.deadline} seconds at most.`, pic: `A line of time. A first try of 30 seconds runs far past the customer, who stops at ${HAND.deadline}.`, panel: scene("failLadder", 0) },
        { say: "So the whole request needs one time limit, for all its tries and waits together.\nThis is its [[deadline|deadline]].", pic: "Short tries and waits lie on the line of time, and the deadline ends it.", panel: scene("failLadder", 1) },
        { say: "A timeout limits one try. The deadline limits all of them together.", pic: "A short mark over one try, “timeout”, and a long one over the whole line, “deadline”.", panel: scene("failLadder", 2) },
        { say: "When the tries or the time run out, your app still owes an answer.\nWhat can it give?", pic: "At the end of the line, the customer still waits, with a question mark.", panel: scene("failLadder", 3) },
        { say: "It can ask another model, perhaps at another provider.\nSuch a second way is a [[fallback|fallback]].", pic: "A second model below the first one. An arrow leads down to it.", panel: scene("failLadder", 4) },
        { say: "It can also show the help pages that the search found, with no written answer.\nThis fallback needs no model at all.", pic: "Below the second model: the found help page about refunds.", panel: scene("failLadder", 5) },
        { say: "Last, a form can send the message to a person.\nThen say what happened: “We can’t answer this right now. A person will reply.”", pic: "Below the page: a form for a person, and the message to the customer.", panel: scene("failLadder", 6) },
        { say: "Some apps also stop calling for a while, when nearly all their calls fail.\nThis is a [[circuit-breaker|circuit breaker]].", pic: "A switch between your app and the model. It is open, and calls go straight to the fallback.", panel: scene("failLadder", 7) },
      ],
    },
    {
      id: "askladder", kind: "choice",
      ask: "Every model call fails for an hour. A customer writes: “Cancel my order before it ships.” What does your app do?",
      options: ["Reply that it is done, and cancel when the model is back", "Send it to a person, and say it is not done yet", "Show the help page on orders, and close the chat"], ok: 1,
      miss: {
        0: "Nothing is cancelled, so the reply is false. The order may ship in that hour.",
        2: "A page about orders cancels nothing. The customer may think that it is done.",
      },
      hint: "What must still happen, and who can do it now?",
      then: ["No model can act now, so a person must. Say honestly that the order is not cancelled yet."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "An error that can pass gets a wait and a new try, inside one deadline. Then comes the fallback.",
      beats: [
        { say: "A customer asks for a refund.\nYour search finds the refund page, and your code builds the request.", pic: "The diagram. The box “Prompt” is marked. It is the request.", pipe: stop("prompt") },
        { say: "The model API does not answer in time.\nYour code sees a timeout, an error that can pass.", pic: "The box “Model” is marked. No reply comes back from it.", pipe: stop("model") },
        { say: "It waits, with exponential backoff and jitter, and tries again.\nBefore each wait, it checks the deadline.", pic: "The box “Model” stays marked, with a second try and a clock.", pipe: stop("model") },
        { say: "When the tries or the time run out, it takes the fallback, and says honestly what happened.", pic: "The box “Answer” is marked. It holds the fallback and its message.", pipe: stop("answer") },
        { say: "And when Deskly books the refund, all its tries carry one idempotency key.", pic: "Next to the box “Answer”, one refund with one key.", pipe: stop("answer") },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know which calls to try again, how to wait, and what to do when the tries end.\nNext, you calculate times and limits, and build it." },
    {
      id: "why", kind: "show", title: "The library tries too",
      keep: `The Python libraries of Anthropic and OpenAI already make ${LIB_TRIES} tries. Tries of several layers multiply, so let one layer try again.`,
      beats: [
        { say: "Why not just try again at once?\nWhen a server is full, that sends it even more calls, just when it can take the fewest.", pic: "A full server, and the refused calls come straight back to it, on top of new ones.", panel: scene("failWhy", 0) },
        { say: "You seldom write the HTTP request yourself.\nThe Python libraries of Anthropic and OpenAI already try again for you.", pic: "Your code calls a library, and the library sends the request.", panel: scene("failWhy", 1) },
        { say: `With their default settings, both make ${LIB_TRIES} tries for one call.\nThey wait between two tries, and longer the second time.`, pic: `Under one call: ${LIB_TRIES} tries, with a short wait and then a longer one.`, panel: scene("failWhy", 2) },
        { say: "They try again after a 429, a server error or a timeout.\nThey don’t try again after a wrong key or a wrong request.", pic: "Two lists: the errors that the library tries again, and those that it does not.", panel: scene("failWhy", 3) },
        { say: `One surprise: in our test, they made ${LIB_MONEY_TRIES} tries even when the money was used up.\nOnly a header of the server stopped them, \`x-should-retry: false\`.`, pic: `A 429 for a used-up balance: ${LIB_MONEY_TRIES} tries. With the header x-should-retry: false, 1 try.`, panel: scene("failWhy", 4) },
        { say: `By default, their timeout is ${LIB_MINUTES} minutes, so ${LIB_TRIES} tries can take half an hour.\nAnd they set no deadline for the whole call. Set both yourself.`, pic: `${LIB_TRIES} tries of ${LIB_MINUTES} minutes each on a line, ${LIB_TRIES * LIB_MINUTES} minutes in all, with no deadline.`, panel: scene("failWhy", 5) },
        { say: `Now say your app has its own loop of ${APP_TRIES} tries around the library, and the server is down.\nHow many requests go out?`, pic: `A loop of your app, ${APP_TRIES} tries, around the library with its ${LIB_TRIES} tries.`, panel: scene("failWhy", 6) },
        { say: `Each try of your loop starts ${LIB_TRIES} tries of the library, so ${APP_TRIES} × ${LIB_TRIES} = ${APP_TRIES * LIB_TRIES}.\nIn our test, ${LAYERED} requests arrived.`, pic: `A tree: ${APP_TRIES} tries of your app, each with ${LIB_TRIES} requests under it, ${LAYERED} in all.`, panel: scene("failWhy", 7) },
        { say: "A gateway, a server between your app and the providers, can add tries of its own.\nThen the numbers multiply once more.", pic: "A third layer, the gateway, between the library and the provider.", panel: scene("failWhy", 8) },
        { say: `So let only one layer try again.\nIn both libraries, \`max_retries=0\` turns their tries off. In our test, your loop then sent ${ONE_LAYER} requests.`, pic: "Three layers, and only one of them is marked as the one that tries again.", panel: scene("failWhy", 9) },
      ],
    },
    {
      id: "askmany", kind: "number",
      ask: "A job makes 4 tries, its library makes 4 too, and a gateway makes 2. The server is down. How many requests arrive for one job?",
      value: 32, tolerance: 0, unit: "requests",
      hint: "Each try of one layer runs all the tries of the layer below it.",
      then: ["4 × 4 × 2 = 32. One layer with 4 tries would send 4."],
    },
    {
      id: "deadline", kind: "show", title: "The deadline, by hand",
      keep: "Before each wait: time so far, plus the wait, plus one try, must not pass the deadline.",
      beats: [
        { say: `Take a deadline of ${HAND.deadline} seconds and a timeout of ${HAND.timeout} seconds for each try.\nThe waits are ${DEADLINE_WAITS} seconds.`, pic: `A line of ${HAND.deadline} seconds. Next to it: a try of ${HAND.timeout} seconds, and waits of ${DEADLINE_WAITS}.`, panel: scene("failDeadline", 0) },
        { say: `Count the worst case, where each try fails only after its full ${HAND.timeout} seconds.\nSo try 1 ends at second ${HAND_FIT[0]}.`, pic: `The first try on the line, from 0 to ${HAND_FIT[0]}.`, panel: scene("failDeadline", 1) },
        { say: `Wait ${HAND.waits[0]} second, and try 2 ends at ${HAND_FIT[1]}.\nWait ${HAND.waits[1]} seconds, and try 3 ends at ${HAND_FIT[2]}.`, pic: `The line with waits and tries: tries end at ${listed(HAND_FIT)}.`, panel: scene("failDeadline", 2) },
        { say: `Now a wait of ${HAND.waits[2]} and a try of ${HAND.timeout} would end at ${HAND_LATE}.\nThat is too late, so only ${HAND_FIT.length} tries fit.`, pic: `A fourth try, drawn past the end of the line at ${HAND.deadline}, with a cross.`, panel: scene("failDeadline", 3) },
        { say: "So check before each wait: the time so far, plus the wait, plus one try.\nWhen that passes the deadline, take the fallback.", pic: "The sum “time so far + wait + one try” next to the deadline.", panel: scene("failDeadline", 4) },
        { say: "The same check handles `retry-after`. Say the server asks for 90 seconds.\nThat can’t fit, so take the fallback at once.", pic: "A wait of 90 seconds runs far past the end of the line. An arrow goes to the fallback.", panel: scene("failDeadline", 5) },
      ],
    },
    {
      id: "askdeadline", kind: "number",
      ask: "Now the deadline is 20 seconds, a try takes up to 3, and the waits are 1, 2, 4 and 8 seconds. How many tries fit?",
      value: 4, tolerance: 0, unit: "tries",
      hint: "Add one wait and one try at a time, and stop before you pass 20.",
      then: ["The tries end at seconds 3, 7, 12 and 19. A fifth one would end at 30, so 4 tries fit."],
    },
    {
      id: "limit", kind: "show", title: "A limit in tokens",
      keep: "Of your limits, the first one that you reach decides. A queue in your app keeps you under it.",
      beats: [
        { say: "It is better to stay under the rate limit than to handle a 429.\nOne limit counts requests a minute, and another counts tokens a minute.", pic: "Two counters for one minute: requests and tokens.", panel: scene("failLimit", 0) },
        { say: `Say your limit is ${n(TOKEN_LIMIT)} input tokens a minute, and each call has ${n(CALL_TOKENS)}.\n${n(TOKEN_LIMIT)} ÷ ${n(CALL_TOKENS)} is ${CALLS_PER_SECOND}, so ${CALLS_PER_SECOND} calls a minute fit.`, pic: `The counter of tokens with ${CALLS_PER_SECOND} calls of ${n(CALL_TOKENS)} tokens in it. It is full.`, panel: scene("failLimit", 1) },
        { say: `Say you may also send ${REQUEST_LIMIT} requests a minute. You never get there, because the tokens stop you at ${CALLS_PER_SECOND}.\nThe first limit that you reach decides.`, pic: `The counter of tokens is full. The counter of requests holds ${CALLS_PER_SECOND} of ${REQUEST_LIMIT}.`, panel: scene("failLimit", 2) },
        { say: "A provider can also check shorter spans. Anthropic says that 60 requests a minute may be enforced as 1 a second.\nSo a short burst can fail.", pic: "Many calls in one second of the minute. Some are refused, although the minute is not full.", panel: scene("failLimit", 3) },
        { say: "So put your calls in a queue of your own, where each one waits its turn.\nThen send them at a steady pace under the limit.", pic: "Calls wait in a line in your app, and leave it one at a time, with equal gaps.", panel: scene("failLimit", 4) },
        { say: "Don’t hurry after a 429: OpenAI says that a refused request can count toward your limit too.", pic: "A refused call still takes a place in the counter.", panel: scene("failLimit", 5) },
        { say: "Providers don’t all count tokens in the same way.\nSo read the page of yours about its limits.", pic: "Two providers with their own counters for tokens.", panel: scene("failLimit", 6) },
      ],
    },
    {
      id: "asklimit", kind: "number",
      ask: "Your limits are 40,000 input tokens and 30 requests a minute. Each call has 800 input tokens. How many calls a minute can you send?",
      value: 30, tolerance: 0, unit: "calls",
      hint: "First find what each limit allows on its own.",
      then: ["Tokens allow 40,000 ÷ 800 = 50 calls, and requests allow 30. You reach 30 first."],
    },
    {
      id: "seconds", kind: "show", title: "The herd, second by second",
      keep: "Jitter fills the seconds that exponential backoff alone leaves empty. The limit on tries and the cost of a refusal matter too.",
      beats: [
        { say: `Back to the ${n(APPS)} apps. Here is each second, for exponential backoff without jitter and with it.`, pic: `Two rows of bars over the seconds 0 to ${JITTER.last}, one without jitter and one with it.`, panel: scene("failSeconds", 0) },
        { say: `Without jitter, the server has nothing to do in ${DOUBLED_IDLE} of the ${DOUBLED.load.length} seconds.\nMeanwhile, hundreds of apps still wait for an answer.`, pic: `In the first row, the ${DOUBLED_IDLE} empty seconds are marked.`, panel: scene("failSeconds", 1) },
        { say: `With jitter, the first waits are short, so seconds 2 and 3 still have ${JITTER.load[2]} and ${JITTER.load[3]} calls.\nLater calls are few and spread out.`, pic: `In the second row, the calls fall from ${n(JITTER.load[0]!)} in second 0 to ${n(JITTER.load.at(-1)!)} in second ${JITTER.last}.`, panel: scene("failSeconds", 2) },
        { say: `Still, ${APPS - JITTER.served} apps got no answer, as all their ${TRIES} tries failed.\nIn ${SEEDS.runs} runs with other random numbers, ${SEEDS.low} to ${SEEDS.high} apps got one.`, pic: `Under the second row: ${APPS - JITTER.served} gave up. In ${SEEDS.runs} runs: ${SEEDS.low} to ${SEEDS.high} answered.`, panel: scene("failSeconds", 3) },
        { say: `Now let each app try as often as it needs. Then all ${n(APPS)} get an answer in every way.\nWith the fixed wait, the last one comes in second ${UNLIMITED.fixed.last}. With jitter, in second ${UNLIMITED.jitter.last}.`, pic: `With no limit on tries: the fixed wait ends at second ${UNLIMITED.fixed.last}, jitter at ${UNLIMITED.jitter.last}, exponential backoff alone at ${UNLIMITED.doubled.last}.`, panel: scene("failSeconds", 4) },
        { say: `But the fixed wait sends ${n(UNLIMITED.fixed.calls)} calls for this, and jitter only ${n(UNLIMITED.jitter.calls)}.`, pic: `Two totals of calls: ${n(UNLIMITED.fixed.calls)} with the fixed wait, and ${n(UNLIMITED.jitter.calls)} with jitter.`, panel: scene("failSeconds", 5) },
        { say: "Here a refusal costs the server nothing. A real server spends some work on each one.\nSo each extra call takes work away from the calls that it could answer.", pic: "The server, with a small part of its work spent on refused calls.", panel: scene("failSeconds", 6) },
        { say: "A crowd can form after a restart too. In 2025, Cloudflare restarted a failed service, and all open dashboards called at once.", pic: "Many dashboards call one service in the same moment after it starts again.", panel: scene("failSeconds", 7) },
        { say: "Their API became unstable again.\nOne repair that Cloudflare named was a random delay: jitter.", pic: "The same calls, spread over several seconds.", panel: scene("failSeconds", 8) },
      ],
    },
    {
      id: "askherd", kind: "number",
      ask: `Say 600 apps call at once, and the server answers ${CAPACITY} a second. Each app has 3 tries and waits exactly 2 seconds. How many get an answer?`,
      value: 300, tolerance: 0, unit: "apps",
      hint: "In how many seconds does somebody call?",
      then: [`The apps call in 3 seconds: 0, 2 and 4. The server answers ${CAPACITY} in each, so 300. The other 300 give up.`],
    },
    {
      id: "broken", kind: "show", title: "A stream that breaks",
      keep: "A stream can break after status 200, sometimes without an error. Without its last event, the answer is not complete.",
      beats: [
        { say: "With [[streaming|streaming]], the answer comes in parts.\nSo an error can come after status 200, in the middle of the text.", pic: "An answer arrives part by part after “200 OK”, and then an error arrives.", panel: scene("failBroken", 0) },
        { say: "Your customer has read half an answer.\nKeep it and mark it as not complete, or start again and replace it.", pic: "Two choices for a half answer: kept with the mark “not complete”, or replaced by a new one.", panel: scene("failBroken", 1) },
        { say: "Say your app asked for JSON, and the stream stops halfway.\nNever go on from half a JSON. Throw it away, and ask again.", pic: "A JSON that stops in the middle, with a cross, and a new request.", panel: scene("failBroken", 2) },
        { say: "An error in a stream may not stop your code.\nIn our test, OpenAI’s library handed it over as one more event of the stream.", pic: "A row of events. The last one has the type error, and the code reads on as before.", panel: scene("failBroken", 3) },
        { say: "A stream can also end too early with no error at all.\nIn our test, neither library raised one.", pic: "A row of events that stops early. No error stands after it.", panel: scene("failBroken", 4) },
        { say: "So check that the last event arrived, the one that ends the message.\nWithout it, treat the answer as cut.", pic: "Two rows of events: one ends with the closing event, one does not and is marked as cut.", panel: scene("failBroken", 5) },
      ],
    },
    {
      id: "askbroken", kind: "choice",
      ask: "A stream stops after `{\"refund_euros\": 4`. A teammate’s code adds the missing `}` and reads it. What is wrong with that?",
      options: ["Nothing, as the JSON is valid with the `}` added", "The number can be cut: 4 can be the start of 40", "Nothing more, once it also passes a schema check"], ok: 1,
      miss: {
        0: "A JSON can be valid and wrong. The stream may have stopped inside the number.",
        2: "The mended JSON passes a schema too. Its form is right, and its value can still be wrong.",
      },
      hint: "Where exactly did the stream stop?",
      then: ["A stream can stop anywhere, also inside a number. So drop a half JSON, and ask again."],
    },
    {
      id: "untested", kind: "show", title: "A fallback that nobody tested",
      keep: "Test a fallback before you need it, with your test set and a small share of normal calls.",
      beats: [
        { say: "Your fallback runs only on bad days.\nSo how do you know that it works?", pic: "The second model below the first one, with a question mark. No call goes to it.", panel: scene("failUntested", 0) },
        { say: "Another model is another product.\nIt can answer in another form, or miss a rule that your first model follows.", pic: "Two answers to one request. The second has another form.", panel: scene("failUntested", 1) },
        { say: "Its API can differ too, with other field names, or settings that it refuses.", pic: "Two requests with different field names.", panel: scene("failUntested", 2) },
        { say: "So run your [[test-set|test set]] on the fallback, as on the first model.", pic: "The same test set goes to both models.", panel: scene("failUntested", 3) },
        { say: "Then send it a small share of your normal calls.\nSo a fault shows on a good day, and not on the worst one.", pic: "Most calls go to the first model, and a few go to the second.", panel: scene("failUntested", 4) },
        { say: "It needs room too: in its rate limit, because on a bad day all calls go to it. And in what is left of your deadline.", pic: "All calls go to the second model, next to its limit and the line of the deadline.", panel: scene("failUntested", 5) },
        { say: "A gateway, such as LiteLLM, can switch to a fallback for you.\nYou still have to test where it switches to.", pic: "The gateway sends a call to the second model when the first one fails.", panel: scene("failUntested", 6) },
        { say: "A provider’s own fallback setting can be narrow. Anthropic’s acts only after a [[refusal|refusal]].\nA 429 or an overload comes back to you.", pic: "A refusal goes to another model. A 429 and an overload go back to your app.", panel: scene("failUntested", 7) },
      ],
    },
    {
      id: "askfallback", kind: "choice",
      ask: "Your deadline is 13 seconds. A try on your first model takes up to 3, and your second model up to 5. You make 3 tries, with waits of 1 and 2. What do you change?",
      options: ["Nothing, as all 3 tries fit in the deadline", "Make 2 tries on the first model, and not 3", "Double the waits, so the first model recovers"], ok: 1,
      miss: {
        0: "They fit, but then the second model starts at second 12 and can end at 17. It is too late.",
        2: "Longer waits take more time, so even less is left for the second model.",
      },
      hint: "At which second can the second model start, and when can it end?",
      then: ["With 2 tries, the first model ends at second 7, and the second model at 12 at the latest."],
    },
    {
      id: "build", kind: "build", title: "Build the logic around a failed call", keep: "You wrote when to try again, how long to wait, when to stop, and how an action runs once.",
      task: [
        "`try_again(status, code)` says if an error can pass. `wait_time(tried, chance, asked)` gives the seconds before the next try.",
        "`send(answers, chances, most_tries, timeout, deadline)` plays the tries of one request, and stops in time. `refunds(requests)` pays each key once.",
        "Time is only a number here, so nothing really waits.",
      ],
      given: GIVEN,
      parts: [
        {
          title: "Try again, or not",
          say: "`status` is the number of the error, and `code` its short name. `money_gone` is true when the code is about money. Status 408, a request that took too long, and 500 or more can pass. Status 429 has two meanings. When is a 429 worth another try?",
          code: "def try_again(status, code):\n    money_gone = code in money_codes\n    too_fast = ___\n    server_trouble = status == 408 or status >= 500\n    return too_fast or server_trouble\n",
          fill: ["status == 429 and not money_gone"],
          python: [
            { code: "money_gone = code in money_codes", means: "`in` asks whether `code` is one of the codes in the given list." },
          ],
          tests: [
            { why: "Too many calls in a minute: wait and try again", call: "try_again(429, 'rate_limit_exceeded')", want: "True" },
            { why: "The money is used up: waiting does not help", call: "try_again(429, 'credit_balance_exhausted')", want: "False" },
            { why: "The server is overloaded", call: "try_again(529, 'overloaded_error')", want: "True" },
            { why: "A wrong request fails each time", call: "try_again(400, 'invalid_request_error')", want: "False" },
            { why: "A wrong key fails each time", call: "try_again(401, 'authentication_error')", want: "False" },
            { why: "The request took too long", call: "try_again(408, 'timed_out')", want: "True" },
          ],
          hint: "Two things must be true: the status is 429, and the money is not gone. `and` joins two things that must both be true, and `not` turns true into false.",
        },
        {
          title: "How long to wait",
          say: "The longest wait doubles with each try: 1, 2, 4 seconds, and never more than 32. `chance`, a random number from 0 to 1, takes a part of it. `asked` is what the server asked for, or 0. You never wait less than that. How long do you wait?",
          code: "def wait_time(tried, chance, asked):\n    doubled = 2 ** (tried - 1)\n    own = min(doubled, 32) * chance\n    return ___\n",
          fill: ["max(own, asked)"],
          python: [
            { code: "doubled = 2 ** (tried - 1)", means: "Two stars mean “to the power of”: `2 ** 3` is 2 × 2 × 2." },
            { code: "min(doubled, 32)", means: "`min` gives the smaller of two numbers, and `max` gives the larger one." },
          ],
          tests: [
            { why: "After the third try, the whole wait: 4 seconds", call: "wait_time(3, 1.0, 0)", want: "4.0" },
            { why: "The same, with half of it", call: "wait_time(3, 0.5, 0)", want: "2.0" },
            { why: "Your own wait never passes 32 seconds", call: "wait_time(10, 1.0, 0)", want: "32.0" },
            { why: "The server asks for 20 seconds, which is longer", call: "wait_time(1, 0.5, 20)", want: "20" },
            { why: "The server asks for 3 seconds, and your wait is longer", call: "wait_time(4, 1.0, 3)", want: "8.0" },
          ],
          hint: "Of your own wait and the wait that the server asked for, take the longer one.",
        },
        {
          title: "One deadline for all tries",
          say: "`answers` says what happens at each try: status, code, the asked wait, and the seconds that it takes. `now` counts the seconds. A try stops after `timeout` seconds. Before you wait, check that the next try still fits. When is it too late?",
          code: "def send(answers, chances, most_tries, timeout, deadline):\n    now = 0\n    for tried in range(1, most_tries + 1):\n        status, code, asked, seconds = answers[tried - 1]\n        if seconds > timeout:\n            status, code = 408, \"timed_out\"\n        now = now + min(seconds, timeout)\n        if status == 200:\n            return \"answer\", tried, now\n        if not try_again(status, code):\n            return \"stop\", tried, now\n        if tried < most_tries:\n            pause = wait_time(tried, chances[tried - 1], asked)\n            too_late = ___\n            if too_late:\n                return \"fallback\", tried, now\n            now = now + pause\n    return \"fallback\", most_tries, now\n",
          fill: ["now + pause + timeout > deadline"],
          python: [
            { code: "for tried in range(1, most_tries + 1):", means: "This runs the lines below once for each try: 1, 2, 3, up to `most_tries`." },
            { code: "status, code, asked, seconds = answers[tried - 1]", means: "This takes the four values of one try out of the list, which counts from 0." },
          ],
          tests: [
            { why: "By hand: tries of 2 seconds, waits of 1 and 2, a deadline of 10", call: "send([(503, 'x', 0, 2)] * 6, [1, 1, 1, 1, 1, 1], 6, 2, 10)", want: "('fallback', 3, 9)" },
            { why: "A deadline of 14: the wait of 4 fits, but not the try after it", call: "send([(503, 'x', 0, 2)] * 6, [1, 1, 1, 1, 1, 1], 6, 2, 14)", want: "('fallback', 3, 9)" },
            { why: "The second try works", call: "send([(429, 'rate_limit_exceeded', 0, 1), (200, '', 0, 2)], [1, 1], 3, 2, 10)", want: "('answer', 2, 4)" },
            { why: "The server asks for 90 seconds: take the fallback at once", call: "send([(429, 'rate_limit_exceeded', 90, 1)] * 3, [1, 1, 1], 3, 2, 10)", want: "('fallback', 1, 1)" },
            { why: "The money is used up: stop after one try", call: "send([(429, 'credit_balance_exhausted', 0, 1)] * 3, [1, 1, 1], 3, 2, 10)", want: "('stop', 1, 1)" },
            { why: "A slow try stops at the timeout, and the next one works", call: "send([(200, '', 0, 30), (200, '', 0, 1)], [1, 1], 3, 2, 10)", want: "('answer', 2, 4)" },
            { why: "All tries are used", call: "send([(503, 'x', 0, 1)] * 3, [1, 1, 1], 3, 2, 100)", want: "('fallback', 3, 6)" },
          ],
          hint: "The next try can end this late: the time so far, plus the wait, plus its own timeout. It does not fit when that is more than the deadline.",
        },
        {
          title: "Do it once",
          say: "Now the payment service. `done` keeps each key that it saw, with its amount. When a key is there already, nothing is paid again. A key that comes back with another amount is a mistake, so say so. How do you know that a key was used before?",
          code: "def refund(done, paid, key, amount):\n    used_before = ___\n    if used_before:\n        if done[key] != amount:\n            return \"other amount\"\n        return \"already done\"\n    paid.append(amount)\n    done[key] = amount\n    return \"paid\"\n\ndef refunds(requests):\n    done, paid = {}, []\n    answers = [refund(done, paid, key, amount) for key, amount in requests]\n    return answers, sum(paid)\n",
          fill: ["key in done"],
          python: [
            { code: "paid.append(amount)", means: "This adds the amount to the list of payments, and `sum(paid)` adds them all up." },
          ],
          tests: [
            { why: "The same request twice: 40 euros are paid once", call: "refunds([('r-17', 40), ('r-17', 40)])", want: "(['paid', 'already done'], 40)" },
            { why: "Two refunds of the same amount: both are paid", call: "refunds([('r-17', 40), ('r-18', 40)])", want: "(['paid', 'paid'], 80)" },
            { why: "The same key with another amount is refused", call: "refunds([('r-17', 40), ('r-17', 90)])", want: "(['paid', 'other amount'], 40)" },
          ],
          hint: "The key decides, and not the amount: is this key saved in `done` already?",
        },
      ],
      play: PLAY,
      tries: {
        say: "Try another line. A press puts it last and runs it.",
        lines: [
          { name: "one key for both tries", code: "print(refunds([(\"r-17\", 40), (\"r-17\", 40)]))" },
          { name: "a new key for each try", code: "print(refunds([(\"try-1\", 40), (\"try-2\", 40)]))" },
          { name: "the server asks for 90 seconds", code: "print(send([(429, \"rate_limit_exceeded\", 90, 1)] * 3, [1, 1, 1], 3, 2, 10))" },
          { name: "a deadline of 20 seconds", code: "print(send([(503, \"x\", 0, 2)] * 6, [1] * 6, 6, 2, 20))" },
        ],
      },
      starter: "def try_again(status, code):\n    # True when the error can pass with time\n    return status >= 400\n\ndef wait_time(tried, chance, asked):\n    # seconds before the next try: doubled, at most 32, a part by chance, never less than asked\n    return 1\n\ndef send(answers, chances, most_tries, timeout, deadline):\n    # \"answer\", \"stop\" or \"fallback\", with the number of tries and the seconds\n    return \"answer\", 1, 0\n\ndef refunds(requests):\n    # \"paid\", \"already done\" or \"other amount\" for each, and the money that was paid\n    return [\"paid\"] * len(requests), sum(amount for key, amount in requests)\n",
      tests: [
        { why: "Too many calls in a minute: wait and try again", call: "try_again(429, 'rate_limit_exceeded')", want: "True" },
        { why: "The money is used up: waiting does not help", call: "try_again(429, 'enforced_spend_limit_reached')", want: "False" },
        { why: "After the third try, the whole wait: 4 seconds", call: "wait_time(3, 1.0, 0)", want: "4.0" },
        { why: "The server asks for 20 seconds", call: "wait_time(1, 0.5, 20)", want: "20" },
        { why: "By hand: tries of 2 seconds, waits of 1 and 2, a deadline of 10", call: "send([(503, 'x', 0, 2)] * 6, [1, 1, 1, 1, 1, 1], 6, 2, 10)", want: "('fallback', 3, 9)" },
        { why: "The server asks for 90 seconds: take the fallback at once", call: "send([(429, 'rate_limit_exceeded', 90, 1)] * 3, [1, 1, 1], 3, 2, 10)", want: "('fallback', 1, 1)" },
        { why: "The same request twice: 40 euros are paid once", call: "refunds([('r-17', 40), ('r-17', 40)])", want: "(['paid', 'already done'], 40)" },
        { why: "Two refunds of the same amount: both are paid", call: "refunds([('r-17', 40), ('r-18', 40)])", want: "(['paid', 'paid'], 80)" },
      ],
      hints: [
        "A 429 is worth another try only when the money is not gone. For the wait, take the longer of yours and the asked one.",
        "A try does not fit when the time so far, plus the wait, plus the timeout is more than the deadline.",
        "A refund runs only when its key is not in `done`.",
      ],
      solution: "def try_again(status, code):\n    money_gone = code in money_codes\n    too_fast = status == 429 and not money_gone\n    server_trouble = status == 408 or status >= 500\n    return too_fast or server_trouble\n\ndef wait_time(tried, chance, asked):\n    doubled = 2 ** (tried - 1)\n    own = min(doubled, 32) * chance\n    return max(own, asked)\n\ndef send(answers, chances, most_tries, timeout, deadline):\n    now = 0\n    for tried in range(1, most_tries + 1):\n        status, code, asked, seconds = answers[tried - 1]\n        if seconds > timeout:\n            status, code = 408, \"timed_out\"\n        now = now + min(seconds, timeout)\n        if status == 200:\n            return \"answer\", tried, now\n        if not try_again(status, code):\n            return \"stop\", tried, now\n        if tried < most_tries:\n            pause = wait_time(tried, chances[tried - 1], asked)\n            too_late = now + pause + timeout > deadline\n            if too_late:\n                return \"fallback\", tried, now\n            now = now + pause\n    return \"fallback\", most_tries, now\n\ndef refund(done, paid, key, amount):\n    used_before = key in done\n    if used_before:\n        if done[key] != amount:\n            return \"other amount\"\n        return \"already done\"\n    paid.append(amount)\n    done[key] = amount\n    return \"paid\"\n\ndef refunds(requests):\n    done, paid = {}, []\n    answers = [refund(done, paid, key, amount) for key, amount in requests]\n    return answers, sum(paid)\n",
      then: [
        `The three ways gave ${FIXED.served}, ${DOUBLED.served} and ${JITTER.served}. Which argument of \`wait_time\` makes the third one differ?`,
        "It is `chance`. With 1.0 for every app, all of them wait the same time and come back together.",
      ],
    },
  ],
  links: [
    { title: "Exponential Backoff and Jitter", from: "Marc Brooker, AWS", url: "https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/", type: "Article", level: "Easy", length: "about 5 minutes", why: "Graphs of the calls with and without jitter. Its example is a database, not a model.", part: "The whole article.", ask: "Why does exponential backoff alone still send calls in groups?" },
    { title: "Idempotent requests", from: "Stripe docs", url: "https://docs.stripe.com/api/idempotent_requests", type: "Docs", level: "Easy", length: "one short page", why: "How a real payment service treats a key that comes back.", part: "The whole page.", ask: "What happens when a key comes back with other data?" },
    { title: "Addressing Cascading Failures", from: "Google, Site Reliability Engineering", url: "https://sre.google/sre-book/addressing-cascading-failures/", type: "Article", level: "Medium", length: "about 10 minutes", why: "How retries can keep a server down, and a limit on retries for a whole system.", part: "“Retries”", ask: "How can one click become 64 tries?" },
    { title: "Outage of the dashboard and API, September 2025", from: "Cloudflare blog", url: "https://blog.cloudflare.com/deep-dive-into-cloudflares-sept-12-dashboard-and-api-outage/", type: "Article", level: "Medium", length: "a short report", why: "A real crowd after a restart, told by the people who had it.", part: "The part about the restart of the Tenant Service.", ask: "Why did the service fail a second time?" },
  ],
  sources: [
    { title: "Errors", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/api/errors", year: 2026, backs: "The statuses of errors, two meanings of a 429, the tries of the library, and errors after status 200." },
    { title: "Error codes", from: "OpenAI docs", url: "https://developers.openai.com/api/docs/guides/error-codes", year: 2026, backs: "Retrying billing and quota errors does not help. A timeout does not say if the server finished." },
    { title: "Rate limits", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/api/rate-limits", year: 2026, backs: "Limits count requests and tokens a minute, and can be enforced over shorter spans." },
    { title: "How do I pay for my Claude API usage?", from: "Anthropic help center", url: "https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage", year: 2026, backs: "A call that you cut off is still charged when it was going to succeed." },
    { title: "Addressing Cascading Failures", from: "Google, Site Reliability Engineering", url: "https://sre.google/sre-book/addressing-cascading-failures/", year: 2016, backs: "Waits should be random and grow, and tries of several layers multiply." },
    { title: "Idempotent requests", from: "Stripe docs", url: "https://docs.stripe.com/api/idempotent_requests", year: 2026, backs: "The client makes the key, and a repeated key returns the saved result." },
  ],
};
