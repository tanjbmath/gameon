# GameOn · From first shipment to a living Space town

**First playable goal** — A new player follows a worker, sees a cart leave Coppercross, chooses where to invest the proceeds, and watches a surprise take shape. On return, the same workers use what they built. A player can reach Space solo, offline, and for free.

**After the first build** — Recruit a hero in place of the chieftain, send townspeople beyond Alderbrook to explore dungeons, and watch the town rally when monsters attack. Sending the best defender away means trusting the neighbours to protect their own district.

These additions extend the [original roadmap](PLAYSTORE_ROADMAP.md). The roles, encounters, pacing and offers below are proposals to test. The imported browser game still has its roaming chieftain, MiniSTEP upgrades and earned Gold Store. Heroes, dungeons, raids and real-money checkout are planned.

## 0 · Establish an independent baseline

GameOn branch `import/lumvee2-game-plan` joins GameOn `80b1440` and [Lumvee2 main at 821a736](https://github.com/tanjbmath/lumvee2/commit/821a736e41e038117d4381af045294ab943f012c) in merge `58b845e`. All 714 source files, including 190 GLB/GLTF files, match at that merge. The only extra file is the original roadmap. Subsequent documentation and CI changes direct work here and disable inherited Pages publishing.

**Local baseline at 58b845e** — Node 24.22.3, npm 11.19.1. Clean install and Vite build passed with a large-chunk warning. Of 426 tests, 425 passed and the Firestore rules test skipped because no emulator was running. A fresh Chromium guest opened the built Forest town, wardrobe and district directory with external requests blocked. The development Space fixture displayed 56 sites across eight districts. This was a rendering and navigation check.

At 960 × 540 with headless SwiftShader and tests running, Forest became ready in 9.5 seconds and the Space fixture in 43.1 seconds. The animation samples yielded just three frames in 7.9 seconds and one in 33.2 seconds respectively. These timings describe the cloud runner only. Repeat on phones in phase 4.

**Before distributing a build**, give GameOn its own guest, pending checkpoint and music keys, app identity, OAuth configuration, PeerJS labels and invite IDs. Default to guest play. Keep the Family Lodge, profile deep links and visits unavailable in release builds until separately enabled with GameOn services. The emulator flag only affects local development. Check built assets and network requests for original endpoints, and verify a seeded Lumvee2 save remains byte-identical. Treat any migration of real users as a separate decision.

Start the commercial rights inventory now. Record source, author, license evidence, permitted redistribution, attribution and edits for models, textures, art, fonts, audio and bundled libraries. The [six music masters](public/music/credits.md) are documented for the current free, noncommercial game. Obtain commercial clearance or ship replacements before monetization.

## 1 · Make the first ten minutes playable without a quiz

| Moment | What the player does | What changes in town |
| --- | --- | --- |
| Arrival | Follow Moss or another available worker. Skip the hint freely. | See an actual task finish and materials move. |
| First earnings | Watch a shipment or return directly to a ready district. | The cart pays Gold. A district icon lights up when both budgets cover a project. |
| First decision | Choose a ready district, inspect the price and tap **Commission**. | A crew delivers materials. The result stays hidden until the reveal. |
| First payoff | Follow a citizen using the result. Pick the next improvement or rearrange the town. | A visible benefit, a new discovery and a clear next goal survive reload. |

Start with one standard commission. A shipment or task can prompt Rowan to suggest a project, but watching it is optional. Measure how long it takes to go from the starting 34 Gold to the current 110 Gold and 54 district resource requirement. Tune income and the first quote if players stall.

1. In `src/settlement/main.js`, replace both district entry points, the tutorial shortcut, iframe, message handler and challenge help. Keep the district picker, camera focus, in-world reveal and localized Rowan hints.
2. Extract a commission operation from `simulation.js` around `upgradeCost`, `canUpgrade`, `settleLesson` and its spending branches. Recheck price, district availability and placement inside the transaction. Commit a unique request ID, deduction, resolved outcome and job or immediate reward together. A failed write must recover without spending or rerolling.
3. Remove score inputs from `rarity.js`, `modern-discoveries.js`, `space-landmarks.js`, recruitment, duration and finish selection. Preserve guaranteed finds, one-time blueprints, reserved plots, stored buildings and conversion priority.
4. Migrate version 9 saves with pending jobs intact. Replace lesson-history checks in `first-play.js` and `town-event-cycle.js` with commission and completed-development state. Preserve existing tutorial completion and shows. Keep old IDs readable for deduplication.

**Pass when** a fresh guest with all external traffic blocked can finish the first project within ten minutes, close mid-build, resume and commission again. Test repeated taps, stale tabs, full plots, insufficient funds and write failures. Verify one debit and one outcome, including after reload.

## 2 · Give every era a reason to stay

Prototype three approaches after the first reveal. **Efficient** saves Gold but takes longer. **Rapid** finishes sooner at full cost. **Innovative** spends more district resources for better discovery odds when eligible. Quote the actual trade-off before confirmation. Hide irrelevant options for guaranteed conversions. Compare against the single-button version and keep only choices that players understand and use.

| Chapter | Player goal and visible payoff |
| --- | --- |
| Forest | Turn the first deliveries into a working village. Spread projects across districts to reach Woodland Village, then grow into a thriving town. |
| Medieval | Start in Owlcrest. Choose housing for the industry route or stewardship for the farming route. Watch familiar buildings rebuild in place. |
| Industrial | Develop Timberworks and Coppercross. See the freight train take over a functioning trade route. |
| Modern | Complete a district skyline, hunt optional civic discoveries and cultivate Fernbank's garden. |
| Space | Rebuild the observatory, finish self-chosen district collections and compose a personalized town. Keep open-ended play after the last conversion. |

Use `progression.js` as the baseline. Simulate ordinary income across all eight districts and multiple random seeds. Record time blocked by Gold, local resources, land and prerequisites. Test Forest's 40-project readiness and Space's 36 distinct Modern sites with at least three per district. The existing capacity test grants large balances, so it cannot establish pacing. Keep rare finds, purchases and daily attendance optional.

**Pass when** guest saves reach every era through normal production, mixed-era layouts remain valid and a returning player can identify their next goal. Observe players on short and repeated sessions before expanding the catalogue.

**Playable art prototype** — The [Lantern Hollow development scene](preview/lantern-hollow/index.html) stages three heroes, a farmer, two routes through the Star Vault, an automatic or player-directed defense and two collectible models. See the [asset inventory](src/assets/lantern-hollow/ATTRIBUTION.md). It uses temporary choices and scripted scenes. The persistent roster, travel simulation, occasional raids in the main town and save migration remain implementation work.

### 2A · Replace the chieftain with recruits

Prototype this after the first quiz-free commission, before balancing later eras. When a town reaches Woodland Village, travellers arrive at a trail marker by the town entrance. Tap the marker to choose a first hero for free and see how to recruit the others. The existing Travellers’ Hall can host the group once built. Keep the marker available if the hall is missing or stored. A player can eventually recruit all three in any order.

| Hero | Away in a dungeon | Home during a raid | Later recruitment goal |
| --- | --- | --- | --- |
| Scout | Spots a hidden path to a map fragment | Warns the district early so fewer workers leave their jobs | Complete a Coppercross shipment |
| Guardian | Keeps the party together through a tougher room | Rallies neighbours to drive monsters back faster | Finish a Hearthside project |
| Keeper | Deciphers a seal to recover a decorative relic | Lights a protective ward over a worksite | Finish an Owlcrest project |

Count prior accomplishments. Give each hero a short personal story, an earned title and a pennant at the meeting point after their first successful outing. Let players track an available hero on the map or inspect the expedition of an absent one.

Retire the chieftain model's roaming role, introduction, name prompt, follow button and visitor title. Carry a returning player's chosen name and equipped look to their first recruit. Preserve every owned item in a shared wardrobe, including before recruitment. Reuse the outfit-compatible rig for the first prototype. Check every slot on alternate rigs before shipping them. Keep visitor appearances cosmetic and private names local.

**Pass when** a new town has no chieftain, an old save can recruit exactly once without losing its look or Gold, and a hero can be followed at home or located on a trip. Keep heroes separate from the district workers assigned by `recruits.js`.

### 2B · Send a party beyond the town

**First outing — Lantern Hollow.** Tap a trail marker beyond the last houses. Pick one hero and up to two available adult residents. Preview the route, estimated return, possible finds and which work will slow down. A farmer can identify a rare bloom, while a miner can uncover a side chamber. Keep a hero-only route available when the town is short-handed.

1. **Depart.** Wait for the current delivery to finish. The party meets at the trail marker and walks out together. Absent workers stop producing. Reserve their jobs and protect essential staffing so a town can always recover.
2. **Explore.** Follow the party through a small animated cutaway, or stay in town. At a fork, choose the glowcap grove for garden discoveries or the sealed gallery for a relic. Preview each route before departure and set a default so the party can continue unattended. Show a distinct response to the party's skills in each room.
3. **Return.** A party that retreats brings back its secured finds. On success, watch the group carry a chest home, unload and rejoin town life. A returning player can replay the highlights. Credit the haul even if the scene is skipped.

| Find | How it changes Alderbrook |
| --- | --- |
| Guaranteed supplies | Grant a small amount of Gold or an existing district resource. Show any capacity limit before departure. |
| Route discovery | Collect map fragments toward a guaranteed new chamber. A completed map gives the player another destination. |
| Rare trophy | Place a glowcap lantern or an engraved arch in town. Convert repeats into progress toward an undiscovered design. |
| Hero keepsake | Unlock a wearable badge or cloak through a named feat. Let the player see it on the next trip. |

Start with one party and one short dungeon. Use the existing garden unlock for plantable rewards. Offer a display specimen before then. After testing replay value, extend the same system through Medieval catacombs, Industrial tunnels, a Modern underground station and a Space-era moon vault. Keep the old Forest Expedition entry retired and its saves separate.

**Pass when** different party choices visibly change a run, a resident cannot work in two places, and reward totals survive a skipped return scene, reload and second tab. Compare earnings with the work forgone. Keep normal district production useful and every era reachable without a rare drop.

### 2C · Let the town fend off monsters

**First raid — The bell at Sunmeadow.** After Woodland Village, an occasional pack of mischievous monsters crosses the field boundary and heads for the harvest. The bell rings, farmers gather baskets, neighbours form a line and defenders drive the creatures back. Watch the pack retreat and the workers carry the harvest home. A hero at home adds their signature action. A hero underground stays underground.

Give the player one optional decision. **Protect the fields** keeps the harvest moving while the square quiets down. **Rally at the square** ends the attack sooner but briefly pauses the harvest. Villagers choose a safe default when left alone. A strong response earns a small trophy. A slow response ends with a short cleanup, followed by automatic recovery. Keep homes, people, existing stock and permanent progress safe.

Schedule attacks only during active play with a quiet interval between them. Respect the two-event limit in `town-incidents.js`, defer during other emergencies, and reserve the slot across `town-event-cycle.js` and `simulation.js`. Pause in Design mode and during suspension. Never queue missed raids. Restore interrupted tasks at valid destinations without repeating a delivery or paying twice.

**Pass when** an unattended town with every hero away can recover, a hero at home visibly helps, and a saved mid-raid town resumes once. Test a crowded layout, blocked route, concurrent shipment, departing party and reduced motion.

**First playable expansion test.** Recruit the Guardian, send them and a farmer into Lantern Hollow, trigger a controlled Sunmeadow raid while they are away, then reload before the party returns. Verify the villagers resolve the attack, the farmer resumes one job, and the player can place one recovered trophy. Repeat with the Guardian at home to compare outcomes. Trial the [bundled hero, creature and dungeon models](src/assets/forest/ATTRIBUTION.md) for scale, motion and mobile cost before commissioning new art.

## 3 · Make returning worthwhile

Prototype four hours of capped progress. Save a checkpoint time and revision. On resume, settle elapsed production and paid jobs once, respecting supply, capacity and trade. Persist results and the new checkpoint atomically before showing a short recap. Offer **Show me** to jump to a finished site. Keep shows and incidents in active play. Fernbank already uses a real-time bloom deadline.

For an expedition, persist a unique trip ID, party IDs, selected route, encounter state, resolved finds and last settled time. Split offline production at the return time so workers contribute only while home. Save the reward grant and party release together. Allow the dispatched trip to finish once while away. A new trip needs a new dispatch.

**Pass when** zero time, a short break, overnight absence, rollback, simultaneous resumes, interrupted writes and repeated reopen all produce bounded rewards. Verify garden timers advance once, Design mode stays paused and no absence causes damage.

## 4 · Prove Android reliability and free play

Bundle Vite's local `dist` in a Capacitor prototype. Confirm the permanent package ID before Play setup. Test native save recovery, offline first launch, suspend, force-stop, updates, storage exhaustion, audio focus, back navigation, touch targets, orientation and WebGL context recovery. Profile Forest and a dense Space town on budget and midrange phones. Record cold start, frame times, memory, heat and battery over a sustained session. Start with a budget-device target of 30 FPS.

**Pass when** a debug APK survives these checks on multiple phones. Run an ad-free, free internal playtest. Record first reveal, second voluntary commission, next-day return and reasons for leaving through observed play and follow-up. Resolve stalls before testing sales. Decide audience, account scope and data handling before adding SDKs.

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
