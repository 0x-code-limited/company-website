# We Benchmarked 12 LLMs to Pick One. We Ended Up Picking Three.

### How a simple question — "which model should we use?" — turned into a carrier-style tiering system, and what the data did to our assumptions along the way

---

Natural-language search for [Milemark](https://milemark.camp) is one gateway call, a zod schema, `temperature: 0`, and a model ID in an env var. That var said `google/gemini-2.5-flash-lite` — not because we'd tested it, but because the sibling repo used it.

## You can't compare models with vibes

Two models can look equally good on five sentences and differ enormously on the sixth. So we built a scored benchmark of 20 camper sentences, 40 executable checks like `ok: (i) => has(i, "facilities", "pet_friendly")`. Named checks turn a disagreement about ranking into one about a *specific assertion*. We priced it from measured token counts; the deciding column is **dollars per thousand queries**.

## The run that took 34 minutes

It should have taken two. The harness looped 12 models sequentially inside each sentence, so one model averaging 53 seconds per call serialized everything. The fix: pool over **(sentence × model) pairs**.

## What the data actually said

240 gateway calls, $1.15. Ten of the twelve:

| model | tier | score | median | $/1k queries |
|---|---|---|---|---|
| claude-haiku-4.5 | cheap | **100%** | 1.6s | **$2.23** |
| grok-4.3 | medium | **100%** | 3.9s | $2.87 |
| claude-opus-4 | expensive | **100%** | 2.8s | $31.70 |
| claude-sonnet-4.5 | medium | 98% | 2.2s | $6.24 |
| gemini-2.5-flash-lite ← *incumbent* | cheap | 90% | **0.9s** | **$0.12** |
| ling-3.0-flash-fin | free | 70% | 2.7s | free |
| fugu-ultra | expensive | 25% | 32.8s | $27.96 |
| laguna-s-2.1-free | free | 12% | 3.1s | free |
| sonar-pro | free | 0% | — | free |
| gpt-4-turbo | expensive | 0% | — | — |

**Price bought nothing** — Haiku and Opus 4 both scored 100%; Opus costs 14× more, and is slower. **The free tier doesn't exist**: of three free text models, one held no schema at all, and the best managed 70%. **No OpenAI model can serve this endpoint** — all failed 100%, because OpenAI requires every key in `required` while our schema is *deliberately* all-optional; two vendors' structured-output implementations are mutually exclusive. **And the incumbent failed the feature's headline example**, routing *"dog-friendly"* to the "Ignored:" list, and elsewhere applied a 4-star minimum while claiming to have ignored "well-reviewed campgrounds" — the honesty channel itself lying.

Recommendation: **switch to `claude-haiku-4.5`**. That's where this should have ended.

## "What if we did what mobile carriers do?"

The counter-proposal was a ladder: best model, then middle, then free — 5G until your quota, then throttled, never cut off. My pushback was right that it saves nothing (sessions are 1–3 searches, so the top tier absorbs nearly all traffic) and wrong that this made it pointless. It's an *allowance*: 38 searches instead of 10, for two cents a day. Then the reframe: *"for easy queries use layer 3 or 2, and for complicated ones use the top layer."* **Complexity routing** turns the counters into **per-tier budgets**.

## The heuristic that didn't survive the data

We wanted a pure heuristic: three or more constraint dimensions, or a relative date. **It missed half the hard cases.** Of 20 sentences, 2 were HARD (only Haiku correct); the rule caught one, missing *"well-reviewed campgrounds, at least 4 stars, that I can book online"* — two dimensions, no date, 67 characters. Its difficulty isn't arity but a **hedged scalar**: one dimension stated twice, which both cheap models applied and then confessed to ignoring. A raw length threshold fit perfectly, on n=2. The rule died in ninety seconds against 20 rows, and in production its failure would have been *invisible*.


## The signal that was actually there

The free model's 8 failures split **3 hard / 5 silent** — timeouts you can see, versus schema-valid objects that were wrong. Four of the five silent ones were **dates**: *"open next Saturday"* → a Sunday; *"the middle of next July"* → two months in the past. A named capability gap, not a curve fit:

```
tier 1  iff  >= 11 words  ||  rating/booking language
tier 3  iff  no date phrase && no rating/booking language && <= 9 words
tier 2  otherwise
```

Each band has a reason you can state in a sentence — the difference between a rule and a fit. And escalation is no quality net: the middle model fails the hard sentence exactly like the cheap one, buying *availability*, never *correctness*.

## What we shipped

Three tiers — Haiku (5/day), Gemini Flash Lite (25/day), and a free model, **uncapped**, because a carrier slows you rather than stopping you. The "you've used your daily limit" message originally asked for became unreachable; that's the whole point. Routing is a pure function, `routeTier(query): 1 | 2 | 3`, unit-tested against the corpus. Budgets are three atomic counters, one claimed per request; failures escalate up, capped at two calls; the cache is keyed on tier and upgrades. Worst case: **$0.014 per user per day.**

The free model's silent wrongness is real, and the router is the only thing holding it away from the dimensions it fails at. We shipped with that risk written into the ticket rather than blocking on perfection.

## Worth stealing

1. **Score with named checks, not vibes.** A number nobody can argue with is a number nobody can improve.
2. **Measure cost, don't estimate it.** "Dollars per thousand queries" decides; nothing else does.
3. **Test your heuristic against your data before shipping it.**
4. **Separate loud failures from silent ones.** The free model's 70% was 82% comprehension, the rest flakiness.
5. **Name what the mechanism is for.** Renaming "cost optimization" to *allowance* reversed decisions.

---

*The benchmark harness is a ~700-line TypeScript file that runs the real production parse path through an injected model, grades it, prices it, and emits an HTML report. It is deliberately not wired into CI — a test suite that can bill a payment provider is a test suite that will.*
