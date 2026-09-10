# We Benchmarked 12 LLMs to Pick One. We Ended Up Picking Three.

**TL;DR**

- 12 models, 20 camper sentences, 40 named checks, 240 gateway calls, $1.15 — scored and priced from measured token usage.
- Price bought nothing: claude-haiku-4.5 and claude-opus-4 both scored 100%, and Opus costs 14× more ($31.70 vs $2.23 per 1k) and is slower.
- Every OpenAI model failed 100%: their structured outputs demand every key in `required`, and our schema is deliberately all-optional.
- The incumbent gemini-2.5-flash-lite scored 90% and failed the feature's own headline sentence, dropping "dog-friendly" and cell coverage.
- Our complexity heuristic caught one of the 2 hard sentences; a rule built on word count, date phrases and rating language replaced it.
- Shipped three tiers — 5 premium/day, 25 mid/day, free uncapped — at $0.014 per user per day.

It was never a cost optimization. It was an allowance.
