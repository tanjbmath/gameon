# Lantern Hollow · 3D assets

Original GameOn models. These self-contained GLB 2.0 files use vertex colors and unlit inlays for glowing details. The original assets were modeled with Three.js geometry and exported with GLTFExporter. They require no external textures. The license notices for the reused assets below apply to those assets separately.

| File | Triangles | Use |
| --- | ---: | --- |
| moon-gate.glb | 3,448 | Forest entrance with carved lunar crest, inset lanterns and vines |
| trail-marker.glb | 900 | Two signboards, brass studs and hanging lantern at the meeting point |
| glowcaps.glb | 1,584 | Three spotted glowcaps with ground foliage |
| star-vault.glb | 7,644 | Cutaway chamber with tiled floor, lantern columns and celestial seal |
| glowcap-lantern.glb | 1,062 | Grove reward with a teal enamel cap, brass rim, and luminous glass |
| sky-prism.glb | 596 | Gallery reward with a suspended crystal and star inlay |

The vault faces +Z. In the preview, the floor surface is 0.26 units above the base after aligning the bounding box to the ground. The preview rotates the trophies as a whole for inspection.

## Glowcap Lantern revision

- Source image: an edited render of GameOn’s original Glowcap Lantern (the source GLB is preserved in commit `ff7fee3`). No third-party artwork or hosted generation was used.
- Authoring tool: [TripoSR, MIT](https://github.com/VAST-AI-Research/TripoSR/tree/107cefdc244c39106fa830359024f6a2f1c78871), run locally. Checkpoint SHA-256: `429e2c6b22a0923967459de24d67f05962b235f79cde6b032aa7ed2ffcd970ee`.
- Only the reconstructed dome profile was used, to fit the new cap and brass rim. The original glowing glass, star, studs, handle and base remain. The runtime model has 1,062 triangles and is 76,320 bytes, with no external dependencies.

## Reused assets

- [Forest model manifest](../forest/ATTRIBUTION.md) — KayKit Adventurers 1.0 for Scout, Guardian and Keeper, Skeletons 1.0 for the raiders, Dungeon Remastered 1.0 for the chest, and existing scenery. Optional carried props are hidden on the heroes.
- [Tree credits](../forest/TREE-ASSET-CREDITS.md) — the bundled horizon trees.
- [Settlement manifest](../settlement/ATTRIBUTION.md) — mill, red cottage, crops, shared animations and local fonts. Residents use the existing Medieval wardrobe and [KayKit village worker](../medieval/citizens/manifest.json) under CC0 1.0.

The [development scene](../../../preview/lantern-hollow/world.js) loads these models locally. The demo has its own transient choices and never writes a town save.
