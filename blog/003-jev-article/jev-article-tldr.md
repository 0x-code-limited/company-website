# What we learned trying Jev for natural-language search

![It can't write, so we asked it questions: a yes/no and multiple-choice model parsing a campground search](images/jev/cover.png)

**TL;DR**

- Milemark's Ask box turns a camper's sentence into map filters; we tried replacing the LLM with Jev, a model that only answers yes/no and multiple-choice questions.
- We rephrased parsing as ~90 questions: Jev picks filters, place spans and date parts, and our code does the arithmetic.
- Jev alone passed 90% of checks on 29 test sentences, at 409 ms median and about $0.34 per 1,000 searches.
- But at our planned 0.8 confidence floor, 100% of searches fell back to the LLM, because we scored the lowest confidence across all ~90 questions.
- Next: score only the answers that set something, and keep Jev behind an off-by-default switch with the LLM as fallback.

How you combine confidences matters as much as the model.
