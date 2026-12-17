# Alderbrook civilian workwear

GameOn originals, revision 1. These accessories were modelled for this game in [build-workwear.mjs](../../../scripts/build-workwear.mjs) with the shared [rigid parts exporter](../../../scripts/rigid-parts.mjs). They use vertex colours and require no external textures. No third-party models or reconstructed meshes are embedded in these files. The original geometry remains part of GameOn. [Three.js r187](https://github.com/mrdoob/three.js/tree/r187) and its GLTFExporter are MIT licensed.

Run `node scripts/build-workwear.mjs` from the repository root to regenerate the seven self-contained GLB 2.0 files. The table counts every variant in a file. Each worker wears one headpiece, one hair style, a job pin and a chest piece.

| File | Contents | Triangles | Bytes |
| --- | --- | ---: | ---: |
| forestWear.glb | Forest headwear and leather straps | 1,424 | 103,460 |
| medievalWear.glb | Medieval headwear and mantle | 1,336 | 96,568 |
| industrialWear.glb | Industrial headwear and overalls | 1,884 | 129,400 |
| modernWear.glb | Modern headwear and safety vest | 1,628 | 161,092 |
| spaceWear.glb | Six colour-coded Space helmets and a shared suit | 3,764 | 300,924 |
| hair.glb | Six hairstyles | 1,728 | 121,624 |
| pins.glb | Sixteen occupation emblems | 1,132 | 99,896 |

[Wardrobe fitting](../../settlement/medieval-citizens.js) positions the pieces on the existing head and chest joints using their inverse bind matrices. Hair and pin side come from the resident ID. The district era selects a workwear file, with some jobs reusing the [original profession hats](../professions/ATTRIBUTION.md). The [citizens](../medieval/citizens/manifest.json) and [shared animation assets](../settlement/ATTRIBUTION.md) keep their own credits and licences.
