# GameOn design references

These are research notes for the standalone GameOn project. They are not approved imports or required dependencies. Follow [the Play Store roadmap](PLAYSTORE_ROADMAP.md), preserve the original Lumvee2 repository, and keep the established KayKit-scale art direction. No candidate below has been integrated or performance-tested in GameOn.

## Townfolk across all five eras

**Best fit: keep the current citizen rig and build a modular wardrobe.** Use a few compatible body silhouettes, then swap hair, headwear, clothing, colors, and work props. Store a stable appearance recipe per citizen so the same person is recognizable on reload and through era changes. Dress citizens for their occupation, not just their era. Use shape and props rather than tiny detail or color alone to signal a role at town zoom.

| Reference | What to use it for | Caveat |
| --- | --- | --- |
| [KayKit Adventurers](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) and [KayKit Character Animations](https://kaylousberg.itch.io/kaykit-character-animations) | Compare against the current citizen rig and silhouette. Reuse compatible in-place locomotion and gestures; build non-combat clothes and work props. | CC0 per the cited pack pages. Adventurers are not an all-era civilian wardrobe. Compare the actual rest pose and joint layout before reusing clips. |
| [Human Studio / character_editor](https://github.com/gosnik/character_editor) | Best GitHub **generator to prototype**. Its cartoon mode, mix-and-match wardrobe, seeded recipes, and rigged GLB export make it a candidate for generating editable citizen variants offline. Try one neutral body and a few role silhouettes, then compare next to the existing KayKit citizens. | Not a ready-made KayKit replacement or a complete five-era wardrobe. Use it as an authoring tool only. Review its [third-party notices](https://github.com/gosnik/character_editor#references-assets-and-licenses) for the exact skins, garments, and motion selected. Code licensing does not clear bundled motion data. |
| [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html), [Fantasy Outfits](https://quaternius.itch.io/modular-character-outfits-fantasy), and [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) | CC0 modular alternative: rigged bodies and hair, compatible medieval clothing, and reusable humanoid clips. Useful for testing outfit fit or finding a missing movement. | Check the actual free-tier files and rig. Do not mix visual styles by default; industrial, modern and space wardrobes still need original pieces or vetted compatible assets. |
| [MPFB2](https://github.com/makehumancommunity/mpfb2) | Established Blender-based human generator if deeper control over body proportions is needed. Bake any selected result to a game asset rather than running the generator in the game. | The base is less toy-like; stylizing and slimming it can cost more than adapting the current citizen. Check provenance for every asset separately. |

**First visual test:** show one recognizable citizen in five outfits, with two body variants standing alongside. At normal town zoom, test an idle, a walk, and a role-specific work loop in each era.

| Era | Example roles and readable silhouettes |
| --- | --- |
| Forest | Forager with a broad woven basket; grower with rolled sleeves and a seed pouch. |
| Medieval | Market keeper in an apron with a produce crate; mason with a cap, belt and trowel. |
| Industrial | Machinist with goggles and overalls; freight worker with a flat cap and handcart. |
| Modern | Gardener with a sun hat and watering can; technician in a utility vest carrying a tablet. |
| Space | Habitat gardener with a nursery tray; engineer in a utility suit with a tool pouch. |

Reuse one rig where practical. Bake approved variants to GLB with a shared material/texture palette and a small shared clip set. Avoid a separate texture atlas, full face rig, or procedural animator per background citizen. Play complete animation only where visible and worth seeing; compare the same busy town on a physical Android phone before and after. Measure frame times, stalls and memory; file size alone is not a crowd-performance test.

## Monsters across all five eras

Aim for two distinct creatures per era in the first roster: one common encounter and one rarer visitor. Give each a different silhouette, movement and interaction rather than repainting one enemy ten times. These are concept candidates, not approval to build combat or replace the town's core progression.

| Era | Common encounter | Rare visitor |
| --- | --- | --- |
| Forest | **Moss Hopper**: a springy, moss-backed forager that noses around berry baskets. Offer a spare berry and steer it out of the crop patch. | **Rootback**: a broad, slow root creature that curls up on a trail. Reopen a passage by clearing brush near its den. |
| Medieval | **Lantern Imp**: a flitting light-stealer that dims market lamps in sequence. Relight a trail of lanterns to guide it home. | **Bell Gargoyle**: a squat stone climber that wakes when the tower bells ring. It moves from perch to perch and settles at a quiet roost. |
| Industrial | **Boiler Grub**: a squat crawler that follows steam vents and stalls a workbench. Reroute the warm exhaust to coax it out. | **Scrap Golem**: a rolling pile of metal that gathers loose machine parts. Sort scrap into the right bins and it drops a recovered part. |
| Modern | **Sign Mimic**: a paper-thin creature that flips shop signs after dusk. Spot the signs that changed and correct them. | **Cable Critter**: a long, quick squirrel-like creature that scampers along service lines. Follow its trail and power a safe perch away from the outage. |
| Space | **Spore Floater**: a translucent drifter that collects around habitat vents. Guide it into a nursery pod with a gentle airflow change. | **Probe Mimic**: a hovering alien that copies the lights and turns of a survey drone. Compare the patterns to find the impostor and lure it to a docking beacon. |

- **Best asset starting point:** [Quaternius Cute Animated Monsters](https://quaternius.com/packs/cutemonsters.html) (21 animated creatures, CC0). Preview a few at normal town zoom and choose only models that match the established proportions and materials. [Ultimate Monsters](https://quaternius.com/packs/ultimatemonsters.html) is a larger CC0 fallback, not a pack to import wholesale.
- **Era supplements:** [KayKit Skeletons](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0) (CC0) is a style-matched medieval reference; [Quaternius Animated Robot](https://quaternius.com/packs/animatedrobot) and [Sci-Fi Essentials](https://quaternius.com/packs/scifiessentialskit.html) (CC0) supply mechanical and space-era bases. Adapt licensed assets and create original parts where no existing model fits.
- **Keep the crowd light:** Reuse rigs or part-animation setups where sensible, not every silhouette. Start with a hopper/crawler, a waddling/climbing body, and a hover body; reserve an extra rig for a creature that genuinely needs it. Export only the clips used (idle, locomotion, signature behavior, and reaction). Limit active encounters and avoid complex transparent effects. Prefer existing town-event logic with persistent outcomes and no repeated rewards on reload.
### First planned monster set

The three original 3D creature models below were previewed using the town scenes and camera that GameOn inherits from Lumvee2. The visual direction was accepted; the models are not integrated into GameOn, and the encounter rules remain to be playtested.

| Era | Creature | Visual and movement direction |
| --- | --- | --- |
| Forest | **Moss Hopper** | Low, moss-backed body with a springy hop. Keep its silhouette readable among plants and foragers. |
| Industrial | **Scrap Golem** | Chunky scrap-metal body with a heavy rolling gait. Widen the shoulders so it reads separately from nearby workers at normal town zoom. |
| Space | **Spore Floater** | Round alien drifter with a gentle bob. Use a simple silhouette and avoid costly layered transparency. |

Start with one optional town encounter per creature using the roster ideas above. Review movement and readability at normal town zoom; measure frame times in a busy town on a physical Android device before expanding to the Medieval and Modern creatures or deploying anything.

## Town events and incidents

- [XState](https://github.com/statelyai/xstate): Borrow statechart patterns for scheduling and resolution, without adding a dependency by default. Write an event as `eligible → announced → active → resolved → cooldown`, with a stable ID and an explicit save/resume path. Reuse GameOn’s inherited simulation and existing town shows rather than adding a competing scheduler.
- [inkjs](https://github.com/y-lohse/inkjs): Optional reference for short branching choices with remembered outcomes. Use plain event data first. Ink is only worth adopting if non-coders need to author many branched stories.
- Prototype one event family across all eras before adding volume. Example: a useful local delivery draws citizens to a meeting point, from a forager’s basket exchange to an orbital supply drop. Keep one ruleset with different era-specific props, animations, titles, and rewards. Test that returning from a paused or closed app does not skip the outcome or grant it twice. Optional incidents should not become daily obligations.

## Movement, scenery, and optimization

- [Three.js AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html): Reuse the current renderer’s skeletal animation for idle → walk → work, blending between shared clips. Keep navigation in the simulation and favor in-place clips for background workers.
- [Tween.js](https://github.com/tweenjs/tween.js): Reference for reusable easing on event props and scenery: drawbridge arms, flags, lanterns, lift doors, and snow buildup. Use existing interpolation when enough; integrate with the current simulation/render clock so pauses work. Not a replacement for character clips.
- [ProcThreeTree](https://github.com/samg-coder/ProcThreeTree): Reuse the approved Lumvee tree workflow for layered deciduous leaves, fine conifer foliage, and snowier pines at peak winter. Export only needed variants; keep seasonal color, leaf loss and snow changes gradual. Review output and bundled-source terms before bringing in anything new.
- [KayKit City Builder Bits](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) and [Space Base Bits](https://github.com/KayKit-Game-Assets/KayKit-Space-Base-Bits-1.0): Look here for modern street props and modular space-era scenery before introducing another asset style.
- [Kenney Particle Pack](https://kenney.nl/assets/particle-pack): CC0 particle textures for small steam, dust, snow, and arrival effects. Test a small number of pooled sprites before considering heavier effects.
- [glTF Transform](https://github.com/donmccurdy/glTF-Transform) ([CLI documentation](https://gltf-transform.dev/cli)): Inspect and optimize approved GLBs offline. Test compression options individually with the actual Three.js loader and Android hardware, preserving normals, colors, fitted clothes and animation. Compare visual quality, download/decode time, and the crowded-town baseline.

Log origin, release/commit, exact license, and changes for every imported asset. Copy no bulk packs or runtime dependencies as part of this research pass.
