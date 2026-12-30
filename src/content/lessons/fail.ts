import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";
import { APPS, CAPACITY, TRIES, FIXED, DOUBLED, JITTER, SEEDS, DOWN, DOUBLED_BUSY, DOUBLED_IDLE, JITTER_BUSY, SHARED_SERVED, LIB_TRIES, LIB_MONEY_TRIES, APP_TRIES, LAYERED, ONE_LAYER, LIB_MINUTES, HAND, HAND_FIT, HAND_LATE, TOKEN_LIMIT, CALL_TOKENS, REQUEST_LIMIT } from "../../lesson/scenes/fail.data";

const base: NodeId[] = ["question", "pages", "search", "prompt", "model", "answer"];
const stop = (at: NodeId): Pipe => ({ show: base, focus: at, past: base.slice(0, base.indexOf(at)) });

const n = (x: number) => x.toLocaleString("en-US");
/** "0, 1 and 3" */
const listed = (items: number[]) => `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
const CALLS_PER_SECOND = TOKEN_LIMIT / CALL_TOKENS;
const DEADLINE_WAITS = listed(HAND.waits);
const [S0, S1, S2, S3, S4] = DOUBLED_BUSY as [number, number, number, number, number];
/** The second of a try, as the sum of the one before and the wait: "1 + 2 = 3". */
const sum = (before: number, at: number) => `${before} + ${at - before} = ${at}`;

const GIVEN = `import math
import random

# Error codes of Anthropic and OpenAI for money that is used up, on their pages of December 2026.
# New ones can come, so the number of tries has a limit too.
money_codes = {
    "enforced_spend_limit_reached",
    "credit_balance_exhausted",
    "organization_spend_limit_exceeded",
    "project_spend_limit_exceeded",
    "api_key_spend_limit_exceeded",
    "organization_usage_limit_exceeded",
    "billing_not_active",
}

