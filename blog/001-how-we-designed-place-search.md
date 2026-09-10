# The Feature I Thought Would Take a Weekend

## How four measurements demolished a design that sounded obviously right

There is a particular kind of feature that feels finished before you start it.

Ours was this: our camping app has a search box. Type a name, get a campground. Perfectly useful, and perfectly limited — because nobody plans a trip by campground name. They plan by *place*. "Somewhere near Banff." "That lake in Muskoka." "Anywhere in Utah."

So the ask was simple. Add places to the search. Cities, parks, lakes. Put them in their own section, cap them at five, campgrounds underneath. I already knew the shape of the answer: a table of locations, a text search over it, done.

I was right about the table. I was wrong about nearly everything else, and every single correction came from the same place — not from an argument, but from a number.

This is the story of that design, told through the four moments it fell over.

---

## First, the thing that was already true

Before designing anything, we read what existed. That turned out to be half the work.

The campground search wasn't a naive `LIKE '%query%'`. It was a hybrid: an accent-folded, lowercased expression index backed by trigrams, with five match tiers — exact, name-prefix, word-prefix, contains, approximate — ordered by how many of your typed words the name actually answered, then by popularity, then by name, then by ID, so that the CDN never cached a coin flip.

It also carried a scar. The escaping happened *after* folding, and *in SQL*, because Unicode normalization can **create** wildcard characters that weren't in the input. Someone had found that. Someone had fixed it. The comment explaining why was longer than the code.

And there was a second, quieter fact: the endpoint was deliberately not rate-limited. It fires on every keystroke; the CDN is the abuse control. It sends no authorization header, and nothing in its response may ever become user-specific, because the moment it does, the cache dies.

That single paragraph killed an option I hadn't even proposed yet. Live geocoding APIs — Nominatim, Mapbox, whatever — were out. Not because they're bad, but because a network hop per keystroke is incompatible with the architecture the search box already had. The constraint wasn't a preference. It was load-bearing.

So: a local table. That part of my instinct survived.

---

## Reversal one: the data source doesn't have the thing you assumed it has

We picked GeoNames. It's the only free dataset that covers cities, parks and lakes in one place, it ships a population column for ranking, and it's CC BY 4.0 — usable commercially with attribution.

Then we downloaded it and started counting, and the first assumption fell over immediately.

**GeoNames has no bounding boxes.** None. Not for cities, not for parks, not for lakes. The only geometry in the entire free dump is 250 simplified country outlines.

This mattered more than it sounds. We'd been debating whether picking a place should fit the map to the place's extent — fly to Banff National Park and frame the whole park — or just drop the camera at a point with a fixed zoom. The elegant answer is obviously fit-to-extent. It's also impossible with this dataset, and the alternative sources that *do* have polygons come with real costs: OpenStreetMap's share-alike licence can infect a derived database; PAD-US and CPCAD are two separate national datasets you'd have to reconcile.

So the design became point-based, with a fixed zoom per kind of place. Not because it's better. Because the data has an opinion and it's the only one on offer.

Second surprise, same afternoon: **Canadian national parks aren't filed as parks.**

GeoNames has a feature code for parks. US national parks are in it — all 79. But of the 50 Canadian rows named "National Park," **45 are filed as `L.RES`, "reserve."** Banff is a reserve. Jasper is a reserve. A park-code-only import would have shipped with a straight face and silently excluded the most famous camping destinations in Canada.

Nothing in the documentation warns you. You find it by counting, or you don't find it at all.

---

## Reversal two: my filter was a filter that didn't filter

Here's the one I was most confident about, and most wrong about.

Duplicate names in GeoNames are not an edge case — they're the dominant characteristic. **"Mud Lake" appears 1,041 times** across the US and Canada. "Long Lake," 763. "Twin Lakes," 510. If someone types "mud," a naive top-five is five indistinguishable Mud Lakes in Minnesota, and the feature is a joke.

My fix was obvious and, I thought, elegant: we're a camping app. Only keep places that have at least one campground near them. Precompute the count on import, gate on it, and get a "12 campgrounds nearby" subtitle for free.

