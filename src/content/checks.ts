/** A short case that the site can mark. `ok` is the place of the right option. */
export interface Check { id: string; ask: string; options: { text: string; why: string }[]; ok: number }

const o = (text: string, why: string) => ({ text, why });

/** The key is the id of the interview question. Three for the lesson, then two sets of three for return days. */
export const CHECKS: Record<string, Check[]> = {
  model: [
    { id: "model-1", ask: "A teammate asks: “Where in its database does the model keep the answers that it gives?” What do you say?", ok: 2, options: [
      o("In its training text, and it copies the sentence that fits best", "It learned from that text, but it does not look up a sentence in it. It writes a new one."),
      o("In a table of questions and answers that the company updates each day", "There is no such table. The answer does not exist before the model writes it."),
      o("Nowhere. It writes each answer new, one likely word after another", "It gives the possible next tokens a probability, samples one, and starts again."),
    ] },
    { id: "model-2", ask: "Your app sorts support mails with a model. The same mail got “refund” yesterday and “delivery” today. What do you try first?", ok: 0, options: [
      o("Set the temperature to 0, if this model lets me change it", "Without random sampling, the same mail nearly always gets the same label."),
      o("Report a bug to the company that makes the model", "It is normal. Both labels were likely, and sampling can pick either one."),
      o("Send the mail again and again, until the model has learned the right label", "A model does not learn while it answers. Each try meets the same model."),
    ] },
    { id: "model-3", ask: "You ask a model how many people work in your own company. It says “about 240”. What do you think of this number?", ok: 1, options: [
      o("It is probably right, because a model would not give a number without a source", "A model gives a number when a number is the likely next token. It needs no source."),
      o("It only sounds normal, so I look the number up in our own list before I use it", "Your company’s numbers are not in the training text or in the prompt."),
      o("It was right once, but it is old, because training ends before we use the model", "Old facts are a real problem, but here the model probably never saw the number at all."),
    ] },
    { id: "model-4", ask: "In a new chat, a user writes: “Make it shorter.” The model answers: “What should I make shorter?” Why?", ok: 1, options: [
      o("The model forgot the text, because the user waited too long", "Time does not matter. The model keeps nothing between two answers, not even for a second."),
      o("The text is in the other chat, and the app did not put it into this prompt", "The model sees only what the app sends with this message."),
      o("The temperature is too low, so the model does not dare to guess", "Temperature changes how the next token is sampled. It does not add the missing text."),
    ] },
    { id: "model-5", ask: "A candidate says: “With temperature 0, the model makes no more mistakes.” What is wrong with this?", ok: 2, options: [
      o("Nothing. The mistakes come from random sampling, and at 0 it is gone", "At 0 you get the most likely token each time. It can still lead to a false answer."),
      o("At 0 the model makes more mistakes, because it can’t try other words", "Less random sampling does not make it less true either. It makes the answers alike."),
      o("The answers become nearly the same, but the same answer can still be false", "Likely is not the same as true, at any temperature."),
    ] },
    { id: "model-6", ask: "A user sees the answer appear word by word and asks why it does not come all at once. What is the true reason?", ok: 0, options: [
      o("The model really picks one token after another, so the end does not exist yet", "Each new token depends on the text before it."),
      o("The app makes it slow on purpose, so that it looks like a person who types", "The app can show words as they come, but the model itself writes in this way."),
      o("The model has the whole answer ready, and the network sends it one token at a time", "No finished answer waits anywhere. The next token is picked when the model gets there."),
    ] },
    { id: "model-7", ask: "A candidate explains: “The same question gets two answers because the model learned something in between.” What is the better explanation?", ok: 1, options: [
      o("Two different models answered, because big companies run many of them", "This is not needed. One model gives different answers to the same text."),
      o("Several next words are likely, and one is picked at random", "This is sampling. The first different token already leads to a different answer."),
      o("The model checks its first answer and then writes a better second one", "It does not know its earlier answer. Nothing stays between two calls."),
    ] },
    { id: "model-8", ask: "You build a chat for a bank. It must use the customer’s name in each answer. What does your app have to do?", ok: 2, options: [
      o("Tell the model the name in the first message, because it then knows the customer", "The model keeps nothing. In the next call, the name is gone."),
      o("Train the model with the names of all customers before the launch", "Training is slow, and new customers come every day. There is a much simpler way."),
      o("Save the name in the app, and put it into the prompt of every call", "The model sees only the prompt, so the name must be in each one."),
    ] },
    { id: "model-9", ask: "Which of these jobs is the riskiest for a model that gets only the question?", ok: 0, options: [
      o("Tell a customer when our shop in Pune closes today", "This fact is not in its training text. It would write a time that only sounds normal."),
      o("Write a friendly thank-you message for a customer who bought a lamp", "Many such messages are in the training text, and no private fact is needed."),
      o("Explain in two sentences what a guarantee is, for a customer who asks", "This is explained in many texts, so the likely words are mostly true."),
    ] },
  ],
  rag: [
    { id: "rag-1", ask: "Deskly added pickup in a store last week. The assistant tells a customer that this does not exist. What is the most likely reason?", ok: 1, options: [
      o("The assistant reads our website only once a month", "A model by itself does not visit websites. It knows its training and what you send."),
      o("Nobody put the new page into the prompt, so it wrote what sounds likely", "The new page is not in its training, so it must come with the prompt."),
      o("It read the new page, but it trusts its training more than our pages", "This can happen, but not often. In our test, nearly all answers followed the page in the prompt."),
    ] },
    { id: "rag-2", ask: "A teammate wants to buy access to a much larger model, so that the wrong refund days stop. What do you say?", ok: 0, options: [
      o("First send the refund page with the question. The fact is missing, not the size", "A larger model has not read Deskly’s own pages either."),
      o("Good idea. A larger model has read more texts, so it will know our rules by itself", "However much it has read, your own rules are not in there."),
      o("First tell the model to be careful. Then buy the larger one if that does not help", "Being careful adds no fact. The model still has not seen the page."),
    ] },
    { id: "rag-3", ask: "Your system prompt says: “If the page has no answer, say that you don’t know.” Your boss asks if wrong answers are now impossible. What do you say?", ok: 2, options: [
      o("Yes, because a model always follows an instruction that stands in the prompt", "In our test the model had this instruction, and some answers still named a time."),
      o("Yes, as long as the instruction is the first sentence and in clear words", "A good place helps, but an instruction in a prompt is never a guarantee."),
      o("No, only fewer. We also show the source and test the search", "The instruction helps, and the other two catch what is left."),
    ] },
    { id: "rag-4", ask: "A law firm has 60,000 pages. A teammate wants to send all of them with each question. What is your strongest reason against it?", ok: 1, options: [
      o("The model would learn the pages, and then other firms could ask for them", "A model does not learn from your calls. This is not the reason."),
      o("They don’t fit into one prompt, and we would pay for all of them each time", "Each model has a context window with a limit, and you pay for every token. In a very long prompt, a model can also miss a fact."),
      o("The model can only read one page in each call, so the others are ignored", "A prompt can hold many pages, up to the limit of the model."),
    ] },
    { id: "rag-5", ask: "The assistant gave a wrong answer about the guarantee. In the log you see that search sent the page “Gift cards”. Where do you start?", ok: 0, options: [
      o("With the search, because the right page never reached the model", "The answer can only be as good as the page that was found."),
      o("With the prompt, because its instructions were not strict", "Stricter instructions do not bring the missing page into the prompt."),
      o("With the page “Gift cards”, which needs the rule too", "Then you would copy each rule onto every page. The right page exists already."),
    ] },
    { id: "rag-6", ask: "A candidate says: “The model gave a wrong price because it is broken.” What is a more likely explanation?", ok: 2, options: [
      o("It read our price, but numbers often change by mistake while the model writes", "Mostly the price was never in the prompt, so there was nothing to change."),
      o("It has our price in its training text, but it could not find it in time", "Your own prices are not in there. And a model does not search its training."),
      o("It never saw our price, so it wrote one that sounds likely", "This is a hallucination: what a model does when a fact is missing."),
    ] },
    { id: "rag-7", ask: "A candidate says: “I give the model our page, and it answers from it. That is RAG.” They have 2,000 pages. Which step did they leave out?", ok: 1, options: [
      o("Training the model on the 2,000 pages, so that it can read this one", "A model can read any text in the prompt. It needs no training for that."),
      o("Searching for the page that fits the question", "Retrieval, the first word in RAG, is this step."),
      o("Asking the model which of the 2,000 pages it would like to read", "The model does not know your pages, so it can’t choose one."),
    ] },
    { id: "rag-8", ask: "A small shop has five short help pages. The owner asks for a system that searches them. What do you suggest?", ok: 2, options: [
      o("Build the search, because a model can read only one page in each call", "A prompt can hold many pages. Five short ones are far below the context window."),
      o("Build the search, because without it the model answers from its training", "It answers from whatever is in the prompt. Search only chooses what goes in."),
      o("Send all five pages with each question, and build no search yet", "Search helps when the pages don’t fit or cost too much. Here they fit."),
    ] },
    { id: "rag-9", ask: "An answer about refunds sounds very sure. A teammate says: “Then it must be right.” What do you do?", ok: 0, options: [
      o("Look at the source page first, because the tone of an answer shows nothing", "Wrong answers come in the same sure tone as right ones."),
      o("Agree, because a model sounds unsure when it does not know", "In our test, it named 30 days as if this were a fact."),
      o("Ask the model if it is sure, and trust a yes", "It answers with likely words again. That is not a check."),
    ] },
  ],
  embed: [
    { id: "embed-1", ask: "A customer writes “The box came broken”. The right page is called “Damaged deliveries”. Can vector search find it?", ok: 1, options: [
      o("No, because the question and the title have no word in common", "This would stop keyword search. Vector search does not compare words."),
      o("Yes, because both texts mean nearly the same and land close together", "Similar meanings get similar embeddings."),
      o("Only if somebody adds the word “broken” to the page first", "This is a trick for keyword search. Here the meaning is enough."),
    ] },
    { id: "embed-2", ask: "Search gives its best page a score of 0.52. A teammate says: “Only half right, so throw it away.” What do you answer?", ok: 2, options: [
      o("Agree, because a right page should have a score close to 1", "In our lesson, the right page won with a score far below 1."),
      o("Agree, because 0.52 means that 48% of the words are missing", "The score does not count words. It says how close two meanings are."),
      o("Compare it with the other pages first. It may be far ahead of them", "A score says little alone. What counts is that the right page is clearly ahead."),
    ] },
    { id: "embed-3", ask: "A new embedding model is out. A teammate switches the queries to it today, and wants to do the pages next month. Both models give vectors with the same number of dimensions. What happens until then?", ok: 0, options: [
      o("Search returns wrong pages, and no error message tells you", "Queries and pages stand on two different maps."),
      o("Search gets a little better now, and much better next month", "The better model does not help while the pages have vectors from the old one."),
      o("Search stops with an error, so somebody will notice it quickly", "The vectors have the same length, so the comparison still runs. It is just wrong."),
    ] },
    { id: "embed-4", ask: "Somebody changes the text of one help page. What must your vector search do?", ok: 1, options: [
      o("Nothing, because the page keeps its title and its place in the list", "The embedding comes from the text. The old vector stands for the old text."),
      o("Embed this page again, and save the new vector", "Only this page changed, so only its vector is out of date."),
      o("Embed all pages again, because one change moves the whole map", "Each page gets its own vector. The others do not change with this one."),
    ] },
    { id: "embed-5", ask: "A candidate says: “For each query, I send all pages and the query to the embedding model.” What would you change?", ok: 0, options: [
      o("Embed the pages once, before. For a query, embed only the query", "The vectors of the pages stay the same until a page changes."),
      o("Send the pages one after another, because the model reads only one at a time", "It would still repeat the same work for every query."),
      o("Send only the titles of the pages, because the full texts take too long", "Then the meaning of the text is lost. The work must only happen earlier."),
    ] },
    { id: "embed-6", ask: "Your team saves vectors from two embedding models in one table. What do you ask for first?", ok: 2, options: [
      o("The average of the two vectors for each page, so that both models count", "The dimensions of the two models do not mean the same, so an average means nothing."),
      o("The longer vector for each page, because it has more information", "Then some pages would use one map and some the other. They can’t be compared."),
      o("The name of the model next to each vector", "So each query is compared only with pages from the same model."),
    ] },
    { id: "embed-7", ask: "You open the table and see the vector of one page. Your boss asks which dimension stands for “delivery”. What do you say?", ok: 1, options: [
      o("The first one, because the most important topic comes first", "No dimension stands for a topic with a name."),
      o("None of them. Only the whole vector says where the text belongs", "One dimension alone has no meaning that we can read."),
      o("The largest one, because the page talks mostly about delivery", "A large number does not stand for a frequent word."),
    ] },
    { id: "embed-8", ask: "Your vector search always returns the top 3 pages. A customer asks about the weather, and three help pages come back. What does this tell you?", ok: 2, options: [
      o("The embedding model is broken, because no page is about the weather", "It works as built. It returns the nearest neighbours, also when none is near."),
      o("The pages have something about the weather in them that nobody noticed", "Nearest does not mean near. The scores are probably low."),
      o("Search returns the nearest pages, even if none of them fits", "So look at the scores, or let the model say that it does not know."),
    ] },
    { id: "embed-9", ask: "A candidate says: “Vector search counts the words that the query and the page share.” How do you correct this?", ok: 0, options: [
      o("It compares two vectors that stand for the meaning", "This is why it can find a page that shares no word with the query."),
      o("It counts them too, but rare words get more points than others", "It does not count words at all. It compares meaning."),
      o("It asks a language model to read each page and choose the best one", "This would be very slow. The pages were embedded before."),
    ] },
  ],
  docs: [
    { id: "docs-1", ask: "A new supplier sends a PDF catalogue. Your program reads it and reports no error. What do you do next?", ok: 1, options: [
      o("Add it to the search, because a broken file would have caused an error", "A program can mix columns or lose column names, and still report no error."),
      o("Print the text of a few pages, and read it next to the file", "Only your eyes can tell whether the text says what the page says."),
      o("Test the search with three queries, and add the file if they all work", "Three queries can miss a broken table. The text itself shows it at once."),
    ] },
    { id: "docs-2", ask: "A newsletter has two columns. The assistant gives a delivery time with the price of another service. What is the likely cause?", ok: 0, options: [
      o("The program read line by line across both columns", "So lines of two subjects ended up next to each other."),
      o("The embedding model is too small to keep two subjects apart", "Look at the text first. The subjects were already mixed before any embedding."),
      o("The temperature is too high, so the model mixes up its facts", "A lower temperature can’t separate two columns in the text."),
    ] },
    { id: "docs-3", ask: "A table of opening hours turns into rows such as “Pune | 9 | 18 | 10”. Which text do you give the search?", ok: 2, options: [
      o("The rows as they are, because the search finds “Pune” in them", "The search may find the row. The model can’t tell what 10 stands for."),
      o("Only the city names, and the numbers in an instruction", "Then every table needs its own instruction, written by hand."),
      o("Each row with the column names in front of its values", "Now each number says what it means, wherever the row goes."),
    ] },
    { id: "docs-4", ask: "Customers type the serial number from their device. Some numbers are on your scanned sheet, and the search does not find them. What do you check?", ok: 2, options: [
      o("Whether the model knows the form of a serial number", "The model can’t repair a number that stands wrong in your own text."),
      o("Whether the sheet was scanned as one page or as many pages", "The number of pages does not change how a character is read."),
      o("Whether the text has the same characters as the paper, such as O and 0", "OCR can take one character for another that looks like it."),
    ] },
    { id: "docs-5", ask: "OCR reads 98 of 100 characters right. Your order codes have 10 characters. A teammate says: “So 98 of 100 codes are right.” What do you say?", ok: 0, options: [
      o("Fewer, because one wrong character among the 10 spoils the whole code", "All 10 characters must be right, so the share of right codes is smaller."),
      o("More, because a code has only 10 characters and not 100", "Each of the 10 characters can be wrong, and one is enough."),
      o("The same, because each code is one unit for the program", "OCR reads character by character, and each one can be wrong."),
    ] },
    { id: "docs-6", ask: "After you add column names to each row, the search finds the same rows as before. A teammate says the change was useless. What do you say?", ok: 1, options: [
      o("Agree, because a change that keeps the search results changes nothing", "The model reads the rows after the search. Their text is what changed."),
      o("Compare the answers, because the model reads the new rows", "A search score does not show whether the model can read a row."),
      o("Undo it, because longer rows cost more tokens", "They cost a little more, but a wrong number costs a customer."),
    ] },
    { id: "docs-7", ask: "Every night, your app reads all 20,000 files again, although few of them change. What do you save for each file?", ok: 1, options: [
      o("Its size, and read it again when the size differs", "A price can change from 42 to 45, and the file can keep its size."),
      o("A hash of its content, and read it again when that differs", "Changed content gives another hash, so only those files are read."),
      o("Its name, and read it again when the name is new", "A file can change and keep its name."),
    ] },
    { id: "docs-8", ask: "You switch to a better PDF library. Your app reads only files with a new hash. What happens?", ok: 2, options: [
      o("All files are read with the new library in the next run", "The files did not change, so their hashes did not change either."),
      o("The app stops with an error, because the two libraries differ", "The app compares hashes of files. It does not know about the library."),
      o("The old text stays, until you make the app read all files again", "The hashes are of the files, and the files are the same."),
    ] },
    { id: "docs-9", ask: "A handbook repeats a long footer on 200 pages. What is the fairest reason to remove it?", ok: 0, options: [
      o("It takes room in the prompt, and you pay for those tokens", "This is sure. Whether it harms the search, you have to measure."),
      o("It always makes the search return the wrong pages", "In our small test, the search did not get worse. Do not promise this."),
      o("A program can’t read a page that has a footer on it", "The program reads it, and copies the footer into the text."),
    ] },
  ],
  chunk: [
    { id: "chunk-1", ask: "A handbook has one long page with 30 topics. It is saved as one chunk, and search nearly never finds it. Why?", ok: 0, options: [
      o("Its one point stands for 30 topics, so it is close to no query", "A chunk for each topic gets its own place on the map."),
      o("Its text is too long, and search leaves out pages with many words", "No page is left out for its length. A model may truncate a very long text, but the page still gets a point."),
      o("Its title is too short, and search looks at the title of a page first", "The title helps, but one title can’t repair 30 mixed topics."),
    ] },
    { id: "chunk-2", ask: "Search finds this chunk: “This takes up to five days.” The customer asked about repairs. What went wrong when the page was cut?", ok: 2, options: [
      o("The chunk is too large, so the time stands between other topics", "It is only one sentence. The problem is that it is too small."),
      o("The chunk should be repeated in the prompt, so that the model believes it", "The model can read it once. But nobody can tell what “this” means."),
      o("The cut took the time away from the thing that it belongs to", "Without its heading and the sentence before, the piece could be about anything."),
    ] },
    { id: "chunk-3", ask: "A teammate asks you for the best chunk size, as one number for all projects. What do you answer?", ok: 1, options: [
      o("200 words, because small chunks always have the clearest meaning", "Small chunks can lose their subject. In our test, 12 words lost many answers."),
      o("There is none. Cut at the headings and test on real questions", "The text shows where to cut, and the test shows if it works."),
      o("One full page, because then no sentence is ever cut in two", "On long pages this mixes topics and sends a lot of extra text."),
    ] },
    { id: "chunk-4", ask: "With whole pages, search finds as many answers as with sections. A teammate says: “So the chunk size does not matter.” What is missing?", ok: 1, options: [
      o("Nothing. When both find the same number of answers, you can take either one", "The found answers are only one side. Look at what goes into the prompt."),
      o("Whole pages send much more text, and you pay for it with every question", "In our test it was more than twice as many words."),
      o("Whole pages take longer to cut, so the first setup is more expensive", "Whole pages need no cut. The cost comes later, with each question."),
    ] },
    { id: "chunk-5", ask: "Many product pages have the section “Care”. Search finds “Wipe it with a dry cloth”, but for the wrong product. What do you change?", ok: 0, options: [
      o("Put the product name and the heading on each chunk, before you embed it", "Then the chunks are no longer alike, and search can tell them apart."),
      o("Make the chunks smaller, so that each has only one sentence", "Then even more chunks would look the same."),
      o("Delete the section on all pages but one, because the text is the same", "Then the other products have no answer. The text needs its product name."),
    ] },
    { id: "chunk-6", ask: "You get the text of a long interview, without any heading. How do you cut it?", ok: 2, options: [
      o("Keep it as one chunk, because a text without headings has only one topic", "An interview can have many topics. One point can’t stand for all of them."),
      o("One chunk for each sentence, because a sentence is the only clear border", "Many sentences need the one before. Alone, they say too little."),
      o("Into chunks that each repeat the end of the one before", "This is overlap. A sentence at the cut is then in both chunks. If you know who speaks, cut where the speaker changes."),
    ] },
    { id: "chunk-7", ask: "A candidate says: “I cut after every 100 words. It is simple, and it works for all files.” What do you worry about?", ok: 2, options: [
      o("Nothing. A fixed size makes all points on the map equally exact", "The size is equal, but the content is not. A cut can fall anywhere."),
      o("100 words are too many for an embedding model, so it will skip some", "This is a short text for a model. The problem is where the cuts fall."),
      o("Cuts can fall inside a rule, and split a number from its subject", "It is the same problem as “earbuds” in one chunk and “14 days” in the next."),
    ] },
    { id: "chunk-8", ask: "You change the cut from whole pages to sections. How do you find out if this helps?", ok: 0, options: [
      o("Ask the same real questions with both, and count the answers found", "Then only the cut is different, so the numbers can be compared."),
      o("Look at ten chunks, and check that each one reads well", "This is a good first look, but it does not show what search finds."),
      o("Count the chunks, because more chunks mean a more exact search", "Very small chunks give the highest count, and they lost many answers."),
    ] },
    { id: "chunk-9", ask: "Your prompt always gets the top 3 chunks. The model often gets a price list, a return rule and a company history for one small question. What do you check?", ok: 1, options: [
      o("If the model is large enough to read three topics at the same time", "It can read them. But the text costs money and can be avoided."),
      o("If the chunks are too large and hold more than one topic", "A chunk should have one idea, so that the prompt gets only what it needs."),
      o("If the chunks have overlap, so that the topics are connected better", "Overlap repeats the end of a chunk. It does not remove other topics."),
    ] },
  ],
  hybrid: [
    { id: "hybrid-1", ask: "A shop for car parts uses only vector search. “Brakes make a noise” works well. “Part 7H-2290” finds the wrong part, but its page exists. Why?", ok: 1, options: [
      o("The page has too few words, so vector search can’t find it", "A short text gets its numbers like any other. The problem is the part number."),
      o("The number has very little meaning, so many part pages look alike", "Vector search compares meaning, and a part number gives it little to compare."),
      o("The question is too short, and vector search needs a full sentence", "A short question with a clear meaning works. “Lost parcel” would be fine."),
    ] },
    { id: "hybrid-2", ask: "For the same shop, a teammate wants to replace vector search with keyword search. What do you say?", ok: 0, options: [
      o("Keep both, because keyword search misses questions in other words", "One finds exact words, and the other finds meaning."),
      o("Good idea. Keyword search finds the numbers and the rest", "It finds a plain question only when the page uses the same words."),
      o("Better to buy a larger embedding model, because it will know the numbers", "A larger model may do a little better, but it still compares meaning. Keyword search looks for the exact number."),
    ] },
    { id: "hybrid-3", ask: "You fuse two searches and want to add their scores. Vector search gives 0.4 to 0.6. Keyword search gives 3 to 18. What happens?", ok: 2, options: [
      o("Both count the same, because each search puts its best page first", "The ranks are alike, but you add scores. And the scores are very different."),
      o("Vector search decides, because its scores are more exact", "Exact or not, 0.6 is small next to 18."),
      o("Keyword search decides nearly everything, because its numbers are larger", "This is why people fuse by rank and not by score."),
    ] },
    { id: "hybrid-4", ask: "Page A has rank 1 in the vector list and rank 10 in the keyword list. Page B has rank 1 in the keyword list only. Which one is higher with RRF?", ok: 0, options: [
      o("Page A, because it also gets a score from the second list", "Rank 1 gives both the same score. Page A has more on top of it."),
      o("Page B, because rank 1 in keyword search is an exact hit", "RRF does not know which list is better. It only looks at ranks."),
      o("They are equal, because each of them has one rank 1", "Rank 10 gives a score too, and page B has none from the other list."),
    ] },
    { id: "hybrid-5", ask: "After you add keyword search, “How do I pay later?” gets worse. A page with “later delivery” is now at the top. What is the reason?", ok: 1, options: [
      o("The embedding model changed its numbers when the second search was added", "Nothing changed there. The vector list is the same as before."),
      o("The keyword list has a weak match, and fusion gives it a score", "It shares the word “later”, but not the meaning. This is the cost of fusion."),
      o("RRF makes a mistake when the two lists have different lengths", "It works with any length. It only can’t see that a match is weak."),
    ] },
    { id: "hybrid-6", ask: "A teammate wants a reranker to read all 200,000 pages for each question, because it is so good. What do you say?", ok: 2, options: [
      o("Good. When it reads all pages, we don’t need the other searches", "It must read the query with each page. This would take far too long."),
      o("No. A reranker can only sort pages that have an error code", "It can sort any pages. The problem is the number of them."),
      o("Give it only a short list, such as the top 50, because of latency", "The fast searches make the short list, and the reranker sorts it."),
    ] },
    { id: "hybrid-7", ask: "A user searches for “the form TX-88 for travel”. In keyword search, which word helps most to find the page?", ok: 0, options: [
      o("“TX-88”, because very few pages have it", "A rare word says a lot about a page, so it has the highest IDF."),
      o("“form”, because it says what the user wants to have", "Many pages have this word, so it hardly helps to tell them apart."),
      o("“travel”, because it is the topic of the whole question", "It helps a little. But more pages are about travel than about TX-88."),
    ] },
    { id: "hybrid-8", ask: "A candidate says: “I add keyword search, and then everything gets better.” Which part of a strong answer is missing?", ok: 1, options: [
      o("The name of the database that runs both searches", "This is a detail. The answer can be strong without it."),
      o("The price: weak matches can push down good pages", "So you measure codes and plain questions separately, with enough questions in each group."),
      o("The training: the model must learn the new list first", "The model gets pages in its prompt. It needs no training for this."),
    ] },
    { id: "hybrid-9", ask: "Users of a hospital app ask “What is form B-12?” and “How do I change my appointment?” Which search do you build?", ok: 2, options: [
      o("Vector search, because both questions are full sentences with a meaning", "“B-12” has very little. Many forms would look alike."),
      o("Keyword search, because it is simpler and finds the form for sure", "It would miss the page “Move your visit”, which has other words."),
      o("Both, and fuse the two lists by rank", "One finds the form, and the other finds the page about appointments."),
    ] },
  ],
  measure: [
    { id: "measure-1", ask: "A teammate changed the search and shows you four questions that now work. They want to ship. What do you ask for?", ok: 1, options: [
      o("Four more good examples, so that the proof is stronger", "You can find good examples for every search, also for a worse one."),
      o("The result of old and new on the same fixed list of questions", "Only then can you see what got better and what got worse."),
      o("A demo for the team, so that everybody can try some questions", "This is useful, but nobody counts, and each person tries other questions."),
    ] },
    { id: "measure-2", ask: "Your app sends five pages to the model. Which score fits your search best?", ok: 0, options: [
      o("How often the right page is in the top 5", "This is recall@5. It counts exactly what the model gets to see."),
      o("How often the right page is at rank 1, and nothing else", "Too strict. The model also sees ranks 2 to 5."),
      o("How often the right page is somewhere in the top 100", "Too easy. Rank 60 never reaches the model."),
    ] },
    { id: "measure-3", ask: "The total goes from 70% to 80%. Questions about invoices fall from 90% to 60%, and half of your customers ask about them. What do you do?", ok: 2, options: [
      o("Ship it, because the total is what counts in the end", "The total hides that half of your customers get worse results."),
      o("Remove the invoice questions from the test, because they confuse the total", "Then the test can’t warn you any more. The customers still have the problem."),
      o("Don’t ship it yet, and find out why invoices got worse", "A group that matters has a large regression. The total did not show it."),
    ] },
    { id: "measure-4", ask: "A teammate writes 40 test questions. They copy sentences from the help pages and put a question mark after them. What is the problem?", ok: 0, options: [
      o("Real customers use other words, so the test is too easy", "Collect questions from real customers, and mark the right page for each."),
      o("40 questions are too few, so you can’t start with them", "30 to 50 are a good start. The problem is where they come from."),
      o("The pages must be secret, or the search will learn them", "Search does not learn from the test. The questions are just not real."),
    ] },
    { id: "measure-5", ask: "Search finds the right page 95% of the time. But users still complain about wrong answers. What do you test next?", ok: 1, options: [
      o("The search again, with more questions, because 95% can’t be true", "It can be true. The search may be fine, and the mistake comes later."),
      o("The answers: is every claim on the page that the model got?", "The model can misread the right page. A search test never sees this."),
      o("The speed, because slow answers often feel wrong to users", "Speed matters, but the users say that the answers are wrong."),
    ] },
    { id: "measure-6", ask: "You test the old search with last month’s questions and the new one with this month’s questions. The new one wins. What do you say?", ok: 2, options: [
      o("Good, because new questions are closer to what customers ask now", "They are. But then both searches must answer the same new questions."),
      o("Good, as long as both lists have the same number of questions", "The same number is not enough. One list can be easier than the other."),
      o("This proves nothing, because the questions are different", "Use one list for both, so that only the search is different."),
    ] },
    { id: "measure-7", ask: "Two searches both have the right page in the top 3 for 34 of 38 questions. In search A it is mostly at rank 1, in search B mostly at rank 3. Which score shows this?", ok: 1, options: [
      o("Recall@3, because it looks at the top 3 results", "It is the same for both. It does not care about the rank in the top 3."),
      o("MRR, because it gives more points for a better rank", "Rank 1 gets 1 point, and rank 3 gets only 1/3."),
      o("Faithfulness, because it shows which search is more honest", "This checks the answers, not the ranks of the pages."),
    ] },
    { id: "measure-8", ask: "A customer finds a wrong answer, and you repair it today. What do you also do, so that it does not come back unnoticed?", ok: 0, options: [
      o("Add this question to the test set, and run it after every change", "From now on, the test catches this regression when it returns."),
      o("Write a rule about this one question into the prompt", "This may help today. But nobody notices when a later change breaks it."),
      o("Ask the customer to write again if the mistake returns", "Then a customer finds the mistake again, and not you."),
    ] },
    { id: "measure-9", ask: "Your test set has 80% questions about codes. In the real app, 1 of 10 customers asks about a code. The new search wins the test. Is it better for customers?", ok: 2, options: [
      o("Yes, because a win in a fixed test is a win for everybody", "The test counts codes much more than your customers do."),
      o("No, because a test with so many codes always gives a wrong result", "The results for each group are fine. Only the total has the wrong mix."),
      o("Not sure yet. I count the groups again with the real mix", "The winner can change when plain questions count more."),
    ] },
  ],
  grounded: [
    { id: "grounded-1", ask: "A hotel assistant gives a wrong time for breakfast. The search did not find the page “Breakfast”. What do you repair first?", ok: 1, options: [
      o("The prompt. I add the instruction to answer only from the pages", "It may stop the wrong answer. But the guest still gets no right one."),
      o("The search. The right page never reached the model", "It is the first place that broke. Nothing after it can bring the page back."),
      o("The model. A larger one reads the pages with more care", "The right page was not there, so there was nothing to read with care."),
    ] },
    { id: "grounded-2", ask: "An answer names a price and quotes a sentence for it. Your code finds this sentence on a page from the prompt. What do you still not know?", ok: 1, options: [
      o("If the model made the sentence up", "It did not. Your code has just found it on the page."),
      o("If the sentence backs up the price", "A real sentence can be about something else. Someone has to read the two together."),
      o("If the page with the sentence was sent to the model", "It was. Your code looked only in the pages from the prompt."),
    ] },
    { id: "grounded-3", ask: "You make the instruction for “I don’t know” stricter. The wrong answers fall from 12 to 4 of 100. What do you look at before you ship it?", ok: 0, options: [
      o("How many good questions now get “I don’t know”", "A strict instruction can also refuse questions that the pages answer. You need both numbers."),
      o("Nothing more, because fewer wrong answers are always better", "An assistant that refuses everything has no wrong answers, and it helps nobody."),
      o("If an even stricter instruction brings the 4 down to 0", "Perhaps it does. But first you must know what it costs."),
    ] },
    { id: "grounded-4", ask: "You test 1,000 questions, and the right page is always in the prompt. With 3 pages in the prompt, 90% of the answers are right. With 15 pages, it is 82%. What do you do?", ok: 2, options: [
      o("I send 15 pages, because more text means more knowledge", "The test says the opposite. The other 12 pages did not help."),
      o("I repair the search, because it got worse with 15 pages", "The right page was in the prompt both times. So the search is not the reason."),
      o("I send 3 pages, because the others get in the way", "The right page was there both times. Only the pages around it changed."),
    ] },
    { id: "grounded-5", ask: "You ask one question 20 times, with the right page and 11 others in the prompt. 9 answers are wrong. With only the right page, all 20 are right. What do you conclude?", ok: 1, options: [
      o("The right page is unclear, so somebody must write it again", "Alone, the page led to 20 right answers. Its text is clear enough."),
      o("The other pages got in the way, so I send fewer", "Only the number of pages changed, and the answers became right."),
      o("The model is too weak for this question, so I need a larger one", "It answered the same question 20 times without a mistake."),
    ] },
    { id: "grounded-6", ask: "Your assistant says “I don’t know” to 30 of 100 customers. A teammate wants to remove the instruction that allows this. What do you check first?", ok: 0, options: [
      o("For how many of the 30 the prompt had the answer", "Only these are wrong refusals. For the others, “I don’t know” was honest."),
      o("If the assistant of another shop says it less often", "Their pages and their customers are different. This tells you nothing about your 30."),
      o("Nothing. 30 are too many, so the instruction has to go", "If the pages don’t have the answers, the model will then make some up."),
    ] },
    { id: "grounded-7", ask: "A candidate says: “When an answer is wrong, I improve the prompt first, because that is quick.” What is missing?", ok: 0, options: [
      o("They must first see if the right page was found", "If it was not, the best prompt can’t give the right answer."),
      o("They must first try a larger model, because prompts change little", "A larger model has the same problem when the page is missing."),
      o("Nothing. A good prompt also helps when the page is missing", "It can make the model say “I don’t know”. The customer still has no answer."),
    ] },
    { id: "grounded-8", ask: "A customer asks if Deskly repairs chairs from other shops. No help page says anything about this. Which answer do you want from the assistant?", ok: 2, options: [
      o("“No, we don’t repair them.” Our pages would say so if we did", "A missing text is not a no. Perhaps nobody has written it down yet."),
      o("“Yes, this is possible.” We sell spare parts, so it is likely", "Likely is not true. The customer may send a chair that nobody repairs."),
      o("“I can’t find this in our pages.” And a way to reach a person", "This is honest, and the customer can still get an answer."),
    ] },
    { id: "grounded-9", ask: "An LLM judge checks an answer: every claim is on the page. But the customer says that the price is wrong, because the page is from last year. What do you say?", ok: 1, options: [
      o("The check failed, because it must also notice wrong prices", "It compares the answer with the page. It can’t know that the page is old."),
      o("The check is right, and the page has to be updated", "The answer says exactly what the page says. So the mistake is on the page."),
      o("The prompt needs an instruction to use only new facts", "The model can’t see that a price is old. It only has this page."),
    ] },
  ],
  chat: [
    { id: "chat-1", ask: "A phone shop assistant uses the last message as its query. A customer asks about a charger, and then writes “Does it work abroad?”. What goes wrong?", ok: 1, options: [
      o("The model forgets the charger, so it can’t write an answer", "The model can get the whole chat. The trouble is earlier, at the search."),
      o("The search can’t know that “it” is the charger", "The last message does not name the product, so the search has no word for it."),
      o("The search needs a longer message before it can give a result", "A short message gives a list too. It may just be the wrong one."),
    ] },
    { id: "chat-2", ask: "A teammate says: “Just make the whole chat the query. Then nothing is missing.” Which chat would you show them?", ok: 2, options: [
      o("A chat with one topic, where the customer asks a short follow-up", "Here the whole chat helps, because it brings the topic back."),
      o("A chat with only one message, about a late parcel", "With one message, both ways send the same text to the search."),
      o("A long chat about a sofa that ends with a question about invoices", "The many words about the sofa can pull the search away from invoices."),
    ] },
    { id: "chat-3", ask: "An assistant uses query rewriting. Where does the call to the rewrite model belong?", ok: 0, options: [
      o("Before the search, because the search needs its query", "The standalone question is the query, so it must be ready first."),
      o("After the search, to sort the found pages by the whole chat", "This is the job of a reranker. The right chunk may not be among the found ones."),
      o("After the answer, to check that it fits the chat so far", "A check of the answer can’t bring a missed page into the prompt."),
    ] },
    { id: "chat-4", ask: "A customer’s first message is “How do I cancel an order?”. Your app has a rewrite step. What should it do?", ok: 1, options: [
      o("Rewrite it anyway, so that all messages take the same path", "There is nothing to add from a chat, and the model could still change it."),
      o("Send it to the search as it is, with no rewrite call", "No earlier message exists. So the call adds latency and can only do harm."),
      o("Ask the customer for more words before the first search", "The message is clear. The customer should get an answer."),
    ] },
    { id: "chat-5", ask: "A rewrite of “Is it in stock?” reads “Is the oak desk with the drawer in stock?”. The chat never said anything about a drawer. What happened?", ok: 2, options: [
      o("The model copied the message, so the query has no topic", "The message was changed, and it now names a product."),
      o("The search added words from the pages that it found", "The search only reads the text. It does not write it."),
      o("The model added a detail that the chat does not have", "This is a hallucination, and the search now looks for a drawer. The instruction is to use only facts from the chat."),
    ] },
    { id: "chat-6", ask: "The customer writes “And for invoice INV-88?”. The rewrite says “What is the status of my invoice?”. Which guard helps here?", ok: 0, options: [
      o("Code sees that INV-88 is gone, and uses the message", "A lost code is something that code can find for sure."),
      o("A higher temperature, so that the model tries other words", "More luck in the words gives more changes, not fewer."),
      o("A rule that the rewrite must be longer than the message", "This rewrite is longer, and it still lost the number."),
    ] },
    { id: "chat-7", ask: "Your code check of the rewrite passes on every chat in the log. A teammate says: “So the rewrites are right.” What do you say?", ok: 1, options: [
      o("Agreed, because a rewrite with all its codes is a good one", "A rewrite can copy the message, or ask another question, and lose no code."),
      o("No. The check sees only lost codes, so I read some rewrites", "A copy of “What do I do now?” passes, and the query still has no topic."),
      o("No. The check is useless, so I remove it from the code", "It catches one real fault for almost no cost. It is just not enough."),
    ] },
    { id: "chat-8", ask: "To save money, a team calls the rewrite model only for messages with “it” or “that”. Which follow-up question slips through?", ok: 2, options: [
      o("“Can I pay it in parts?”", "This has “it”, so the rule calls the model."),
      o("“Is that also true for sofas?”", "This has “that”, so the rule calls the model."),
      o("“What are the other colours?”", "It needs the product from the chat, but it has no word of the rule."),
    ] },
    { id: "chat-9", ask: "You add query rewriting. How do you find out if it helps your assistant?", ok: 0, options: [
      o("Compare recall@3 on real follow-up questions, before and after", "The same questions show what got better, and what got worse."),
      o("Read three good rewrites, and show them to the team", "A few chosen examples can be found for almost every change."),
      o("Count how many messages the model made longer", "A longer question is not a better one. It must find the right page."),
    ] },
  ],
  scale: [
    { id: "scale-1", ask: "An app compares each new photo with all 30 million old ones, and this takes 12 seconds. The number of photos grows each day. What do you suggest first?", ok: 1, options: [
      o("A faster computer, because the time depends on the machine", "It helps for some months. But the time grows with every photo, so you are soon back at 12 seconds."),
      o("An index, so that most photos are never compared", "The search follows the links, and its time grows much more slowly."),
      o("A search in the newest photos only, because old ones are rarely needed", "Then nobody can find an old photo any more. The user did not ask for that."),
    ] },
    { id: "scale-2", ask: "An assistant for lawyers has the instruction “Never show files of other clients” in its prompt. One search looks through all files. What do you say?", ok: 2, options: [
      o("Good, as long as the instruction stands at the very top of the prompt", "The place of the instruction does not matter. The secret text is in the prompt, and the model can repeat it."),
      o("Good, as long as a second model reads each answer before it goes out", "It can miss a secret too. The text of another client should never get this far."),
      o("The search must leave those files out, before the prompt is built", "What is not in the prompt can’t be repeated."),
    ] },
    { id: "scale-3", ask: "A help page was corrected at 9:00. At 11:00, the answer is still wrong, and the log shows the old text in the prompt. Where do you look?", ok: 0, options: [
      o("At the step that brings a changed page into the index", "The prompt gets its text from the index, and there the copy is still old."),
      o("At the temperature, because the model picks an old answer by luck", "The model used the text that it got. The text was old before the model saw it."),
      o("At the embedding model, because it still remembers the old page", "It turns a text into numbers and keeps nothing. The old numbers are in the index."),
    ] },
    { id: "scale-4", ask: "A candidate says: “With an index, the search returns exactly the same chunks, only faster.” What is wrong?", ok: 0, options: [
      o("It can miss some close chunks, so you compare it with the exact search", "It sees only the nodes on its way. This is the price for the speed."),
      o("It returns better chunks, because similar ones are linked", "The links only show the way. Nothing is better than the true top ten of the exact search."),
      o("It is only faster when all chunks have about the same length", "The search compares lists of numbers, and these all have the same length."),
    ] },
    { id: "scale-5", ask: "A search takes the best 20 chunks of all customers, and then removes what the user may not see. Large customers are happy. Small ones often get no result. Why?", ok: 1, options: [
      o("Small customers ask shorter questions, and these are harder to find", "Nothing shows that. But every customer gets the same 20 places, and others fill them."),
      o("Their few chunks are rarely in the best 20 of all customers", "So nearly all 20 are removed. The filter must be part of the search."),
      o("The search stops earlier for a small customer, to save time", "It takes 20 chunks for everybody. They are lost after the search."),
    ] },
    { id: "scale-6", ask: "You add a reranker. For 500 test questions, the right pages stay at the same ranks in every group. Each answer now takes half a second longer. What do you do?", ok: 2, options: [
      o("Keep it, because it reads the text more carefully than the search", "This sounds right, but your test shows no gain, and every user waits."),
      o("Give it all chunks and not only 20, so that it can help more", "It reads each chunk together with the question. With all chunks, one answer would take far too long."),
      o("Take it out, and keep the test for the next idea", "You pay with time and get nothing back. Another reranker can still be better, and the test will show it."),
    ] },
    { id: "scale-7", ask: "The chat page sends the question together with a customer number. The server puts this number into the filter of the search. What can go wrong?", ok: 0, options: [
      o("A user can send another number and read somebody else’s pages", "The browser belongs to the user. The server must take the customer from the login."),
      o("The number is part of the question now, so the search gets worse", "It goes into the filter and not into the text. The problem is who can choose it."),
      o("Nothing, because the filter is part of the search", "The filter is at the right place, but it believes a number that anybody can change."),
    ] },
    { id: "scale-8", ask: "An employee moves to another team. Their login and the file rights are changed on the same day. A week later, the assistant still quotes the old team’s contracts to them. Why?", ok: 2, options: [
      o("The model remembers the contracts from their earlier questions", "A model keeps nothing between two calls. It got the text again, in the prompt."),
      o("The prompt does not say that they work in another team now", "A line in the prompt protects nothing. The contracts should not come out of the search."),
      o("The index has a copy of the rights, and that copy is still old", "The rights must change there too, just like a changed page."),
    ] },
    { id: "scale-9", ask: "Each customer has about 3,000 chunks, and a search looks only at the chunks of one customer. A teammate wants to build a special index for each. What do you ask first?", ok: 1, options: [
      o("Which index is the fastest one in public tests?", "This comes later, if you need one at all. Public tests also use other data than yours."),
      o("Is it already fast enough to compare all 3,000?", "In our test, 20,000 chunks took only a few milliseconds. And comparing all of them misses nothing."),
      o("How many links should each chunk get?", "This is a detail of an index. First find out if you need one."),
    ] },
  ],
};
