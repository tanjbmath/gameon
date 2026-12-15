import assert from 'node:assert/strict';
import test from 'node:test';
import {townIncidents} from '../src/settlement/town-incidents.js';
import {incidentActions} from '../src/settlement/town-incident-workers.js';
import {effects, incidentPlacements, props, snowPatches} from '../src/settlement/town-incident-scene.js';
import {buildings, startingBuildings} from '../src/settlement/definitions.js';
import {fullReserveTown} from '../preview/reserves/full-town.js';
import {localLaneNetwork} from '../src/settlement/local-lanes.js';

// Grass as the renderer draws it: the day albedo the town's ground uses, and the
// night value measured off a real frame at the darkest phase the cycle reaches.
// A colour is judged against both, because an incident has to read at any hour.
const grassDay = [154, 160, 139];
const grassNight = [101, 126, 69];

function luminance([r, g, b]) {
  const channel = value => {
    const c = value / 255;
    return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  };
  return .2126 * channel(r) + .7152 * channel(g) + .0722 * channel(b);
}

function contrast(a, b) {
  const first = luminance(a), second = luminance(b);
  return (Math.max(first, second) + .05) / (Math.min(first, second) + .05);
}

function rgb(hex) {
  return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
}

test('every incident has weather and somebody working at it', () => {
  for (const kind of Object.keys(townIncidents)) {
    assert.ok(incidentActions[kind], `${kind} has no worker action, so nobody ever arrives`);
    // Some incidents are props with no weather at all: an outbreak is crates and
    // mugs by the clinic. Either is a thing to see; neither is nothing.
    assert.ok(effects[kind] || props[kind], `${kind} has nothing to draw`);
  }
});

test('the cold snap lands on the homes, in a sector no other incident uses', () => {
  const spec = townIncidents.coldSnap;
  assert.equal(spec.site, 'home-east');
  assert.equal(spec.sector, 'residential');
  // Readiness is per district: an incident sharing a sector with another makes an
  // upgrade change the risk of a thing it has nothing to do with.
  const sectors = Object.entries(townIncidents).filter(([kind]) => kind !== 'coldSnap')
    .map(([, other]) => other.sector);
  assert.ok(!sectors.includes(spec.sector), 'another incident already owns this sector');
  const site = startingBuildings.find(pose => pose.id === spec.site);
  assert.ok(site, 'the cold snap site is not a building in the town');
  assert.equal(site.sector, spec.sector);
  for (const kind of spec.support) {
    assert.ok(buildings[kind], `${kind} is offered as protection but is not a building`);
  }
});

test('the cold snap changes the season and the weather, not just a prop', () => {
  const spec = townIncidents.coldSnap;
  // A pale object on green grass cannot carry weather: the ground and the light
  // have to change, and the trees follow them. Both flags are the incident saying
  // what it wants, so the view does not need a list of incident names.
  assert.equal(spec.bare, true, 'the cold snap has to strip the trees');
  assert.equal(spec.cold, true, 'the cold snap has to cool the ground and the light');
  assert.ok(props.coldSnap?.length, 'and something has to be at the site itself');
});

test('every incident has a place to stand, so none of them throws on the frame it starts', () => {
  // The scene reads a per-kind offset from the site; a kind without one throws
  // inside the render loop, which blanks the whole view rather than the incident.
  for (const kind of Object.keys(townIncidents)) {
    assert.ok(Array.isArray(incidentPlacements[kind]), `${kind} has no placement and will throw when it starts`);
    assert.equal(incidentPlacements[kind].length, 2);
  }
});

test('snow falls, opaquely, and the flakes are not a tint', () => {
  const snow = effects.coldSnap;
  assert.equal(snow.falling, true, 'snow that rose would read as the dry spell');
  assert.equal(snow.solid, true, 'a translucent flake on grass is a tint, not a shape');
  assert.ok(snow.cycle > effects.storm.cycle * 3, 'snow is slower than rain');
});

test('snow lies across the town and not on its roads or its roofs', () => {
  const state = fullReserveTown(true);
  const site = state.buildings.find(pose => pose.id === townIncidents.coldSnap.site);
  const lanes = localLaneNetwork(state).routes ?? {};
  const patches = snowPatches(site, lanes, state.buildings);
  assert.ok(patches.length >= 12, `only ${patches.length} patches: that is ovals, not snow`);
  const segments = Object.values(lanes).flatMap(points =>
    Array.isArray(points) ? points.slice(1).map((b, i) => [points[i], b]) : []);
  const toSegment = (x, z, a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
  };
  for (const patch of patches) {
    for (const [a, b] of segments) {
      assert.ok(toSegment(patch.x, patch.z, a, b) > .5, 'a patch landed on a road');
    }
    for (const pose of state.buildings) {
      assert.ok(Math.hypot(pose.x - patch.x, pose.z - patch.z) > patch.radius, 'a patch landed under a building');
    }
  }
});

test('snow separates from the cold ground it lies on', () => {
  // The cold tint takes the grass to about (91,133,94). White against that is the
  // reason the frost was worth bringing back: it was never the wrong colour, it was
  // early, and the ground had to go dark first.
  const coldGrass = [91, 133, 94];
  const snow = rgb(effects.coldSnap.color);
  assert.ok(contrast(snow, coldGrass) >= 3,
    `snow is ${contrast(snow, coldGrass).toFixed(2)}:1 against the cold ground`);
  // And it is still the wrong thing on the old bright grass, which is why the tint
  // is not optional.
  assert.ok(contrast(snow, grassDay) < 3, 'the bright-day case has changed; re-measure');
});
