# Alderbrook visitors

Original GameOn models, revision 1. These are new interpretations of the approved silhouettes in the [design notes](https://github.com/tanjbmath/gameon/blob/0d8585a9784091b7a203f671cc7660f7562ec846/GAMEON_DESIGN_REFERENCES.md#first-planned-monster-set). The earlier preview meshes were unavailable in the repository.

Run `node scripts/build-visitors.mjs` from the project root. The generator uses [Three.js](https://github.com/mrdoob/three.js) r187 and GLTFExporter under MIT. No source images, AI reconstruction or external textures were used for this set. Each GLB stores the original geometry, vertex colours and rigid pivots. The game animates these in [visitor-view.js](../../settlement/visitor-view.js). The resident models and their movements use the existing [town credits](../settlement/ATTRIBUTION.md).

| File | Shape and movement | Triangles | Bytes |
| --- | --- | ---: | ---: |
| mossHopper.glb | Moss mantle, spring feet and leaf fronds | 1,584 | 132,968 |
| berries.glb | Berry basket | 376 | 25,852 |
| scrapGolem.glb | Broad shoulders, swinging arms and high-contrast rolling axle | 992 | 73,320 |
| cog.glb | Spare gear | 232 | 18,384 |
| sporeFloater.glb | Opaque luminous cap, waving fins and tendrils | 1,620 | 146,364 |
| beacon.glb | Nursery light | 196 | 15,144 |
