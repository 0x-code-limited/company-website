# What we learned trying Jev for natural-language search

![It can't write, so we asked it questions: a yes/no and multiple-choice model parsing a campground search](images/jev/cover.png)

[Milemark](https://milemark.camp)'s **Ask** box turns a sentence like *"dog friendly campground with showers near Banff next weekend"* into map filters. Until now an LLM did that, at an LLM call per search. So we tried **Jev**, a "System One" model from TypeSafe.

## What Jev does differently

Jev doesn't write text. It answers a list of typed questions in one call: yes/no questions with a probability, and multiple-choice questions with a confidence. It can't write strings or do reliable arithmetic, but it's fast, very cheap, and every answer says how sure it is.

## Turning a search box into questions

Each filter becomes a yes/no question; country, rating and coverage are multiple-choice. For place names, our code lists every 1–3-word span and Jev picks the one naming the place. For dates, Jev reads the parts and our code does the calendar maths. The output matches the LLM's structure.

![The sentence split into questions: pet-friendly yes, showers yes, the place span "banff", and next weekend, which code turns into Saturday](images/jev/sentence-to-questions.png)
*Jev picks and says yes or no; our code does the calendar maths.*

If Jev is unsure, flags a request we can't handle, or fails, the search falls through to the existing LLM path. Vercel's AI Gateway serves Jev as `typesafe-ai/jev`: one `fetch` call.

![Flow: the search goes to Jev; if it's sure, straight to map filters; if not, through the existing LLM](images/jev/fallback.png)
*Low confidence, an unhandled request or a failed call all fall through to the path we already trust.*

## The first results

On our 29-sentence test set, Jev alone passed 90% of checks at 409 ms median (497 ms p95), about $0.34 per 1,000 searches.

![Jev alone on 29 sentences: 90% of checks passed, 409 ms median latency, about $0.34 per 1,000 searches](images/jev/first-results.png)
*Mostly right, fast and cheap, before the fallback even enters the picture.*

## The surprise: it was never sure enough

| Confidence floor | Share sent to the LLM |
|---|---|
| 0.6 | 62% |
| 0.7 | 97% |
| 0.8 | 100% |
| 0.9 | 100% |

At our planned floor of 0.8, Jev answered nothing on its own. The cause is our scoring: we took the **lowest confidence across all ~90 questions**, and one near-50/50 answer to an irrelevant question sank the whole parse. Each call also used about 8,000 input tokens.

![Share of searches sent to the LLM: 62% at a 0.6 floor, 97% at 0.7, 100% at 0.8 and 0.9](images/jev/confidence-floor.png)
*At our planned floor of 0.8, every search went to the LLM.*

## What we're changing next

Score only the answers that set something, then re-pick a floor; tune the "anything else?" question; and keep Jev behind an off-by-default switch until production analytics can tell its answers apart.

![Now: the lowest of ~90 answers, where one 50/50 question sinks the parse. Next: the lowest of only the answers that set something](images/jev/score-what-matters.png)
*Only the answers that set a filter, place or date should decide whether Jev is trusted.*

## Takeaways

- **Rephrasing the problem is most of the work.** Design questions around picking and yes/no; let code do the arithmetic.
- **Confidence is the product.** How you combine 90 confidences matters as much as the model.
- **Keep the fallback.** When Jev is unsure, campers get the same answer they get today.

We'll share updated numbers once we've re-scored the results.