We measured it. Spatial join, 750,000 candidate rows against 36,000 published campgrounds, at 25 kilometres and at 50.

| | unfiltered | within 25 km |
|---|---|---|
| Mud Lake | 1,041 | **992** |
| Long Lake | 763 | 672 |
| Twin Lakes | 510 | 464 |
| rows inside a duplicated name | 57.4% | **57.1%** |

The top-fifteen collision list came back **identical**, minus five percent.

The reason is embarrassing in hindsight. Thirty-six thousand campgrounds spread across a continent means "within 25 km of a campground" is a synonym for "in the inhabited part of North America." The filter retained 91.8% of US lakes. It also retained 89.8% of **streams** and 98.6% of **golf courses**. It wasn't a camping filter. It was a population filter wearing a camping costume.

What actually worked was something I'd have called a hack if I'd thought of it first: **does the place have a Wikipedia article?**

GeoNames ships an alternate-names dataset where one row type is a Wikipedia link. It's not curated for us. It's not about camping. It's just a proxy for *has anyone ever cared about this place*.

| | worst collision |
|---|---|
| unfiltered | 1,041 |
| proximity filter | 992 |
| **notability** | **34** |

A thirty-fold collapse, versus a five-percent one. And it disambiguates for free: among roughly ninety US rows named "Lake Louise," it picks out almost none — while Lake Tahoe, out of six same-name rows, is selected cleanly.

Then the same measurement immediately stopped us from over-applying it. Only 4,429 of 70,872 parks have a Wikipedia link. Gate parks the same way and you delete 94% of them — including most state and provincial parks, which is *exactly where people camp*.

So the rule went per-kind. **Lakes must be notable. Parks and cities need not be.** A camper searching for a lake means a famous one. A camper searching for a park may well mean a small provincial one nobody's written about.

That asymmetry is not something I'd have designed. It's something the data forced, and it's only defensible because we can show the numbers on both halves.

---

## Reversal three: the countries are coded differently, and the marquee lakes are man-made

We nearly excluded reservoirs. They're a separate feature code from lakes, and "reservoir" sounds like infrastructure — dams and drinking water, not camping.

Then we checked the specific places by name.

**Lake Mead. Lake Powell. Shasta Lake. Lake Havasu. Lake Cumberland. Lake Sakakawea. Lake Oahe. Fort Peck Lake. Flaming Gorge. Lake Berryessa. Table Rock. Lake Texoma. Toledo Bend.** Every one of them classified as a reservoir.

Tahoe, Okeechobee and Champlain are lakes. Almost every marquee reservoir-camping destination in the western and southern United States is not. Dropping the code would have deleted them all, quietly, and the bug report would have arrived as "why can't I find Lake Powell" six months later.

And underneath that, a structural fact that shapes the whole import:

| | reservoirs | ponds |
|---|---|---|
| United States | 58,539 | 58 |
| Canada | 121 | 7,415 |

That is not a data error. GeoNames sources the two countries from two different national gazetteers — GNIS in the US, CGNDB in Canada — and they use the vocabulary differently. **A symmetric rule cannot work.** The import needs an explicit per-country code table, and it needs a comment saying why, or the first person who reads it will "simplify" it and delete either every American reservoir or every Canadian pond.

While we were there, two more premises of mine died. I'd assumed the `L.RES` reserve code was a military-land dumping ground — bombing ranges, proving grounds. A strict pattern match found **five such rows out of 3,145**, two of which were false positives. The real contamination was 243 Canadian National Historic Sites and roughly 200 French-language reserves that an English regex will never catch.

And I'd assumed a Wikidata identifier would work as a notability signal alongside the Wikipedia link. It's present on 74% of mountains and near-zero percent of everything else. It's not a signal. It's a bulk import artefact.

Three assumptions, three measurements, three corrections. None of them were arguments. They were counts.

---

## Reversal four: the constraint that came from outside the code

The API change looked trivial. Return `{ places, camps }` instead of a bare array. Two clients, both ours, a compile error each. Fix and ship.

