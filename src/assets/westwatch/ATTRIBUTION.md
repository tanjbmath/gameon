# Westwatch · Five eras

Original GameOn models, revision 1. Rebuild the 17 GLB files from the repository root with `node scripts/build-westwatch.mjs` using the pinned Three.js version. The generator uses [Three.js](https://github.com/mrdoob/three.js) and its GLTFExporter under the MIT license. These files have embedded vertex colors, flat-shaded surfaces and a separate unlit layer where needed. No remote assets are loaded.

| Era | Uniform and equipment | Creatures |
| --- | --- | --- |
| Forest | forestWatch, oakBough · leaf cap, rolled mat, leather and a leafy oak staff | mossback, redcap |
| Medieval | medievalWatch · plumed helmet and surcoat over the knight, with its steel sword and shield | warden, sentry from the Forest manifest |
| Industrial | industrialWatch, brassSpark · brass goggles, leather coat and steam pack | boiler, cogcrab |
| Modern | modernWatch, sunPulse · field helmet with headset, blue vest and pack | voltwasp, drone |
| Space | spaceWatch, prismRay · sealed visor, white suit and twin life-support pods | novaray, jelly |

Each uniform has head, chest, shoulder and boot attachments for the shared KayKit Knight skeleton. Each new creature has separate movable wing, arm, leg, tail or rotor groups. The game animates those groups in `battle-view.js`. The equipment models are stylized props for this game.

[Forest credits](../forest/ATTRIBUTION.md) cover Kay Lousberg’s CC0 1.0 Adventurers and Skeletons models and movement clips. The game reuses the Knight rig, Rogue and Mage heroes and Skeleton Minion and Warrior. The shared chore clips are listed in the [settlement credits](../settlement/ATTRIBUTION.md). The new meshes do not replace the original source assets.
