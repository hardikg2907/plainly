import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "fields-1", ask: "A shop reads delivery notes into fields. Each line has a quantity and an item name, and there are no prices. Which check of the sums can you still use?", ok: 0, options: [
      o("The quantities against a count of items, if one is printed", "A sum check needs numbers on the page that must fit each other. With a printed count of items, the quantities have one."),
      o("Quantity × price on each line, as on an invoice", "There is no price or amount on the page, so there is nothing to multiply or to compare."),
      o("None, so the model reads it with no check", "Without prices you can still check against your own data, and against any count that the page prints."),
    ] },
    { id: "fields-2", ask: "A read of a receipt passes all sum checks. The shop name in it is wrong. How can this happen?", ok: 1, options: [
      o("A sum check failed, and nobody noticed it", "The checks passed. A sum check can only fail on values that take part in a sum."),
      o("A name takes part in no sum, so no sum check can see it", "Sums only tie numbers to each other. A name needs another sign, such as a second read or your own list."),
      o("The model always reads names worse than numbers", "You do not need that claim. Even a rare wrong name passes, as no sum uses it."),
    ] },
    { id: "fields-3", ask: "Your accepted invoices often hold a wrong delivery date. Both reads agree, and the page prints no delivery date. What helps most?", ok: 2, options: [
      o("Run the second read once more, and compare all three", "Both reads already fill the missing field from another date on the page. A third read of that page can do the same."),
      o("Ask the model to say how sure it is of each date", "The word of the model about itself is not tied to the page. In our test, it said “high” on all reads."),
      o("Compare the date with the delivery log of your warehouse", "Your own data is outside the page and the model, so it can disagree with both reads."),
    ] },
    { id: "fields-4", ask: "You add a second read, and compare. The number of invoices sent to a person goes from 20 to 60 of 100. What must you find out before you keep it?", ok: 1, options: [
      o("Whether the second read is right more often than the first", "The second read is only compared, so it does not need to be the better one. It needs to differ where the first is wrong."),
      o("How many fewer wrong ones get booked, and what that is worth", "The price is 40 more checks by people. The gain is the wrong bookings that they stop."),
      o("Whether 60 of 100 is below the share that the model got wrong", "These are two different counts. A person can find fine invoices too, so no rule ties them."),
    ] },
    { id: "fields-5", ask: "A person checks 300 accepted invoices, picked at random, and finds none wrong. What can you say about the rest?", ok: 2, options: [
      o("All of them are right, as 300 is a large sample", "A sample can miss rare wrong ones. No count of checks gives zero."),
      o("About 3 in 100 of them can still be wrong", "That is the limit after 100 checks. 300 checks narrow it."),
      o("Up to about 1 in 100 of them can still be wrong", "The rule of three gives 3 ÷ 300, which is 1 in 100."),
    ] },
    { id: "fields-6", ask: "The page of an invoice has a wrong total. Your model writes the right one. Why is this bad?", ok: 0, options: [
      o("Every sum in the read fits, so the fault on the page goes unseen", "You want to learn that the supplier’s page is wrong. A repaired read hides it, and your books differ from the page."),
      o("The model has read a number, and not the page as a picture", "How it reads is not the trouble. It wrote a value that the page does not show."),
      o("The sum check fails, so a person has to look at every such invoice", "The other way round: with a repaired total the sum check passes."),
    ] },
    { id: "fields-7", ask: "One read gives the date 04/05/2026, and another 4 May 2026. What must your code know before it can say that they agree?", ok: 2, options: [
      o("Which of the two reads is right more often", "Neither read has to be the better one. The question is whether both texts name one day."),
      o("Only that both dates have the same digits", "04/05 has the digits of 4 May and of April 5. Digits alone do not say which day it is."),
      o("Whether this supplier writes the day first", "04/05/2026 is 4 May with the day first, and April 5 with the month first."),
    ] },
    { id: "fields-8", ask: "Each night you send 50,000 pages to a model. The answers are needed next morning. Which choice costs less, and what must you do then?", ok: 0, options: [
      o("A batch API, and match each answer to its page by your own id", "Work that can wait fits a batch, which costs less. Its answers can come in any order."),
      o("Single calls, one after the other, in the order of the pages", "These cost full price, although nobody waits for them."),
      o("A batch API, and match the answers by their order", "A batch can return answers in any order. Order is no safe match."),
    ] },
    { id: "fields-9", ask: "A supplier moves the total to another corner of the invoice. Your template read stops working, and a model read still finds it. What does this not tell you?", ok: 1, options: [
      o("That the template needs work before it reads this supplier again", "It does tell you that: the template looks for the total in its old place."),
      o("That the model reads every new layout right", "A model needs no template, but a layout can still change what it reads. Test it on your own pages."),
      o("That the model did not depend on the place of the total", "The model found it, so it did not depend on that place alone."),
    ] },
];