Except one of those clients is a React Native app that is **already in the App Store**.

We went looking for the escape hatch and found it missing, three times over:

- **No over-the-air updates.** The library isn't even a dependency. The API base URL and the request path are inlined into the binary at build time. Every change is an App Store *and* a Play Store release — and the last version landed eight days apart across the two.
- **No client-version signal.** The search call sends no headers at all. The server cannot refuse an old client. Worse, it cannot *count* them — so there is no observable date on which the last old client is gone.
- **No precedent for removal.** We grepped. The repo had already faced this exact question three times — a legacy filter spelling, a legacy URL format, a legacy boolean — and answered "read it forever, never write it" every time. Each with a comment naming the shipped mobile build as the reason.

So the design became: a **new, purely additive endpoint**, plus the old one kept permanently as a four-line projection of the same query.

Note the word. Not *deprecated* — **permanent**. "Deprecated" implies a cleanup date, and there is no mechanism by which anyone could ever verify that date had arrived. Writing "deprecated, remove in Q3" would be scheduling a future outage and calling it hygiene.

And the reason it's a projection rather than a copy is the part I'd have got wrong under time pressure: if the two endpoints have two implementations, every future ranking improvement either gets done twice or silently diverges — and it diverges *for the users you cannot upgrade*. One library, two thin routes.

There was one small bonus. The existing endpoint documents a known cache-poisoning hole: append junk query parameters and you mint unlimited cache misses. We're not fixing that on the shipped route, because changing a live route's cache-key behaviour is precisely the thing that could break clients we can't reach. But the new route ignores unknown parameters from birth. New code doesn't have to inherit old scars.

---

## The small one that would have shipped broken

One last measurement, almost an afterthought, and my favourite.

Picking a place flies the map to it at a zoom appropriate to the kind of place. City close, park wider, province widest. Obvious.

Both clients have a "too zoomed out to load" gate, and they're spelled differently. Web uses a minimum zoom level, default 4 — permissive. Mobile uses a maximum region span: **30 degrees**.

Work out the equivalences and web zoom 6 is roughly a 51-degree span. Over the gate.

So "show the whole province" — the natural, generous choice — would have worked beautifully on the web and landed every mobile user on an empty map with a "zoom in to load" prompt. Zoom 7 is about 25.6 degrees, comfortably under. **The region zoom must be 7 and never 6**, and there is now a test asserting every mobile span sits under the gate, because that is a number someone will round for good aesthetic reasons.

---

## What the process actually was

Reading it back, the design didn't come from being clever. It came from a loop:

**State the assumption out loud. Go count. Change your mind in public.**

Every reversal in this piece follows that shape. Proximity felt like the natural relevance filter — until we counted golf courses. Reservoirs felt like infrastructure — until we listed them by name. The API change felt trivial — until we grepped for an update mechanism and found three separate confirmations that there wasn't one.

The counting was cheap. Downloading the dumps, loading them into a scratch table, running the joins — an hour, maybe. The features those hours prevented shipping broken: no Canadian national parks, no Lake Powell, five identical Mud Lakes on the most obvious query, and an empty map for every mobile user who tapped a province.

Two things I'd carry to the next one.

**Write down what you rejected and why you rejected it, with the number attached.** The spec we ended up with says proximity filtering was measured at 57.4% versus 57.1%. That sentence exists so that in eight months, when someone sensibly suggests filtering places by campground proximity, the answer is a measurement rather than an argument. Rejected options are design output. Most specs throw them away.

**Read the constraints before you design inside them.** The no-rate-limit posture, the escape-after-fold ordering, the three prior "read it forever" decisions — none of that was in anyone's head at the start, and all of it was written down in comments by people who'd been bitten. The codebase had already answered several of our questions. We just hadn't asked it yet.

The feature still isn't built. But when it is, it won't be missing Banff.

---

*Numbers in this piece were measured against the live GeoNames US and Canada dumps and a production-shaped campground database — not estimated. The dataset is GeoNames, CC BY 4.0.*
