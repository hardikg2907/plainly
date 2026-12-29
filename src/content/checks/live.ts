import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "live-1", ask: "A grader of the daily sample can’t tell if a reply is right, as only the message and the reply are saved. What do you change?", ok: 1, options: [
      o("Grade only how clear and polite each reply reads", "That does not show if the reply is right, which is what the sample is for."),
      o("Save with each reply what the model saw then", "The trace holds the pages, settings and version, so the grader can hold the reply against what the model had."),
      o("Search again at grading time, to get the pages it saw", "A page can change after the reply, so a new search may hand the grader another text."),
    ] },
    { id: "live-2", ask: "Your total share holds at 89%, but buyers of one small product complain. You grade 50 random replies a day. What do you change?", ok: 2, options: [
      o("Raise the total’s line, so that a smaller fall sends an alert", "A higher line sends more false alarms, and the product is still a small part of the total."),
      o("Nothing, as the total holds, so the product is fine", "A small group can fall far while the total barely moves."),
      o("Give that product its own sample and its own line", "Its own replies are then graded each day, so a fall there can’t hide in the total."),
    ] },
    { id: "live-3", ask: "Your test set fails 5 cases today. You run them 10 more times each, and 4 of them pass most runs. What do you report?", ok: 0, options: [
      o("One case fell, so read that one with its page and settings", "A case that mostly passes was luck. One that mostly fails is a change to find."),
      o("All 5 cases fell, as each of them failed on the first run", "One run can fail by luck when a model samples."),
      o("Nothing fell, since most of the failed cases pass now", "The fifth case mostly fails, and that is a real change."),
    ] },
    { id: "live-4", ask: "You grade 50 random replies a day. A colleague adds the day’s 10 complaints to them, so that no complaint gets lost. What do you say?", ok: 1, options: [
      o("Good: then the share shows what users feel about the replies", "The share then moves with the number of complaints, and not only with the quality."),
      o("Read them, but keep them out of the share that you follow", "The complaints are worth reading. In the share they would pull it down with no change in the app."),
      o("Good, if the same person grades both kinds with one set of rules", "Clear rules do not help here. The complaints were not picked by chance."),
    ] },
    { id: "live-5", ask: "A bot can send a customer another customer’s address. Where does a check for this belong?", ok: 2, options: [
      o("In the daily sample, where a grader finds it later", "By then the address is out. This can’t wait for a grade."),
      o("In the test set alone, run before each release", "A test set finds it only in messages that it holds. A live message can cause it in another way."),
      o("Before the reply reaches the user, and it must be fast", "A guardrail stands in the way of each reply. Harm that can’t be undone needs it."),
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
      o("The clicks can follow the tone, so read them before you cheer", "Users can like a reply that agrees with them. The sample shows that no more replies are right."),
      o("The prompt is better, as users now like its replies more", "Liking a reply is not the same as a right reply. The sample did not move."),
      o("The sample is wrong, as users know best what helped them", "The sample was picked by chance and graded by rules. A rise in clicks does not prove it wrong."),
    ] },
];
