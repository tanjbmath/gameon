# GameOn · From first shipment to a living Space town

**First playable goal** — A new player follows a worker, sees a cart leave Coppercross, chooses where to invest the proceeds, and watches a surprise take shape. On return, the same workers use what they built. A player can reach Space solo, offline, and for free.

The [owner's roadmap](PLAYSTORE_ROADMAP.md) sets the direction. The mechanics, pacing and offers below are proposals to test. The current browser game still requires MiniSTEP to upgrade districts. It has an earned Gold Store and no real-money checkout.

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

## 3 · Make returning worthwhile

Prototype four hours of capped progress. Save a checkpoint time and revision. On resume, settle elapsed production and paid jobs once, respecting supply, capacity and trade. Persist results and the new checkpoint atomically before showing a short recap. Offer **Show me** to jump to a finished site. Keep shows and incidents in active play. Fernbank already uses a real-time bloom deadline.

**Pass when** zero time, a short break, overnight absence, rollback, simultaneous resumes, interrupted writes and repeated reopen all produce bounded rewards. Verify garden timers advance once, Design mode stays paused and no absence causes damage.

## 4 · Prove Android reliability and free play

Bundle Vite's local `dist` in a Capacitor prototype. Confirm the permanent package ID before Play setup. Test native save recovery, offline first launch, suspend, force-stop, updates, storage exhaustion, audio focus, back navigation, touch targets, orientation and WebGL context recovery. Profile Forest and a dense Space town on budget and midrange phones. Record cold start, frame times, memory, heat and battery over a sustained session. Start with a budget-device target of 30 FPS.

**Pass when** a debug APK survives these checks on multiple phones. Run an ad-free, free internal playtest. Record first reveal, second voluntary commission, next-day return and reasons for leaving through observed play and follow-up. Resolve stalls before testing sales. Decide audience, account scope and data handling before adding SDKs.

## 5 · Sell a look the player can preview

Keep all current Gold content earnable. The 40 Gold landmarks grant effects through `store-effects.js`, and Mystery Seeds produce random flowers. Selling Gold would indirectly sell both perks and chance. Keep real-money products separate from this economy.

**First offer to test** — A permanent **Lantern Festival** pack with a lantern arch appearance, roof trim and a matching citizen cape. Let players preview the entire set in their own town, revert instantly and see the localized total price. Offer one free matching decoration. Reuse existing footprints and wardrobe attachment points. Verify that collision, paths, output, luck and timers match the default look. Test interest with a clearly labeled preview before producing more sets.

- Put optional themes in a separate shelf after the first reveal. Use a fixed list of contents and a one-time, non-consumable Play product. Keep the first session free of sales prompts. Defer ads, subscriptions and premium currency.
- Map stable product IDs to cosmetic IDs. Keep verified ownership separate from per-town equipped items. Fetch current prices from Play. Handle pending, cancelled and failed checkout, verify purchase tokens securely, grant once, then acknowledge. Reconcile on restart, restore, reinstall and refund. Cache verified access for offline use. Keep existing towns playable when billing is unavailable.
- Test only with Play license testers first. Exercise interrupted confirmation, duplicate callbacks, device change, revocation, and a save restored before the purchase. Revoking a skin must restore its default appearance safely. Recheck [Play Billing](https://developer.android.com/google/play/billing) and [purchase security](https://developer.android.com/google/play/billing/security). Confirm audience-appropriate purchase controls and approval for backend costs before enabling sales.

**Pass when** free and paying players progress identically, every paid item restores correctly, and testers understand the offer. Compare voluntary previews, purchases, refunds and return rates with the free pilot. Keep sales disabled until commercial rights and privacy review pass.

## 6 · Release in stages

Confirm the developer account, target API, testing requirements and audience in [Play Console](https://play.google.com/console/). Prepare the privacy policy, Data safety, rating, access instructions, ads declaration, store art and actual gameplay captures. If accounts ship, test isolated rules, ownership, deletion and recovery. Defer visits until privacy and reconnect checks pass.

Produce a signed AAB with protected signing material. Complete internal and applicable closed testing, resolve pre-launch findings and stage rollout. Pause rollout for save loss, billing errors or crash regressions. Launch the free experience first and enable the tested cosmetic offer after validating return play and commercial readiness.
