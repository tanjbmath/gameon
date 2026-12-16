# Lumvee: Epochs — Google Play release roadmap

Recorded: 2026-12-16. Status: planning only; no game code has been imported or changed yet.

## 1. Project boundary and objective

- Source: [tanjbmath/lumvee2](https://github.com/tanjbmath/lumvee2), branch `main`. Reviewed source baseline: `821a736e41e038117d4381af045294ab943f012c`.
- Destination: [tanjbmath/gameon](https://github.com/tanjbmath/gameon). All work on the new standalone game and Android release must happen here, not in the educational source repository.
- Primary goal: publish a polished, gameplay-driven 3D cozy idle civilisation builder on Google Play. iOS is a possible later project, not a launch dependency.
- The owner has decided that district advancement must no longer require educational quizzes. Specific replacement mechanics below are proposals to validate, not approved final specifications.
- Retain the game's defining experience: easy to play, fascinating to watch. Preserve the living world, evolving architecture, citizen activities, mystery construction, collections and customisation. Avoid a generic tapping marathon, combat detour or complicated economy.

## 2. Phase 0 — import the source safely

- [ ] Clone/import the complete Lumvee2 source into this repository as its own independently developed codebase, including binary GLB/GLTF models, textures, audio, attribution files, tests and lockfile. Preserve the source commit reference and preferably Git history; do not use a submodule as a substitute for a standalone copy.
- [ ] Preserve this roadmap when importing; do not overwrite destination history or force-push. Keep the original repository and its existing deployment unchanged.
- [ ] Read the imported AGENTS.md in full, then adapt the destination project's instructions and README to the new non-educational purpose. Retain the original safety, quality, licensing and regression-prevention requirements. Forest Expedition remains retired unless separately approved.
- [ ] Establish a clean baseline with the repository's supported Node version, `npm ci`, `npm test`, and `npm run build`. Run the browser build and capture early/mature-town screenshots and performance baselines.
- [ ] Before connecting the imported game to live services, isolate its Firebase project/configuration, Firestore data, local save namespace, OAuth configuration, deployment URL and private-visit identifiers from the original Lumvee2. Do not deploy rules or migrate users/data to the original project's backend. Never commit signing keys, passwords or service-account credentials.
- [ ] Review copied GitHub Actions workflows before enabling release/deployment jobs; ensure only the intended destination is used.

## 3. Existing strengths — preserve, do not rewrite

Repository inspection confirms Three.js, JavaScript, Vite, Firebase Auth/Firestore, browser localStorage, PeerJS/WebRTC and Node's test runner. Existing architecture has separate settlement simulation, progression, presentation and persistence modules. It includes five eras (Forest, Medieval, Industrial, Modern, Space), eight interdependent districts, citizen work routines, mystery construction, trade and transport, seasonal scenery, land/design mode, avatar wardrobe, 40 Gold Store landmarks, 120 additional town shows and a 74-flower collection. Keep established assets, mechanics and visual quality unless a documented change is required.

The main gap is an engaging gameplay and return loop, not the quantity of buildings. Prioritise improving the first ten minutes and progression pacing over expanding the catalogue.

## 4. Phase 1 — replace educational progression

- [ ] Trace `src/settlement/simulation.js` (`canUpgrade`, `upgradeCost`, `settleLesson`, project spending and reward paths), `progression.js`, `lessons.js`, `main.js`, `first-play.js`, rarity/tuning, relevant UI and save/tests before modifying anything.
- [ ] Remove mandatory MiniSTEP quiz selection, external iframe and completion-message dependency from district advancement. Replace quiz tutorial hints, labels, help text and other educational-only UX appropriately. Retain unrelated optional world flavour unless it conflicts with the new design.
- [ ] Extract/reuse a neutral project-commissioning transaction instead of duplicating construction or fabricating quiz scores. Preserve resource checks, one active project per district, duplicate-request prevention, atomic spending/job creation, unlock prerequisites, discoveries, rare outcomes, recruits, finishes, blueprints and building placement. Update save schema safely; preserve earned buildings, jobs, inventory and milestones.
- [ ] Design and prototype a gameplay-based alternative: district requests tied to real existing work (harvests, production, shipments, construction, research, care). Avoid forcing repetitive tasks or stacking unnecessary gates on top of resource costs.
- [ ] Consider three understandable construction strategies: efficient (lower cost), rapid (shorter construction), innovative (better discovery chances). Existing quiz performance modifiers offer a starting point, but recalibrate costs, timing, weights and reward guarantees; no single strategy should dominate. Exact mechanics and numerical tuning require playtesting.
- [ ] Keep mystery construction and visible workers as central rewards. Keep solo progression viable with no login, quiz or multiplayer requirement.
- [ ] Add/adjust regression tests for eligibility, costs, double taps, insufficient resources, all era transitions, full plots, rare/guaranteed discoveries, save/reload and existing project completion.

Proposed loop: collect/produce → choose district development → commission a project → watch construction → discover a building → improve the economy → unlock the next era → personalise and return.

## 5. Phase 2 — gameplay pacing and offline progression

- [ ] Make first-session onboarding simple and give players an early satisfying project; test short-, medium- and long-term goals and balance all eight districts.
- [ ] Evaluate capped offline production and construction (initial proposal: 4–8 hours maximum, subject to tuning). Compute deterministic elapsed-time rewards on resume, not background rendering. Respect storage capacity, production bottlenecks, active jobs and trade dependencies. Do not charge absent players for random incidents.
- [ ] Prevent double claims, clock rollback abuse and concurrent-session lost updates. Keep ambient events active-play only. Preserve special real-world garden timers and avoid applying elapsed time twice.
- [ ] Keep Firestore operations bounded and cost-effective. Existing revision/checkpoint safeguards must survive any change. No unnecessary listeners or high-frequency cloud writes.
- [ ] Playtest economy across eras, including potential deadlocks, excessive waits and progression without paid items. Offline advancement is a product recommendation, not a Play Store requirement.

### First planned monster encounters

- [ ] Prototype **Moss Hopper** (Forest), **Scrap Golem** (Industrial), and **Spore Floater** (Space) as optional town encounters. The owner accepted their in-engine visual direction; the models and encounter mechanics are not yet integrated. See the [first planned monster set](GAMEON_DESIGN_REFERENCES.md#first-planned-monster-set) for visual and movement notes.
- [ ] Keep encounters separate from mandatory district progression and avoid penalties while offline. Validate readability beside citizens at normal town zoom and profile them on a physical Android phone before expanding the [five-era roster](GAMEON_DESIGN_REFERENCES.md#monsters-across-all-five-eras).

## 6. Phase 3 — Android packaging and native reliability

- [ ] Keep Three.js/Vite initially; do not rewrite in Unity/Godot unless device benchmarks demonstrate a material blocker. Prototype Capacitor with the built `dist` assets bundled locally rather than wrapping the hosted GitHub Pages URL.
- [ ] Select and confirm a permanent Android application ID before publication. Configure supported Android SDK, compatible Capacitor/Gradle versions, version codes, app name, icons, splash screen and release signing. Landscape-first is a proposal; test orientation, safe areas and screen sizes.
- [ ] Implement reliable native local persistence (e.g. appropriate native file/SQLite or Preferences storage after evaluating save size), migration and recovery; preserve transactional ordering and conflict detection. Test force-stop, app restart, upgrade, interrupted writes and low-storage scenarios.
- [ ] Adapt or defer the optional Family Lodge Google sign-in: the current browser popup is not suitable as-is for an embedded WebView. Use a supported native/system-browser flow and isolate the backend. Verify Firestore security rules with emulator tests. Provide full account/data deletion if accounts are offered; child profile deletion alone is insufficient.
- [ ] Test Android suspend/resume, back navigation, audio focus, WebGL context loss, offline launch, reconnect and private visits. Consider deferring online visits if network reliability or audience safety cannot be verified.
- [ ] Optimise the existing renderer rather than replacing it: capped pixel ratio, instancing, shadow update controls, lazy assets and disposal are already present. Profile a dense Space-era town on real devices; adjust shadows, draw distance, animation budgets and loading only based on measured bottlenecks.
- [ ] Suggested quality targets (not store mandates): stable 30 FPS on budget devices; 30–60 FPS on midrange; 60 FPS where practical on flagship devices. Check memory growth, heat, battery usage, load times, touch responsiveness and save reliability. Test more than one Android phone.
- [ ] Generate a debug APK for physical-device testing, then a signed Android App Bundle (AAB) for Play Console. Keep the upload key backed up securely and use Play App Signing as required.

## 7. Phase 4 — publication readiness

- [ ] Confirm developer account type, identity/device verification, registration fee and current target API/testing requirements directly in Play Console. New personal accounts may need 12 opted-in closed testers for 14 continuous days and a production-access application; verify eligibility and current thresholds before scheduling.
- [ ] Determine genuine target age groups based on the finished game. Removing quizzes does not automatically remove children's/Families policy obligations. Evaluate private visits, account flows, SDKs and any future ads against the actual declared audience.
- [ ] Prepare public privacy policy, Data safety form, content rating, target audience declaration, app access/reviewer instructions, ads declaration and account deletion URL/flow if applicable. Inventory all data collection, SDKs and network connections.
- [ ] Audit licensing and redistribution rights for KayKit and other assets, fonts, generated art and soundtrack. The source `public/music/credits.md` explicitly notes free/noncommercial usage context and calls for review before commercial release. Replace unclear assets or obtain suitable rights; do not assume a public repo is a commercial redistribution license.
- [ ] Prepare store listing: title, short/full description, app icon, feature graphic, actual gameplay screenshots and optional trailer. Avoid claiming unimplemented features.
- [ ] Run internal testing, then required closed testing; gather feedback, fix issues, review Play pre-launch report, Android vitals and production access. Stage the initial release and monitor crashes, ANRs and feedback.

Official references (recheck at submission; policy deadlines change):
- https://play.google.com/console/
- https://support.google.com/googleplay/android-developer/answer/6112435
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://support.google.com/googleplay/android-developer/answer/9859152
- https://support.google.com/googleplay/android-developer/answer/9893335
- https://support.google.com/googleplay/android-developer/answer/13327111
- https://capacitorjs.com/docs

## 8. Launch and commercial direction (proposed)

Start with a free, ad-free release to validate engagement and retention. Optional cosmetics, architectural themes, decorations or expansions can follow once the gameplay is proven and rights/policies are cleared. Avoid pay-to-progress, forced ads and paid random rewards. Any future digital purchases must comply with applicable Play billing policies. Do not add an ads SDK, payments or analytics by default without a deliberate privacy and product decision.

## 9. Development checkpoints

1. Source imported and isolated; baseline build/tests verified.
2. Quiz-free vertical slice with a satisfying first session.
3. Balanced progression and offline save/return loop.
4. Android debug build and real-device performance validation.
5. Privacy, licensing, authentication and release gates resolved.
6. Signed AAB and Play Console testing completed.
7. Production release, then assess retention and monetisation.

At each implementation checkpoint record repository/branch/commit, changes, test results, device observations and unverified items. Do not claim runtime validation from code inspection alone.

## 10. Current status and open decisions

The source review was static; no tests, native builds or mobile benchmarks were executed in that review. No game implementation, migration, Firebase setup or publication is completed by this note. Pending owner/design decisions: final product name/package ID, precise game-only upgrade mechanic, pacing, audience/online features, monetisation and whether to migrate any existing saves. The next implementation task is the safe source import in Phase 0.
