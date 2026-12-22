import assert from 'node:assert/strict';
import test from 'node:test';
import {blossomShades, clustersFor, clusterSizeFor, coverageFor, densityAt, orphanClusters, pickSpread, planBlossom, scatterFor, shadeFor, seedFor, spacingFor} from '../src/settlement/blossom.js';

function point(x, y, z) {
  return {x, y, z, distanceToSquared(other) { return (x - other.x) ** 2 + (y - other.y) ** 2 + (z - other.z) ** 2; }};
}
// A shell of points, the way a crown's vertices look.
function crown(count = 80, radius = 1) {
  return Array.from({length: count}, (_, i) => {
    const turn = i * 2.39996, lift = Math.cos(i / count * Math.PI);
    const ring = Math.sqrt(Math.max(0, 1 - lift * lift));
    return point(Math.cos(turn) * ring * radius, lift * radius, Math.sin(turn) * ring * radius);
  });
}

test('a small crown keeps green showing through and a large one is covered', () => {
  // The rule has to hold at every size, not be tuned for one.
  assert.ok(coverageFor(.2) < .25, 'a sapling should be mostly green');
  assert.ok(coverageFor(.52) > .6 && coverageFor(.52) < .9, 'the median crown is dense but not solid');
  // A big crown covers most of its disc, and cannot cover all of it: the no-overlap
  // ceiling below is what holds the number there, and overlap is what made the dense
  // end a crust. 0.64 is 140 clusters of 0.135 across gaps of 0.30.
  assert.ok(coverageFor(1) > .55 && coverageFor(1) < .8, `a metre of crown: ${coverageFor(1)}`);
  assert.ok(coverageFor(2) > .55 && coverageFor(2) < .8);
  // And the two halves both grow with the crown.
  assert.ok(clusterSizeFor(.4) < clusterSizeFor(.8));
  assert.ok(clustersFor(.4) < clustersFor(.8));
  assert.ok(clustersFor(.2) >= 4, 'never so few that a crown is bare');
  assert.ok(clustersFor(20) <= 140, 'and never so many that a big crown is a lump');
  assert.ok(clusterSizeFor(3) <= .26, 'a large crown still gets small flowers');
  assert.ok(coverageFor(2) < .7, 'and never so wide that neighbours merge');
});

test('the scatter is even: no two clusters crowd, and the count is what was asked', () => {
  const points = crown(120, 1);
  const chosen = pickSpread(points, 16, 7);
  assert.equal(chosen.length, 16);
  let closest = Infinity;
  for (const a of chosen) for (const b of chosen) if (a !== b) closest = Math.min(closest, Math.sqrt(a.distanceToSquared(b)));
  // Farthest-point sampling puts the closest pair at least this far apart on a shell
  // of radius one; a spiral that clumps falls well under it.
  assert.ok(closest > .5, `closest pair was ${closest.toFixed(2)}`);
  assert.equal(new Set(chosen).size, 16, 'no cluster is placed twice');
});

test('the same tree blossoms the same way every time, and neighbours differ', () => {
  const a = {x: 3.2, z: -7.4}, b = {x: 3.2, z: -7.4}, c = {x: 12.1, z: 4.9};
  assert.equal(seedFor(a), seedFor(b));
  assert.equal(shadeFor(a), shadeFor(b));
  const shades = new Set([a, c, {x: -4, z: 9}, {x: 18, z: 2}, {x: 6, z: 6}].map(shadeFor));
  assert.ok(shades.size > 1, 'every tree in a town must not be the same colour');
  for (const shade of shades) assert.ok(blossomShades.includes(shade));
});

test('the scatter is uneven as texture, never one side bare and one side solid', () => {
  const points = crown(240, 1);
  const chosen = scatterFor(points, 60, 4242);
  // Regions at the scale a child sees, a quarter of the crown across rather than a
  // sliver of it: a test on eight thin sectors passes a crown with a solid side and a
  // bare side, because one cluster in a sector satisfies it and two clusters beside
  // fourteen still looks bare. Counts per quadrant, then quietest against busiest.
  const quadrants = [0, 0, 0, 0];
  for (const point of chosen) quadrants[(point.x >= 0 ? 1 : 0) + (point.z >= 0 ? 2 : 0)]++;
  const quiet = Math.min(...quadrants), busy = Math.max(...quadrants);
  assert.ok(quiet / busy >= .55, `the quietest quadrant is under half the busiest: ${quadrants.join(',')}`);
  assert.ok(busy / quiet >= 1.15, `too even to read as texture: ${quadrants.join(',')}`);
  // And the field itself varies rather than being a constant, without swinging enough
  // to empty one part of a crown.
  const values = points.map(point => densityAt(point, 4242));
  const low = Math.min(...values), high = Math.max(...values);
  assert.ok(high - low > .05, 'the field is flat');
  assert.ok(low / high > .5, 'the field swings too far to be texture');
});

test('a cluster never overlaps its neighbour on the densest crown', () => {
  for (const radius of [.2, .52, 1, 2, 3]) {
    const count = clustersFor(radius), size = clusterSizeFor(radius, count);
    const gap = spacingFor(radius, count);
    // Discs that touch would be one shape rather than two flowers, so the size stays
    // under half the gap between neighbours at every crown size.
    assert.ok(size <= gap * .46, `crown ${radius}: clusters of ${size} in gaps of ${gap} merge`);
  }
  // The cap only bites where the crown is dense: a sapling keeps its fifth of a crown.
  assert.ok(Math.abs(clusterSizeFor(.2) - .044) < .001);
});

test('a cluster is never drawn without its tree', () => {
  const items = [
    {x: 1, z: 1, crownRadius: 1},
    {x: 5, z: 1, crownRadius: 1},   // hidden under a building
    {x: 9, z: 1, crownRadius: 1},   // in a scenery group that is switched off
  ];
  const drawn = new Set([items[0], items[1]]);
  const hidden = new Set([items[1]]);
  const plan = planBlossom(items, {pointsFor: () => crown(40, 1), radiusFor: item => item.crownRadius, drawn, hidden});
  assert.equal(plan.length, 1, 'only the drawn, unhidden tree is planned');
  assert.equal(plan[0].item, items[0]);
  assert.equal(orphanClusters(plan, drawn), 0, 'the invariant is a number, not a hope');
  // And it catches a regression: a plan entry for a tree that is not drawn.
  const bad = [...plan, {item: items[2], points: [1, 2, 3]}];
  assert.equal(orphanClusters(bad, drawn), 3);
});

test('spatial blossom partition retains every exact cluster and separates dot/petal tiles',async()=>{
  const {groupBlossomTiles}=await import('../src/settlement/blossom.js');
  const points=[{x:1,y:2,z:3},{x:2,y:3,z:4}];
  const plan=[
    {item:{x:-1,z:0},size:1,points,shade:'pink'},
    {item:{x:0,z:0},size:2,points,shade:'white'},
    {item:{x:23,z:23},size:2,points,shade:'coral'},
    {item:{x:23,z:23},size:1,points,shade:'pink'},
    {item:{x:24,z:0},size:2,points,shade:'pink'},
  ];
  const tiles=groupBlossomTiles(plan,entry=>entry.size===2);
  assert.equal(tiles.length,4);
  assert.equal(tiles.flat().length,plan.length);
  assert.equal(tiles.flat().reduce((n,e)=>n+e.points.length,0),10);
  for(const entry of plan)assert.equal(entry.points,points);
  for(const tile of tiles)assert.ok(tile.every(entry=>entry.near===tile[0].near));
});
