import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "live-1", ask: "You ship a new feature today, and you want an alert on its quality. What do you do in the first weeks?", ok: 1, options: [
      o("Use the pass share of the test set as the normal share", "The test set holds messages that you wrote, and not what users send."),
      o("Read the fails by hand, and send no alert yet", "There is no normal share yet. Quiet weeks of live replies give it."),
      o("Take the pass share of the first day as the normal share", "One day moves by luck, and you can’t tell if it was a quiet one."),
    ] },
    { id: "live-2", ask: "At 14:00 your search fails for one hour, and many replies say “I don’t know”. You grade a sample each morning. What would have told you in time?", ok: 2, options: [
      o("A larger daily sample, graded the next morning", "It still comes a day late, and one hour is a small part of the day."),
      o("The test set, run once each night", "At night the search works again, so the cases pass."),
      o("A count by code of such replies, each hour", "Code reads every reply, so a jump in one hour shows at once."),
    ] },
    { id: "live-3", ask: "Last month, 5 refund cases passed 10 of 10 runs each. Today you run each 10 times: 4 pass 9 or 10, and one passes 4 of 10. What do you report?", ok: 0, options: [
      o("One case changed, so compare its traces with old ones", "From 10 of 10 to 4 of 10 is more than luck. The others moved by 1 run at most."),
      o("All 5 cases changed, as none of them is sure to pass", "A case that passes 9 of 10 after 10 of 10 can be luck."),
      o("Nothing changed, as most of the runs still pass", "One case fell from 10 runs to 4. A total over all runs hides it."),
    ] },
    { id: "live-4", ask: "Your team keeps the trace of each chat for years, and all staff can open them. What do you change?", ok: 1, options: [
      o("Keep every trace, as old ones may help to debug later", "A trace holds what customers wrote. The longer and wider it is kept, the more can leak."),
      o("Remove personal data, limit access, delete on time", "Keep what you need to grade and debug, for a fixed time, for the people who need it."),
      o("Stop saving traces, so that nothing of them can leak", "Without a trace, nobody can tell what the model saw."),
    ] },
    { id: "live-5", ask: "A shop bot can quote the prices of another country, and customers then order at the wrong price. Where does a check for this belong?", ok: 2, options: [
      o("In the daily sample, where a grader finds it later", "By then customers have ordered. This can’t wait for a grade."),
      o("In the test set alone, run before each release", "A test finds it only in messages that it holds."),
      o("In code, before each reply reaches the user", "A guardrail stands in the way of each reply, and code can hold the price against the customer’s country."),
    ] },
    { id: "live-6", ask: "The share of passes fell from 90% to 84%. Hard questions, which pass less often, grew from 1 to 4 in 10. What do you do first?", ok: 0, options: [
      o("Compare each kind of question with its own share before", "A new mix can lower the total while each kind does as well as before."),
      o("Undo the last release, as the total fell by 6 points", "The total can fall with no change in your app, when the mix moves."),
      o("Add the hard questions to the system prompt as examples", "First find out whether any kind got worse. Nothing shows that yet."),
    ] },
    { id: "live-7", ask: "A team grades 100 random replies a day, and then doubles it to 200. What happens to their alert line?", ok: 2, options: [
      o("It moves down, as more replies can fail on any one day", "The line is a share and not a count. More replies move it up, nearer to normal."),
      o("It stays where it is, as the normal share did not change", "The normal share stays, but the standard error gets smaller, so the line moves."),
      o("It moves up, nearer to the normal share of the grader", "More replies move less by luck, so the line can stand closer to normal and a fall shows sooner."),
    ] },
    { id: "live-8", ask: "Nothing was released for a month, and the pass share drops from 90% to 82%. Your test set passes as before. The failures are about a new payment method. What now?", ok: 1, options: [
      o("Roll back to last month’s release of the app, as quality fell", "The app did not change, so going back changes nothing."),
      o("Write cases for that method, and repair what fails in it", "The test set did not hold these messages. Add them, and repair the page or the prompt that they show."),
      o("Wait, as the test set shows that the app is fine", "A test that did not fall shows little. The sample shows a real fall."),
    ] },
    { id: "live-9", ask: "Thumbs up rose from 60% to 75% after a new prompt. The graded sample shows the same share of passes. What do you say?", ok: 0, options: [
      o("More users like the replies, but no more are right", "A reply that agrees with the user can get a thumb and be wrong. Read the clicked chats."),
      o("The prompt is better, as users now like its replies more", "Liking a reply is not the same as a right reply. The sample did not move."),
      o("The sample is wrong, as users know best what helped them", "The sample was picked by chance and graded by rules. A rise in clicks does not prove it wrong."),
    ] },
];
