# We Benchmarked 12 LLMs to Pick One. We Ended Up Picking Three.

### How a simple question — "which model should we use?" — turned into a carrier-style tiering system, and what the data did to our assumptions along the way

![Twelve models benchmarked, three shipped](images/tiered-llm-routing/cover.png)

---

We had just shipped natural-language search for [Milemark](https://milemark.camp), a map of campgrounds. You type *"find me a dog-friendly campground within 2 hours of Vancouver with decent cell coverage and showers, available this weekend"* and the map applies the filters. Behind it: one gateway call, a zod schema, `temperature: 0`, and a model ID sitting in an environment variable.

That environment variable said `google/gemini-2.5-flash-lite`. Not because we'd tested it. Because it was cheap, it was fast, and it was what the sibling repo used.

So the question came up, as it always does: **is that the right model?**

What followed was a week of benchmarking, one embarrassing performance bug, a heuristic that died on contact with real data, and a final architecture that looks nothing like what either of us proposed at the start. This is that journey.

---

## Part 1: You can't compare models with vibes

The first instinct when comparing models is to run a few queries and eyeball the output. This is worthless. Two models can both look "pretty good" on five sentences while differing enormously on the sixth, and you have no way to argue about which is better because you haven't written down what "better" means.

So the first real decision was: **build a scored benchmark, not a demo.**

We wrote 20 sentences a real camper might type, and for each one, a set of executable checks — 40 in total. Not "does this look right?" but:

```ts
{
  query: "find me a dog-friendly campground within 2 hours of vancouver
          with decent cell coverage and showers, available this weekend.",
  checks: [
    { label: "showers",      ok: (i) => has(i, "facilities", "showers") },
    { label: "pet_friendly", ok: (i) => has(i, "facilities", "pet_friendly") },
    { label: "coverage=data",ok: (i) => i.filters.coverage === "data" },
    { label: "near vancouver ~140km", ok: (i) => nearIs(i, "vancouver", 140) },
    { label: "openOn = next saturday", ok: (i, c) => i.filters.openOn === c.nextSaturday },
  ],
}
```

This matters more than it sounds. A score built from named checks means a disagreement about a model's ranking becomes a disagreement about a *specific assertion* — which is a conversation you can actually have. "Gemini scored 90%" is meaningless. "Gemini failed the `pet_friendly` check on sentence 1" is a bug report.

The other thing we did: **priced it from measured usage.** Every call captured its token counts, and every model's price came from the gateway's own published catalogue rather than a hand-maintained table that would rot in a month. The output column that actually drives the decision isn't the score — it's **dollars per thousand queries.**

Then we picked 12 models across four price tiers — free, cheap, medium, expensive — and let it run.

---

## Part 2: The run that took 34 minutes

It should have taken two.

The benchmark pooled work across *sentences*, and inside each sentence it looped through the 12 models sequentially. That meant every sentence took as long as the sum of all 12 models — and one of the free models averaged 53 seconds per call. One slow model serialized the entire matrix.

The fix was three lines: pool over **(sentence × model) pairs** instead.

```ts
const pairs = queries.flatMap((item) => models.map((model) => ({ item, model })));
const outcomes = await mapPool(pairs, concurrency, async ({ item, model }) => …);
```

I mention this not because it's clever — it isn't — but because it's the most common shape of performance bug in benchmark harnesses, and because the honest version of an engineering story includes the part where you killed your own 34-minute run.

There was a second, funnier failure. Picking "free tier" models from the gateway catalogue by filtering on `price === 0` produced a list that included an **image model** and two **video models**. The gateway politely refused all three: *"Use the video generation API instead."* A cheap one-sentence probe of the candidates would have caught it in 20 seconds. We ran the full matrix first.

---

## Part 3: What the data actually said

240 real gateway calls. $1.15 spent. Here's the leaderboard:

| model | tier | score | median | $/1k queries |
|---|---|---|---|---|
| claude-haiku-4.5 | cheap | **100%** | 1.6s | **$2.23** |
| grok-4.3 | medium | **100%** | 3.9s | $2.87 |
| claude-opus-4 | expensive | **100%** | 2.8s | $31.70 |
| claude-sonnet-4.5 | medium | 98% | 2.2s | $6.24 |
| qwen3.7-flash | cheap | 93% | 10.1s | $0.18 |
| gemini-2.5-flash-lite ← *incumbent* | cheap | 90% | **0.9s** | **$0.12** |
| gemini-2.5-pro | medium | 90% | 6.1s | $7.34 |
| ling-3.0-flash-fin | free | 70% | 2.7s | free |
| fugu-ultra | expensive | 25% | 32.8s | $27.96 |
| laguna-s-2.1-free | free | 12% | 3.1s | free |
| sonar-pro | free | 0% | — | free |
| gpt-4-turbo | expensive | 0% | — | — |

Four findings, in ascending order of how much they changed our plans.

**Price bought nothing.** Haiku and Opus 4 both scored 100%. Opus costs **14×** more and is *slower*. This is a structured-extraction task, not a reasoning task — the ceiling is low, and cheap models reach it. The expensive tier's distinguishing feature in our results was that two of its three members couldn't do the job at all.

![Haiku, Grok and Opus all scored 100%; Opus costs $31.70 per thousand queries against Haiku's $2.23](images/tiered-llm-routing/price-bought-nothing.png)
*Same score, 14× the bill. The column that decides things is dollars per thousand queries, and the expensive tier lost it.*

**The free tier doesn't exist.** Of the three genuinely free *text* models: one couldn't hold a structured-output schema at all (0/20), one failed 17 of 20 calls on gateway errors, and the best managed 70%.

**No OpenAI model can serve this endpoint.** All of them — `gpt-4-turbo`, `gpt-5`, `gpt-5-mini` — failed 100% with the same error:

> `Invalid schema for response_format: 'required' is required to be supplied and to be an array including every key in properties. Missing 'facilities'.`

OpenAI's structured outputs require every key to be listed in `required`. Our schema is *deliberately* all-optional — that was the fix for an earlier bug where Gemini would live-lock trying to satisfy required fields it had no value for. **Two vendors' structured-output implementations are mutually exclusive**, and we'd built on one of them without knowing it. Our model ID was documented as swappable; for an entire vendor, it was a guaranteed 100% failure rate.

**And the incumbent failed the feature's own headline example.** On the flagship sentence, `gemini-2.5-flash-lite` returned `showers` but not `pet_friendly` — it routed *"dog-friendly"* to the **"Ignored:"** list instead of mapping it to the taxonomy. It also missed `coverage: data` entirely. And on another sentence it applied a 4-star minimum rating while *simultaneously* telling the user it had ignored the phrase "well-reviewed campgrounds."

That last one is worth dwelling on. The user is told a constraint was dropped **that was in fact honoured.** The honesty channel — the feature that exists to stop the product over-claiming — was itself lying.

The recommendation wrote itself: **switch to `claude-haiku-4.5`**. 100%, 1.6 seconds, $2.23 per thousand. One environment variable.

That's where this should have ended.

---

## Part 4: "What if we did what mobile carriers do?"

Instead, the counter-proposal was a ladder. Three models: your first N searches go to the best one, the next M to a middle one, the rest to a free one. When you run out, you're told you've used your daily limit.

The framing was explicit and it was the right frame: **this is what carriers do with "unlimited" data.** 5G until your quota, then throttled — but never *cut off*.

I pushed back hard on the first version, and the pushback was mostly wrong. Here's what I got right and what I got wrong.

**Right: the cost argument doesn't hold.** Almost every user's session is 1–3 searches. The long tail of 38-search power users is rare. So the *first* tier absorbs nearly all real traffic, and you pay premium prices for ~all of it. At the global ceiling of 2000 parses/day, the ladder costs exactly what "premium for everyone" costs. The ladder saves money only on the users who like the feature most.

**Wrong: I concluded the ladder was therefore pointless.** It isn't a cost mechanism. It's an *allowance* mechanism. It buys an unbounded daily allowance at a bounded bill — 38 searches instead of 10, for under two cents a day. That's a product decision, not a finance one, and once it was named correctly the design got much clearer.

Then came the idea that reorganized everything:

> *"For easy queries use layer 3 or 2, and for complicated ones use the top layer."*

Not sequential position — **complexity routing.** Your 30th search, if it's hard, still gets the good model. Your first search, if it's trivial, doesn't waste one.

This is strictly better than a positional ladder, and it makes the counters mean something different. They stop being positions in a sequence and become **per-tier budgets**, spent whenever a query of that difficulty arrives.

![Positional ladder versus complexity routing: the same three models, assigned by search position on the left and by query difficulty on the right](images/tiered-llm-routing/position-vs-difficulty.png)
*Same three models, same daily bill. Only the question the router asks changed.*

---

## Part 5: The heuristic that didn't survive the data

Complexity routing needs something to judge complexity. Three options:

1. A **pure heuristic** — count signals in the sentence. Free, deterministic, testable.
2. A **classifier model call** — an extra gateway call to decide where to send the real one. Self-defeating.
3. **Escalate on a weak-looking answer** — always start cheap, retry expensive if the result looks unconfident. Self-validating, but doubles cost on hard queries.

We wanted (1). I proposed a rule that sounded reasonable: *route on constraint-dimension count and the presence of a relative date.* Three or more dimensions, or a date phrase, means send it to the top model.

Then we went back to the benchmark data and actually tested the rule.

**It missed half the hard cases.**

Of 20 sentences: 12 were EASY (all three candidate models perfect), 6 MEDIUM, and 2 HARD (only Haiku correct). My rule caught one of the two hard sentences. It missed this one entirely:

> *"well-reviewed campgrounds, at least 4 stars, that I can book online"*

Two dimensions. No date. Sixty-seven characters. By my rule, an easy query. In reality, the sentence **both** cheap models fail on, in exactly the same way.

Its difficulty isn't *arity*. It's a **hedged scalar** — "well-reviewed" and "at least 4 stars" are the same dimension expressed twice, and both cheap models resolved that by applying one and confessing the other — plus a colloquial boolean ("that I can book online") that neither mapped to a field.

No countable surface feature separates that from *"camping within 50 km of Banff"*, which every model gets right.

![Twenty sentences: twelve easy, six medium, two hard. The dimension-count rule caught one hard sentence and missed the other](images/tiered-llm-routing/heuristic-missed-half.png)
*The rule survived a design review and died against 20 rows. The sentence it missed has two dimensions, no date, and both cheap models fail it identically.*

Meanwhile, a **raw length threshold** separated hard from easy with a perfect confusion matrix. It was also a two-point fit with no causal story, and a 72-character prompt-injection attempt was long *and* handled fine by the free model. Fitting to n=2 is not a router, it's a coincidence you're about to deploy.

**This is the part of the story I'd most want another team to steal.** The heuristic felt obviously right. It survived a design discussion. It died in ninety seconds against 20 rows of real data. If we'd shipped it, the failure would have been *invisible* — a mis-routed sentence doesn't error, it returns a confident, plausible, wrong answer.

---

## Part 6: The signal that was actually there

Digging into *how* the free model failed changed the design.

Its 8 failures split **3 hard / 5 silent**:

- **Hard** — gateway timeouts, no object returned. Visible, and escalation fixes them.
- **Silent** — a well-formed, schema-valid object that was simply *wrong*.

And four of the five silent failures clustered on one thing: **dates.**

- *"open next Saturday"* → returned `2026-09-13`. That's a **Sunday**.
- *"the middle of next July"* → returned a date in *this* July, two months in the **past**. Our coercion layer caught the past date and told the user their date was unusable. It wasn't. The model had mis-resolved "next."
- The flagship sentence → **omitted the date field entirely**, with an empty "ignored" list. *"Available this weekend"* vanished, and the product reported nothing was dropped.

That's not a curve fit. That's a **named capability gap**: this model cannot do date arithmetic. And a date-phrase regex is trivially cheap and reliable.

![The free model's eight failures: three loud timeouts, five silent wrong answers, four of them on dates](images/tiered-llm-routing/silent-failures.png)
*Loud failures escalate away. Silent ones never show up in an error rate, and four of five were the same missing capability.*

So the router became two mechanism-backed bands rather than one tuned threshold:

```
tier 1  iff  >= 11 words  ||  rating/booking language
tier 3  iff  no date phrase && no rating/booking language && <= 9 words
tier 2  otherwise
```

The rating/booking band exists because that's the **only** dimension where both cheap models fail identically. The date band exists because the free model provably can't do dates. Each band has a reason you can state in a sentence, which is the difference between a rule and a fit.

One more thing the data killed: the idea that escalation is a quality net. On the genuinely hard sentence, the middle model fails **exactly the same way** the cheap one does. Escalating from tier 3 to tier 2 buys you *availability*, never *correctness*.

---

## What we shipped

**Three tiers.** Haiku (100%, budget 5/day), Gemini Flash Lite (90%, budget 25/day), and a free model — **uncapped**.

Uncapping the free tier was the moment the carrier analogy paid off. A carrier doesn't stop your data at 25GB; it slows it. Our free tier costs nothing, so capping it was pure friction. Which means the "you've used your daily limit" message — the thing originally asked for — **became unreachable.** No user is ever told they're done. That's the whole point.

![Three tiers: Haiku at 5 a day, Gemini Flash Lite at 25 a day, and an uncapped free model. Claims walk down, failures escalate up](images/tiered-llm-routing/three-tiers.png)
*The claim walks down to the first tier with budget. A failed parse escalates one tier up, capped at two calls. The floor has no cap, so nobody hits a wall.*

**Routing is a pure function.** `routeTier(query): 1 | 2 | 3`. No gateway call, no latency, unit-tested against all 20 corpus sentences in CI. It's the component most likely to rot silently, so it's the one with the cheapest test.

**Budgets are three atomic counters, one claimed per request.** The existing quota module already did a check-and-increment in a single SQL statement specifically to survive concurrent bursts. Splitting one bucket into three is a change of *key*, not of *concurrency* — the guarantee survives untouched. Routing picks a *desired* tier; the claim walks **down** to the first tier with budget.

**Failures escalate up, capped at two calls.** A failed parse refunds its claim and retries one tier better. Hard cap: two gateway calls per request. No same-tier retry — the SDK already burned three attempts, and a fourth against a model that just timed out three times is latency with no upside.

**The cache is keyed on tier, and upgrades.** One row per (query, date) with a tier column. A cached answer is served **only if its tier is at least as good as the tier this request earned** — otherwise it's a miss, we spend the call, and the row upgrades for everyone after. The first person to ask a hard question pays for it once; everyone after gets the good answer free.

**The meter reports the premium budget only.** Not "10 of 10 used" but *"30 fast searches left today, then it keeps working."* When the floor is unlimited, that's the only honest reading of "limit."

Worst realistic case: **$0.014 per user per day.**

---

## The risk we wrote down instead of solving

The free model's silent wrongness is real, and the router is the only thing holding it away from the dimensions it fails at. If a sentence mis-routes, the camper gets a confident answer that quietly ignored part of what they asked for. Nothing logs it. No error fires.

We shipped it anyway — with the risk written into the ticket in plain language, not buried in a comment. A paid tier (top model for every query) is planned, and until then the free floor's failure mode is bounded by a rule we can point at, test, and revise.

That felt more honest than pretending the router is perfect, and more useful than blocking on making it perfect.

---

## Five things worth stealing

**1. Score models with named checks, not vibes.** A number nobody can argue with is a number nobody can improve. Make disagreement about ranking into disagreement about a specific assertion.

**2. Measure cost, don't estimate it.** Capture real token usage, multiply by prices you fetch rather than maintain. "Dollars per thousand queries" is the column that decides things; nothing else is.

**3. Test your heuristic against your data before you ship it.** Ours felt obviously correct, survived a design review, and died in ninety seconds against 20 real rows. The failure would have been invisible in production.

**4. Distinguish loud failures from silent ones.** A timeout is cheap: you see it, you retry, the user loses nothing. A well-formed wrong answer is expensive and it is *never* in your error rate. Our free model's headline score was 70%; its comprehension was 82% and its flakiness was the rest. Those two numbers demand completely different fixes.

**5. Name what the mechanism is actually for.** We spent an hour arguing about a cost optimization that wasn't one. Once it was correctly named — an *allowance* mechanism, buying unbounded usage at a bounded bill — every subsequent decision got easier, and several of them reversed.

---

*The benchmark harness is a ~700-line TypeScript file that runs the real production parse path through an injected model, grades it, prices it, and emits an HTML report. It is deliberately not wired into CI — a test suite that can bill a payment provider is a test suite that will.*
