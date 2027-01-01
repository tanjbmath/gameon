# Lumvee: Epochs — Development Rules

**Mandatory first step:** Before planning or executing any task in this repo, read the shared handoff [tanjbmath/tanjb AGENTS.md](https://github.com/tanjbmath/tanjb/blob/main/AGENTS.md), then its mandatory links routing table and the matching links/*.md category file(s). Cite what applied in your plan/handoff.

## Mandatory reference-first asset and animation standard (JB, 2026-12-28)

Applies to every agent (including Codex Visual Agent, Milady, Asset, Gameplay and Performance agents) whenever creating or revising visual assets, 2D sprites/sprite sheets, 3D models/rigs, UI motion, character animation or VFX. This is a quality requirement for requested visual work, not permission to redesign existing functional architecture.

**Reference first, generate second.** Before generating or drawing anything, inspect the current project's approved art and animation contracts, then study at least two relevant high-quality examples from other games, animation demonstrations, or reputable asset libraries. Record source URLs, the specific qualities to learn (silhouette, pose, material, perspective, timing, easing, spacing, impacts, follow-through, readability), and the intended original adaptation. Prefer reusable existing project assets and suitable commercially cleared asset packs when appropriate. Verify licence, attribution and redistribution terms before importing/reusing anything; retain source and licence records. A visual reference is not permission to extract/copy proprietary characters, sprites, frames, textures, code or animations. Use original designs and independently authored motion. Do not substitute a reference screenshot or a generated concept for usable in-game assets.

**Apply the 12 principles of animation** (Frank Thomas and Ollie Johnston, *Disney Animation: The Illusion of Life*, 1981). Use all relevant principles as a production and review checklist, deliberately documenting any that do not fit a specific asset:

1. **Squash and stretch** — communicate force, flexibility and weight while preserving apparent volume; keep rigid materials appropriately rigid.
2. **Anticipation** — prepare the audience for an action with a readable wind-up or cue.
3. **Staging** — use clear silhouette, framing, lighting and priority so the intended action stands out at gameplay scale.
4. **Straight-ahead action and pose-to-pose** — establish key poses and timing first for controlled actions; use flowing sequential motion for organic effects where suitable.
5. **Follow-through and overlapping action** — let hair, clothing, accessories and debris settle naturally at different times after the main action.
6. **Slow in and slow out** — vary frame spacing or easing to avoid mechanically uniform movement; use deliberate sharp impact timing where appropriate.
7. **Arcs** — use convincing curved paths for organic motion, swings and jumps; preserve intentionally straight trajectories.
8. **Secondary action** — add supporting gestures and movement that reinforce personality without distracting from the main action.
9. **Timing** — choose duration, holds, spacing and rhythm to convey mass, speed, intent and impact; synchronize relevant sound and gameplay events.
10. **Exaggeration** — emphasize poses, reactions and effects for the intended style while retaining clear, consistent action and physical logic.
11. **Solid drawing** — maintain convincing volume, balance, perspective, proportions and consistent model sheets; align sprites with the game's camera and ground contact.
12. **Appeal** — give characters and objects readable, expressive and distinctive shapes, personality and cohesive visual design.

**Production and QA:** Plan key poses (idle, anticipation, action, impact, recovery, and loop/transition as applicable), frame spacing, pivots, directions and effects before generation. Keep identity, scale, camera angle, ground contact, transparency, atlas layout and animation event alignment consistent. For static assets apply relevant design principles, particularly staging, solid drawing, silhouette and appeal. Review full-speed and frame-by-frame, at the actual game camera and mobile size; check smoothness, readability, interaction timing, clipping, texture/geometry budget and worst-case frame time. Use matched actual in-game previews before/after when revising existing visuals. Prefer efficient sprite atlases, shared assets, pooled effects and measured mobile performance rather than excessive frames or effects. Preserve gameplay, save data, controls, event semantics and other existing architecture unless JB explicitly asks to change them. Keep this rule in project handoffs and any corresponding asset-production instructions.

## Resident campaign (latest direction)

JB's resident play direction supersedes the older management sections below for standalone GameOn. Create one resident, walk in first person only as that character, or observe from above. No town treasury, resources, player budgets, purchased heroes or landmark store. Keep legacy balances inert and preserve existing saves, Classic and dormant dungeons. District leads offer optional short jobs with personal wages saved for future perks. Heroes join on their own; landmarks require high town-development milestones.


Repository: `tanjbmath/gameon`

Develop the standalone game here. Read [the owner notes](PLAYSTORE_ROADMAP.md) and [phase plan](GAME_PLAN.md) before changing progression. The approved direction is quiz-free play. Treat proposed mechanics, prices and launch decisions as experiments. The default town uses realm-main.js. The imported educational flow is isolated at /?classic (local save only). Older sections about manual commissions, placement, lessons, chieftains and Design mode apply only to that imported flow. Keep the source repository, deployments, credentials and player data isolated. Use a fresh guest profile or local emulators for testing.

Family Lodge and cloud profiles are retired for GameOn at JB’s 26 December decision. Keep resident campaign and Classic local saves in their existing separate namespaces; use a user-controlled resident save file for cross-device transfer, with no Firebase account or cloud write. Old Family Lodge route redirects to local Classic and old slot/profile links discard profile parameters. Keep the previous Firebase source, rules and tests inert; do not delete or migrate cloud or existing local data. Do not alter the separate Lumvee2 project.

Forest Expedition is retired: do not link to it from player-facing screens, build its playable entry, or resume its development without explicit approval. Keep the former URL as a redirect to Alderbrook, preserve legacy browser saves in their separate namespace, and retain shared assets and MiniSTEP content. The Forest Epoch within Alderbrook remains active.

## Dialogue layout for kids

Use this reading order for **every GameOn dialogue**, following the approved Riverside Landing design. A child should instantly see **what to read first** and **what they can select**.

1. **Read first:** Put a short title or speaker name and one plain sentence about what's happening in a light, translucent panel. Example: **Riverside Landing** / “Moss is building by the river.”
2. **What to do:** If a choice is needed, put one short, bold instruction immediately below the update. Say when the choice is optional: “Pick one job, or skip.” For a conversation with no decision, don't invent a prompt or a choice.
3. **What to select:** Put short, verb-first buttons immediately below the instruction. Give separate choices distinct, softly coloured frames with readable contrast and comfortable tap targets; never rely on colour alone. Riverside: amber **Bring wood**, blue **Carry a crate**, pink **Plant flowers**.
4. **What happens next:** Don't make children turn on a guide or open a map just to start. In first person, choosing a Riverside job closes the Journal and shows directions automatically. The normal close button is enough to skip an optional offer.
5. **Compact and consistent:** Let the card fit its content. Remove redundant links and blank space; keep related lines together, and check the reading order at phone width. Don't change other HUD elements or world framing for a dialogue polish.

## Current campaign scope: expeditions paused

Dungeon expeditions and their equipment are switched off for the main campaign. Keep expedition code, assets, tests, earned gear and trophies, and saved run checkpoints in the repository/save. Do not add dungeon work or advertise dungeon loot or equipment in the active game without renewed approval. Heroes, their standard defense kit, Westwatch raids, first-person town play, and landmark commissions remain active. Older adventure sections below describe retained work, not current release scope.

## 1. Game Identity and Core Loop

- Alderbrook is a solo-first 3D idle civilisation builder for Google Play. Keep it family-friendly and confirm the intended age groups before release.
- The player manages a living civilisation. Recruitable heroes replace the roaming chieftain. Preserve existing names and wardrobe ownership when migrating saves. Only classic mode uses the chieftain.
- Players can dispatch heroes and residents to explore dungeons for loot. Keep party assignments exclusive and credit each return once. Townspeople must be able to repel occasional monster attacks autonomously, including when all heroes are away. Follow the adventure phases in GAME_PLAN.md. Keep gameplay power and random rewards out of paid offers.
- The player adjusts district funding, recruits heroes, picks research and chooses explorers. Citizens choose work, build and replace sites, gain levels and defend Westwatch automatically.
- **Governing experience: easy to play, fascinating to watch.** The primary attraction is watching a vibrant autonomous civilisation and its citizens performing varied, purposeful actions. The next major attraction is watching distinctive buildings take shape and discovering completed developments. Funded districts develop automatically. Simple taps and minimalistic KayKit-style buttons make interaction accessible to children.
- Prioritise (1) living citizens and observable behaviours, (2) distinctive architecture and satisfying construction, (3) easy, forgiving interaction, (4) surprise discoveries, and (5) a clean visual interface. Ease of play and interface clarity are non-negotiable throughout, not features to defer. Do not prioritise extra sectors, epochs, economy complexity or multiplayer over a compelling living world.
- Rich in possibilities, simple in execution. Do not turn the game into a dashboard or a tapping marathon.
- Keep every era attainable through solo play without sign-in, purchases or external lessons.

## 2. World and Epoch Progression

- Develop a persistent, expandable civilisation that evolves visually and functionally through historical and technological epochs. Preserve continuity, earlier discoveries and player customisation.
- Begin with a small settlement and a coherent playable slice of one epoch. Candidate progression: primitive/forest, medieval, industrial, modern and space. Exact epoch order, names, boundaries and asset-dependent content remain subject to review.
- Each epoch must introduce meaningful buildings, citizen occupations, activities, transport, technologies and environmental details; avoid mere reskins or numerical inflation.
- Prefer a continuous evolving civilisation with naturally shaped sectors, roads, rivers, landmarks and reserved expansion land. Do not discard previous progress at epoch transitions.
- A land purchase automatically opens a visible access lane. Show crews and a staged surface reveal whenever roads are first built or take on a new era surface. Keep access free after the purchase, preserve existing layouts and routes, and do not make roadwork another resource gate.
- Establish and test the initial sector loop before expanding to later epochs. Verify available assets before committing to specific building or vehicle designs.
- **Long, meaningful epoch progression is mandatory.** Each epoch should be a substantial, enjoyable civilisation-building experience across many play sessions, not a short tutorial or a handful of projects before the next era. Give children time to grow attached to their town, observe its people, discover architecture and personalise its layout.
- Build depth within an epoch through successive stages of settlement maturity, new occupations and citizen behaviours, diverse buildings and upgrades, sector development, infrastructure, decorative variations, technologies and optional autonomous events. A small village should progressively become a flourishing civilisation within the same era.
- Maintain frequent meaningful local improvements and visible feedback while making epoch-scale milestones substantially slower to achieve. A burst of tapping must not skip major era milestones.
- Unlock the visual progression of each era through meaningful civilisation maturity and balanced sector development. A district enters the next supported era through a normal paid upgrade on the same map. Bring the district's remaining older buildings up to that era one at a time before offering new buildings or other development rewards in that district. Preserve building identity, layout and function, and let districts evolve at different times.
- Once Forest readiness is met, Owlcrest opens each supported new era. One completed rebuild in that era lets Hearthside and Fernbank begin. Hearthside leads to Timberworks, and Timberworks to Coppercross; Fernbank leads to Sunmeadow. Willowrest needs Hearthside and Sunmeadow. Lantern Green can follow either Sunmeadow or Coppercross. Keep normal same-era play available, count completed work rather than queued projects, and do not put rare rewards on the required path. Preserve existing acquired eras and show dependency hints only in Rowan.
- District-owned buildings may be rearranged only inside their own district and its opened reserves. Prefer any legal open spot before expanding: a commissioned construction or a confirmed placement from Building Storage may open just the next reserve if the requested footprint cannot fit in any open area. Looking in Storage, dragging an already placed building, and buying Gold Store décor never open a reserve. Preserve existing placements, road access, purchased plots and era gates. Reserve construction must animate only after Play resumes.
- Design mode may store non-essential finished buildings for free and restore their original identity, era and level. Stored buildings are not active or public to visitors but retain discovery credit and prevent duplicate commissions. Existing jobs, essential routes and staffed workplaces must remain valid. Group the tray by district/domain, with a separate Landmarks section. Keep green buildable-area borders distinct from the red/green exact-footprint validity indicator.
- Purchased Gold Store landmarks may use any safe district, opened reserve or owned eligible plot, never unowned land. They apply effects only when placed; storing or replacing one must not charge again or allow another copy.
- Achieve longer progression through substantive content and development milestones, not inflated idle timers, excessive resource requirements, forced login schedules, repeated identical chores, or deliberately sluggish construction. Short sessions must still feel worthwhile; preserve progress when players leave.
- Exact epoch lengths, milestone counts, maturity thresholds, content quantities and rate curves remain configurable and subject to playtesting and user review. Do not introduce arbitrary fixed hours, days or weeks as approved requirements.

## 3. KayKit Asset-First Development

- KayKit shall be the primary source of 3D citizens, animations, environments, buildings, UI artwork and decorative assets.
- Inspect actual available assets before designing new citizens, buildings, vehicles, interfaces or environments.
- Gameplay designs must correspond to assets that are genuinely available.
- Prioritise free KayKit assets for the primary visual direction and free, compatible Quaternius assets where needed.
- Paid assets require explicit user approval before purchase.
- Quaternius remains an approved complementary source, including optional creatures where relevant; prefer appropriately licensed, rigged and animated models that fit the established KayKit-style art direction. Combat and boss content are not required.
- Kenney, Poly Pizza and Gobkit shall remain candidate supplementary sources for future asset gaps. Consider them only when suitable assets are unavailable from the approved primary sources; do not import assets simply because they are free.
- Other external asset libraries may only be introduced when suitable assets are unavailable from the approved sources and the alternative maintains visual consistency.
- Check each candidate's actual free-tier contents, commercial-use and redistribution terms, attribution requirements, model scale, proportions, palette, materials, animation quality and mobile performance before import. Paid assets still require explicit user approval.
- Verify the licence of every imported asset pack.
- Maintain an asset manifest documenting its source, licence, version and modifications.
- Do not use crude geometric placeholders as replacements for finished visual assets.
- Import only required models, textures and animations.
- Verify asset scale, orientation, materials, animation compatibility, collision boundaries and rendering before integration.
- Store approved assets in the appropriate repository directories.
- Do not hotlink external asset files for essential gameplay.

### Offline image-to-3D with TripoSR

[TripoSR](https://github.com/VAST-AI-Research/TripoSR) (MIT-licensed code and weights) is approved as an offline authoring tool for original GameOn props, monsters, and rigid model parts. It can run on CPU or GPU; no hosted GPU credits are needed when run locally. Keep KayKit as the visual baseline. Use a clean, rights-cleared image or a render of an existing GameOn asset. Do not upload private or unreleased project art to a hosted generator without approval.

- Use the generated mesh as a draft, not a drop-in replacement. Inspect the back and underside, simplify it, set the correct scale and origin, and export a self-contained GLB with shared or baked materials. Keep model weights and the generator out of the shipped game and do not add a runtime dependency or API call.
- Preserve original source files, stable asset IDs, rig and attachment names, pivots, animation clips, colliders, and emissive layers wherever they matter. Reconstruct only a rigid part when animating the original model depends on separate limbs or joints. Do not swap an animated model for an unrigged mesh.
- Log the source image, model version, license, triangle count and file size in the asset manifest. Compare before and after in the actual scene at town zoom (and test the motion if animated). Prefer the original if reconstruction reduces clarity, animation quality or mobile performance. Keep experiments separate and get visual approval before merging or deploying.

## 4. Visual Quality and Performance

- Wardrobe additions should offer clearly different, readable silhouettes and item types, not mainly palette swaps. Original playful models are welcome when they fit the citizen rig, move correctly, have accurate store renders, and stay lightweight. Keep existing unlocked wardrobe items and cosmetics purely cosmetic.

- Every new premium (upper-priced) Gold Store landmark must include at least one subtle, purposeful animation visible at normal town zoom. Animate a fitting part of the model (for example, a clock hand, pump, flag, or water flow), not the whole structure without a reason. Keep it lightweight on mobile, pause it in Design mode, provide a static reduced-motion pose, and show an in-game motion preview before release.

- Maintain a consistent, polished KayKit-style low-poly visual identity.
- Construct detailed and purposeful environments rather than randomly distributing assets.
- Maps must contain recognisable landmarks, pathways, natural resource habitats, visually distinct sectors and purposeful activity spaces.
- Characters must have appropriate idle, movement, work, rest, sleep, wake-up, social and interaction animations where supported.
- Animation transitions must be smooth.
- Buildings, trees, rocks and other obstacles must have appropriate collision boundaries.
- Prevent clipping, floating objects, inaccessible paths and obstructed camera visibility and citizen navigation.
- Use reusable models, shared materials, texture caching, instancing and appropriate level-of-detail strategies where beneficial.
- Load epoch-specific assets only when required.
- Buildings must look charming, colourful, toy-like and recognisably KayKit-style, with varied roofs, silhouettes, materials and details. Avoid dull institutional/UTARSim-style blocks and crude geometry substitutes, including in modern and space epochs.
- Visual enjoyment is a first-class acceptance criterion: show construction stages, purposeful citizen actions, transport, ambient motion, lighting, day/night activity and appropriate sound alongside the simulation, not as deferred polish.
- Maintain smooth gameplay on both desktop and mobile devices.
- Do not sacrifice visual quality unnecessarily when optimising performance.

## 5. Controls, Activity and Observation

- Full-screen 3D world with intuitive desktop and touch camera pan, orbit and zoom. Distinguish taps from camera drags/pinches; no mandatory joystick or avatar controls.
- Tapping a visible citizen also restores their district's activity, wakes that citizen if resting, and follows them with the camera. Do not interrupt ongoing work, healthcare recovery or restart a wake animation on repeated taps.
- Tapping within a sector restores its activity and wakes/restimulates its citizens. A small number of occasional taps should suffice; cap activity and provide no advantage for spamming at full activity.
- Activity gradually declines after a period without interaction. Some citizens visibly sit, rest or sleep with floating Zzz symbols; tapping wakes them with playful animations. Passive output remains available at a reduced rate. Activity and stress are separate: tapping does not erase welfare bottlenecks.
- No punitive inactivity, forced check-ins, compulsory streaks, irreversible damage or offline crises. Exact activity durations, decay curves, idle production and optional offline progress limits must be tuned through playtesting rather than fixed now.
- Support unobstructed observation, optional HUD hiding and free camera. Citizen following, cinematic/street-level camera and simulation speed controls are optional later enhancements.
- Preserve intuitive controls on desktop and mobile; ensure small-looking icons have generous touch targets.

## 6. Autonomous Citizens, Sectors and Interdependency

- Divide the civilisation into distinct, interconnected sectors. Initial playable scope should prioritise industry, agriculture, residential and entertainment; education/research, commercial and environmental sectors can be introduced progressively.
- Industry supplies productivity/material capacity, agriculture supplies food capacity, residential provides housing and workforce, entertainment provides recreation and stress recovery, education advances knowledge and technology, commerce supports trade, and environment supports sustainability.
- Sectors must genuinely influence one another. For example, industrial overdevelopment increases workload, stress, food and workforce demand; insufficient entertainment limits sustainable output. Agriculture depends on workers and tools; housing and workforce depend on food and welfare. Introduce additional dependencies gradually.
- Use understandable, recoverable bottlenecks that slow development rather than trap a child. No death, bankruptcy, permanent deterioration or loss of progress as punishment for imbalance.
- Citizens autonomously have meaningful destinations and activities: homes, workplaces, farming, construction, deliveries, shopping, rest and recreation as appropriate. Movement must not be random wandering disconnected from the simulation. Show workload, stress, rest and recovery through observable behaviour.
- Fernbank’s gardener can plant ornamental trees around accessible, open town land. Show the carried sapling, digging, setting it into the soil and watering it; then grow the persisted tree. Keep public routes, crop rows and building entrances clear, cap tree count for mobile, and clear trees only on committed construction or placement, not while previewing a move.
- Citizen activity is the highest-priority visual gameplay system. Outdoor and otherwise visible activities must have recognisable, visibly distinct actions linked to actual simulation needs and available assets. Do not settle for NPCs who merely approach an outdoor task, stand still, or repeat an unrelated idle animation.
- Distinguish outdoor work from legitimate indoor activity. Citizens may enter opaque buildings through their actual accessible entrances, become hidden once inside, perform their assigned indoor task through the simulation, and emerge through an appropriate entrance after completion or when their schedule requires it. No interior modelling, transparent roofs, cutaway views or indoor character rendering is required. Retain their logical identity, occupancy, task, progress and resource effects; do not teleport visibly, lose citizens, duplicate production or have agents walk through walls.
- Indoor tasks such as sleeping at home, attending school, working inside a factory or shopping in an enclosed shop are valid without visible interior animations. Where appropriate and assets allow, use subtle external signs of activity such as lit windows, moving machinery, chimney smoke, arriving deliveries or citizens carrying finished goods on exit. These signs must reflect actual building activity rather than substitute for visible outdoor actions. Maintain enough purposeful outdoor activity across sectors and times of day for the civilisation to remain interesting; do not force indoor workers outside simply to fill the screen.
- Each major visible task should implement a coherent action cycle: navigate to a valid interaction point, face and prepare the relevant tool/prop, perform a task-specific body animation, synchronise tool/object contact with the action, show an appropriate environmental response, handle/carry output where relevant, deliver or finish the task and transition to the next activity. For example, woodcutting includes axe swings, tree impact/wood chips, felling or a suitable harvest-state change, log pickup, carrying and delivery; farming includes soil preparation, planting/watering, visible growth and harvesting; mining includes pickaxe strikes, rock response, collection and transport. Abstract the economy to gold and sector resources; these visible props are not additional player-managed currencies.
- Attach tools and carried objects to appropriate rig joints or attachment points; avoid floating tools, swinging at empty air, clipping, sliding feet, props appearing/disappearing in plain sight without a suitable transition, or repeated resource credit for the same task. Use animation events or equivalent reliable task-phase timing, object state changes and idempotent completion. Validate asset/rig/animation support before selecting specific actions; adapt or author suitable animations where needed rather than calling a standing placeholder a complete task.
- Prioritise a small convincing initial action library: woodcutting and log transport, mining and stone transport, planting/watering/harvesting, delivery/unloading, construction, social interaction, sleeping/waking and recreation. Reuse walk/run, tool-use, pickup/carry/place, rest, social and play animations with appropriate props and responses; expand to other occupations as sectors mature. The exact catalogue depends on asset availability and playtesting. Prefer fewer convincingly animated citizens over a large crowd of aimless walkers.
- Keep indoor simulation lightweight and local where appropriate: suspend hidden meshes/animation work and unnecessary pathfinding, retain logical task timing and occupancy, and restore rendering at the entrance on exit. Ensure relocation, pause/resume, save/reload and task cancellation preserve valid citizen state and avoid duplicate economic effects.
- Build a diverse behaviour library progressively: chopping, mining, hammering, planting, harvesting, watering, transporting goods, building, shopping, eating, chatting, waving, playing, dancing, resting, stretching, sleeping and celebrating. Introduce epoch-appropriate transport such as carts, horses and later vehicles where assets support them. Vary appearance, routes, timing, movement speeds and routines so the scene does not look mechanically synchronised.
- Use occasional harmless, humorous autonomous moments and events (for example a wandering chicken, a small festival, a performer attracting a crowd or workers celebrating). These are illustrative options, not obligatory features; events must not generate chores, compulsory quests or penalties.
- Use occupations, schedules, task allocation, accessible entrances and efficient navigation. Recalculate affected routes after layout changes. Scale using aggregate economic simulation with representative visible agents where needed; do not simulate or network-sync every citizen at full fidelity.
- No manual resource chopping/mining, hiring micromanagement or material transport controls required from the player. Citizens perform the work.

## 7. Economy and Sector Upgrade Eligibility

- Keep the player-facing economy to universal Gold plus exactly one exclusive development currency per unlocked sector. Do not add lumber/flint/monster inventories, recipe chains or a separate premium currency.
- Education uses Knowledge and industry uses Productivity. Suggested other names: agricultural Food/Growth, residential Community, entertainment Joy, commercial Commerce and environmental Nature. Names and rates other than the explicitly chosen resources remain reviewable. Treat spendable development resources separately from actual population, food needs and welfare so spending does not consume citizens or cause artificial starvation.
- Citizens generate gold and their sector-specific resource through simulated activity. Production depends on development, activity and sector interdependencies. Economy updates must be bounded, consistent and nonnegative.
- When both Gold and the district resource are available, show a small contextual icon. Let the player review the cost and choose to commission a project.
- Use centrally configurable thresholds, costs, production rates and scaling; no fixed values are approved yet. Reserve/revalidate resources and settle upgrades atomically, avoiding duplicate spending, double rewards and races.
- Cancelling or interrupting a commission must preserve funds and progress. Keep paid offers cosmetic and deterministic. Never sell Gold, gameplay perks, random rewards or faster progress.

## 8. Commissions and Surprise Development

- Use one atomic transaction for district commissions. Keep legacy saves readable. Never fabricate quiz results to trigger a project.
- Centralise configurable rarity weights. Preserve district needs, workplace capacity, era gates, placement constraints, guaranteed discoveries and one-time rewards. Test eligibility, persistence and probabilities deterministically. Keep rare outcomes optional and obtainable through free play.

- District surprise outcomes must include non-building developments as well as new buildings and upgrades: additional citizens/workers, new occupations and activities, technology/tools, transport, infrastructure, animals/livestock, social events and beautification. Every outcome must produce an observable, meaningful world change; avoid purely numerical buffs. Workers are persistent individual citizens with actual tasks, appropriate workstations, animations and visible routines, not just a population counter. Gate recruitment by workplace capacity, distinct task sites, balanced sector development and mobile performance; do not create a crowd of overlapping agents or duplicate resource credit. Use bounded, configurable outcome weights and exclude unavailable or already exhausted outcomes. Prefer purposeful citizens and activities over building spam; keep building progression and epoch milestones achievable. Non-building rewards need a fitting world reveal (e.g. new arrivals, equipment put into use, or a celebration) rather than pretending construction is required. Preserve surprise reveals, saved outcomes and atomic resource settlement for every reward category. Implement asset-dependent varieties only after validating suitable models, animation and behavior.
- Conceal outcome identities and rarity tables during selection and confirmation. Reveal the result in the world.
- At commission, choose a useful, affordable, epoch-appropriate outcome from eligible options based on town needs, prior discoveries and available space. Preserve variety between towns.
- Persist the resolved outcome and construction job once, together with appropriate economic settlement; reopening, refreshing, reconnecting or changing devices must not reroll or duplicate it. Validate valuable rewards authoritatively for cloud-backed progress.
- Immediately initiate visible preparation and construction: workers deliver materials, foundations/frameworks appear, walls/roof/scaffolding progress, and buildings finish with a satisfying visual/audio reveal. Use suitable finished assets and staged visuals; conceal exact identities where practical without hiding meaningful construction progress.
- Construction must be visibly distinctive by building type, not a universal progress bar, fade-in or identical scaffold sequence. Where assets permit, show characteristic stages and purposeful work: cottage frames and roofing, windmill tower and blades, farm soil preparation and planting, blacksmith furnace and anvil installation, fountains assembled before flowing, playground equipment installation, and later machinery assembly. These are examples, not approved fixed asset lists. Reuse modular construction systems, animations and materials where suitable while preserving variety and surprise.
- Apply action-driven construction visuals in every era, including Forest, Medieval, Industrial, and all future epochs. For new builds, open sites, upgrades and era conversions, show at least one clearly readable builder action that visibly changes the site: materials remain where placed, soil is prepared, a fitting is installed, or another era- and site-appropriate change. Use real work animations and matching assets, not workers performing beside an unrelated visual timer. Preserve the mystery until completion. Keep changes legible on mobile, bounded per site, safe across reloads and visits, and cosmetic: never stall or alter job completion, costs or reward settlement just to replay a visual.
- Show builders genuinely participating at sites, delivering and handling materials, assembling components and responding to completion. Keep the exact upgrade undisclosed until the natural reveal; partial construction may provide visual hints without explicitly identifying the reward. Ensure construction is enjoyable to observe and not an artificially long countdown.
- Completion should reveal the building naturally in the world, optionally with small celebratory effects; citizens then use it. No mandatory full-screen reward announcement. Upgrading existing buildings must also show progress.
- Avoid punitive failure, artificial urgency or long waits. Centralise and playtest construction times, costs and reward weights.

## 9. Legacy content and services

Preserve existing content, attribution and compatible save data during conversion. Keep MiniSTEP and its question banks separate. Never copy private family data or connect GameOn to the original backend. Keep integrations optional and disabled for release until they have been reviewed and isolated.

## 10. Advisor and Multilingual Guidance

- A consistent child-friendly advisor character provides short, humorous, actionable bottleneck guidance and occasional celebrations. Example: “O-oh! Our workers are so tired, even their hammers need a holiday! Let's build somewhere fun!”
- Prefer a small animated advisor portrait or understandable icon over the affected sector; tap to open the dialogue, dismiss it, or navigate to the sector that needs development. Ordinary bottlenecks must not crowd the world with automatic text pop-ups. Limited first-time tutorial prompts may be automatic; keep them brief.
- Trigger only meaningful state changes, prioritise actionable bottlenecks, use cooldowns and multiple dialogue variants. Ordinary inactivity is communicated primarily through sleeping animations. No repeated prompts on every tap, shaming or pressure.
- Initial child-profile setup offers English, Bahasa Melayu, 华文 or Mixed. All advisor dialogue follows this preference; in Mixed mode randomly select one of the three languages per dialogue, avoid excessive repetition, and keep an individual dialogue in a single language.
- Store preferences per child, allow changes without progression loss, and maintain a central localised dialogue bank with natural, age-appropriate humour. Keep interface labels consistent/readable in mixed mode; Optional narration or translation should match the chosen language.

## 11. Personal Civilisation and Freeform Design Mode

- Each child owns a persistent, expandable civilisation. Buildings are normally selected, placed and constructed autonomously as development outcomes. The player can personalise the layout.
- Provide a pause/design mode that freezes simulation, citizen actions, production, construction, in-game time and advisor prompts while editing. Resume without penalty.
- In design mode, tap/click the actual completed 3D building to select it directly. Display rotation, cancel and confirm controls immediately below the projected building, tracking camera/preview changes and remaining reachable on small screens. The same Edit button becomes a Play/Resume icon while paused; the building list is only an optional accessibility fallback.
- Drag and drop actual 3D building previews freely anywhere within their assigned sector. No fixed tile grid or mandatory grid snapping. Provide a rotation slider, green/red footprint feedback, sector boundary highlight, explicit tick confirmation and cancellation on desktop and touch.
- Validate the entire rotated footprint within the sector and suitable terrain; avoid overlap, roads, water, protected obstacles and inaccessible entrances. Invisible validation/navigation grids may be used internally but must not constrain visible freeform placement.
- Relocation is free, does not reset level or construction progress, and must preserve building identity and function. Preview/cancel must not mutate committed state or deduct currency. Recompute citizen paths on resume and ensure active construction remains valid.
- Automated development must respect customised placements; do not silently rearrange the player's buildings. Support appropriate reserved space and safe expansion; optional position locks, undo and decoration editing can be added after the core.
- Persist compact structured layouts with stable IDs, coordinates, rotations, sector ownership and construction state, not full 3D scenes; safely migrate existing data.

## 12. Cooperative Gameplay (if enabled)

- Players must be able to invite friends to their personal civilisation.
- First co-op phase: private one-host/one-visitor PeerJS sessions via the eastern wagon road; explicit host approval, bounded public scene snapshots and validated rate-limited wake intents only. Host remains authoritative. Visitor rendering must be isolated from personal saves, with no visitor cloud writes, rewards, resource access, layout edits or public chat. End or disconnect returns the visitor home without altering their save. Keep ordinary solo play independent of signalling availability.
- Friends may visit and observe each other's unique civilisations; later cooperation may include authorised trade, shared projects and festivals.
- Both owners and eligible visiting players must receive appropriate rewards for approved shared activities.
- Rewards must reflect meaningful participation.
- Players must not be able to repeatedly claim the same quest reward through reconnecting or refreshing.
- Shared project progress must remain consistent across connected devices.
- Visitors must not destroy, move or remove another player's buildings without explicit permission.
- Visitors must not access or alter another player's private resources, private records or profile.
- Prefer private invitation-based rooms and preset quick-chat messages.
- Do not introduce unrestricted public chat without explicit approval.
- Design multiplayer architecture from the beginning, even when multiplayer features are implemented in later phases.

## 13. Firebase and Cost Sustainability

- Firebase usage must be designed for low ongoing operating costs.
- Public terrain, static sector/building/upgrade definitions and game assets should be served as static resources wherever practical.
- Do not store static 3D world layouts in Firestore unnecessarily.
- Load data only when relevant to the active child profile, civilisation or multiplayer room.
- Avoid unnecessary real-time listeners, polling and repeated reads.
- Detach inactive listeners when players leave rooms or areas.
- Run citizen movement, pathfinding, sector activity, economy ticks, construction animation and other transient simulation locally where appropriate. Do not write movements, taps or per-tick production to Firestore; persist compact meaningful state through batched/checkpointed saves, including pending surprise outcomes and timestamps.
- Use an appropriate lightweight synchronisation mechanism for transient multiplayer state.
- Persist meaningful progress using efficient, reliable save operations.
- Use transactions or other appropriate atomic mechanisms for currency deductions, construction commitments, project settlement and shared rewards.
- Protect against race conditions, duplicate transactions and lost updates.
- Estimate and evaluate database reads, writes, bandwidth and storage implications before introducing major features.
- Optimisation must never weaken security, data integrity or essential functionality.

## 14. Account Security and Data Integrity

- Never trust the client alone to authorise valuable rewards or modify another player's data.
- Validate account ownership, civilisation permissions, reward eligibility and economic transactions.
- Protect Firebase resources using appropriate authentication, security rules and abuse prevention.
- Never expose private credentials, service account keys or administrative secrets in the repository.
- Use secure server-side validation for valuable progression transactions where necessary.
- Prevent duplicate rewards, currency manipulation and unauthorised sector resource or building changes.
- Design recovery mechanisms for interrupted saves and disconnected multiplayer sessions.
- Preserve existing player progress when introducing new features.
- Version persistent data schemas and provide safe migrations when required. Do not overwrite legacy RPG saves with incompatible civilisation data; use versioned migration or separate recoverable save namespaces. Guard concurrent access to the same child profile and make upgrade settlement idempotent.

## 15. Mandatory Data and Functionality Preservation

No update, optimisation, refactor, bug fix or feature implementation may unintentionally remove, truncate or overwrite existing data or functionality.

Before modifying relevant systems:

- Inventory existing question banks, learning activities, legacy data, buildings, assets and gameplay features.
- Record stable identifiers, content and relevant data counts.
- Identify affected dependencies and workflows.

After implementation:

- Compare the updated data against the original baseline.
- Verify existing content and required fields remain intact.
- Verify that existing intended functionality remains operational.
- Investigate unexpected differences before publishing changes.

Equal data counts alone are insufficient to demonstrate content preservation.

Intentional removal or replacement of existing features or content requires explicit user approval. The approved core direction supersedes RPG mechanics, but is not blanket permission to delete data, assets, question-bank content or unrelated functionality. Document migration and affected legacy features before replacing them.

## 16. Development Architecture

- Use Three.js as the primary 3D rendering engine.
- Maintain modular, reusable gameplay systems.
- Separate game rendering, camera/input, sector simulation, citizen AI/navigation, economy, commissioning, construction, layout, persistence and multiplayer logic where practical.
- Use data-driven definitions for sectors, resources, buildings, occupations, dialogue, upgrade outcomes, construction stages and epochs.
- New epochs should reuse established systems without duplicating the entire game engine.
- Keep dependencies minimal and justified.
- Avoid unnecessary rewrites and architectural complexity.
- Document non-obvious architectural decisions.
- Read the repository's development instructions and inspect the relevant code before implementing changes.

## 17. Implementation and Testing

- Implement approved changes directly in the correct repository when tooling and permissions permit.
- Address root causes rather than applying temporary cosmetic fixes.
- Preserve unrelated gameplay mechanics and visual designs.
- Test affected systems and likely regressions.
- Verify desktop and mobile responsiveness.
- Verify asset loading, animation transitions, collision/footprint validation, camera controls, purposeful NPC movement, and navigation after relocation.
- Verify activity decay/recovery, stress independence, sector dependencies, resource eligibility, commission costs, surprise concealment, construction reveal and atomic reward integrity.
- Verify pause/resume, freeform placement, multilingual dialogue selection, compact mobile HUD, safe reloads and no duplicated or rerolled upgrades.
- Assess visual enjoyment, construction clarity and mobile performance through runtime checks; do not treat code inspection as visual validation.
- Verify multiplayer synchronisation and reconnect behaviour when relevant.
- Verify MiniSTEP compatibility and question-bank preservation when relevant.
- Distinguish code inspection from actual runtime testing.
- Do not claim successful testing, deployment or implementation without confirmation.

## 18. GitHub and Deployment

- The primary repository is `tanjbmath/gameon`.
- Do not unintentionally modify the original Lumvee, MiniSTEP or Noviverse repositories.
- Follow existing repository conventions and branch instructions.
- Commit approved changes with meaningful commit messages.
- Keep subsequent implementation changes in a separate development branch and open pull request for user review. Merge into main and deploy only after explicit user approval.
- Do not merge incomplete or known broken implementations into the production branch.
- Verify deployment results when deployment is requested.
- Report actual repository, branch, commit ID, testing results and outstanding limitations.

## 19. User Approval

Explicit approval is required before:

- Purchasing assets or introducing paid services.
- Removing existing content or intended functionality.
- Making breaking changes to persistent player data.
- Changing the established game identity or gameplay-driven progression.
- Modifying another project repository.
- Introducing significant recurring operating costs.

Routine approved development should be implemented directly without repeatedly requesting confirmation.

## 20. Core Development Philosophy

Tap to energise. Balance interdependent sectors. Commission projects. Watch citizens build. Discover unexpected developments. Personalise freely. Evolve a civilisation that is uniquely yours.

Visual enjoyment, especially watching citizens perform varied activities, is the principal attraction. Distinctive construction and surprise discoveries are the next major source of enjoyment. Simple interaction and minimal visual controls are mandatory constraints; player choices drive development. Each epoch should be worth staying in for a long time. Complexity belongs in the underlying simulation, not in the player's interface. Avoid idle mechanics that pressure children to play continuously.

## 21. Typography and Icon-First UI Art Direction

- Use KayKit-inspired symbols, playful typography, textured game-style buttons and cohesive low-poly art across epochs. Prioritise actual compatible assets; do not claim a font is KayKit's actual typeface without verification.
- Visuals first, symbols second, text on demand. Keep the world unobstructed with minimal permanent HUD (gold and essential controls). Show sector-specific resource details when selected or requested.
- The civilisation itself is the main interface: purposeful work indicates productivity, sleeping citizens indicate inactivity, recreation indicates happiness, and physical construction indicates progress. Prefer these cues to numeric panels, permanent labels, text notifications or extra buttons. Keep symbols intuitive to children and controls easy to discover without lengthy instructions.
- Use small floating contextual icons for upgrades, advisor guidance and meaningful conditions; hide indicators when no action is needed. Use Zzz, motion, construction scaffolding and expressive citizen animations instead of repeated text or dense statistics.
- Apply one shared KayKit-inspired toy-like UI material system to the Family Lodge (login and child profiles), village controls, menus, store, project selection and dialogs. Use rounded tactile buttons, soft bevels, raised edges, clear press/disabled/focus states and warm epoch-appropriate colours; keep existing compact HUD layout and generous touch areas. Keep official identity-provider branding recognisable, use existing world artwork and licensed fonts, and do not represent CSS styling as imported KayKit artwork. Prefer reusable theme tokens over per-screen visual divergence.
- Avoid generic website-style controls, administrative dashboards and excessive floating numbers or labels. Use legible, recognisable symbols, sufficient contrast, generous touch areas and a compact dismissible dialogue/project interface.
- Use commercially permitted fonts, verify licences and self-host approved fonts. Choose complementary readable fonts for English, Malay and Chinese, including appropriate Chinese glyph coverage. Exact font choice remains open to visual review.
- Support desktop and mobile layouts, optional HUD hiding and on-demand explanations. Do not reveal surprise construction outcomes via icon labels, tooltips or notifications.

## 22. Parent Accounts and Child Profiles (if enabled)

- Use Google Sign-In for parent account authentication.
- Each parent account may create and manage up to four child profiles, with the maximum centrally configurable.
- Children must not require individual email addresses or Google accounts.
- Each child profile must have a unique, persistent identifier.
- Civilisation progression, sector activity/resources, gold, building layouts, pending surprise construction jobs, language preferences, discoveries, achievements and learning records must be stored independently for each child.
- Parents must be able to create, rename, select and delete child profiles.
- Profile deletion must require explicit confirmation to prevent accidental progress loss.
- Support switching between child profiles without requiring the parent to sign in again.
- Support simultaneous gameplay by different child profiles belonging to the same parent account across multiple devices.
- Multiplayer identity must distinguish individual child profiles rather than relying solely on the parent authentication UID.
- Prevent accidental overwriting of progress when the same child profile is accessed simultaneously from multiple devices.
- Validate ownership and permissions for all child-profile data.
- Do not collect unnecessary personal information about children.
- Public multiplayer interfaces must display child-profile or civilisation display names rather than parent account details.
- Account-level access entitlements must be separated from individual child progression.
- Minimise Firebase reads by loading only the selected child's detailed gameplay data.
- Do not continuously synchronise inactive child profiles.
- Maintain architectural compatibility with potential future account integration across Lumvee, MiniSTEP and other games without unnecessarily coupling their gameplay data.
- Keep Firebase projects independent at this stage; do not merge or migrate existing projects without explicit approval.

## 23. Child-Friendly Depth, Phasing and Acceptance

- Establish the initial four-sector loop in a small, visually appealing settlement first; ensure tapping, autonomous work, bottlenecks, voluntary commissions, surprise construction and freeform customisation all work together.
- Suggested development sequence: camera/world and sector boundaries; purposeful citizens and visible activities; simple economy and activity decay; sector dependencies and compact advisor; commissioning and surprise construction; paused freeform design mode; persistence and performance; additional sectors/epochs; later multiplayer. Implement in small coherent increments, with visual quality throughout. Exact sequence may be adjusted after inspecting existing code.
- Introduce mechanics gradually with short visual cues, not lengthy tutorials. Provide meaningful short-session achievements and optional long-term projects, without compulsory sessions, streaks, expiring rewards or constant tapping.
- Progress should be forgiving and accessible for solo children of differing learning abilities. No permanent penalties for imbalance or mistakes. Optional events and cooperation must be opportunities, not obligations.
- Keep all tuning values data-driven. Numerical thresholds, tap decay, discovery weights, construction duration, epoch names, extra currencies' naming and optional features remain provisional until tested and approved; do not treat illustrative prior examples as fixed specifications.
- For each substantial change verify child comprehension, mobile touch usability, visually appealing KayKit-compatible assets, observable autonomous activity, sector interdependency, nonpunitive progression, question bank preservation, safe persistence and reasonable operating costs.
- Mandatory visual/playability acceptance checks: a child can learn the controls with minimal instructions; the world remains enjoyable to watch for at least a minute without input; citizens perform recognisably diverse and purposeful actions; different buildings have distinguishable construction sequences; project outcomes remain surprising and meaningful; the HUD does not crowd the scenery; stopping and resuming is safe.
- Verify complete visible outdoor task cycles at runtime (including tool contact, object response, carrying/delivery and correct task settlement where relevant), and legitimate indoor entry, hidden task progress and exit without visible teleportation or duplicate production. Indoor animation visibility is not an acceptance requirement; outdoor standing-in-place substitutes are not acceptable.
- Test a representative short play session and longer multi-session progression. Verify frequent within-epoch discoveries, gradual civilisation maturity and a meaningful voluntary era transition, without rush, excessive grinding or idle waiting. Do not expand to another epoch merely because a basic resource loop works; first demonstrate the visual and behavioural depth of the existing era.
- Existing RPG implementation and README may still describe the earlier build until migration. Do not claim the redesign is implemented or deployed merely because these rules are updated. Update implementation documentation as actual features change.

### Procedural tree assets

Use the [ProcThreeTree editor](https://samg-coder.github.io/ProcThreeTree/) for new tree-art experiments. The approved Alderbrook assets were generated offline with [ProcThreeTree v2.16.3](https://github.com/SamG-Coder/ProcThreeTree/releases/tag/v2.16.3) and adapted for the game; see [credits and MIT notice](src/assets/forest/TREE-ASSET-CREDITS.md). Keep GLBs checked in and do not add a live generator or third-party asset requests. Use the approved individual-leaf broadleaf and cutout-needle spruce as visual references. Preserve green summer leaves, gradual autumn colour and leaf loss, unchanged winter branch silhouettes, spring regrowth and bloom, and gradually accumulating and melting snow on spruce. Check the result in the actual settlement at close and town zoom before publishing changes.

### Resident home
- The player owns a private cottage and fenced garden on a saved, road-accessible plot. Automatic development and castle planning keep it clear.
- Garden and interior decorations use the personal wage purse. Replacing or putting away owned items is free. The player can decorate from first person; visitors retain read-only access to shared buildings, not the private home.

### Hearthside Kitchen resident activity (owner-requested draft)
Keep the autonomous town, nine existing skills, 48 job IDs, chapters, buildings, existing save format and Classic intact. Add a child-friendly open kitchen with at most three randomized orders and a separate renewable Sunmeadow produce patch. Player ingredients are personal local inventory; the NPC chef does not consume them or award personal gold. Three dishes only: Golden flatbread, Garden carrot soup, Egg & carrot toast. Plant/harvest grain and carrots, collect eggs, grind 2 grain into 1 flour, fill water; aim at the open pan and insert one required ingredient per interaction from personal inventory (reserved until handoff); cooking starts automatically. A green tick above the pan marks the ready meal. Pick it up, visibly carry the plate, and put it on the serving counter. NPC waiter walks to the customer's outdoor dining table. A co-op visitor can opt into the waiter shift, pick up the shared plate, deliver to the correct table, and earn 4 gold into their own visit ledger, once per host-issued receipt. Disconnect and idle timeout return food to NPC service. Deduct ingredients and pay personal wages only once upon serving. No forced work, no penalties for leaving; NPC resumes the shift. Queue appears only during chef duty. Preserve host town privacy and existing co-op; guest waiter uses validated transient public restaurant orders, no host inventory or decor; guest ingredient gathering/chef role still needs a separate integration if requested. Two-device network tests remain required before production release. Review actual mobile/desktop preview with JB; do not merge or deploy to main until approval.

- Waiter guidance is kid-friendly: no numeric distance/compass; a large beveled green 3D down arrow floats at the serving counter or correct table approach, high when far and descending as the guest approaches. Offscreen targets get a simple turn cue. Retain host-validated actual delivery.

- Shared green 3D task guidance: use one light world-space beveled marker for all 48 jobs/247 job stages (including school doors, indoor desks and lead handoffs), unlocked story objectives, parcel/lantern favors, active cooking and waiter delivery. Route around obstructions using the existing validated path, then pinpoint the actual object. Marker rises when distant and descends on approach; only small green edge cues when out of camera view. Hide when unavailable or paused; active jobs take priority, then cooking, story and favors. Solo and guest jobs share the same presentation; no new guest permissions. Keep geometry and materials shared between outdoor and indoor scenes.
- Resident Journal is now Quests: show only actionable unlocked quests with current objective, task choices and a large Follow green arrow button; keep town reports, fallen residents and event logs accessible separately from People > Town history. Never delete saved history or alter chapter unlocks, task/wage logic or saves to simplify the quest interface.

### Hearthside Kitchen V6 polish (JB-approved audit fixes; preview before release)
- Keep the independent farm hand mill permanently available, even after the town constructs an autonomous mill. Every ingredient is available from the start; preserve the three dishes, recipes, renewal intervals, serving wages, personal bag and save format. Recheck navigation after town growth, including the tight medieval save where the old mill approach was blocked.
- Show a readable active order with tappable missing-ingredient chips and compact waiting orders; never instruct a child to add a missing ingredient. The shared green 3D arrow guides the actual soil bed, nest, mill, water urn, pan and serving counter, with a reachable detour when obstructed. During a supply run the NPC resumes the stove; the player's personal ingredients are not consumed before serving. Automatically guide remaining recipe supplies, then return to kitchen. No new job/quest architecture or guest write permission.
- Apply the reference-first 12 animation principles to original lightweight art: ingredient-specific vessels, pouring/cracking, stirring, soft steam, ready sparkle, growth and harvest cues, hen peck and mill rotation; waiter tray and seated eating/3-second departure. References: official Overcooked and Animal Crossing New Horizons pages documented in resident-restaurant-art.js; only independently authored procedural adaptations and existing licensed character clips. Short original procedural foley per cooking/farm action; old sound bank and mute unchanged. Optional validated co-op public loading/insert presentation only, no host inventory exposure. Keep current waiter-only guest role; production requires explicit JB release approval and real-device retest remains recommended.

### Hearthside V7 functional recovery (preview)
- Restaurant-only green-arrow pathfinding accounts for solid natural scenery and progress through corners, including the guest waiter. Cached guide navigation uses the current physical ground collision, revalidates routes after layout/scenery changes, and does not alter NPC pathing, ordinary hero movement, other quest mechanics or co-op permissions. Test actual hero walking rather than teleporting to the interaction point.
- When autonomous construction relocates the kitchen, retain the active order, loaded ingredients, cooking timer or carried meal; explain the move and guide to the new reachable station. Normal departure, Finish and taking another job still end the shift without charging ingredients. The existing-job warning is explicit at the kitchen and Jobs board. Preserve the personal inventory, recipe quantities/timings, wages and local save format. Keep this recovery branch separate until JB approves shipping.

### Era timing retune (JB-approved; preview)
- Reduce only the cumulative foreground playtime gates by exactly 20%: Medieval 7.2h (25,920s), Industrial 14.4h (51,840s), Modern 25.6h (92,160s), Space 44.8h (161,280s). Keep existing forest readiness, district prerequisites, automatic construction, building conversion, quest/reward rules, active-time accounting, and all saved clock values. Historical clockless saves still infer the original legacy floors. The medieval castle remains at the midpoint of the shortened Medieval–Industrial window. Do not treat the new times as guarantees if development conditions are unmet. Await shipping approval before merging.

## 2026-12-28 — Luxury house and mount preview (not released)
- JB requested substantial personal gold sinks: five era-gated mounts and five replaceable house styles. Owned houses are free to switch, replacement confirms and returns every placed decoration to storage, preserving owned items, upgrades, lot, existing gold economy and legacy saves. House prices 2,500 / 6,000 / 15,000 / 35,000 / 70,000; mounts 1,800 / 5,000 / 12,000 / 25,000 / 50,000. Larger houses have larger walkable interiors. Distinct signature furnishing layouts: woodland reading nook, manor banquet/canopy, industrial drafting desk, modern lounge, space command console and hydroponics. Fixed fixtures have actual collision; interior art uses a single vertex-colored merged mesh. Mounts have era-specific speed, actual vehicles, hands/steering/reins and mounted avatar articulation, first-person and guest support. No guest control of host decorations. Preserve compatibility and test on real phones before release.
- JB also replaced confusing quest arrows with translucent green walkable ground ribbons. Route follows existing navigation, uses scenery-aware outdoor guidance and bounded furniture-aware indoor search; destination ring, no through-wall overlay. Applies to solo task/story/favors/restaurant and co-op jobs/waiter. No quest logic, navigation physics, or saves were redesigned.
- Await explicit JB approval before merging/deploying main. Preview gold is synthetic and private; never upload demo saves or personal backup files. Local first preview verified five purchases/rooms, décor returned to storage, actual mobile joystick riding, and 734 tests (733 pass, one pre-existing skip); revised appearance targeted tests and final QA in progress.

Final V2 verification: production build passed; full suite 735 tests, 734 pass, one existing skip, zero failures. Mobile viewport 844×390 actual browser: purchases and all five real room entries passed, wardrobe/personal inventory preserved, three placed items returned, rider joystick moved 1.85m, final demo wallet 144,700 exact; real rig hips aligned and distinct mounted arm/leg poses, local riding controls and route screenshot verified. Physical device and live two-device audio/remote pose not verified. Screenshots delivered for review. Await JB approval. Main unchanged.

### 31 December 2026 — quest-free resident sandbox (JB-approved direction)

GameOn resident play and co-op visits are a free-form sandbox. No story quests, mandatory missions, quest Journal/mailbox button, automatic parcel/lantern favors, or green route ribbons/quest arrows. The legacy quest modules and saved story/keepsake records may remain for backwards compatibility and existing scenery; never offer, activate, progress, or automatically create them in resident play. Earned inventory, gold, personal homes, furniture, skills, and world development must remain intact. Town history is a read-only log under People rather than a quest list.

Keep autonomous NPC activities and monster raids, era development, and optional player-chosen activities including paid district jobs, gardening/farming, animal care, fishing, restaurant cooking and co-op waiting, crafting, home decoration and mounts. Short contextual interaction prompts and local work-station props are allowed; they are not quests. Do not reintroduce expensive route guides in an activities menu or co-op. Keep these rules in future revisions.

### 1 January 2027 — renewed owner approval to remove quests

JB confirmed the quest-free resident scope again after noticing that the 31 December branch never went live. Reapply it to the current installable release, keep `/gameon/` manifest identity, retain all legacy save data, and test mobile/desktop entry. See `QUEST_FREE_RESIDENT_2027-01-01.md`. Do not resurrect story quest navigation in future updates. Await explicit shipping approval before main deployment.
