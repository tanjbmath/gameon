# Lantern Hollow · 3D assets

Original GameOn models, first revision. These self-contained GLB 2.0 files use vertex colors, two meshes each and unlit inlays for glowing details. They were modeled for this project using Three.js geometry and exported with GLTFExporter. They require no external textures. The license notices for the reused assets below apply to those assets separately.

| File | Triangles | Use |
| --- | ---: | --- |
| moon-gate.glb | 3,448 | Forest entrance with carved lunar crest, inset lanterns and vines |
| trail-marker.glb | 900 | Two signboards, brass studs and hanging lantern at the meeting point |
| glowcaps.glb | 1,584 | Three spotted glowcaps with ground foliage |
| star-vault.glb | 7,644 | Cutaway chamber with tiled floor, lantern columns and celestial seal |
| glowcap-lantern.glb | 876 | Grove reward with brass loop and luminous glass |
| sky-prism.glb | 596 | Gallery reward with a suspended crystal and star inlay |

The vault faces +Z. In the preview, the floor surface is 0.26 units above the base after aligning the bounding box to the ground. The preview rotates the trophies as a whole for inspection.

## Reused assets

- [Forest model manifest](../forest/ATTRIBUTION.md) — KayKit Adventurers 1.0 for Scout, Guardian and Keeper, Skeletons 1.0 for the raiders, Dungeon Remastered 1.0 for the chest, and existing scenery. Optional carried props are hidden on the heroes.
- [Tree credits](../forest/TREE-ASSET-CREDITS.md) — the bundled horizon trees.
- [Settlement manifest](../settlement/ATTRIBUTION.md) — mill, red cottage, crops, shared animations and local fonts. Residents use the existing Medieval wardrobe and [KayKit village worker](../medieval/citizens/manifest.json) under CC0 1.0.

The [development scene](../../../preview/lantern-hollow/world.js) loads these models locally. The demo has its own transient choices and never writes a town save.
