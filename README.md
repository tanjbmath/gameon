# GameOn · Alderbrook

## Resident mode preview

Customize a townsperson, walk in first person, or switch to the overhead town view. Talk to a district lead to earn personal wages from short jobs. The town, heroes and landmark projects progress on their own. There are no town-management purchases or budget sliders. Classic is unchanged.


Open `/` for a single-player 3D town that grows on its own. Start with the [development commands](#develop), [game and monetization plan](GAME_PLAN.md) or [owner notes](PLAYSTORE_ROADMAP.md). The main town is playable in a browser. Android packaging and real-money purchases remain planned.

## Play the autonomous town

- **Districts** spends up to 6 lumber, 3 gold and 4 stone from each work payout or trade shipment. Only incoming goods are used. For example, a 3 to 1 split gives one district 4.5 lumber, 2.25 gold and 3 stone from a full contribution. The other receives 1.5 lumber, 0.75 gold and 1 stone. Districts pay for projects from these balances without a second treasury charge. Drag a slider to change a district’s relative share of lumber, gold and stone. Zero stops new projects there. With all sliders at zero, the treasury keeps everything. Tap the name to visit. The chapter card shows the next goal. Expand Income & away earnings to check the latest payout.
- **Heroes** shows Vale, Orla and Rune with stats, perks and hiring costs. Hired heroes defend Westwatch with their standard kit and can walk around town in first person.
- **Research** starts a timed project at Owlcrest. You can also tap a Knowledge building. The treasury pays once when work starts. Each new era at Owlcrest unlocks a new study.
- **People** shows each resident’s job, level and current activity. Follow a worker to see their routine. Regular work builds Skilled and Master bonuses in each district. [Workwear](src/assets/workwear/ATTRIBUTION.md) changes with the completed era of each district. Tap the green alert to watch neighbours meet at Coppercross or celebrate an opening.
- **Construction** happens automatically. When a district runs out of space, crews can take down an unoccupied, nonessential building and rebuild on its plot. Look in Districts for the current stage and time remaining.
- **Expeditions are paused.** No gates, dungeon rewards, rare equipment effects or equipment menus are active. Existing gear, trophies and unfinished runs stay in the save. Heroes and townsfolk return to their usual town duties.
- **Friendly visitors** appear at random intervals. Tap the green alert to watch a [Moss Hopper, Scrap Golem or Spore Floater](src/assets/visitors/ATTRIBUTION.md). Available neighbours can greet them, then resume work. The visitor goes home even if everyone is busy.
- **Journal** records construction, town activity and battle reports. Soldiers and heroes respond automatically. Tap **Watch defense** to see the clash. The latest completed building era sets the [uniform, equipment and monsters](src/assets/westwatch/ATTRIBUTION.md) for each new raid. Injuries heal over time. Fallen soldiers are remembered by name and new volunteers can take their places.

Drag to move the camera, pinch or scroll to zoom and use the town emblem to return home. Pause or cycle through 1×, 2× and 4×. The game runs while visible and saves locally under `gameon:alderbrook:1`. The imported game remains available at `/?classic` and on existing profile links. Its saves are separate. See the [profession model credits](src/assets/professions/ATTRIBUTION.md).

## Lantern Hollow adventure preview

Run the development server below and open `/preview/lantern-hollow/`. Choose a Scout, Guardian or Keeper, then send your hero and a farmer to one of two routes. Explore the Star Vault, rally Sunmeadow's residents against a skeleton raid, and see the party's reward. The villagers respond on their own after 15 seconds. Replay to see the other trophy.

This is an isolated art and interaction prototype with scripted encounters. Choices last for one run. The preview has no effect on your saved town. See the [model inventory and credits](src/assets/lantern-hollow/ATTRIBUTION.md).

## Imported game at 821a736

Alderbrook is a 3D educational civilisation simulator set in the Forest Epoch. Watch citizens cut timber, mine stone, farm, carry goods, go indoors, rest and play. Tap a district occasionally to give it energy. Alderbrook has eight districts. Timberworks is industry, Hearthside is residential, Sunmeadow is agriculture, Lantern Green is recreation, Owlcrest is education and research, Coppercross is commerce, Fernbank is environmental stewardship, and Willowrest is healthcare. Research helps industry, trade supports recreation, and stewardship supports farms.

## Play the imported version

Run the local development server below and open `/?classic` as a guest in a fresh browser profile. Drag the scenery to pan. Scroll or pinch to zoom, and shift-drag, right-drag or twist with two fingers to orbit. Open Districts to jump to any area. Tap its icon to see its name, resources and next challenge. On touchscreens, a small gold dot marks a ready challenge. Tap a citizen to read their current task and follow them up close. Close their card to return to the previous view, or drag the scenery to take over from the follow camera.

The installed web app has an original roof-and-sprout emblem, including a maskable Android launcher icon. The map entry screen uses an original storybook illustration of Alderbrook, with portrait and landscape crops and no extra 3D downloads. Its loading cue respects reduced motion and the screen clears when the finished map is ready. The native icon embedded in a separately built Android APK is not updated by the website.

To turn on the optional soundtrack, open **Village guide → Music**. The theme for your latest built era alternates with **The Long Way Home**, with a short quiet break between tracks. Music starts off, uses a separate setting from sound effects, and loads tracks only when needed. It pauses during quizzes, visits, the fiddler's tune and when the app is in the background. See [music credits](public/music/credits.md).

In a new village, a little star marks a worker you can follow. Watch them finish a task. While the first cart is on its way, you can tap the optional shipment hint to look at it. Once a district is ready, the quiz hint takes priority. The building is still a surprise. Use the close button on a hint to skip the guide without changing your progress.

A MiniSTEP challenge starts construction after a completed round with at least one correct answer. Choose a subject and the game picks the activity. Choose language and difficulty inside MiniSTEP when offered. The first project in a district requires 110 Gold and 54 of the district's resource. Each subsequent project adds 28 Gold and 16 resource. A completed challenge settles the cost and construction job together in the local save. Higher scores and difficulty affect costs, construction time, building outcomes and finishes. Builders reveal the result in the village. In every era, the first time a builder puts down a load, that material stays at the site until the project is complete. The material fits the job: timber for a Forest build, stone for a Medieval conversion, equipment for an Industrial conversion, and planting supplies for fields and orchards. This does not change project costs or timing. Upgrading an existing building gives it a different finish.

Tap the Gold balance to open the Gold Store, then tap a building’s picture for its details and price. Buying a building requires an extra plot with space to place it. The purchase opens Design mode, where you can choose an owned plot and place the building. You can leave placement and return to the store to place the purchase later. The Trailkeepers’ Waystone makes regular outdoor walks 8% faster once placed. The Sunmeadow Waterwheel speeds crop growth and regrowth by 20% once placed. Moonbell Hall eases workplace stress. All 40 landmarks give a gameplay perk once placed: costlier ones carry a stronger or broader set of perks, and overlapping boosts have diminishing returns. The Landmarks shelf groups ten each under Artwork, Facilities, Entertainment, and Farming according to the model and the kind of place it represents, not the perk. Catalog prices range from 3,500 to 94,000 Gold. Paid orders stay available for placement at their original purchase price. Gold Store landmarks retain their own designs as districts advance. Timberloop Trolley Ride is a medieval timber coaster with two animated carts; it is a placeable landmark, not a ride the player controls. The carousel turns, pond ducks paddle, kites flutter, and the clock hands, cistern water and apiary bees move on their own loops. The music pavilion pumps its bellows and plays a short pipe phrase when viewed up close, and the Very Big Doorbell rings nearby. These sounds are occasional, respect the sound toggle, and fade when the player pans away. Landmark motion pauses in Design mode and holds still in reduced motion; the latter does not mute audio. The coaster and other new models load only when placed or previewed for placement, not when browsing the shop.

The Gold Store’s **My citizen** section equips a free roaming chieftain with one animated base model and mix-and-match hats, tops, trousers, capes or packs, handheld props, and an enamel badge. An unnamed chieftain wearing the starter Soup-Crown and red cape asks for a name on the first map tap. Players can skip or rename their chieftain for free; names are not shared on visits. Each of the four clothing categories has mix-and-match colorways such as Harvest and Starfall. Original pieces include three novelty hats, a work apron, a short scalloped mantle and a handheld lantern. The wardrobe shows renders of the actual models; paid cosmetics range from 2,000 to 11,000 Gold. Purchased looks can be switched without a second charge, and the envoy takes an autonomous route around all eight districts without changing production. **Find my chieftain** follows them. In an approved private visit, an envoy wearing the visitor’s saved look enters along the east road and walks through the host’s town. Visitors do not change the host’s layout, Gold, or permissions.

After the first district upgrade, optional town events arrive naturally at varied intervals of active play. A saved shuffled set makes each event appear once before reshuffling when the layout permits. At most two event families are ever on screen at once: a town incident can share a moment with Santa, a show or a Modern encounter, but a third never joins them, and a scheduled encounter is never replaced by a newer one. No summon button or missed-visit penalty.

Tap Santa to collect his pouch: 4% of the treasury, minimum 160 and maximum 2,000 Gold, no overflow and one claim. The Lost Duckling wanders by the river; tap to help it reunite with its family. The fiddler finds a clear patch of ground near the town’s own buildings and starts playing, with his companions dancing on their own; tap to watch up close. Meteors streak over Owlcrest naturally on an in-game night; the optional book cue opens a short astronomy note in English, Malay or Chinese. The latter three events do not modify Gold or production.

Town incidents are the other side of a living town. Five can happen: an illness outbreak at Willowrest Clinic, a dry spell over the fields, a workshop fire, a Fernbank storm, and a crate mishap at the Coppercross market. Each begins on its own after a few minutes of active play once a district has finished its first project, the same point at which town events start. Recovery comes out of Gold and out of that district’s own materials, capped at a share of what the town actually holds, so a small treasury is never emptied and a larger district pays more for the same trouble. Crews walk out to the site, work it and clear it away, and a card names the incident and what the recovery used. Preparedness lowers the odds rather than preventing anything: a district’s own level counts, and so does a completed support building, such as a well or a traders’ hall, an apothecary or an infirmary, a farm well or an irrigation wheel, or a rangers’ lodge. Incidents pause with the rest of the town whenever the game is not running, so nothing is charged while the app is closed.

Open Village milestones from the day and settlement badge. Alderbrook grows through Woodland village, Growing township and Thriving town. Completed projects and a mix of developments across the districts drive those milestones. Township opens eight building discoveries, including a joinery, a storytellers’ pavilion, an orchard and a recovery lodge. Visiting, observing and rearranging buildings are free activities. Existing saves keep their earned village title.

Era readiness requires a mature town with 40 completed projects, at least three in each district, 22 different developments and five township discoveries. Once Alderbrook meets those milestones, normal district upgrades can rebuild existing sites in Medieval style. Each district upgrades its eligible sites one at a time before it resumes drawing new developments. Projects preserve each site’s footprint, position, and function. Open sites generally keep their existing art. When Sunmeadow completes its first Medieval conversion, the two crop plots get dry-stone or woven borders and the pasture gets stone walls and a thatched hay shelter. These are visual changes only: crop rows, entry points, cow routines and production remain unchanged. Each site still takes on its own Industrial treatment when converted. Residents in Medieval districts dress for their jobs. Farmers wear straw hats, builders wear linen caps, and blacksmiths wear leather aprons. Merchants, scholars and villagers have their own outfits.

Owlcrest opens each new era when its local requirements are met. Its first completed rebuild allows Hearthside and Fernbank to start. Homes support Timberworks, which supplies Coppercross; Fernbank supports Sunmeadow. Willowrest follows both homes and farms, and Lantern Green can follow either farms or trade. Waiting districts can still develop in their current era. Rowan gives era hints. Industrial districts normally start at level 6 after their Medieval rebuilds. The Timberworks Joinery still becomes a steam sawmill if built, and the hand saw and wheelbarrow remain optional discoveries. Farms open irrigation sluices, Hearthside maintains brick housing, Owlcrest drafts plans, Coppercross weighs freight, Fernbank pumps nursery water, Lantern Green hosts bandstand performances, and Willowrest stocks clinic supplies. Every regular district site can convert on the existing map, and Gold Store items retain their original appearance.

Once a district finishes its existing Industrial sites and its Modern prerequisites, a normal MiniSTEP upgrade can rebuild its first supported Modern site. The next supported site follows through the same challenge and mystery construction flow. Old plots, placement, access, freight rail, Industrial safety benefits and earned progress carry forward. All 48 upgradable district site types have distinct Modern architecture. Each district opens with its flagship upgrade, then rebuilds its other sites individually. Gold Store landmarks and land shelters are separate from district progression. Towns can still show multiple eras while their districts are at different stages. No new currency, quiz quota or road purchase is required.

Modern workers use a small visible work station next to their landmark: Timberworks repairs crates, Hearthside waters shared planters, Sunmeadow checks moisture and controls irrigation, Lantern Green sets up and performs, Owlcrest experiments, Coppercross sorts its real incoming freight, Fernbank sorts returns, and Willowrest packs and carries wellness supplies. These animations use the existing work, crop, freight and care loops without giving extra production or payouts. A blocked path can fall back to established routines.

Modern is designed to be the longest chapter through variety, not slower construction. Eight optional civic projects, one per district, use the existing lesson and build flow. The solar maker lab, water lab, story sculpture and kinetic garden form the first wave. The community kitchen, vertical farm, parcel hub and warmwater pavilion form a later wave. They can appear rarely as several districts mature; further town and local development guarantees the discovery on the usual eligible lesson if its district has room. No special currency, repeat-to-win reward or next-era gate was added. Three ambient events (Kite Troupe, Pollinator Picnic and Prism Fair) can turn up naturally around their completed Modern venues without replacing the original event cycle. Nothing needs to be claimed before it expires.

Road dressing follows district progress. Forest dirt is retained; Medieval frontages get stone, Industrial streets get gravel and clay edging, and Modern streets add paving, crossings and marked freight approaches. Farm and nature paths stay lighter. After a contractor actually puts down a delivery for an era upgrade, a representative paver can appear by the prepared patch until completion. Road finishes and paver visuals do not add a job, change routes or access, alter progress or incur costs.

As Timberworks produces more, villagers are more likely to feel unwell. A heart marks a citizen who slows down and heads to Willowrest Clinic to rest. Sage prepares care supplies while residents recover automatically. Building up Willowrest reduces illness and shortens recovery.

District quizzes can also reveal roaming animals. A ranger’s lodge or orchard can attract deer to Fernbank. After Hearthside recruits a housekeeper, a village dog can arrive. In Sunmeadow, a farmer and watering well can bring free-range chickens, and a completed cow pasture can unlock a small flock of sheep. The animals stay in their home districts and remain after reloading or rebuilding into Medieval style.

Workers carry timber, stone and crops to Coppercross. When its storage fills, a crate badge appears and a cart comes automatically from the east. Storage begins at three loads and gains one slot per Coppercross level, up to 24. A larger store takes more deliveries to fill. Gold is credited when the loaded cart reaches the end of the trade road. The first Coppercross upgrades double shipment value through level 3. The trade rate grows steadily through level 14 after that, and better-developed producers add value to their goods. Shipments already in progress when the trade rates changed finish under their previous rates. Shipment and payment pause while the market is inactive or its trader is recovering. Tap Coppercross to wake the market. The market keeps its waiting stock and any shipment in progress across saves.

Rebuilding the Coppercross market in the Industrial era opens a freight terminal on the eastern rail line. The current wagon completes its trip, then future shipments use a steam locomotive with two freight cars. Workers bring the same goods to the loading platform. Trains travel faster and pay the same shipment value upon departure from the map. Select Coppercross and use **View freight terminal** to watch the loading.

Tap a map icon to see a district or owned plot’s name and details. A gold plus marks each plot for sale. You can also find available and owned land under Districts → Land plots. The beach and each woodland entrance open from a village route. Further woodland parcels appear when you own a parcel sharing an edge. The first plot costs 5,000 Gold and the next price doubles each time you buy land. A purchased plot stays in your town. You can leave it open or spend Gold to build a Beach Pavilion or Woodland Shelter. Their finished resting places ease village stress, and the buildings can be moved for free in Design mode.

In Design mode, choose a district and one of its buildings. Drag the 3D preview, rotate it, then confirm when the footprint is green. On touchscreens, drag the ground beside the preview to pan the camera. Production, citizen tasks and construction pause while you edit. Undo last move restores the previous placement during the current design session. Rowan’s guide offers English, Bahasa Melayu, 华文 and Mixed dialogue.

Alderbrook keeps guest progress in this browser. Days advance while you actively play. The expanded map adds space in each original district and includes building areas to the north and east, with Willowrest on the southern road. Existing layouts, progress and already-paid construction carry forward. The Space Era starts in Owlcrest after 36 distinct ordinary Modern sites, including three per district. Use the usual MiniSTEP challenge; completed rebuilds open the existing district pathway without moving buildings or retiring Modern discoveries. Rowan explains the pathway and Village Milestones tracks rebuilding. Rebuilt districts can also discover two optional Space landmarks each through ordinary challenges. MiniSTEP runs within its published embed and keeps its authoritative questions in the original service.

## Family Lodge in the imported version

For local work use guest mode. The inherited production configuration points to the original project. Keep cloud profiles, private visits and external challenges disconnected until the isolation checklist in the game plan passes.

In the original game, parents sign in with Google to create, rename, select or delete up to four child profiles. Each child needs only a nickname and starts with their own village. Guest saves stay separate. Only the active village loads its full save. Cloud progress is checkpointed about once a minute during play and is synced when leaving for the Family lodge. An older session cannot overwrite a newer revision.

The login uses original Alderbrook artwork with visual inspiration from [Vektora’s Snout Scouts login illustration](https://dribbble.com/shots/25184536-Snout-Scouts-Login-Page-Illustration).

### Optional emulator testing

Use a demo project locally. The emulator flag only applies to Vite development on localhost or 127.0.0.1. Never deploy this checkout to Lumvee2 services.

- The optional Firestore document `epochSettings/family` accepts an integer `profileLimit` from one to four. It defaults to four. Reducing it preserves existing profiles and limits new additions.
- For local verification, start the emulators with `firebase emulators:start --project demo-lumvee-epochs --only auth,firestore`, then run `VITE_FIREBASE_EMULATORS=true npm run dev`. For the access-rule tests, run `FIRESTORE_EMULATOR_HOST=127.0.0.1:8086 node --test test/family-rules.test.js`.

## Develop

Use Node.js 20.19+ within the 20.x release line or Node.js 22.12+.

```sh
npm ci
npm test
npm run build
VITE_FIREBASE_EMULATORS=true npm run dev
```

`src/settlement/` contains the simulation, citizen schedules, navigation, layout, MiniSTEP bridge and Three.js presentation. The [settlement asset manifest](src/assets/settlement/ATTRIBUTION.md) documents the KayKit artwork. The production build serves Alderbrook, the Family Lodge and private village visits. GameOn CI runs tests and builds the browser bundle. Publishing requires a separate decision.

## Retired mode

Forest Expedition is no longer playable in this release. Old bookmarks open Alderbrook instead. Existing expedition browser saves are left untouched and are separate from village saves. The [last expedition documentation](https://github.com/tanjbmath/lumvee2/blob/3a700d1f708ecd04f1e6e813db4c526062c12083/README.md#forest-expedition-archive) remains in repository history.

### Surprise town shows

Alderbrook has 120 additional autonomous scenes: 20 that can turn up in any era and 20 each for Forest, Medieval, Industrial, Modern, and Space. They are scenes to watch, not chores, lottery rewards, or requirements for upgrades. No new Gold is awarded; Santa's pouch and the existing duckling, fiddler, meteors, and three Modern encounters are unchanged.

After the first completed district upgrade, the new scenes use some of the quiet gaps in the original event cycle. One scene plays for about 28 seconds. A saved shuffle avoids repeats within each pool when the right district and clear ground are available. Mixed-era towns can host local scenes from several eras, but a district needs completed buildings of the matching era. Dense or edited layouts can postpone a show. Nothing triggers or piles up while away.

For development review, run `npm run dev`, then open `/preview/town-shows/`. The selector can stage any scene in an isolated town using the actual renderer. This gallery is not part of the production build and does not modify player saves.

### Northern highlands (draft)

Three small summits use the existing Land Plots screen. Stonewatch Ridge and Pine Crown have direct approaches; buy Birch Hollow to reach Slate Peak. Mountain prices are separate from the existing plot-price ladder. Pine Crown and Slate Peak retain free placement space and can have an optional summit shelter.

With a completed Medieval Timberworks site, a player who owns Stonewatch can commission its sorting yard from the plot panel. It becomes a working industry district outpost, adding a 6% multiplier to Timberworks output without adding a quiz, currency, or era requirement. At Timberworks level 10 with a finished Modern or Space site, a road-and-stone crew removes the rocky crown in stages. The existing yard does not move. A new Materials Lab then uses the ordinary construction system; it brings the total boost to 12% and opens the flat upper ground to regular Gold Store placement. None of these projects is required to progress an existing district.

For the isolated scenic and construction review, run `npm run dev`, then open `/preview/highlands/`. The gallery is not part of the published build.

### Doorstep lanes

Thin district lanes follow completed building entrances. Confirming a move (or undo) updates only the local connections; arrows, bridge, freight, arterial roads and purchased-plot access are unchanged. Nearby narrow lanes can share an approach, and facing lane ends can join when there is a clear gap. Design mode freezes the roads and their crews. After Play resumes, crews remove unused stretches and lay new ones without changing shared access. The lane network is derived from the layout, so it does not add Gold costs, saved road jobs, quiz rules or infrastructure gates. Reduced-motion mode settles the lanes without crew animation. Each narrow lane shares the surface of the road it joins. Medieval district roads and their narrow lanes use individual stone pavers, while an unfinished Forest approach keeps its packed earth.

Open `/preview/road-finish-preview/?era=forest` in the dev server for the same Timberworks junction in Forest, Medieval, Industrial, Modern, or Space. Add `&scene=fork` for a shared approach in Hearthside. The fixture does not touch saves and is excluded from the production build.

For an isolated Lantern Green preview, open `/preview/lane-joins/?phase=paused`, `?phase=work`, or `?phase=after` in the dev server. It uses the real road renderer and does not modify player saves.


### Gold Store landmark workshop

The three expanded shelves use authored GLB models in `src/assets/settlement/store-expansion/` and renders of those models as store pictures. Run `npm run dev` and open `/preview/landmark-expansion/` to inspect the 20 models. Open `/preview/landmark-expansion/?scene=placement&kind=timberloopCoaster` to see the trolley ride placed and animated on Bridgewood with the actual settlement renderer. The workshop uses an isolated fixture, does not modify saves, and is not published with the game.

## Fernbank’s Pollinator Walk

After Fernbank’s nursery and at least 25 distinct district site types reach Modern (or a town already has Space), Rowan offers an optional garden. Gold Store → Seeds and Design → Building Storage → Plants unlock together. Planting uses up to three safe Fernbank beds; Fern carries, digs, plants and waters before a persisted 24-hour real-world timer starts. The bloom can wait indefinitely after ripening. The first Mystery Seed is free. One seed type can grow any of the 74 flowers: the rarest Zodiac tier has 5% total odds shared equally by its 24 blooms. Plucking returns a seed; ordinary blooms stack. Plucking a duplicate Zodiac bloom awards 50 Gold and never grants a second copy. Legacy seed counts and the unused free seed convert to Mystery Seeds; beds that already have an outcome keep it. The 50 ordinary and 24 Zodiac models are permanent decorations, movable on usable owned land. Space Fernbank adds an observation station and a simple sighting list. No quiz, currency, or era-gate changes. Garden state uses the existing village checkpoint; visitors receive no private garden inventory.

In resident mode, **Find my home** centres town view on your private cottage. In first person, walk through the fence gate, face the door to open it, and use **Decorate** in the garden or inside. Decorations cost personal wages and can be re-placed for free.
