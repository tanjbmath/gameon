import assert from 'node:assert/strict';
import test from 'node:test';
import {townIncidents} from '../src/settlement/town-incidents.js';
import {effects, incidentPlacements, snowCoverScale} from '../src/settlement/town-incident-scene.js';
import {buildings, expansionBuildings} from '../src/settlement/definitions.js';

test('the snowfall is a winter incident, in a sector no other incident uses', () => {
  const spec = townIncidents.snowfall;
  assert.deepEqual(spec.seasons, ['winter'], 'a snowfall in summer is a different game');
  const sectors = Object.entries(townIncidents).filter(([kind]) => kind !== 'snowfall')
    .map(([, other]) => other.sector);
  assert.ok(!sectors.includes(spec.sector), 'another incident already owns this sector');
  const site = expansionBuildings.find(pose => pose.id === spec.site);
  assert.ok(site, 'the snowfall site is not a building in the town');
  assert.equal(site.sector, spec.sector);
  for (const kind of spec.support) assert.ok(buildings[kind], `${kind} is offered as protection but is not a building`);
  assert.ok(spec.duration > 0 && spec.cost.gold >= 0);
});

test('the flurry is heavier than the cold snap and still reads as flakes', () => {
  const flurry = effects.snowfall, dusting = effects.coldSnap;
  assert.equal(flurry.falling, true, 'snow that rose would read as the dry spell');
  assert.equal(flurry.solid, true, 'a translucent flake on grass is a tint, not a shape');
  assert.ok(flurry.count > dusting.count, 'the flurry must be denser than the cold snap');
  assert.ok(flurry.flake > .065, 'and its flakes bigger than the cold snap default');
  assert.ok(flurry.cycle < dusting.cycle, 'and coming down faster');
  assert.ok(Array.isArray(incidentPlacements.snowfall) && incidentPlacements.snowfall.length === 2);
});

test('a snowfall fills the ground in and melts back to the season, not to bare grass', () => {
  const duration = townIncidents.snowfall.duration;
  const at = elapsed => snowCoverScale({seasonSnow:true, kind:'snowfall', recovering:elapsed >= duration*.8, elapsed, duration});
  assert.equal(at(0), 1, 'it starts on winter\'s own dusting, not on nothing');
  assert.ok(at(duration*.25) > 1, 'and fills in while it runs');
  assert.ok(at(duration*.6) > 1.1, 'a modest thickening, not a burial');
  assert.ok(at(duration*.6) < 1.25, 'and the ground is not buried');
  // Never below the season, at any point in the run or the melt.
  for (let t = 0; t <= duration; t += .5) assert.ok(at(t) >= 1, `snow vanished at ${t}s`);
  assert.equal(at(duration), 1, 'and the melt lands exactly on the season\'s dusting');
});

test('the cold snap keeps its own curve, which is not the snowfall\'s', () => {
  const duration = townIncidents.coldSnap.duration;
  // Its growth is the formula it always had: a third of the run to reach full.
  assert.equal(snowCoverScale({kind:'coldSnap', elapsed:duration*.17, duration}), .5);
  assert.equal(snowCoverScale({kind:'coldSnap', elapsed:duration*.5, duration}), 1);
});

test('a season with no snow of its own is drawn with none', () => {
  assert.equal(snowCoverScale({seasonSnow:false}), 0);
  assert.equal(snowCoverScale({seasonSnow:true}), 1);
});
