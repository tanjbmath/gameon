# GameOn · An autonomous Alderbrook

## Resident campaign prototype · 2026-12-21 MYT

The player controls one customizable townsperson. First-person walking and the overhead town view are both available. The town uses crew capacity, time and era readiness rather than treasury stock or player allocation. Heroes join at active-time milestones; Owlcrest starts eligible studies on its own. Landmark construction begins no sooner than 16 active hours in Medieval or later with 36 combined civilian district levels. Further landmarks require successive four-hour and four-level thresholds, with more slots opening across eras. If there is no safe site, preserve existing structures.

One optional job at a time starts by speaking to a district lead. Timberworks offers tree chopping and mining; other districts offer doorstep sweeping, harvesting, hanging bunting, sorting books, stocking the market, watering saplings, preparing care supplies and bridge patrol. Job progress and personal wages survive reload. No spending yet; these wages never fund the town. Preserve the town, doors, co-op and Classic. The older economy descriptions below are historical.


> **Current scope (2026-12-21 MYT):** The campaign pauses dungeon expeditions and dungeon equipment. Keep existing run checkpoints, earned gear, and art/code intact. Prioritize the living town, heroes and Westwatch defense, and first-person town exploration. Expedition sections below document the retained feature, not active gameplay.


**Playable now.** The main browser game lets players set district priorities, hire heroes, choose research and explore the town. The town handles work, construction, careers and defense. A player who just watches still sees new buildings and events.

The [original roadmap](PLAYSTORE_ROADMAP.md) is preserved. The numbers below are playtest settings. Existing educational saves remain in classic mode. Paid cosmetics and Android packaging still need implementation. GameOn playtest branches may contain features not merged into the development branch.

## Current implementation sequence

1. **Living town and district budgets, playable.** Work, trade and dungeon payouts fund districts. Residents wear era-specific clothing and take market breaks or celebrate openings. Follow a resident to see what they are doing. Crews visibly dismantle and replace eligible buildings. Playtest the pace of these scenes and the visibility of material deliveries on a phone.
2. **Optional encounters, playable.** A Moss Hopper finds berries near Sunmeadow, a Scrap Golem gathers parts at Timberworks and a Spore Floater drifts toward a nursery beacon near Fernbank. A nearby resident can walk over and greet the visitor without player input. The Hopper visits Forest and Medieval towns, the Golem visits Industrial and Modern towns, and the Floater visits Space towns. The encounter uses the highest completed building era at arrival. Visits stay separate from raids and progression. Profile a busy town on a physical Android device before adding more species.
3. **Playable hero expeditions.** Unlock portals after the first hero contract, steer one hero through four to seven floors in one of three biomes with up to two town followers, and keep optional earned gear in each hero’s own inventory.
4. **Longer progression, first pass.** Districts shows the current chapter, next goal and reasons for delays. Test first-find equipment, district specialisation, era research, optional landmarks and the return recap with players.
5. **Android and cosmetics.** Prove save recovery and performance on phones before piloting optional building themes, hero outfits and seasonal decorations. Add Play billing after rights, privacy and free-play checks.

Keep the polished Glowcap Lantern from PR #2. Use the approved offline TripoSR workflow for suitable rigid pieces only. Keep rigged and articulated parts intact and compare any changes at game zoom.

## 0 · Establish an independent baseline

