# The Feature I Thought Would Take a Weekend

## How four measurements demolished a design that sounded obviously right

Nobody plans a camping trip by campground name; they plan by place. The ask: add cities, parks and lakes to our search. I assumed a table and a text search. I was right about the table, wrong about nearly everything else, and every correction came from a number.

## First, the thing that was already true

The existing search was already a hybrid: accent-folded trigram index, five match tiers, deterministic ordering so the CDN never cached a coin flip. The endpoint is deliberately not rate-limited: it fires on every keystroke and the CDN is the abuse control. That killed live geocoding APIs. So: a local table.

## Reversal one: the data source doesn't have the thing you assumed it has

We picked GeoNames (CC BY 4.0) and counted. **It has no bounding boxes.** The only geometry in the free dump is 250 country outlines, and polygon sources carry real costs (OpenStreetMap's share-alike licence, reconciling PAD-US and CPCAD). The design became point-based with a fixed zoom per kind of place.

Second: **Canadian national parks aren't filed as parks.** All 79 US national parks carry the park code, but of 50 Canadian rows named "National Park," **45 are filed as `L.RES`, "reserve."** A park-code-only import would have silently dropped Banff and Jasper.

## Reversal two: my filter was a filter that didn't filter

**"Mud Lake" appears 1,041 times**; "Long Lake," 763; "Twin Lakes," 510. My fix: keep only places with a campground nearby. We measured it, 750,000 candidates against 36,000 campgrounds:

| | unfiltered | within 25 km |
|---|---|---|
| Mud Lake | 1,041 | **992** |
| Long Lake | 763 | 672 |
| Twin Lakes | 510 | 464 |
| rows inside a duplicated name | 57.4% | **57.1%** |

"Within 25 km of a campground" means "inhabited North America." The filter retained 91.8% of US lakes, 89.8% of streams and 98.6% of golf courses.

What worked: **does the place have a Wikipedia article?**

| | worst collision |
|---|---|
| unfiltered | 1,041 |
| proximity filter | 992 |
| **notability** | **34** |

But only 4,429 of 70,872 parks have a Wikipedia link; gating parks would delete 94% of them, including the provincial parks where people camp. So: **lakes must be notable; parks and cities need not be.**

## Reversal three: the countries are coded differently, and the marquee lakes are man-made

We nearly excluded reservoirs. Then we checked by name: **Lake Mead, Lake Powell, Shasta Lake, Lake Havasu, Lake Cumberland, Lake Sakakawea, Lake Oahe, Fort Peck Lake, Flaming Gorge, Lake Berryessa, Table Rock, Lake Texoma, Toledo Bend.** All reservoirs.

| | reservoirs | ponds |
|---|---|---|
| United States | 58,539 | 58 |
| Canada | 121 | 7,415 |

GeoNames sources the US from GNIS and Canada from CGNDB, with different vocabularies. **A symmetric rule cannot work**; the import needs a per-country code table and a comment saying why.

Two more premises died: `L.RES` held **five military rows out of 3,145**, the real contamination being 243 Canadian National Historic Sites; and Wikidata identifiers, on 74% of mountains and near-zero of everything else, are an import artefact, not a signal.

## Reversal four: the constraint that came from outside the code

Returning `{ places, camps }` instead of a bare array looked trivial. But one client is a React Native app **already in the App Store**: no over-the-air updates, no client-version signal so the server can't refuse or count old clients, and a repo that had answered "read it forever, never write it" three times before.

So: a **new, purely additive endpoint**, the old one kept **permanently** as a four-line projection of the same query. Not deprecated, because no one could verify a cleanup date; a projection, not a copy, so ranking never diverges for users you cannot upgrade.

## The small one that would have shipped broken

Mobile refuses to load above a region span of **30 degrees**. Web zoom 6 is roughly 51 degrees; zoom 7 is about 25.6. "Show the whole province" would have given every mobile user an empty map. **The region zoom must be 7 and never 6**, and a test now asserts every mobile span sits under the gate.

## What the process actually was

**State the assumption out loud. Go count. Change your mind in public.** The counting cost an hour and prevented shipping without Banff, without Lake Powell, and with an empty mobile map.

**Write down what you rejected and why, with the number attached.** The spec says proximity measured 57.4% versus 57.1%, so next time the answer is a measurement, not an argument. **Read the constraints before you design inside them.** The codebase had already answered several of our questions; we just hadn't asked it yet.

The feature still isn't built. But when it is, it won't be missing Banff.

---

*Numbers in this piece were measured against the live GeoNames US and Canada dumps and a production-shaped campground database — not estimated. The dataset is GeoNames, CC BY 4.0.*
