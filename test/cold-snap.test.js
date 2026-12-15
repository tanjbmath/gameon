import assert from 'node:assert/strict';
import test from 'node:test';
import {townIncidents} from '../src/settlement/town-incidents.js';
import {incidentActions} from '../src/settlement/town-incident-workers.js';
import {effects, incidentPlacements, props} from '../src/settlement/town-incident-scene.js';
import {buildings, startingBuildings} from '../src/settlement/definitions.js';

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

test('frost separates from grass on value, by day and by night', () => {
  const frost = rgb(effects.coldSnap.color);
  // A pale colour cannot reach 3 to 1 against day grass: the lightest possible
  // white is 2.69 to 1, so the daylight read has to come from motion and shape
  // rather than from value, and the bar is set where the physics allows it.
  assert.ok(contrast([255, 255, 255], grassDay) < 3, 'the daylight ceiling has changed; re-measure');
  assert.ok(contrast(frost, grassDay) >= 2.4,
    `frost is ${contrast(frost, grassDay).toFixed(2)}:1 against day grass`);
  assert.ok(contrast(frost, grassNight) >= 4,
    `frost is ${contrast(frost, grassNight).toFixed(2)}:1 against night grass`);
});

test('every incident has a place to stand, so none of them throws on the frame it starts', () => {
  // The scene reads a per-kind offset from the site; a kind without one throws
  // inside the render loop, which blanks the whole view rather than the incident.
  for (const kind of Object.keys(townIncidents)) {
    assert.ok(Array.isArray(incidentPlacements[kind]), `${kind} has no placement and will throw when it starts`);
    assert.equal(incidentPlacements[kind].length, 2);
  }
});

test('frost falls and the dry spell does not', () => {
  assert.equal(effects.coldSnap.falling, true);
  assert.notEqual(effects.drought.falling, true);
  // Slower than rain, or it reads as the storm on the nursery.
  assert.ok(effects.coldSnap.cycle > effects.storm.cycle * 3);
});
