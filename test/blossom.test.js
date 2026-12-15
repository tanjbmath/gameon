import assert from 'node:assert/strict';
import test from 'node:test';
import {blossomShades, clustersFor, clusterSizeFor, coverageFor, densityAt, orphanClusters, pickSpread, planBlossom, scatterFor, shadeFor, seedFor} from '../src/settlement/blossom.js';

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
  assert.equal(coverageFor(1), 1, 'a metre of crown radius is fully covered');
  assert.equal(coverageFor(2), 1);
  // And the two halves both grow with the crown.
  assert.ok(clusterSizeFor(.4) < clusterSizeFor(.8));
  assert.ok(clustersFor(.4) < clustersFor(.8));
  assert.ok(clustersFor(.2) >= 4, 'never so few that a crown is bare');
  assert.ok(clustersFor(20) <= 140, 'and never so many that a big crown is a lump');
  assert.ok(clusterSizeFor(3) <= .26, 'a large crown still gets small flowers');
  assert.equal(coverageFor(2), 1, 'and stays covered now the flowers are smaller');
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

test('the scatter is uneven in density but never bare on one side', () => {
  const points = crown(240, 1);
  const chosen = scatterFor(points, 60, 4242);
  const sectors = new Array(8).fill(0);
  for (const point of chosen) {
    const turn = Math.atan2(point.z, point.x);
    sectors[Math.floor(((turn + Math.PI) / (2 * Math.PI)) * 8) % 8]++;
  }
  // Uneven means natural variation, not one dense patch and a bare side: every sector
  // carries something, and the spread between the busiest and the quietest is real.
  assert.ok(Math.min(...sectors) >= 1, `a sector was bare: ${sectors.join(',')}`);
  assert.ok(Math.max(...sectors) - Math.min(...sectors) >= 3, `too even: ${sectors.join(',')}`);
  // And the density field itself varies rather than being a constant.
  const values = points.map(point => densityAt(point, 4242));
  assert.ok(Math.max(...values) - Math.min(...values) > .3, 'the field is flat');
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
