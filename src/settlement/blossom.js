// Spring blossom, as geometry rather than as art: pale clusters on the crowns of the
// trees that are already there. Everything here is pure so it can be tested without a
// renderer, which is the point: the only guard this feature had was a person looking
// at a frame, and twice that person was the one who found the bug.

// Three close warm neighbours rather than a rainbow: a street of blossom is one
// species at slightly different stages.
export const blossomShades = Object.freeze(['#fdf8f4','#f9dbe6','#eeb6c9']);

// The town's median crown, in world units. The count follows crown area against it.
export const blossomReference = .52;

// A big crown gets more clusters so it is covered rather than scattered; a sapling
// gets a few small ones so it still reads as a tree with green showing through.
export function clustersFor(radius) {
  if (!Number.isFinite(radius) || radius <= 0) return 0;
  return Math.max(4, Math.min(140, Math.round(16 * (radius / blossomReference) ** 2)));
}

// The mean gap between neighbouring clusters on a crown's disc, for a crown of this
// radius holding this many clusters. Anything drawn wider than this overlaps its
// neighbour, and enough overlap is a crust rather than blossom.
export function spacingFor(radius, count) {
  if (!(radius > 0) || !(count > 0)) return 0;
  return radius * Math.sqrt(Math.PI / count);
}

// A cluster is a fixed fraction of the crown's own radius, capped so a large crown
// reads as many small flowers rather than a few big balls, and capped again at 45 per
// cent of the gap to its nearest neighbour. That last cap is the one that keeps the
// dense end from merging: without it a belt crown's clusters overlap each other and a
// hundred three-pixel flowers become one white patch with a jagged edge.
export function clusterSizeFor(radius, count = clustersFor(radius)) {
  if (!Number.isFinite(radius) || radius <= 0) return 0;
  const gap = spacingFor(radius, count);
  return Math.min(radius * .22, .26, gap ? gap * .45 : .26);
}

// The fraction of a crown's disc the clusters cover, for saying what the rule intends.
export function coverageFor(radius) {
  const size = clusterSizeFor(radius), count = clustersFor(radius);
  if (!radius || !size) return 0;
  return Math.min(1, count * (size / radius) ** 2);
}

export function shadeFor(item) {
  const index = Math.abs(Math.round(item.x * 7.3 + item.z * 11.7)) % blossomShades.length;
  return blossomShades[index];
}

export function seedFor(item) {
  return Math.abs(Math.round(item.x * 131.7 + item.z * 77.3));
}

// Farthest-point sampling: each new cluster is the point furthest from everything
// already chosen, so no two crowd one spot and the crown fills evenly at any size.
export function pickSpread(points, count, seed) {
  if (!points?.length || count < 1) return [];
  const chosen = [points[Math.abs(seed) % points.length]];
  const nearest = points.map(point => point.distanceToSquared(chosen[0]));
  while (chosen.length < Math.min(count, points.length)) {
    let best = 0, bestDistance = -1;
    for (let i = 0; i < points.length; i++) if (nearest[i] > bestDistance) { bestDistance = nearest[i]; best = i; }
    chosen.push(points[best]);
    for (let i = 0; i < points.length; i++) {
      const d = points[i].distanceToSquared(points[best]);
      if (d < nearest[i]) nearest[i] = d;
    }
  }
  return chosen;
}

// Which trees get blossom, and where. A tree that is not drawn gets none: the rule is
// that a cluster is never drawn without its tree, so anything the renderer has hidden
// or skipped is dropped here rather than left to hang in the air.
export function planBlossom(items, {pointsFor, radiusFor, hidden = new Set(), drawn = new Set()}) {
  const plan = [];
  for (const item of items) {
    if (!drawn.has(item) || hidden.has(item)) continue;
    const points = pointsFor(item);
    if (!points?.length) continue;
    const radius = radiusFor ? radiusFor(item) : item.crownRadius;
    if (!(radius > 0)) continue;
    plan.push({
      item,
      radius,
      size: clusterSizeFor(radius, clustersFor(radius)),
      shade: shadeFor(item),
      seed: seedFor(item),
      points: scatterFor(points, clustersFor(radius), seedFor(item)),
    });
  }
  return plan;
}

// A field over the crown, so the density varies from one part of a crown to another
// instead of reading as a tiled pattern. Two things it must not do, and both were bugs
// already: a random field at this density gives speckle, and a field varying over a
// third of a crown gives one white side and one bare side, which is the lumping he
// complained about two passes back arrived at from the other direction. So it varies
// quickly and gently: over about a tenth of a crown, and by about a fifth either way.
// That reads as texture across a crown rather than as coverage of a crown.
export function densityAt(point, seed) {
  const phase = seed * .0001;
  const wave = Math.sin(point.x * 5.7 + phase) * Math.cos(point.z * 4.9 - phase)
    + .6 * Math.sin(point.y * 6.1 + point.x * 2.4 + phase);
  return Math.min(1, Math.max(0, .84 + wave * .1));
}

// Farthest-point sampling to 1.6 times the target, then thinned by the smooth field.
// The sample is what keeps any side of a crown from going bare; the thinning is what
// stops the result reading as a regular grid.
export function scatterFor(points, count, seed) {
  if (!points?.length || count < 1) return [];
  const oversample = pickSpread(points, Math.round(count * 1.6), seed);
  // Thinning against the field's own range rather than its raw value, so the count that
  // comes out is the count asked for. Against the raw value a field sitting around 0.84
  // rejects almost nothing and every crown ends up with half again the clusters it
  // should have, which quietly undoes the thinning it was meant to do.
  const keep = point => Math.min(1, Math.max(0, (densityAt(point, seed) - .55) / .45));
  const kept = oversample.filter(point => keep(point) > ((point.x * 31.7 + point.z * 17.3 + seed) % 1));
  if (kept.length >= Math.max(3, Math.round(count * .6))) return kept;
  return oversample.slice(0, Math.max(3, Math.round(count * .6)));
}

// The invariant, as a number: clusters belonging to trees that were not drawn.
export function orphanClusters(plan, drawn) {
  return plan.reduce((total, entry) => total + (drawn.has(entry.item) ? 0 : entry.points.length), 0);
}

// Pure partition: no cluster resampling, renumbering, colour or scale change.
export function groupBlossomTiles(plan,near,span=24){
  const tiles=new Map();
  for(const entry of plan){
    entry.near=near(entry);
    const {x,z}=entry.item,key=[Math.floor(x/span),Math.floor(z/span),entry.near].join(':');
    if(!tiles.has(key))tiles.set(key,[]);
    tiles.get(key).push(entry);
  }
  return [...tiles.values()];
}
