# Historical initial interior preview

**Superseded:** see [five-era walkable town interior coverage](TOWN_INTERIORS_COVERAGE.md) for the current implementation. The original preview notes below are historical; the modern resident enters via Walk in first person rather than the old hero menu.

# GameOn walkable interiors preview

This preview adds eight Forest rooms, 30 Medieval district rooms and four possible castle interiors without changing Rowan Cottage. In the default town, recruit a hero, open **Heroes → First-person view**, then face a nearby door and use **Open door** (E or the touch button). Use the same action at the door from the inside to leave.

| Finished Forest building | Interior |
| --- | --- |
| Greenroof Cottage | Fireplace, quilted bed, herbs and seed bench |
| Woodcutters’ Shop | Log and tool benches, a guarded work surface, and stacked planks |
| Owlcrest Schoolhouse | Four desks and benches, books, and a chalkboard |
| Willowrest Clinic | Reception, a bench, herbs and a screened care bed |
| Windwhistle Mill | Turning drive wheel, grain hopper and flour sacks |
| Coppercross Weigh House | Beam balance, tagged shelves and a ledger counter |
| Firefly Lodge | Common table, warm masonry hearth and a small music stage |
| Rangers’ Lodge | Trail-and-river wall map and a seed-sorting station |

| Finished Medieval building | Interior |
| --- | --- |
| Greenroof Cottage | Stone hearth, quilted bed, and upright loom |
| Owlcrest Schoolhouse | Scriptorium with open manuscripts, a lectern, and tall book racks |
| Willowrest Clinic | Infirmary with screened bed, remedy shelves, and mortar |
| Firefly Lodge | Inn with a tavern counter, common tables, and stone fireplace |

A rebuilt site uses the room for its own finished exterior, not the era of the overall town. The Medieval prompt waits for its exterior art to load; it does not open a Medieval room from the temporary Forest fallback. The school and clinic add the existing Medieval door asset at the street-facing bay of their shared exterior shell. Open market stands, gazebos, and gates do not receive a door prompt.

See [Medieval door coverage](MEDIEVAL_INTERIOR_COVERAGE.md) for the full roster and deliberate exclusions. Rooms use the existing renderer, are loaded on first entry, use a four-room recent cache, and are bounded by furniture and walls. Room visits are not saved and create no rewards, facility upgrades, or new citizen tasks. Town time continues unless the player pauses it; leaving returns to the original doorway approach, or the nearest clear spot if it has become obstructed. If an occupied room’s building is replaced the hero returns to the street safely. Automatic defense still uses the original first-person transition.

Not included: new room occupants or synced resident work, other Forest models, Industrial through Space variants, purchasable landmarks, or guest access to these rooms. No doors are enabled for unfinished buildings, open props or unmatched variants. Co-op preview #22 and the broader catalogue plan (#23) remain separate.
