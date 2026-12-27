import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "inside-1", ask: "“bat” stands in “a cricket bat” and in “a fruit bat”. A teammate says the model needs two rows for it in its table. What do you say?", ok: 0, options: [
    o("One row, and attention changes the vector with the tokens before it", "Both are the same token, so they start the same and then differ."),
    o("Two rows, one for each meaning, and the tokenizer picks the right one", "The tokenizer gives one ID for this token, whatever the sentence means."),
    o("One row, so the model can’t tell the two animals and the tool apart", "They start the same, but the layers change the vector with what stands before."),
  ] },
  { id: "inside-2", ask: "Your small model has one layer of attention and no positions. It gives “Did Ann pay Bob?” and “Did Bob pay Ann?” the same result. What do you add first?", ok: 1, options: [
    o("A larger table of token embeddings, so that each name is more exact", "The names are fine. Only their order is lost."),
    o("The place of each token, added to its vector", "Then the same tokens in another order start from other numbers."),
    o("More numbers in each query and key, so that attention sees more", "A longer query still takes a weighted average, which ignores order."),
  ] },
  { id: "inside-3", ask: "A teammate sends 50,000 tokens of logs with each call, and not 5,000. Inside the model, which work grows the most?", ok: 2, options: [
    o("The feed-forward work, about a hundred times", "It runs once for each token, so it grows about ten times."),
    o("All of it, exactly ten times, like the length of the prompt", "The pairs of attention grow much faster than the length."),
    o("The work for pairs of tokens, about a hundred times", "Ten times the length means about a hundred times the pairs."),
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
