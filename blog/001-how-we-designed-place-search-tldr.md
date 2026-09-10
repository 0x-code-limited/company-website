# The Feature I Thought Would Take a Weekend

**TL;DR**

- Adding place search to a camping app looked like a weekend job; four measurements overturned the obvious design.
- GeoNames has no bounding boxes, and 45 of 50 Canadian "National Park" rows are filed as reserves, so a park-code import would have dropped Banff.
- Campground-proximity filtering barely helped: "Mud Lake" fell from 1,041 to 992 duplicates. A Wikipedia-link filter cut it to 34.
- Lake Mead and Lake Powell are coded as reservoirs; the US has 58,539 reservoirs and 58 ponds, Canada 121 and 7,415, so rules must be per-country.
- A shipped React Native app with no OTA updates forced a new additive endpoint alongside the old.
- Mobile caps region span at 30 degrees, so province zoom must be 7.

State the assumption, go count, change your mind in public.
