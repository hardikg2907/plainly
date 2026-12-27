import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "inside-1", ask: "An old search tool has one fixed vector for each word. So in “the room is light” and “the box is light”, “light” gets the same vector. What does a transformer do differently?", ok: 0, options: [
    o("It changes the vector of “light” with the words before it", "“light” starts the same, and attention brings in “room” or “box”."),
    o("It keeps two rows for “light” in its table, one for each meaning", "One token has one row. The difference comes later, in the layers."),
    o("It gives “light” a much longer vector, with room for both", "A longer vector is still the same in both sentences until something changes it."),
  ] },
  { id: "inside-2", ask: "A teammate takes the positions out of a model with one layer of attention, and all tests still pass. Which test would have shown the fault?", ok: 1, options: [
    o("The same words in the same order, sent a hundred times over", "The same input gives the same result, with positions or without."),
    o("The same words in another order, with the same last word", "Without positions, the last word takes in the same set and gets the same vector."),
    o("A much longer message, with every word in it written two times", "A longer message changes what there is to take in, so it hides the fault."),
  ] },
  { id: "inside-3", ask: "One prompt of 40,000 tokens becomes two prompts of 20,000 tokens each. What happens to the number of pairs in total?", ok: 2, options: [
    o("It stays the same, as the total length is the same", "Pairs grow with the square of each prompt, and not with the total."),
    o("It drops to about a quarter of what it was before", "Each of the two has a quarter of the pairs, but there are two of them."),
    o("It drops to about half of what it was before", "Each half has a quarter of the pairs, and two quarters make a half."),
  ] },
  { id: "inside-4", ask: "A model that writes reads “The refund is late because” and goes on. A teammate wants the vector of “refund” to use the word “because”. Can it?", ok: 1, options: [
    o("Yes, in a later layer, which looks both ways", "The mask holds in every layer of such a model."),
    o("No, a token takes in only itself and the tokens before it", "“because” comes after “refund”, so the mask blocks it."),
    o("Yes, but only when the prompt is short enough to be read at once", "The mask does not depend on the length."),
  ] },
  { id: "inside-5", ask: "To save work, a teammate keeps one head in each layer and removes the others. What do you expect the model to lose?", ok: 2, options: [
    o("Nothing, because all heads of a layer find the same thing", "Each head has its own query table, so they can find other things."),
    o("The order of the words, which the other heads hold", "Order comes from positions and the mask, not from the number of heads."),
    o("Ways to look, as each head can follow another link", "With one head, a token gets only one set of weights in a layer."),
  ] },
  { id: "inside-6", ask: "A candidate says: “Transformers were new because they were the first to use attention.” What is wrong?", ok: 0, options: [
    o("Attention came before, added to an RNN", "The new step was to drop the RNN and keep attention."),
    o("Nothing, because attention was invented in 2017 with the transformer", "Attention was added to translation networks in 2014."),
    o("Transformers replaced attention with feed-forward networks", "A transformer has both, in every layer."),
  ] },
  { id: "inside-7", ask: "A bug makes attention give every earlier token the same weight. What can a token no longer do?", ok: 2, options: [
    o("Take anything at all from the tokens before it", "It still gets their average. Only the choice between them is gone."),
    o("Keep its own vector, as the average replaces it", "The own vector is still added after the average."),
    o("Take more from one of them than from another", "Equal weights count each token the same, whatever it says."),
  ] },
  { id: "inside-8", ask: "A teammate wants to save the attention weights of one chat and use them for every new chat, like the weights of the model. What do you say?", ok: 1, options: [
    o("Fine, because weights never change after training", "That is true for parameters, and not for attention weights."),
    o("No, they are worked out new for each text", "They come from the queries and keys of the tokens in that text."),
    o("Fine, but only when both chats have the same number of tokens", "Other tokens give other queries and keys, so other weights."),
  ] },
  { id: "inside-9", ask: "A teammate puts the sentences of a long page into another order. They say attention ignores order, so the model gets the same. What do you say?", ok: 2, options: [
    o("Right, because a weighted average never cares about order", "That holds for one layer without positions, and not for a real model."),
    o("Right, as long as the page does not get longer", "The length is the same, but the positions of the tokens are not."),
    o("No, the model gets the place of each token, so numbers change", "The positions and the mask make the order count."),
  ] },
];
