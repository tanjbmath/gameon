# Quest-free resident campaign — 1 January 2027 (preview)

JB reconfirmed removing quests and green route trails from the existing Towns & Trials game. The earlier 31 Dec candidate (`07f9b8e6`) was never published because the separate BUILD project took priority. Current baseline `f6eb6f62` includes the approved PWA installation identity `/gameon/`; the earlier sandbox patch applies cleanly. It is the existing 3D resident game, not BUILD or Lumvee: Epochs.

## Scope and compatibility

- Resident story quests, auto parcel/lantern favors, Journal/mailbox, visible green trail and its per-frame route construction are disabled in host and guest play. Existing story records, earned keepsakes, world save schema and legacy scenery remain intact; no save reset or migration.
- Activities keep short, local context labels and interaction prompts. Paid district jobs, skills, farming, cooking, fishing, crafting, homes, mounts, co-op, autonomous raids, town history and era advancement remain. No pathfinding engine or navigation collision changes; the separate Classic flow stays intact.
- The earlier measured 50–75 ms route CPU stalls motivated removal. This removes the guide's route work, not all rendering cost; no physical phone FPS or two-device network claim.

## References and regressions

Read shared handoff AGENTS, PROJECTS, PROJECT_HISTORY, LESSONS_LEARNED, game-design, UI/UX, performance and testing/QA; historical GameOn PRs #41–45 and 31 Dec sandbox commit. Consulted stored Noggles guide routing for mobile, multiplayer and game UI; attempted live index and relevant prompts but the server returned 403. Existing art and architecture are preserved; no new assets or paid generation. Tested complete unit suite (739 tests: 738 passed, one existing skip) and Vite production build. Actual browser QA uses synthetic saves. Wait for JB shipping approval before merging.
