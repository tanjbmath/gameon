# GameOn: the medieval castle district

**Visual study, not the shipped game.** This replaces the *design direction* of the small square-ring prototype in draft PR #15. It is a real GameOn town render with an isolated architecture layer. The fixture is a regenerated simulation of a fresh guest session at the Medieval milestone, not an account or live player save. Original in-game buildings stay at the same coordinates.

## What real castles suggest

- **Warkworth, Northumberland:** The river bend and mound shape the site. Below the tall residential great tower, the curtain wall encloses a working court with a hall, service buildings and a gatehouse. The great tower has different windows and room sizes rather than reading as a plain defensive column. [English Heritage: Warkworth description](https://www.english-heritage.org.uk/visit/places/warkworth-castle-and-hermitage/history/description/)
- **Conwy, Wales:** The rocky promontory determines its uneven outline. Tall towers and a great hall give the walls a recognizable silhouette, and the royal apartments reinforce that a castle is a residence as well as a wall. [Cadw: Conwy interpretation plan](https://cadw.gov.wales/sites/default/files/2019-04/InterpplanCastlesEdwardI_EN.pdf#page=65) · [Cadw: Castell Conwy](https://cadw.gov.wales/visit/places-to-visit/castell-conwy)
- **Dover, Kent:** The great tower is a landmark within a defended courtyard, not just a corner tower. GameOn should borrow the scale contrast and an inner destination, not copy its double curtain walls. [English Heritage: Dover history](https://www.english-heritage.org.uk/visit/places/dover-castle/history-and-stories/history-dover/)

## The look

Use irregular masonry that steps out around existing building groups and pulls in along the farm edge. One tall, slate-roofed great hall (a fortified mansion) dominates from the back, with a stair turret, dressed stone and larger windows. The gatehouse is on the east–west trade road at the west bridge approach; four smaller arches leave other existing paths passable. Seventeen ordinary buildings across Timberworks, Hearthside and Lantern Green are inside this layout. Fields remain outside with their approaches intact.

Run `npm ci`, then `npm run dev`. Open `/preview/castle-district/`; compare `?mode=before`, `?mode=gate`, and `?mode=keep`. For this fixture, `node preview/castle-district/review.mjs` checks all existing door and crop approaches, the gate crossings, and footprint overlaps. This is not a test of all saved maps.

## Production plan after visual approval

Generate a handful of irregular candidates around existing building clusters and clear land. Constrain the bridge-side main entrance to the continuous main road; test all other crossings, doorways, and field routes before committing one layout. Allow the wall line to cross district boundaries. Pick among valid plans with a stable town seed and serialize chosen anchors, gates and the required hall plot. Never reroll a built wall when loading or moving into a new era. Use an intentionally shaped fallback on tight or pre-existing maps, not random unvalidated points or forced demolition.

During the Medieval midpoint, lay foundations, masonry courses and towers with townsfolk and scaffolds; the great hall rises in visible stages. It remains cosmetic for progression and free of new paid boosts. Save actual work and individual section IDs. Later construction tries wall-free plots first and only removes the affected wall segments if the project needs that space. Existing builds, street access, saves and districts retain their ownership. This preview does not implement the new construction/migration behavior and is not a release.