def refunds(steps):
    # A step is a request (key, amount), or "the service pays": it finishes what was started.
    saved, started, answers, paid = {}, [], [], 0
    for step in steps:
        if step == "the service pays":
            for key, amount in started:
                paid += amount
                saved[key] = (amount, "paid")
            started = []
        else:
            key, amount = step
            answer = refund(saved, key, amount)
            if answer == "start":
                started.append((key, amount))
            answers.append(answer)
    return answers, paid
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
  id: "fail", chapter: "basics", title: "Errors, retries and fallbacks", line: "What your app does when a call fails", minutes: 36, question: "fail",
  see: "Which failed calls to try again, how long to wait, and what your app does when the tries end.",
  builds: "The logic around a failed call in Python: try again or not, the wait, one deadline, and an action that runs once.",
  steps: [
    {
      id: "kinds", kind: "show", title: "Not every error passes",
      keep: "Some errors pass with time and some never do. A 429 can be either, so your code reads the error code too.",
      beats: [
        { say: "Say a customer of Deskly asks for a refund. Your app calls the model API, and after 30 seconds there is still no answer.\nDo you call again?", pic: "The customer’s message “I want my money back”, your app, and a call to the model API with a clock at 30 seconds. No reply.", panel: scene("failKinds", 0) },
        { say: "The obvious way is to call again at once, a few times.\nSometimes that works. But when does it help, and when does it only make things worse?", pic: "The same call goes out three times, one right after the other.", panel: scene("failKinds", 1) },
        { say: "Say too many calls reach the provider in one minute, and it rejects yours with status 429.\nA little later, **the same call can work**.", pic: "Yours comes back from the provider with the status 429. Later, the same call gets an answer.", panel: scene("failKinds", 2) },
        { say: "A provider limits what you may send in a minute.\nThis is its **[[rate-limit|rate limit]]**, and one reason for a 429 is that you reached it.", pic: "The calls of one minute fill a box up to its limit. The next call gets a 429.", panel: scene("failKinds", 3) },
        { say: "Sometimes no reply comes at all, and after a set time your app stops waiting.\nThis is a **[[timeout|timeout]]**.", pic: "A call goes out, a clock runs to its end, and your app stops waiting.", panel: scene("failKinds", 4) },
        { say: "A timeout can pass too. So can a server error, such as 500, or an overloaded server, such as 503, or 529 at Anthropic.", pic: "A group “can pass”: 429, a timeout, 500, 503 and, at Anthropic, 529.", panel: scene("failKinds", 5) },
        { say: "Other errors **never pass**. A wrong key fails each time, and so does a prompt that is too long.\nWaiting changes nothing, so stop and tell your team.", pic: "A second group, “never passes”: a wrong key with 401, and a prompt that is too long with 400.", panel: scene("failKinds", 6) },
        { say: "Now look at 429 again. It can say that you call too fast.\nIt can also say that your money is used up, and then **no wait helps**.", pic: "One status, 429, with two arrows: “too fast”, and “no money left”.", panel: scene("failKinds", 7) },
        { say: "That is the money that you paid in advance, or a highest amount that you set for a month.\nSuch errors can also come as 400 or 402, so don’t look under 429 only.", pic: "In the group “never passes”: a balance that is empty, or a limit for the month, with 400, 402 and 429.", panel: scene("failKinds", 8) },
        { say: "So your code reads **more than the status**.\nThe reply can also hold an error code, a short name for what went wrong.", pic: "A reply with status 429, and below the status a field with the error code.", panel: scene("failKinds", 9) },
        { say: "At OpenAI, `rate_limit_exceeded` means wait, and `credit_balance_exhausted` means stop.\nWith no code, or one that you don’t know, go by the status and limit your tries.", pic: "Two replies of OpenAI with status 429. The code rate_limit_exceeded leads to “wait”, and credit_balance_exhausted to “stop”. A third one with no code leads to “wait, a few times”.", panel: scene("failKinds", 10) },
        { say: "Last, a call can work, with status 200, and **still give no full answer**: cut at the limit, or refused.\nThe [[stop-reason|stop reason]] tells you.", pic: "A third group, “200 OK, no full answer”: a reply with the stop reason max_tokens, and one with refusal.", panel: scene("failKinds", 11) },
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
        { say: `Say the server can answer ${CAPACITY} calls a second, and rejects all others.`, pic: `A server with ${CAPACITY} places for one second. All others get an error.`, panel: scene("failHerd", 1) },
        { say: `Now say ${n(APPS)} apps call it in the same second.\nIt answers ${CAPACITY} of them, and ${n(APPS - CAPACITY)} get an error.`, pic: `A bar for second 0 with ${n(APPS)} calls. The part that the server answers, ${CAPACITY}, is marked.`, panel: scene("failHerd", 2) },
        { say: `Say each app has at most ${TRIES} tries, and waits 1 second after each error.\nSo the ${n(APPS - CAPACITY)} **all come back together**.`, pic: `A second bar for second 1, with ${n(FIXED.load[1]!)} calls.`, panel: scene("failHerd", 3) },
        { say: `The server answers ${CAPACITY} again, and ${n(FIXED.load[2]!)} come back. This goes on for ${FIXED.load.length} seconds.\nThen all the others have used their ${TRIES} tries.`, pic: `Bars for the seconds 0 to ${FIXED.last}: ${FIXED.load.map(n).join(", ")}. After them, nothing.`, panel: scene("failHerd", 4) },
        { say: `**Only ${FIXED.served} of the ${n(APPS)}** got an answer.\nThe other ${APPS - FIXED.served} got an error every time, and gave up.`, pic: `Under the bars: ${FIXED.served} answered, ${APPS - FIXED.served} gave up.`, panel: scene("failHerd", 5) },
        { say: "All the rejected apps came back at the same moment.\nPeople call such a crowd a **[[thundering-herd|thundering herd]]**.", pic: "The bars again, with an arrow over each bar that the same group of apps reaches.", panel: scene("failHerd", 6) },
        { say: "A try that comes too soon can also make things worse.\nEach new call is **more work for a server** that is full already.", pic: "The server, full, while more calls press on it from outside.", panel: scene("failHerd", 7) },
        { say: "So give the server more time: wait 1 second, then 2, then 4, then 8.\nThis is **[[exponential-backoff|exponential backoff]]**: each wait is twice the one before.", pic: "One app: try 1, a wait of 1 second, try 2, a wait of 2 seconds, and so on to a wait of 8 seconds. Each wait is a bar, twice as long as the one before.", panel: scene("failHerd", 8) },
      ],
    },
    {
      id: "guessbackoff", kind: "choice", guess: true,
      ask: `With exponential backoff, the ${n(APPS)} apps wait 1, 2, 4 and 8 seconds. How many get an answer now?`,
      options: [`About ${FIXED.served}, as with the fixed wait`, "About 750, as the server gets more time", `All ${n(APPS)}, as the waits are long enough`], ok: 0,
      miss: {},
      hint: "In which seconds do the apps call, and who calls then?",
      then: [`Again ${DOUBLED.served}. The apps that were rejected together wait the same time, so they still come back together.`],
    },
    {
      id: "jitter", kind: "show", title: "Spread the tries",
      keep: "A random part in each wait, the jitter, spreads the tries. Your app never waits less than the server asks.",
      beats: [
        { say: `With exponential backoff, the waits add up. Apps call in second ${S0}, then at ${sum(S0, S1)} and ${sum(S1, S2)}.\nThen at ${sum(S2, S3)}, and ${sum(S3, S4)}, and in no other second.`, pic: `Bars at the seconds ${listed(DOUBLED_BUSY)} of 16, from ${n(DOUBLED.load[0]!)} calls down to ${n(DOUBLED.load.at(-1)!)}. Under them stand the waits between them: 1, 2, 4 and 8 seconds.`, panel: scene("failJitter", 0) },
        { say: `The server can answer only in a second when somebody calls. That is ${DOUBLED_BUSY.length} seconds.\n${DOUBLED_BUSY.length} × ${CAPACITY} = ${DOUBLED.served}`, pic: `Each of the ${DOUBLED_BUSY.length} bars has a marked part of ${CAPACITY} answers. Together: ${DOUBLED.served}.`, panel: scene("failJitter", 1) },
        { say: "So longer waits are not enough. The apps must **stop moving together**.\nHow can they spread out, when they all failed at the same moment?", pic: "A crowd of apps at one point, with a question mark.", panel: scene("failJitter", 2) },
        { say: "Let chance pick each wait: some number of seconds, up to the doubled wait.\nThis random part is **[[jitter|jitter]]**.", pic: "A longest wait of 8 seconds, and five apps that each pick their own wait, up to 8.", panel: scene("failJitter", 3) },
        { say: `The first wait can’t spread anybody. We count in whole seconds, so each first wait is 1 second.\nSo second 1 still has ${n(JITTER.load[1]!)} calls. From then on, chance spreads them.`, pic: `A bar in second 0 and one in second 1, the same for exponential backoff with and without jitter.`, panel: scene("failJitter", 4) },
        { say: `In this run, apps call in each of ${JITTER_BUSY} seconds, with no gap.\nIn this small model, ${JITTER.served} of the ${n(APPS)} apps get an answer.`, pic: `Bars for the seconds 0 to ${JITTER.last}, with no gap: ${JITTER.load.map(n).join(", ")}. Under them: ${JITTER.served} answered.`, panel: scene("failJitter", 5) },
        { say: `Jitter also makes the waits shorter on average. That is not what helps: waits that all apps share give ${SHARED_SERVED}, short or long.\nWhat helps is that **chance picks**.`, pic: `Three kinds of shared waits, each with ${SHARED_SERVED} answered, and jitter with ${JITTER.served}.`, panel: scene("failJitter", 6) },
        { say: "One more rule. A 429 can say how long to wait, in a header such as `retry-after`.\nWait at least that long.", pic: "A reply with status 429 and the header retry-after: 2. The next try starts after 2 seconds or later.", panel: scene("failJitter", 7) },
      ],
    },
    {
      id: "askjitter", kind: "choice",
      ask: "A server rejects 300 of your calls at once, each with status 429 and `retry-after: 20`. Your code waits exactly 20 seconds for each. What do you change?",
      options: ["Wait 10 seconds, so your calls come before others", "Add a short random time to the 20 seconds", "Nothing, as the server chose this time itself"], ok: 1,
      miss: {
        0: "That is less than the server asked for. The early try can be rejected again, and can count toward your limit.",
        2: "All 300 come back in the same second, and many can be rejected again.",
      },
      hint: "When do the 300 calls arrive?",
      then: ["Wait at least 20 seconds, and spread the calls after that. Then they don’t all arrive in one second."],
    },
    {
      id: "twice", kind: "show", title: "Was it done or not?",
      keep: "After a timeout, you don’t know if the work was done. An action gets one idempotency key for all its tries, saved before the service acts.",
      beats: [
        { say: "A timeout differs from a 429. Your app stopped waiting, but **the server may still be working**.\nYou don’t know if the work was done.", pic: "A call goes out. Your app stops waiting, and at the server a question mark stands.", panel: scene("failTwice", 0) },
        { say: "With a model call that only writes text, the model may write on after you stop waiting.\nAnthropic still charges such a call when it would have succeeded. A new try then costs money, but does no other harm.", pic: "Two tries of one model call. After try 1, your app stops waiting, and the model writes on. The provider charges both.", panel: scene("failTwice", 1) },
        { say: "Now the refund itself. Say Deskly’s app books it with a payment service: 40 euros.\nThe service pays, but its answer gets lost on the way back, so your app sees only a timeout.", pic: "The payment service has paid 40 euros. Its reply stops halfway, and your app shows a timeout.", panel: scene("failTwice", 2) },
        { say: "So the app tries again. The service sees a new request, and **pays again**.\nThe customer now has 80 euros.", pic: "A second request arrives. Two payments of 40 euros stand at the service.", panel: scene("failTwice", 3) },
        { say: "A longer wait would not repair this.\nThe service must know that both tries mean **one and the same refund**.", pic: "The two requests side by side, with “the same refund?” between them.", panel: scene("failTwice", 4) },
        { say: "So your code makes an id for this one refund, before the first try.\nThis is an **[[idempotency-key|idempotency key]]**, and payment services such as Stripe accept one.", pic: "A tag with an id is made in your app, before any request goes out.", panel: scene("failTwice", 5) },
        { say: "Every try sends the same key, and the service saves it with the result.\nWhen the key comes back, it returns that result, and **does not pay again**.", pic: "Both tries carry the same tag. The service has one payment, and sends the saved result back.", panel: scene("failTwice", 6) },
        { say: "But a timeout can also mean that the first try still runs.\nThen there is no saved result yet, and the second try **would pay too**.", pic: "The first try is still at work in the service. The second one arrives, with the same tag and no result to find. It would pay 40 euros too.", panel: scene("failTwice", 7) },
        { say: "So the service saves the key before it pays, in one step that only one try can win.", pic: "Both tries carry the tag r-17. Try 1 saves it with the state “running”, and then pays. Try 2 finds it there, and does not pay.", panel: scene("failTwice", 8) },
        { say: "The second try hears “still running”.\nIt waits, and asks again with the same key.", pic: "Try 2 gets “still running” back. Try 1 pays 40 euros. Try 2 asks again with r-17, and gets the saved result.", panel: scene("failTwice", 9) },
        { say: "Your code makes the key and saves it, so it is still there after your app restarts.\nIf the model starts the refund through your code, your code still makes the key.", pic: "The key is saved in your app, next to the refund that it belongs to. The model stands above your app, outside it.", panel: scene("failTwice", 10) },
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
        { say: `Think of the model call at the start. Your app waited 30 seconds, and that was only the first try.\nSay your customer waits ${HAND.deadline} seconds at most.`, pic: `A line of time. A first try of 30 seconds runs far past the customer, who stops at ${HAND.deadline}.`, panel: scene("failLadder", 0) },
        { say: "A timeout limits one try. The whole request needs a limit too, for all its tries and waits.\nThis is its **[[deadline|deadline]]**.", pic: "A short mark over one try, “timeout”, and a long one over all tries and waits, “deadline”.", panel: scene("failLadder", 1) },
        { say: "When the tries or the time run out, your app still owes an answer.\nWhat can it give?", pic: "At the end of the line, the customer still waits, with a question mark.", panel: scene("failLadder", 2) },
        { say: "It can ask another model, perhaps at another provider.\nSuch a second way is a **[[fallback|fallback]]**.", pic: "A second model below the first one. An arrow leads down to it.", panel: scene("failLadder", 3) },
        { say: "It can also show the help pages that the search found, with no written answer.\nThis fallback **needs no model at all**.", pic: "Below the second model: the found help page about refunds.", panel: scene("failLadder", 4) },
        { say: "Last, a form can send the message to a person.\nThen **say what happened**: “We can’t answer this right now. A person will reply.”", pic: "Below the page: a form for a person, and the message to the customer.", panel: scene("failLadder", 5) },
        { say: "For the refund, the end of the tries **does not say that nothing happened**.\nMark it “not known”, and look it up at the payment service before anybody pays again. A person who books it by hand can pay twice.", pic: "The refund with the mark “not known”. An arrow goes to the payment service to look it up, before anybody pays.", panel: scene("failLadder", 6) },
        { say: "Some apps also stop calling for a while when nearly all calls fail, so nobody waits for a call that will probably fail.\nThis is a **[[circuit-breaker|circuit breaker]]**.", pic: "A switch between your app and the model. It is open, and calls go straight to the fallback.", panel: scene("failLadder", 7) },
        { say: "After a pause, it lets a few calls through as a test.\nWhen they work, all calls go again.", pic: "The switch lets one call through. It comes back with an answer, and the switch closes.", panel: scene("failLadder", 8) },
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
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "An error that can pass gets a wait and a new try, inside one deadline. Then comes the fallback.",
      beats: [
        { say: "A customer asks for a refund.\nYour search finds the refund page, and your code builds the request.", pic: "The diagram. The box “Prompt” is marked. A card under it, “The request”, holds the customer’s question and the refund page.", pipe: stop("prompt"), panel: { p: "stop", title: "The request", lines: ["The customer’s question", "The refund page"] } },
        { say: "The model API does not answer in time.\nYour code sees a timeout, an error that can pass.", pic: "The box “Model” is marked. Its card says “No reply”: a timeout, and it can pass.", pipe: stop("model"), panel: { p: "stop", title: "No reply", lines: ["A timeout", "It can pass"] } },
        { say: "It waits, with exponential backoff and jitter, and tries again.\nBefore each wait, it checks the deadline.", pic: "The box “Model” stays marked. Its card says “Another try”: a wait that doubles, with jitter, and only before the deadline.", pipe: stop("model"), panel: { p: "stop", title: "Another try", lines: ["A wait that doubles, with jitter", "Only before the deadline"] } },
        { say: "When the tries or the time run out, it takes the fallback, and says honestly what happened.", pic: "The box “Answer” is marked. Its card says “The fallback”: the help page or a person, and an honest message.", pipe: stop("answer"), panel: { p: "stop", title: "The fallback", lines: ["The help page, or a person", "An honest message"] } },
        { say: "And when Deskly books the refund, all its tries carry one idempotency key.\nWhen they run out, it is marked “not known”.", pic: "The box “Answer” stays marked. Its card says “The refund”: one key for all tries, and “not known” when the tries run out.", pipe: stop("answer"), panel: { p: "stop", title: "The refund", lines: ["One key for all tries", "Tries run out: “not known”"] } },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know which calls to try again, how to wait, and what to do when the tries end.\nNext, you calculate times and limits, and build it." },
    {
      id: "why", kind: "show", title: "The library tries too",
      keep: `The Python libraries of Anthropic and OpenAI already make ${LIB_TRIES} tries. Tries of several layers multiply, so let one layer try again.`,
      beats: [
        { say: "You seldom write the HTTP request yourself.\nThe Python libraries of Anthropic and OpenAI **already try again for you**.", pic: "Your code calls a library, and the library sends the request.", panel: scene("failWhy", 0) },
        { say: `With their default settings, both make ${LIB_TRIES} tries for one call.\nThey wait between two tries, and longer the second time.`, pic: `Under one call: ${LIB_TRIES} tries, with a short wait and then a longer one.`, panel: scene("failWhy", 1) },
        { say: "They try again after a 429, a server error or a timeout.\nThey don’t try again after a wrong key or a wrong request.", pic: "Two lists: the errors that the library tries again, and those that it does not.", panel: scene("failWhy", 2) },
        { say: `One surprise: in our test, they made ${LIB_MONEY_TRIES} tries **even when the money was used up**.\nA real provider can send a header that stops them, \`x-should-retry: false\`. Your own code reads this header, and the error code.`, pic: `A 429 for a used-up balance: ${LIB_MONEY_TRIES} tries. All but the first are marked as wasted. With the header x-should-retry: false, 1 try.`, panel: scene("failWhy", 3) },
        { say: `By default, their setting \`timeout\` is ${LIB_MINUTES} minutes. It limits the wait for the next data, so ${LIB_TRIES} silent tries **take half an hour**.\nSet it lower.`, pic: `${LIB_TRIES} tries of ${LIB_MINUTES} silent minutes each on a line, ${LIB_TRIES * LIB_MINUTES} minutes in all.`, panel: scene("failWhy", 4) },
        { say: "A try that sends a little data now and then can go on far longer.\nSo stop the whole call with **a clock of your own**.", pic: "One try whose data comes byte by byte. Each pause is shorter than the timeout, and the try runs on. A clock of your own ends it.", panel: scene("failWhy", 5) },
        { say: `Now say your app has its own loop of ${APP_TRIES} tries around the library, and the server is down.\nHow many requests go out?`, pic: `Your loop with its ${APP_TRIES} tries, over the library ${APP_TRIES} times. The number of requests is a question mark.`, panel: scene("failWhy", 6) },
        { say: `Each try of your loop starts ${LIB_TRIES} tries of the library.\n${APP_TRIES} × ${LIB_TRIES} = ${APP_TRIES * LIB_TRIES}\nIn our test, ${LAYERED} requests arrived.`, pic: `A tree: ${APP_TRIES} tries of your app, each with ${LIB_TRIES} requests under it, ${LAYERED} in all.`, panel: scene("failWhy", 7) },
        { say: `After a failed check of an answer, your code asks once more. That is a new call, with tries of its own.\n2 × ${LIB_TRIES} = ${2 * LIB_TRIES}\nSo up to that many requests must fit in the same deadline.`, pic: `Two calls inside one frame with the name “one deadline”: the first answer, and the question after a failed check. Each has ${LIB_TRIES} requests under it, ${2 * LIB_TRIES} in all.`, panel: scene("failWhy", 10) },
        { say: "A gateway, a server between your app and the providers, can add tries of its own.\nThen the numbers multiply once more.", pic: "A third layer, the gateway, between the library and the provider.", panel: scene("failWhy", 8) },
        { say: `So let **only one layer try again**.\nIn both libraries, \`max_retries=0\` turns their tries off. In our test, your loop then sent ${ONE_LAYER} requests.`, pic: `Three layers, and only one of them is marked as the one that tries again. Under them, ${ONE_LAYER} requests arrived.`, panel: scene("failWhy", 9) },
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
        { say: `Now a wait of ${HAND.waits[2]} and a try of ${HAND.timeout} would end at ${HAND_LATE}.\nThat is too late, so **only ${HAND_FIT.length} tries fit**.`, pic: `A fourth try, drawn past the end of the line at ${HAND.deadline}, with a cross.`, panel: scene("failDeadline", 3) },
        { say: "So check before each wait: the time so far, plus the wait, plus one try.\nWhen that passes the deadline, take the fallback.", pic: "The sum “time so far + wait + one try” next to the deadline.", panel: scene("failDeadline", 4) },
        { say: "That check comes before a wait, so the first try has none.\nSay its timeout is 30 seconds. Give each try **at most the time that is left**.", pic: "A first try of 30 seconds is longer than the line. It is cut off at the deadline.", panel: scene("failDeadline", 5) },
        { say: "The same check handles `retry-after`. Say the server asks for 90 seconds.\nThat can’t fit, so take the fallback at once.", pic: "A wait of 90 seconds runs far past the end of the line. An arrow goes to the fallback.", panel: scene("failDeadline", 6) },
        { say: "A fallback that calls a model needs time too.\nSo take its time off the deadline first, and fit your tries into the rest.", pic: "The line of the deadline, with a part at its end kept for the fallback. The tries fit before it.", panel: scene("failDeadline", 7) },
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
      keep: "Of your limits, the first one that you reach decides. A queue in your app spreads a burst under it.",
      beats: [
        { say: "It is better to stay under the rate limit than to handle a 429.\nOne limit counts requests a minute, and another counts tokens a minute.", pic: "Two counters for one minute: requests and tokens.", panel: scene("failLimit", 0) },
        { say: `Say your limit is ${n(TOKEN_LIMIT)} input tokens a minute, and each call has ${n(CALL_TOKENS)}.\n${n(TOKEN_LIMIT)} ÷ ${n(CALL_TOKENS)} = ${CALLS_PER_SECOND}\nSo ${CALLS_PER_SECOND} calls a minute fit.`, pic: `The counter of tokens with ${CALLS_PER_SECOND} calls of ${n(CALL_TOKENS)} tokens in it. It is full.`, panel: scene("failLimit", 1) },
        { say: `Say you may also send ${REQUEST_LIMIT} requests a minute. You never get there, because the tokens stop you at ${CALLS_PER_SECOND}.\n**The first limit that you reach decides.**`, pic: `The counter of tokens is full. The counter of requests holds ${CALLS_PER_SECOND} of ${REQUEST_LIMIT}.`, panel: scene("failLimit", 2) },
        { say: `Now say ${CALLS_PER_SECOND} messages arrive in the same second, no more than a minute allows.\nA provider can check shorter spans too: Anthropic says that 60 a minute may be enforced as 1 a second.`, pic: `${CALLS_PER_SECOND} calls in one second of the minute.`, panel: scene("failLimit", 3) },
        { say: "So such a burst can fail, with many 429s.\nOpenAI says that a rejected request **can count toward your limit** too.", pic: `Say this second takes one call. The other ${CALLS_PER_SECOND - 1} of the ${CALLS_PER_SECOND} come back with 429.`, panel: scene("failLimit", 4) },
        { say: `So put the calls in **a queue of your own**, where each one waits its turn.\nSend one every ${60 / CALLS_PER_SECOND} seconds: that is ${CALLS_PER_SECOND} a minute.`, pic: `The ${CALLS_PER_SECOND} calls wait in a line in your app, and leave it one every ${60 / CALLS_PER_SECOND} seconds.`, panel: scene("failLimit", 5) },
        { say: "Now no burst reaches the provider, and no rejected calls fill your limit.", pic: `${CALLS_PER_SECOND} accepted calls, spread over the minute, and none rejected.`, panel: scene("failLimit", 6) },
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
      keep: "Jitter fills the seconds that exponential backoff alone leaves empty. Longer waits can reach past a short outage.",
      beats: [
        { say: `Back to the ${n(APPS)} apps. With exponential backoff alone, the server has **nothing to do** in ${DOUBLED_IDLE} of the ${DOUBLED.load.length} seconds.\nMeanwhile, hundreds of apps still wait for an answer.`, pic: `Two rows of bars over the seconds 0 to ${JITTER.last}, one without jitter and one with it. In the first row, the ${DOUBLED_IDLE} empty seconds are marked.`, panel: scene("failSeconds", 0) },
        { say: `With jitter, the first waits are short, so seconds 2 and 3 still have ${JITTER.load[2]} and ${JITTER.load[3]} calls.\nLater calls are few and spread out.`, pic: `In the second row, the calls fall from ${n(JITTER.load[0]!)} in second 0 to ${n(JITTER.load.at(-1)!)} in second ${JITTER.last}.`, panel: scene("failSeconds", 1) },
        { say: `Still, ${APPS - JITTER.served} apps got no answer, as all their ${TRIES} tries failed.\nIn ${SEEDS.runs} runs with other random numbers, ${SEEDS.low} to ${SEEDS.high} apps got one.`, pic: `Under the second row: ${APPS - JITTER.served} gave up. In ${SEEDS.runs} runs: ${SEEDS.low} to ${SEEDS.high} answered.`, panel: scene("failSeconds", 2) },
        { say: `Without jitter, longer waits gave ${DOUBLED.served}, as the fixed wait did. So what are they for?\nSay the server is down for the first ${DOWN.seconds} seconds, and each app has ${TRIES} tries.`, pic: `An empty chart over the seconds 0 to ${JITTER.last}, with a span “server down” from second 0 to ${DOWN.seconds - 1}.`, panel: scene("failSeconds", 3) },
        { say: `With a fixed wait, all ${TRIES} tries are used in seconds 0 to ${TRIES - 1}.\n**Nobody gets an answer.**`, pic: `The tries of the fixed wait stand close together, all before the server is up. ${DOWN.ways.fixed.served} answered.`, panel: scene("failSeconds", 4) },
        { say: `With exponential backoff, the last try comes in second ${DOWN.ways.doubled.last}, so ${DOWN.ways.doubled.served} apps get an answer.\nWith jitter, ${DOWN.ways.jitter.served} do, and ${DOWN.seeds.low} to ${DOWN.seeds.high} in ${SEEDS.runs} runs.`, pic: `Two rows: exponential backoff has one bar after the server is up, with ${DOWN.ways.doubled.served} answered. With jitter, several bars stand after it, with ${DOWN.ways.jitter.served} answered, and ${DOWN.seeds.low} to ${DOWN.seeds.high} in ${SEEDS.runs} runs.`, panel: scene("failSeconds", 5) },
        { say: `So longer waits reach past an outage, and jitter spreads the calls.\n**The price is time**: a last try in second ${DOWN.ways.doubled.last}, and not in second ${TRIES - 1}.`, pic: `The two ends on one line: second ${TRIES - 1} for the fixed wait, and second ${DOWN.ways.doubled.last} for exponential backoff. The try in second ${TRIES - 1} got an error, with ${DOWN.ways.fixed.served} answered.`, panel: scene("failSeconds", 6) },
        { say: "In 2025, Cloudflare restarted a failed service, and all open dashboards called it at once.\nTheir API became unstable again.", pic: "Many dashboards call one service in the same moment after it starts again. At the service: API unstable.", panel: scene("failSeconds", 7) },
        { say: "One repair that Cloudflare named was a random delay: jitter.", pic: "The same dashboards, a few in each second.", panel: scene("failSeconds", 8) },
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
      keep: "A stream can break after status 200, sometimes without an error. Only a closing event that says complete makes an answer whole.",
      beats: [
        { say: "With [[streaming|streaming]], the answer comes in parts, called events.\nSo an error can come **after status 200**, in the middle of the text.", pic: "An answer arrives event by event after “200 OK”, and then an error arrives.", panel: scene("failBroken", 0) },
        { say: "Your customer has read half an answer.\nKeep it and mark it as not complete, or start again and replace it.", pic: "Two choices for a half answer: kept with the mark “not complete”, or replaced by a new one.", panel: scene("failBroken", 1) },
        { say: "Say your app asked for JSON, and the stream stops halfway.\n**Never go on from half a JSON.** Throw it away, and ask again.", pic: "A JSON that stops in the middle, with a cross, and a new request.", panel: scene("failBroken", 2) },
        { say: "An error in a stream may not stop your code.\nIn our test of OpenAI’s Responses API, its library handed the error over as one more event.", pic: "A row of events. The last one has the type error, and the code reads on as before.", panel: scene("failBroken", 3) },
        { say: "A stream can also end too early **with no error at all**.\nIn our test, neither the Anthropic nor the OpenAI library raised one.", pic: "A row of events that stops early. No error stands after it.", panel: scene("failBroken", 4) },
        { say: "So check that **the closing event arrived**.\nAnthropic calls it `message_stop`, and OpenAI’s Responses API `response.completed`.", pic: "Two rows of events: one ends with the closing event, one does not and is marked as cut.", panel: scene("failBroken", 5) },
        { say: "OpenAI’s stream can also close with `response.failed` or `response.incomplete`.\nSo check that the closing event says complete. With Anthropic, check the stop reason.", pic: "Three closing events of OpenAI: completed, marked as complete, and failed and incomplete, each with a cross. Under them: with Anthropic, check stop_reason.", panel: scene("failBroken", 6) },
      ],
    },
    {
      id: "askbroken", kind: "choice",
      ask: "Your app acts on a streamed answer while it arrives. It reads “I can refund this order” and books the refund. Then the stream stops. What is the danger?",
      options: ["The missing rest may have added a condition", "The refund is booked twice, as the stream stopped", "The refund is undone, as the call did not finish"], ok: 0,
      miss: {
        1: "The app booked it once. A broken stream alone does not repeat an action.",
        2: "A booked refund stays booked. The payment service knows nothing of your stream.",
      },
      hint: "What could stand after the last words that arrived?",
      then: ["The next words could be “if the lamp is unused”. So wait for the closing event before you act."],
    },
    {
      id: "untested", kind: "show", title: "A fallback that nobody tested",
      keep: "Test a fallback before you need it, with your test set and a small share of normal calls.",
      beats: [
        { say: "Your fallback runs only on bad days.\nSo how do you know that it works?", pic: "The second model below the first one, with a question mark. No call goes to it.", panel: scene("failUntested", 0) },
        { say: "Another model is another product, with its own API.\nIt can answer in another form, or miss a rule that your first model follows.", pic: "Two requests with different field names, and under them what each model answers, in two different forms.", panel: scene("failUntested", 1) },
        { say: "So run your [[test-set|test set]] on the fallback, as on the first model.", pic: "The same test set goes to both models.", panel: scene("failUntested", 2) },
        { say: "Then send it a small share of your normal calls.\nSo a fault shows **on a good day**, and not on the worst one.", pic: "Most calls go to the first model, and a few go to the second.", panel: scene("failUntested", 3) },
        { say: "It needs room too: in its rate limit, because on a bad day all calls go to it. And in what is left of your deadline.", pic: "All calls go to the second model, next to its limit and the line of the deadline.", panel: scene("failUntested", 4) },
        { say: "A gateway, such as LiteLLM, can switch to a fallback for you.\nYou still have to test where it switches to.", pic: "The gateway sends a call to the second model when the first one fails.", panel: scene("failUntested", 5) },
        { say: "A provider’s own fallback setting can be narrow. Anthropic’s acts **only when the model declines the request**, a [[refusal|refusal]].\nAfter a 429 or an overload, your app has to change the model itself.", pic: "A request that the model declines goes to another model. After a 429 or an overload, the error goes back to your app.", panel: scene("failUntested", 6) },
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
        "`send(answers, chances, most_tries, timeout, deadline)` plays the tries of one request, and stops in time. `refund(saved, key, amount)` starts a payment only once for each key.",
        "Time is only a number here, so nothing really waits.",
      ],
      given: GIVEN,
      parts: [
        {
          title: "Try again, or not",
          say: "This part is for calls to a model. `status` is the number of the error, and `code` its short name. `money_gone` is true when the code is about money. Status 408, a request that took too long, and 500 or more can pass. Status 429 has two meanings. When is a 429 worth another try?",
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
            { why: "A 429 with no code: go by the status", call: "try_again(429, '')", want: "True" },
          ],
          hint: "Two things must be true: the status is 429, and the money is not gone. `and` joins two things that must both be true, and `not` turns true into false.",
        },
        {
          title: "How long to wait",
          say: "Your own longest wait doubles with each try: 1, 2, 4 seconds, and never more than 32. `chance`, a random number from 0 to 1, takes a part of it. `asked` is what the server asked for, or 0. You wait what was asked, and then your own part. How long is the wait?",
          code: "def wait_time(tried, chance, asked):\n    doubled = 2 ** (tried - 1)\n    own = min(doubled, 32) * chance\n    return ___\n",
          fill: ["asked + own"],
          python: [
            { code: "doubled = 2 ** (tried - 1)", means: "Two stars mean “to the power of”: `2 ** 3` is 2 × 2 × 2." },
            { code: "min(doubled, 32)", means: "`min` gives the smaller of two numbers." },
          ],
          tests: [
            { why: "After the third try, the whole wait: 4 seconds", call: "wait_time(3, 1.0, 0)", want: "4.0" },
            { why: "The same, with half of it", call: "wait_time(3, 0.5, 0)", want: "2.0" },
            { why: "Your own wait never passes 32 seconds", call: "wait_time(10, 1.0, 0)", want: "32.0" },
            { why: "The server asks for 20 seconds, and your part comes after", call: "wait_time(1, 0.5, 20)", want: "20.5" },
            { why: "The server asks for 3 seconds, and your part is 8", call: "wait_time(4, 1.0, 3)", want: "11.0" },
          ],
          hint: "The server’s wait is the least. Your own part comes on top of it, so add the two.",
        },
        {
          title: "One deadline for all tries",
          say: "`answers` says what happens at each try: status, code, the asked wait, and the seconds that it takes. `now` counts the seconds. A try stops after `timeout` seconds, or when the deadline comes. In the tests, `[x] * 6` is a list with `x` six times. Before you wait, check that the next try still fits. When is it too late?",
          code: "def send(answers, chances, most_tries, timeout, deadline):\n    now = 0\n    for tried in range(1, most_tries + 1):\n        status, code, asked, seconds = answers[tried - 1]\n        time_left = min(timeout, deadline - now)\n        if seconds > time_left:\n            status, code = 408, \"timed_out\"\n        now = now + min(seconds, time_left)\n        if status == 200:\n            return \"answer\", tried, now\n        if not try_again(status, code):\n            return \"stop\", tried, now\n        if tried < most_tries:\n            pause = wait_time(tried, chances[tried - 1], asked)\n            too_late = ___\n            if too_late:\n                return \"fallback\", tried, now\n            now = now + pause\n    return \"fallback\", most_tries, now\n",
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
            { why: "A first try of 30 seconds ends with the deadline of 10", call: "send([(200, '', 0, 30), (200, '', 0, 1)], [1, 1], 3, 30, 10)", want: "('fallback', 1, 10)" },
            { why: "All tries are used", call: "send([(503, 'x', 0, 1)] * 3, [1, 1, 1], 3, 2, 100)", want: "('fallback', 3, 6)" },
          ],
          hint: "The next try can end this late: the time so far, plus the wait, plus its own timeout. It does not fit when that is more than the deadline.",
        },
        {
          title: "Do it once",
          say: "Now the payment service. `saved` keeps each key with its amount and its state. A new key is saved as `\"running\"` before any money moves, and the answer is `\"start\"`. The given `refunds` plays the requests. Real code lets the database do this in one step, with a unique key. How do you know that a key was used before?",
          code: "def refund(saved, key, amount):\n    used_before = ___\n    if used_before:\n        saved_amount, state = saved[key]\n        if saved_amount != amount:\n            return \"other amount\"\n        return state\n    saved[key] = (amount, \"running\")  # saved before any money moves\n    return \"start\"\n",
          fill: ["key in saved"],
          python: [
            { code: "saved_amount, state = saved[key]", means: "This takes the two values that are saved under this key." },
          ],
          tests: [
            { why: "The same key while the first try still runs: 40 euros are paid once", call: "refunds([('r-17', 40), ('r-17', 40), 'the service pays'])", want: "(['start', 'running'], 40)" },
            { why: "The same key after the payment: the saved state comes back", call: "refunds([('r-17', 40), 'the service pays', ('r-17', 40)])", want: "(['start', 'paid'], 40)" },
            { why: "Two refunds of the same amount: both are paid", call: "refunds([('r-17', 40), ('r-18', 40), 'the service pays'])", want: "(['start', 'start'], 80)" },
            { why: "The same key with another amount is a mistake", call: "refunds([('r-17', 40), ('r-17', 90), 'the service pays'])", want: "(['start', 'other amount'], 40)" },
          ],
          hint: "The key decides, and not the amount: is this key in `saved` already?",
        },
      ],
      play: PLAY,
      tries: {
        say: "Try another line. A press puts it last and runs it.",
        lines: [
          { name: "a second try while the first runs", code: "print(refunds([(\"r-17\", 40), (\"r-17\", 40), \"the service pays\"]))" },
          { name: "a new key for each try", code: "print(refunds([(\"try-1\", 40), (\"try-2\", 40), \"the service pays\"]))" },
          { name: "the server asks for 90 seconds", code: "print(send([(429, \"rate_limit_exceeded\", 90, 1)] * 3, [1, 1, 1], 3, 2, 10))" },
          { name: "a deadline of 20 seconds", code: "print(send([(503, \"x\", 0, 2)] * 6, [1] * 6, 6, 2, 20))" },
          { name: "a try of 30 seconds, a deadline of 10", code: "print(send([(200, \"\", 0, 30)], [1], 1, 60, 10))" },
        ],
      },
      starter: "def try_again(status, code):\n    # True when the error can pass with time\n    return status >= 400\n\ndef wait_time(tried, chance, asked):\n    # seconds before the next try: the asked wait, and a part by chance of the doubled wait, at most 32\n    return 1\n\ndef send(answers, chances, most_tries, timeout, deadline):\n    # \"answer\", \"stop\" or \"fallback\", with the number of tries and the seconds\n    return \"answer\", 1, 0\n\ndef refund(saved, key, amount):\n    # \"start\", \"running\", \"paid\" or \"other amount\"\n    return \"start\"\n",
      tests: [
        { why: "Too many calls in a minute: wait and try again", call: "try_again(429, 'rate_limit_exceeded')", want: "True" },
        { why: "The money is used up: waiting does not help", call: "try_again(429, 'enforced_spend_limit_reached')", want: "False" },
        { why: "After the third try, the whole wait: 4 seconds", call: "wait_time(3, 1.0, 0)", want: "4.0" },
        { why: "The server asks for 20 seconds, and your part comes after", call: "wait_time(1, 0.5, 20)", want: "20.5" },
        { why: "By hand: tries of 2 seconds, waits of 1 and 2, a deadline of 10", call: "send([(503, 'x', 0, 2)] * 6, [1, 1, 1, 1, 1, 1], 6, 2, 10)", want: "('fallback', 3, 9)" },
        { why: "The server asks for 90 seconds: take the fallback at once", call: "send([(429, 'rate_limit_exceeded', 90, 1)] * 3, [1, 1, 1], 3, 2, 10)", want: "('fallback', 1, 1)" },
        { why: "A first try of 30 seconds ends with the deadline of 10", call: "send([(200, '', 0, 30)], [1], 1, 30, 10)", want: "('fallback', 1, 10)" },
        { why: "The same key while the first try still runs: 40 euros are paid once", call: "refunds([('r-17', 40), ('r-17', 40), 'the service pays'])", want: "(['start', 'running'], 40)" },
        { why: "Two refunds of the same amount: both are paid", call: "refunds([('r-17', 40), ('r-18', 40), 'the service pays'])", want: "(['start', 'start'], 80)" },
      ],
      hints: [
        "A 429 is worth another try only when the money is not gone. For the wait, add your own part to the asked one.",
        "A try does not fit when the time so far, plus the wait, plus the timeout is more than the deadline.",
        "A key that is in `saved` already starts nothing.",
      ],
      solution: "def try_again(status, code):\n    money_gone = code in money_codes\n    too_fast = status == 429 and not money_gone\n    server_trouble = status == 408 or status >= 500\n    return too_fast or server_trouble\n\ndef wait_time(tried, chance, asked):\n    doubled = 2 ** (tried - 1)\n    own = min(doubled, 32) * chance\n    return asked + own\n\ndef send(answers, chances, most_tries, timeout, deadline):\n    now = 0\n    for tried in range(1, most_tries + 1):\n        status, code, asked, seconds = answers[tried - 1]\n        time_left = min(timeout, deadline - now)\n        if seconds > time_left:\n            status, code = 408, \"timed_out\"\n        now = now + min(seconds, time_left)\n        if status == 200:\n            return \"answer\", tried, now\n        if not try_again(status, code):\n            return \"stop\", tried, now\n        if tried < most_tries:\n            pause = wait_time(tried, chances[tried - 1], asked)\n            too_late = now + pause + timeout > deadline\n            if too_late:\n                return \"fallback\", tried, now\n            now = now + pause\n    return \"fallback\", most_tries, now\n\ndef refund(saved, key, amount):\n    used_before = key in saved\n    if used_before:\n        saved_amount, state = saved[key]\n        if saved_amount != amount:\n            return \"other amount\"\n        return state\n    saved[key] = (amount, \"running\")\n    return \"start\"\n",
      then: [
        `The three ways gave ${FIXED.served}, ${DOUBLED.served} and ${JITTER.served}. Which argument of \`wait_time\` makes the third one differ?`,
        "It is `chance`. With 1.0 for every app, they all come back together.",
        "Your `try_again` does not read the header `x-should-retry`. In a real app, stop when it says `false`.",
        "Your `send` takes each status 200 as an answer. In a real app, read the stop reason there too, with `decide` from the lesson on API calls.",
        "A key can stay `\"running\"` when the service fails halfway, so a real one needs a rule, such as a check whether the money moved.",
      ],
    },
  ],
  links: [
    { title: "Exponential Backoff and Jitter", from: "Marc Brooker, AWS", url: "https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/", type: "Article", level: "Easy", length: "about 5 minutes", why: "Graphs of the calls with and without jitter. Its example is a database, not a model.", part: "The whole article", ask: "Why does exponential backoff alone still send calls in groups?" },
    { title: "Idempotent requests", from: "Stripe docs", url: "https://docs.stripe.com/api/idempotent_requests", type: "Docs", level: "Easy", length: "one short page", why: "How a real payment service treats a key that comes back.", part: "The whole page", ask: "What happens when a key comes back with other data?" },
    { title: "Addressing Cascading Failures", from: "Google, Site Reliability Engineering", url: "https://sre.google/sre-book/addressing-cascading-failures/", type: "Article", level: "Medium", length: "about 10 minutes", why: "How retries can keep a server down, and a limit on retries for a whole system.", part: "“Retries”", ask: "How can one click become 64 tries?" },
    { title: "Outage of the dashboard and API, September 2025", from: "Cloudflare blog", url: "https://blog.cloudflare.com/deep-dive-into-cloudflares-sept-12-dashboard-and-api-outage/", type: "Article", level: "Medium", length: "a short report", why: "A real crowd after a restart, told by the people who had it.", part: "The part about the restart of the Tenant Service", ask: "What happened when the service started again?" },
  ],
  sources: [
    { title: "Errors", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/api/errors", year: 2026, backs: "The statuses of errors, two meanings of a 429, the tries of the library, and errors after status 200." },
    { title: "Error codes", from: "OpenAI docs", url: "https://developers.openai.com/api/docs/guides/error-codes", year: 2026, backs: "Retrying billing and quota errors does not help. A timeout does not say if the server finished." },
    { title: "Rate limits", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/api/rate-limits", year: 2026, backs: "Limits count requests and tokens a minute, and can be enforced over shorter spans." },
    { title: "How do I pay for my Claude API usage?", from: "Anthropic help center", url: "https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage", year: 2026, backs: "A call that your app stops waiting for is still charged when it would have succeeded." },
    { title: "Addressing Cascading Failures", from: "Google, Site Reliability Engineering", url: "https://sre.google/sre-book/addressing-cascading-failures/", year: 2016, backs: "Waits should be random and grow, and tries of several layers multiply." },
    { title: "Advanced error handling", from: "Stripe docs", url: "https://docs.stripe.com/error-low-level", year: 2026, backs: "While the first request still runs, wait and try again with the same key. A saved error comes back too." },
  ],
};
