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

// A cluster is a fixed fraction of the crown's own radius, capped so a large crown
// reads as many small flowers rather than a few big balls. The cap is low enough that
// a belt crown is a mass of blossom; the count cap above is high enough that lowering
// the size does not leave the big crowns sparse.
export function clusterSizeFor(radius) {
  if (!Number.isFinite(radius) || radius <= 0) return 0;
  return Math.min(radius * .22, .26);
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
      size: clusterSizeFor(radius),
      shade: shadeFor(item),
      seed: seedFor(item),
      points: pickSpread(points, clustersFor(radius), seedFor(item)),
    });
  }
  return plan;
}

// The invariant, as a number: clusters belonging to trees that were not drawn.
export function orphanClusters(plan, drawn) {
  return plan.reduce((total, entry) => total + (drawn.has(entry.item) ? 0 : entry.points.length), 0);
}
