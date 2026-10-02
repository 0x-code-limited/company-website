# What we learned trying Jev for natural-language search

![It can't write, so we asked it questions: a yes/no and multiple-choice model parsing a campground search](images/jev/cover.png)

[Milemark](https://milemark.camp) is a map of campgrounds. Its **Ask** box lets campers type a request like *"dog friendly campground with showers near Banff next weekend"*. We turn that sentence into map filters.

Until now, a large language model did that work. We send it the sentence, and it returns a structured object: facilities, a place, a date, and so on. That works, but every search costs an LLM call. LLMs are also unreliable at date arithmetic, and we had built extra routing to send date-heavy questions to stronger models.

So we tried **Jev**, a "System One" model from TypeSafe. This post covers how we used it and what we found.

## What Jev does differently

Jev doesn't write text. You give it some content and a list of typed questions, and it answers all of them in one call:

- **Yes/no questions**, each answered with a probability.
- **Multiple-choice questions**, answered with the chosen option and a confidence.

It can't produce strings or free numbers. Its documentation says it's unreliable at arithmetic and at comparing dates. In return it's fast and very cheap, and every answer comes with a number that says how sure it is.

## Turning a search box into questions

The main work was rephrasing "parse this sentence" as questions Jev can answer:

- **Filters:** one yes/no question per filter, such as *"Does the camper need a campground with showers?"* Our filter list generates these, so a new filter gets a question automatically.
- **Country, rating and coverage:** one multiple-choice question each.
- **Place names:** Jev can't write a place name. Our code lists every 1–3-word span of the sentence ("banff", "near banff", …), and Jev picks the span that names the place. The answer is always the camper's own words.
- **Travel limits ("within 2 hours"):** a regex finds number-and-unit phrases. Jev picks the one that is the limit, and our code converts minutes to hours or miles to kilometres.
- **Dates:** Jev reads the parts (this or next, weekday, month, day), and our code does the calendar maths. It resolves "next weekend", rolls a past date into next year, and rejects February 30.

The result is the same structure the LLM produces. The rest of the pipeline, including validation, caching and place lookup, didn't change.

![The sentence split into questions: pet-friendly yes, showers yes, the place span "banff", and next weekend, which code turns into Saturday](images/jev/sentence-to-questions.png)
*Jev picks and says yes or no; our code does the calendar maths.*

## Keeping the LLM as a safety net

Jev only answers when it's sure. If its confidence is too low, if it notices a request we can't handle, or if the call fails, the search falls through to the existing LLM path. A camper never sees a Jev error. At worst the search is a little slower.

![Flow: the search goes to Jev; if it's sure, straight to map filters; if not, through the existing LLM](images/jev/fallback.png)
*Low confidence, an unhandled request or a failed call all fall through to the path we already trust.*

The setup was simpler than we expected. Vercel's AI Gateway serves Jev as `typesafe-ai/jev`, so we used the gateway key we already had. We didn't need a new account, a new key or a new SDK, just one `fetch` call.

## The first results

We ran Jev alone over our test set of 29 sentences. The set covers easy filters, places, travel times, dates, nonsense and one prompt-injection attempt.

| | Jev |
|---|---|
| Test checks passed | 90% |
| Median latency | 409 ms |
| 95th-percentile latency | 497 ms |
| Cost per 1,000 searches | about $0.34 |
| Whole test run | about $0.01 |

Jev got most sentences right. For *"dog friendly campground with showers near Banff next weekend"* it returned showers, pet-friendly, Banff, and the correct Saturday.

![Jev alone on 29 sentences: 90% of checks passed, 409 ms median latency, about $0.34 per 1,000 searches](images/jev/first-results.png)
*Mostly right, fast and cheap, before the fallback even enters the picture.*

## The surprise: it was never sure enough

Even when Jev was right, it almost never cleared our confidence bar:

| Confidence floor | Share sent to the LLM |
|---|---|
| 0.6 | 62% |
| 0.7 | 97% |
| 0.8 | 100% |
| 0.9 | 100% |

At our planned floor of 0.8, Jev would have answered nothing on its own. The cause is how we scored confidence, more than how good Jev is. We took the **lowest confidence across all ~90 questions**, including the many that don't apply to a given sentence. With that many questions, one of them will usually land near 50/50, and that one answer sets the score for the whole parse.

![Share of searches sent to the LLM: 62% at a 0.6 floor, 97% at 0.7, 100% at 0.8 and 0.9](images/jev/confidence-floor.png)
*At our planned floor of 0.8, every search went to the LLM.*

Two smaller findings:

- The *"anything else we didn't cover?"* question fired on 3 of 29 sentences, including one we handle completely.
- Each call used about 8,000 input tokens, because 90 questions with descriptions add up. It's still cheap at this price, but the cost comes from the size of the question list, not from the camper's sentence.

## What we're changing next

1. **Score only what matters.** Take the lowest confidence among the answers that actually set something (the filters that came back "yes", the place, the date), as we originally planned. Then re-run the test set to pick a floor.
2. **Tune the "anything else?" question** so it stops firing on sentences we already cover.
3. **Measure in production before relying on it.** Jev stays behind a switch that is off by default. Our analytics can't yet tell a Jev answer from an LLM answer, so we'll add that before turning it on.

![Now: the lowest of ~90 answers, where one 50/50 question sinks the parse. Next: the lowest of only the answers that set something](images/jev/score-what-matters.png)
*Only the answers that set a filter, place or date should decide whether Jev is trusted.*

## Takeaways

- **Rephrasing the problem is most of the work.** Jev can't write, so you design questions around what it can do: pick, rank and say yes or no. Letting code do the arithmetic and copy the camper's own words worked well.
- **Confidence is the product.** The speed and price are appealing, but the value comes from the confidence score. How you combine 90 confidences into one decision matters as much as the model.
- **Keep the fallback.** Because the LLM path stays in place, trying Jev is low-risk: when it's unsure, campers get the same answer they get today.

We'll share updated numbers once we've re-scored the results.