GameOn branch `import/lumvee2-game-plan` joins GameOn `80b1440` and [Lumvee2 main at 821a736](https://github.com/tanjbmath/lumvee2/commit/821a736e41e038117d4381af045294ab943f012c) in merge `58b845e`. All 714 source files, including 190 GLB/GLTF files, match at that merge. The only extra file is the original roadmap. Subsequent documentation and CI changes direct work here and disable inherited Pages publishing.

**Local baseline at 58b845e** — Node 24.22.3, npm 11.19.1. Clean install and Vite build passed with a large-chunk warning. Of 426 tests, 425 passed and the Firestore rules test skipped because no emulator was running. A fresh Chromium guest opened the built Forest town, wardrobe and district directory with external requests blocked. The development Space fixture displayed 56 sites across eight districts. This was a rendering and navigation check.

At 960 × 540 with headless SwiftShader and tests running, Forest became ready in 9.5 seconds and the Space fixture in 43.1 seconds. The animation samples yielded just three frames in 7.9 seconds and one in 33.2 seconds respectively. These timings describe the cloud runner only. Repeat on phones in phase 4.

**Before distributing a build**, give GameOn its own guest, pending checkpoint and music keys, app identity, OAuth configuration, PeerJS labels and invite IDs. Default to guest play. Keep the Family Lodge, profile deep links and visits unavailable in release builds until separately enabled with GameOn services. The emulator flag only affects local development. Check built assets and network requests for original endpoints, and verify a seeded Lumvee2 save remains byte-identical. Treat any migration of real users as a separate decision.

Start the commercial rights inventory now. Record source, author, license evidence, permitted redistribution, attribution and edits for models, textures, art, fonts, audio and bundled libraries. The [six music masters](public/music/credits.md) are documented for the current free, noncommercial game. Obtain commercial clearance or ship replacements before monetization.

## 1 · Follow a growing town

| Decision | What happens next |
| --- | --- |
| Set priorities | The first 30 foreground minutes keep contributions capped at 6 lumber, 3 gold and 4 stone per payout. Over the next hour, work and trade gradually route the larger of 3 gold or 60% of the payout to districts; away work follows the same payday formula at its existing reduced rate. Expedition loot and material contributions are unchanged. Relative slider weights split the contribution, and the treasury keeps the remainder. Developed districts above level 4 pay more gold when they begin a project, not for existing projects or stock balances. Setting all weights to zero keeps the entire payout. |
| Hire a hero | A substantial late-opening contract adds a named hero to Westwatch. Compare power, guard, perk and all three costs. |
| Research in Owlcrest | Choose forestry, framing, field medicine or caravan routes. Spend once. The effect begins on completion. Research runs at half speed when every scholar is away. |
| Explore a dungeon | Send one to three residents to a randomly appearing gate. The party leaves work and defense until it returns. |

The main entry uses `realm-main.js`, `realm.js` and `realm-view.js`. The existing settlement engine supplies jobs, navigation, era gates, staged building meshes, trade and seasons. The town can run up to two civilian projects at once when enough builders are home. A funded district searches open land and reserves before replacing an eligible site. Crews skip starter buildings, essential sites, staffed workplaces, occupied buildings and gathering places. When they replace a site, the old roof and walls come down during the first fifth of the job. Foundations, framing and the new building rise in turn. The saved job records the old structure for the animation. Reloading resumes the same project without another charge.

### District roles and town wellbeing

- Timberworks turns wood into the existing Lumber resource and mines Stone; Coppercross earns the most Gold through commerce. Extra staffing and the relevant district's completed upgrades increase those outputs.
- Housing, clinic care and food each set a capacity. The lowest is the limit for ordinary arrivals. Capacity shortages do not remove saved residents or suspend job switches. Heroes and named workplace specialists are separate recruits. Farm upgrades increase the number of people the town can feed without introducing a food currency or famine timer.
- Entertainment and parkland support motivation. A happy town earns more of every work resource; if support falls well behind population, a rotating subset of civilians takes a short break or naps at safe work boundaries. Builders and care workers do not abandon ongoing work. Show the bottleneck and motivation in Districts so the player can act. No penalties accrue just for closing the game.
- Owlcrest opens additional research as buildings complete: framing and care at level 2, trade and farming at 3, tools at 4 and fairs at 5. Existing studies and discoveries are retained. Forest stewardship provides a supporting wood supply and a small wellbeing bonus; Westwatch provides protection rather than regular tax revenue.

### Cozy opening and voluntary careers

Default to 1×. Let farming, hauling, chatting and the early friendly visitor establish the village before the first construction can start (100 seconds minimum, then actual funding). Initial construction needs about two minutes of work, adjusted by local staffing and funding; stagger starts and cap civilian projects at two. First dungeon is scheduled 7:00–8:40 into a fresh game; first raid 11:00–14:10. An open gate and a raid do not pile on at once. Defenders can still be called while an expedition is away. Later gates have 5:30–7:50 of quiet after closing or return, and raids 9:00–13:30 after defenders return. These are active simulation times at 1×, not wall-clock or guaranteed appearances.

District weights move the same fixed shareable amount across treasuries; they do not mint extra resources. Better-funded projects start sooner and receive a modest on-site speed boost. Civilian headcount matters for work rate. At Westwatch, funding pays for fortification and encourages civilian volunteers to sign up; the first two ranks visibly add a stable and tower. Other districts get a smaller share and volunteer departures slow their former districts. Funded civilian vacancies can also attract a resident. Residents choose their own changes, preserve names, IDs, levels and XP, and may return to their old posts. Do not reassign busy or recovering villagers, critical solitary posts, or expedition parties. The Districts panel shows headcounts and progress, not a reassignment control.

Research and recruits should be longer-term goals, not opening purchases. The first research now asks for 290 lumber / 460 gold / 195 stone; Vale asks for 450 lumber / 780 gold / 265 stone. Tune against normal play, not purchases or accelerated time.

**Speed-up (future, not implemented).** Leave 2× and 4× free in current playtests. Record the owner's requested later option: paid access to those speed buttons, while 1× and Pause stay free. Before implementing, validate that the relaxed 1× path stands on its own across eras and review the trade-off against the no-pay-to-progress goal. Do not enable billing, prompts or entitlements in this phase.

**15-minute regression from the preceding cozy-opening balance at 1×.** Run `node scripts/playtest-realm-pacing.mjs 900` (seeds 11, 29 and 73; unattended towns, no purchases or expeditions). With 100 Westwatch weight and 5 per other district (71.43%), the watch finished its first visible fortification at 3:31 and reached rank 6 with 4–5 soldiers at 15:00. At default weights, first fortification finished at 4:03–4:47 and the watch reached rank 5 with 3 soldiers. With zero Westwatch and 10 everywhere else there were no fortifications, and two soldiers remained. Nonmilitary completions were 6–7, 8–9 and 10 respectively. The first default civilian completion landed at 3:35–4:46. The results show a budget and workforce trade-off, not a guarantee of how any one resident behaves. The follow-up remains a real-play pacing check and a longer multi-era run.

**Next playtest.** Watch for ten minutes without tapping. Then focus one district, change the focus mid-build, send the main lumberjack away and compare production. Check that the slider percentages explain where supplies go and that a player can find a particular resident, an active crew and a casualty report. Test depleted and crowded districts over multiple sessions.

### Larger, variable expeditions

New recruit-gated runs roll 4–7 floors from their saved seed. Rooms range from 30–38 × 40–48 world units and have scattered packs of 8–14 enemies; only the last floor has a boss and a reward chest. Older closed or suspended sessions retain their original room sizes, encounters, and three-floor route. The map marks monsters and companions rather than crowding the screen with arrows.

Melee enemies pursue, chargers telegraph a lane then rush along it, spitters fire moving shots that can be dodged or blocked by scenery, and casters mark a spot before hitting it. Bosses alternate a quake, a rush and a targeted spell. At most three enemies telegraph at once; quieter rooms and floor recovery keep the longer run manageable. Readable warnings and a reduced-motion option matter more than filling the screen with effects. The renderer still uses one WebGL scene with repeated scenery drawn in batches.

**Combat timing.** In larger rooms, heroes and companions face their intended target through the swing or cast. Damage, recoil and the weapon trail share a single clock that survives saving. Companions can pick a different foe when an ally has already committed a lethal blow. Eight gold marks under the hero’s health bar signal a charged finisher. Step clear of the lit footprint before a swipe, spell or quake lands. A spitter’s warning extends to the first obstacle or its maximum range. The town still resolves raids automatically. Heroes keep their personal weapons while Westwatch soldiers use era equipment.

## 2 · Give every era a reason to stay

Keep upgrades automatic. Test district funding and the value of research across eras. Show the cause of a delay in the district list when funds, crew or prerequisites are missing.

| Chapter | Player goal and visible payoff |
| --- | --- |
| Forest | Turn the first deliveries into a working village. Spread projects across districts to reach Woodland Village, then grow into a thriving town. |
| Medieval | Start in Owlcrest. Choose housing for the industry route or stewardship for the farming route. Watch familiar buildings rebuild in place. |
| Industrial | Develop Timberworks and Coppercross. See the freight train take over a functioning trade route. |
| Modern | Complete a district skyline, hunt optional civic discoveries and cultivate Fernbank's garden. |
| Space | Rebuild the observatory, finish self-chosen district collections and compose a personalized town. Keep open-ended play after the last conversion. |

Use `progression.js` as the baseline. Simulate ordinary income across all eight districts and multiple random seeds. Record time blocked by Gold, local resources, land and prerequisites. Test Forest's 40-project readiness and Space's 36 distinct Modern sites with at least three per district. The existing capacity test grants large balances, so it cannot establish pacing. Keep rare finds, purchases and daily attendance optional.

**Pass when** guest saves reach every era through normal production, mixed-era layouts remain valid and a returning player can identify their next goal. Observe players on short and repeated sessions before expanding the catalogue.

### First Phase 2 implementation

Districts follows completed sites, even if the chapter clock runs ahead. Its progress card points to one goal at a time. The sliders still divide only the fixed share of incoming supplies. Each row shows shortages, funding holds, busy or absent builders and era dependencies. Expand Income & away earnings to see how payouts were divided. After a minute away, the Journal also shows the latest return receipt for this session.

At each construction review, a funded district ready for its first site in a new era has five times its usual selection weight. Other eligible era rebuilds have twice the usual weight. A failed site search leaves the stock untouched and lets the crew try another district. After Forest readiness and local level 6, crews stop repeating cosmetic renovations on already refinished sites. Converted sites keep their identity during improvements. Modern civic discoveries and Space landmarks use existing artwork and search open land before the next reserve. The first qualifying reviews have an 18% chance per eligible design. Broad town development eventually guarantees a placement attempt. These extras are optional.

| Completed Owlcrest era | New study | Benefit after completion |
| --- | --- | --- |
| Medieval | Craft guilds | Double on-duty XP |
| Industrial | Steam cranes | 25% faster upgrades |
| Modern | Rescue teams | Halve recovery time, including with Field medicine |
| Space | Orbital recycling | District projects consume 20% less lumber and stone |

Run `node scripts/playtest-realm-eras.mjs 11 29 73` for 64 hours per guest with default funding, one-second simulation steps and no purchases or bonus grants. The batch test skips walking. Add `--walk` to include citizen navigation. The test checks save decoding hourly, validates completed building placements and samples idle district conditions once a minute. Counts are district-minutes and the first matching reason is recorded. The land count covers failed searches for missing ordinary developments. Real-time touch play and human pacing still need testing.

### 2A · Residents and heroes

Citizens gain experience with time on duty and on expeditions. Job openings depend on completed workplaces and the training rank of Westwatch. The [profession models](src/assets/professions/ATTRIBUTION.md) extend the shared character rigs. Vale boosts loot by half, Orla halves casualty risk when defending and Rune has the highest starting power. Heroes can be wounded. Soldiers can also die.

A civilian becomes Skilled after 225 work payouts in one district and a Master after 1,350. Their own output in that district rises by 5% and then 10%. A job change preserves practice in the previous district. Away earnings do not grant practice. A hero keeps a count of recovered chests from this update onward. Their first rare weapon and first armor piece equip automatically. Later items stay in the pack, including after a player chooses to return to starter gear.

The [civilian wardrobe](src/assets/workwear/ATTRIBUTION.md) has six job groups, sixteen occupation pins and six hairstyles. Resident IDs keep personal details consistent across saves. Outfits follow the most advanced completed building in the worker’s own district. Westwatch keeps its town-wide equipment rules.

Two or three nearby residents can take an 18-second break at Coppercross or gather to cheer a newly completed project. They use normal walking routes and then resume their jobs. They can leave early for a dungeon. A green alert lets the player watch without requiring a decision. Saving preserves the group, meeting place and start time.

Next, test whether people can identify workers at town zoom. Give each hero more personal history. Plan a separately approved migration for names and cosmetics before changing the classic profile route.

### 2B · Playable hero expeditions

- No portal before a hero is recruited. Choose exactly one recruited hero to lead and up to two townsfolk. The hero moves with a floating touch joystick or keyboard; companions follow and attack foes in range without orders. Active party members are unavailable for town duties and defense.
- Three routes: crystal caves (Moonlit Hollow, stone), deep forest (Glowcap Grotto, lumber), and seaside ruins (Starfall Vault, gold). New routes have four to seven floors with a boss in the last room. Older three-floor runs remain playable. Finish each floor to go deeper and open the last chest only after every last-floor foe is defeated.
- A defeated party can return empty-handed; return to town can also suspend an ongoing dungeon for later. The dungeon takes normal active input even if the town’s 2×/4× debug buttons were previously selected. Combat and loot do not progress while away. Existing older timed parties finish once upon return, but new parties are playable.
- Treasure awards resources and can contain a route relic or rare gear. Each hero owns their own bag with weapon and armor slots. Combat animation is a main attraction. Sword cuts, staff casts and heavy polearm blows should be readable from stance, wind-up and follow-through before the effect lands, with several moves per family and room for a second avoidable beat. Show different cast and impact shapes, preserve a clear view of enemies on phones, and do not cover normal fights with a persistent tutorial banner. An equipped item changes what the hero wears or holds. Rare weapon effects include burst, life drain and piercing line. Gear only comes from gameplay. Make the visible hero read clearly as a named lead character, not a scaled-up townsperson.
- Save the party, floor, encounter and gear snapshot. Credit loot and release the party together once. Do not let repeated taps, page reloads or abandoned expeditions duplicate a chest.

### 2C · Let the town fend off monsters

At irregular intervals, monsters approach Westwatch. Available soldiers and heroes respond on their own. The player may watch the clash. The journal names the wounded and fallen. A defeat costs up to 14 gold. Residents volunteer without a purchase or player command. The minimum bridge guard can recruit a replacement if no resident has transferred.

The highest era of a completed building sets the watch’s uniform and the next wave. The era and creature lineup are saved at the start of each raid. Existing raids from older saves finish with their original skeletons. The presentation changes by era while outcome and casualty rules stay consistent.

| Era | Defenders | Monster pair |
| --- | --- | --- |
| Forest | Leather, leaf caps and carved oak boughs | Mossbacks and Redcaps |
| Medieval | Plumed steel helms, swords and shields | Bone Wardens and Hollow Sentries |
| Industrial | Brass goggles, steam packs and smoky single shots | Boiler Beetles and Cog Crabs |
| Modern | Blue helmets, headsets and rapid bursts | Volt Wasps and Storm Drones |
| Space | Sealed suits and cyan laser beams | Nova Rays and Star Jellies |

Next, test raid frequency, the quiet interval after casualties, accessibility of the report and whether trained defenses stay useful at high levels. Try additional approaches to the town only after checking routes, sight lines and performance.

## 3 · Two-week pacing and away earnings

Target Space no sooner than **56 unpaused foreground hours**, roughly two weeks at four active hours a day. Medieval, Industrial and Modern have earliest progression thresholds of 9, 18 and 32 active hours. Forest and Medieval each get about nine hours before the next era becomes eligible. Saves with a Medieval site already built or underway keep that progress and their recorded active hours. The normal district, building and prerequisite goals still apply and construction takes time after meeting a threshold. The fast-forward button and earnings while away do not advance this chapter clock. Preserve previously earned eras.

When GameOn is closed or hidden, earn **15% of normal work income for at most eight hours per local day**. Use the existing district budget split. Reconcile against a saved checkpoint and show the result on return; do not simulate extra raids, expeditions, construction, trade returns, career changes or XP. Account across local midnight and repeated shorter sessions without paying the same time twice. It is fine to check in briefly; there is no streak or punishment.

The 56-hour value is an eligibility floor, not the result of a two-week cohort playtest. Validate intermediate milestones with real players: four active hours per day, more visually distinct upgrades in later Forest, and whether any chapter feels like waiting for a timer. Keep 2× and 4× free during testing; the previously discussed future paywall remains a plan only.


## 4 · Prove Android reliability and free play

Bundle Vite's local `dist` in a Capacitor prototype. Confirm the permanent package ID before Play setup. Test native save recovery, offline first launch, suspend, force-stop, updates, storage exhaustion, audio focus, back navigation, touch targets, orientation and WebGL context recovery. Profile Forest and a dense Space town on budget and midrange phones. Record cold start, frame times, memory, heat and battery over a sustained session. Start with a budget-device target of 30 FPS.

**Pass when** a debug APK survives these checks on multiple phones. Run an ad-free, free internal playtest. Record first reveal, first change of district focus, next-day return and reasons for leaving through observed play and follow-up. Resolve stalls before testing sales. Decide audience, account scope and data handling before adding SDKs.

## 5 · Sell a look the player can preview

Keep all current Gold content earnable. The 40 Gold landmarks grant effects through `store-effects.js`, and Mystery Seeds produce random flowers. Selling Gold would indirectly sell both perks and chance. Keep real-money products separate from this economy.

**First offer to test** — A permanent **Lantern Festival** pack with a festival banner for the trail marker, roof trim and a matching hero cape. Preview the set on a recruited hero and in town, revert instantly and show the localized total price. Offer one free matching decoration. Keep earned dungeon trophies visually distinct. Verify identical paths, output, loot, trip time and defense with and without the pack. Test interest with a clearly labeled preview before producing more sets.

Keep all hero roles, recruitment, dungeon routes, loot and defense abilities earnable through play. Exclude paid random chests, rerolls, raid protection, power boosts and trip skips. Keep purchase prompts out of raids and loot reveals.

- Put optional themes in a separate shelf after the first reveal. Use a fixed list of contents and a one-time, non-consumable Play product. Keep the first session free of sales prompts. Defer ads, subscriptions and premium currency.
- Map stable product IDs to cosmetic IDs. Keep verified ownership separate from per-town equipped items. Fetch current prices from Play. Handle pending, cancelled and failed checkout, verify purchase tokens securely, grant once, then acknowledge. Reconcile on restart, restore, reinstall and refund. Cache verified access for offline use. Keep existing towns playable when billing is unavailable.
- Test only with Play license testers first. Exercise interrupted confirmation, duplicate callbacks, device change, revocation, and a save restored before the purchase. Revoking a skin must restore its default appearance safely. Recheck [Play Billing](https://developer.android.com/google/play/billing) and [purchase security](https://developer.android.com/google/play/billing/security). Confirm audience-appropriate purchase controls and approval for backend costs before enabling sales.

**Pass when** free and paying players progress identically, every paid item restores correctly, and testers understand the offer. Compare voluntary previews, purchases, refunds and return rates with the free pilot. Keep sales disabled until commercial rights and privacy review pass.

## 6 · Release in stages

Confirm the developer account, target API, testing requirements and audience in [Play Console](https://play.google.com/console/). Prepare the privacy policy, Data safety, rating, access instructions, ads declaration, store art and actual gameplay captures. If accounts ship, test isolated rules, ownership, deletion and recovery. Defer visits until privacy and reconnect checks pass.

Produce a signed AAB with protected signing material. Complete internal and applicable closed testing, resolve pre-launch findings and stage rollout. Pause rollout for save loss, billing errors or crash regressions. Launch the free experience first and enable the tested cosmetic offer after validating return play and commercial readiness.


### Medieval castle district and heritage

At 13.5 foreground hours, while the town is Medieval, masons survey an irregular enclosure that can cross district boundaries. They find a clear signature plot and check existing door and crop approaches, the main bridge-road gatehouse and smaller road crossings. Crowded existing layouts retain their buildings; a few conflicting wall sections may be omitted, or the survey deferred if there is no safe layout. A town that already passed Medieval does not get retroactive construction. The chosen outline, open sections, foundation and one of four signature landmarks are saved. Workers deliver stone, set up scaffolds and build the walls and landmark in stages. Away time does not advance the build.

In later eras prefer wall-free sites including reserves. Clear only the old stonework that conflicts with the selected project. The signature building and other heritage sites do not convert on an era change or make way for ordinary projects. For ranked wonders only, a higher authored historical value can retire a lower one on a fitting site after other legal sites were exhausted. The old record remains in storage as a discovery. Equal and unranked heritage remains protected. Heritage values are independent of cost and era.

### Gold Store and town planning

The top-bar Gold Store reuses all 40 Lumvee2 landmarks as cosmetic commissions paid with earned treasury gold, not real money. Classic perk effects do not apply in GameOn, and store builds do not grant normal district progression credit. Equipment has a placeholder department only. One order can wait for a crew; cancelling before work starts or losing all safe placement options returns the paid gold. On-site work uses the normal construction stages. Search open, owned land before clearing an obsolete unoccupied ornamental plot. Keep roads, protected structures, active jobs, working facilities and historic buildings intact. A completed landmark remains in place through era changes.

Forest keeps its organic lots. From Medieval, new builds prefer positions facing a road; Industrial, Modern and Space increasingly prioritise orderly rows, using the older free-placement search when a safe planned lot cannot fit. A rebuild preserves its existing site. No existing save receives an automatic town reshuffle.

### Recruited hero first-person town view

Open **Heroes**, then **First-person view** on a recruited hero who is available in town. Use the left-side floating joystick to walk and drag the right side to look. Desktop uses WASD and captured mouse-look, with drag and arrow keys as fallbacks. E uses the nearby action; Escape releases the mouse. Phones and tablets in portrait are prompted to rotate, with an option to continue in portrait. In either orientation the left joystick and right-side look gesture work together. **Town view** or Escape restores the map camera. Walking respects building footprints, visible castle walls, bridges, owned plots, and town limits. If a new building closes the current spot, the camera resumes from a nearby safe point. The hero’s own sleeves and hands swing low in view while walking, settle when still, and stay steady with reduced motion enabled. The camera does not bob. No camera data is saved. The mode reuses the town renderer, runs at normal walking speed regardless of town speed, and does not add combat, change hero gear, or modify dungeon controls.

### First-person resident favor preview

One optional delivery per town. Approach an outdoor resident showing the envelope marker and take their parcel. Follow the direction indicator to Coppercross Market and hand it over outside. The Journal records the thank-you once; no timer, resource rewards, job interruptions, or progression gate. Going back to town or reloading keeps the parcel. Existing saves open without the favor field.

### Rowan Cottage interior preview

In a Forest-era town, walk to the original red Rowan Cottage in first person and face the door until the small **Open** button appears. This loads one furnished room on demand. Walk around the furniture and approach Mira to use **Interact**. Face the same door from inside and use **Open** to return to the original spot in the street. There’s one nearby-action button for doors, residents, and parcel hand-off; desktop can also press E. First-person controls and the hero's hands are unchanged. The cottage is a local prototype: room position is not saved, and other houses, co-op visits, town jobs and parcels are unchanged.

### First-person raid spectating preview

If the selected hero is called to Westwatch, the camera moves to the actual defender’s eye position. Their sleeves and equipped weapon are visible while their full model is hidden only from that camera. The hero moves and fights on their own; the player can look around, but movement and interactions are suspended. Select **Spectate raid** from Heroes if a defense is already underway. After the hero is available again, the previous first-person position (including the cottage) and controls return. Raids, injuries, rewards, saves and dungeon rules use the same simulation as before.


### Townsfolk conversations preview

Use **Interact** near an awake outdoor resident or an off-duty Westwatch guard. Each resident has short lines based on their current job and activity, with named voices, seasonal or district-era lines, and no immediate repetition. Mira has several cottage greetings. Use everyday words and one or two short sentences per bubble, with light jokes that children can understand. Keep the market directions explicit. Conversations do not pause the simulation or change resources. After a greeting, a resident may offer the existing market parcel. The same button asks the player to **Take parcel** explicitly, so ordinary conversation never assigns a chore.

Keep all player-facing spoken lines, advice, and town event stories friendly to kids: simple words, short sentences, and the next action stated plainly. Apply the same care in English, Malay, and Chinese where Rowan already supports those languages. Keep names, requirements, rewards, and gameplay facts intact.

### First-person controls and Westwatch lantern favor

One action button and E operate the same named, visible target. Aim near a door, resident, or delivery point to see a small ring and an action such as **Open door**, **Talk to Mira**, or **Deliver parcel**. A closer resident behind the hero cannot take over the action. Dialogue leaves the player’s view where they aimed it. There is no new hotbar or jump control.

Touch turning is measured relative to the screen so portrait and landscape are consistent. **Look settings** adjusts mouse and touch sensitivity; mobile players can keep or skip the landscape reminder. These are device preferences, separate from town saves. During a raid the hero still moves and defends automatically through the same eye camera. A short message explains that looking remains available and confirms when walking returns.

At dusk a lantern appears on the west road. After picking it up, follow the route hint to the available Westwatch keeper. The player may keep the lantern after night ends or while the keeper is busy. The handoff records a thank-you in the Journal and the keeper lights the matching post with the existing guard animation. It becomes available again on a later evening, not repeatedly in the same in-game day. There is no timer, currency reward, new dependency, or effect on raid outcomes, dungeon controls, or district production.

### Private two-player first-person town visits

The main GameOn town has a separate **Co-op** button. Choose **Host a visit** and share the ten-character code or invite link. The guest chooses **Join a friend** (or opens the link), requests to join, and the host selects **Let them in**. After the town loads, the guest chooses **Walk in first person**. The host enters **Heroes → First-person view** as usual. Each device has its own character and view, and shows the other player's avatar when they share a space. The guest has keyboard/mouse or split touch controls, with the device's look and portrait preferences.

Guests can explore outdoors or use any finished building door with an existing first-person room: original Rowan Cottage, eight other Forest layouts, all 30 authored Medieval district variants, and the town’s completed castle landmark. Facing a door reveals Open door (E or touch) on either side. Show avatars and names only when both players are outdoors or inside the exact same building; either can leave independently. If a building changes during a visit, return the guest safely to the street. Open stalls, sites without room art, and dungeons get no room prompt. The guest cannot move furniture, talk to Mira, or trigger quests. Door use is a temporary change of space, not a saved world edit. The guest cannot touch the host's economy or place buildings; the host keeps their usual controls, including first-person solo interactions and raid behavior. The guest streams short, validated walking poses; the host sends bounded render-only town snapshots and its own walking pose. Neither peer sends account identities, the underlying save, resource balances, or Journal entries. A guest never opens the local save while visiting. Ending or losing a visit clears the remote avatar; return home uses the player's own save.

The first phase uses the existing vendored PeerJS/WebRTC transport in a distinct GameOn namespace. No new dependency, custom signalling deployment, paid relay, Firebase writes, persistent room list, mic, or chat. After this protocol update, both players reload and use a fresh invite rather than reusing an earlier room code. Same-Wi-Fi is the simplest practical test; success across every pair of networks is not guaranteed. Classic visit mode is unchanged.

The Co-op host panel and guest join form have an optional nickname, up to 20 characters. It is remembered on that device separately from the town save, shared only with the other player in that visit, and replaces their generic name tag outdoors and when both are in the same building. A blank nickname keeps Host or Guest. The host sees the guest nickname with the approval request; no account or real name is required.

### Personal cottage and garden
- The player starts with an owned cottage on a reserved fenced plot. The front gate is walkable; the fence and house stay solid.
- The first decoration catalog has garden/exterior and interior tabs and 12 purchases with personal wages. Owned items can be put away or moved without spending. Legacy fitted slots remain compatible with saved layouts.
- Keep the personal home and purchases on the resident save. No town treasury, money requirement for owning a home, or guest editing.

Each district skill levels once per 10 completed jobs in that district. Repeating a job counts; separate job steps do not.

The bed in the private cottage is optional first-person furniture: approach it and select **Lie down**, then **Get up** or press **E** to return to the same standing spot. Rest never advances or pauses the town clock, changes wages, or saves a sleeping position.

### Resident job animation and classroom
- Each field step pairs an appropriate hand motion with a visible outcome: mining reshapes the rock and breaks off pieces, woodcutting scatters splinters and sways the tree, sweeping scatters leaves, the fair raises bunting, watering splashes, delivery jobs carry and set down props, and patrols mark checked spots. Work art is bounded and respects reduced motion. It is visual only and does not change budgets or payout rules.
- Owlcrest also offers a short arithmetic class. The resident enters the schoolhouse, takes a seat and answers **one Hard question** using MiniSTEP’s arithmetic generator, sourced from `tanjbmath/kids/js/app.js` (blob `4a25488727b689327fdd115d945bdab5401638d9`). Only Hard is available in the classroom. One correct answer pays wages and advances Knowledge once; a mistake can be retried without penalty. The classroom does not open MiniSTEP’s difficulty selector or contact student services.

### Classroom rounds, resident inventory and visiting work
- Owlcrest uses a ten-question MiniSTEP Hard round with 10/5/0 scoring (first try, retry, missed). A completed round needs 70/100 to pay the job once or advance Knowledge.
- Player shows equipped items, wardrobe selections, and one skill level per district. Personal Store sells cosmetic equipment and house/garden decorations, using only earned wages. Purchases are stored until equipped from Player or placed with Decorate at home.
- Guests still explore and enter shared buildings. The visitor work board lets guests complete the host town's task locations while saving wages and district work credit only on their device. No store, decorating rights, remote save mutation, or transfer of anyone's purse. Visit jobs use base pay; guest work credits count toward future district skill levels in the guest's own town.

### Zodiac flower collection
- The personal Store sells all 24 original Chinese and Western Zodiac flowers from Lumvee2 for 110 personal gold each, with six flowers unlocking per all-skill tier (Lv 3, 5, 7 and 9), without random seed packs or time gates. The fifty ordinary Fernbank varieties stay in the previous flower collection.
- Use Decorate → Flowers to plant purchased flowers where you aim in the cottage garden. Moving or swapping an owned flower is free. Flower ownership and planted positions save with the cottage. Load on demand from the existing compressed Fernbank asset bundle; new decoration stock does not modify any legacy seed or town balance.

### Shop rarity gates
- Starter goods need no skill unlock. All nine skills must reach Lv 3, 5, 7 or 9 for each successive tier. Nine starter choices, then 12 items at each of the four tiers, including six Zodiac flowers per tier. The shop uses the lowest skill, not the average, and explains the required level before purchase. Existing ownership, house placement, and equipment remain valid.

### Aim-to-place décor
- Open Decorate in the cottage or garden, choose an owned item and aim down. A green footprint means the item fits; a red footprint is blocked. Confirm places it at that coordinate and Cancel does not move anything.
- Floor, garden ground and reachable flat furniture surfaces are supported. A raised spot must fit the full footprint without overhang; tall items also need vertical clearance. Keep walls, fixed furniture, other décor, doors and the garden gate clear. Move or store items freely without repurchasing. Save both old fitted slots and new positions; navigation uses current solid decorations.

### Resident riverbank fishing

- In the main campaign, walk to an open riverbank in first person and look toward the water. **Cast line** uses the existing tap/E action; the float splashes and bobs, and **Reel in** appears on a bite. Walking away or switching view puts the rod away. The town continues as normal.
- First version: only river perch, with a personal catch count in **Player**. No rod purchase, bait, wages, skill changes, quests, or guest fishing. Repeat as often as desired; missing a bite has no penalty. Assets reuse the existing town fishing rod, float and fish. Nothing new loads until the player looks at a usable bank.

### Optional resident story: Riverside Landing

Moss points out the town's small river project. The Journal is also available in first person. Its compact card shows a short town update, one optional instruction, and three distinctly framed choices. Picking a job closes the Journal and shows directions in first person without a guide or map button. Bringing timber, delivering a market crate, or planting flowers are three alternative contributions. Each leaves different dressing at the landing; the town opens it on its own after 160 foreground seconds from the chapter's start, even if the resident never helps. There is no deadline. Contributors can come back to collect the cottage's Riverside sketchbook once. The landing has a clear spot for the existing river-perch fishing, not a separate fishing system. The chapter does not affect town funding, era gates, job pay, skill levels, shop prices, or guest permissions.

Riverside Landing starts the Forest template. More chapter cards use the same status → optional instruction → three coloured choices pattern. Select a town story from the Journal once more than one is available. Choosing a job starts one first-person route, whether the player was viewing from above or walking. Switching chapters keeps earlier progress; an unfinished delivery can be resumed. Closing without choosing adds no work.

- **Forest Harvest Fair:** Opens for play after eight foreground minutes (or on an older save that has already reached Medieval). Help Lantern Green by bringing barley, hanging bunting, or setting out flowers. Contributors can take home a Fair Day Mug.
- **Medieval Market Day:** Becomes available once the first Medieval building opens. Take a crate to Coppercross, hang the market flag, or set out baskets. The keepsake is a Market Day Basket.
- **Castle Welcome:** Appears after the castle finishes, not when construction starts. Take supplies to the castle gate, raise a banner, or set out flowers. The keepsake is a Castle Welcome Book.

The town gets each event ready on its own. Helping leaves a small visible contribution and earns one placeable keepsake once the event opens. Use existing assets and job gestures; no added runtime dependency or paid rewards. Once available, a story stays in the Journal, so a player does not have to complete it before an era ends. Industrial, Modern and Space each have 10 optional stories and three choices per story, released as more buildings reach the era (1, 3, … 19 buildings). Time also opens later cards at one-hour intervals after the relevant minimum era time, once its first building exists. Moving to a later era releases earlier offers. A town already past Medieval without a castle can finish the two welcome stories at Westwatch. Town advancement must never depend on completing a story.

### Forest and Medieval story portfolios

Each of these two eras has ten optional story quests, three alternative ways to help per quest. Offers are staggered by existing town maturity and completed buildings, not by the player clearing another quest. Earlier offers stay available after an era change. Castle Welcome and the Castle Courtyard Fair still require a real finished castle. The short Journal card and one-tap first-person route apply to all 20; only one route is active and switching keeps the work already done.

- **Forest:** Riverside Landing, First Hearth, Forest Harvest Fair, Fernbank Seedlings, First Sack of Flour, Books for Owlcrest, Willowrest Care Basket, A Light for the Bridge, Timberworks Rest Bench, Village Send-off.
- **Medieval:** Medieval Market Day, The Mason’s Mark, Light at Owlcrest, Lantern Green Guests, A Fair Measure, Clean Supplies, Hearthside Weavers, Castle Welcome, Gatekeeper’s Round, Castle Courtyard Fair.

### Repeatable paid work: gather, process, hand in

All 11 paid jobs include a clear final handoff. Examples: chop the logs, carry them to the Woodcutters’ Shop, saw the planks, then deliver the plank stack to the Timberworks lead. Mine and sort stone into a crate; gather and stack barley and check the tally; hang bunting and inspect it; sort and pack supplies; or finish a patrol and hand in its report. Hard arithmetic still uses a full ten-question round and a 70/100 pass, but a pass prepares the class sheet and does not pay until it is handed in. Work is saved between steps. The original partway indices, existing gold and district skill credit survive migration. Award the existing wage and one skill credit only once on handoff. Guests use the same processing steps and hand in to the visible district lead or the district's visitor desk if older or filtered snapshots omit that lead; the host save remains read-only. Quest keepsakes and fishing remain separate from wages. While a paid job is active, the first-person guide only shows that job; the selected story step and its supplies stay saved. The story guide automatically comes back after hand-in or if the player leaves the job. District leads usually stay beside a familiar outdoor landmark, take short nearby walks, and return to the same post. They still occasionally do their normal work; the Westwatch lead leaves the post when called into a raid. The job guide follows a visible lead accepting the handoff, or points to the regular meeting spot while no one is available.

### Resident progression preview

- District mastery adds separate commissions at levels 3, 5, 7 and 9 in each of the nine districts. Higher commissions add inspections, plan reading and multi-stop preparations, with reusable tool props, specialised gestures and a hand-in. Starter jobs remain repeatable; guest jobs retain the existing catalogue.
- The Personal Store offers independent three-step cosmetic cottage and garden upgrades and new furnishings and clothing. Existing prices and the 110-gold Zodiac set are unchanged.
- River fishing has six species to discover; rods bought with personal gold widen the bite window and unlock additional seasonal fish. The Player panel records catches, including previous River perch.

### Natural gathering in town

Look at reachable natural vegetation or rocks in first person. Three axe hits drop two logs; three pickaxe hits shrink and chip a rock until it drops stone. Pick the resources up separately to add them to the Player bag. Short grass and weeds pull out in one action. All regrow on the town clock; no resource action pays gold. Camp rings, district work nodes, buildings, planted home decorations, and town construction remain protected. Visitors keep the existing read-only town and paid visitor tasks; open-world gathering and Fernbank weeding are owner-only. Fernbank’s paid job asks for three real weed patches and a report before the lead pays. Fish cards have six original lightweight illustrations.
