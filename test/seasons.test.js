import assert from 'node:assert/strict';
import test from 'node:test';
import {newSettlement, decodeSettlement, stepSettlement} from '../src/settlement/simulation.js';
import {advanceSeason, seasonLength, seasonLook, seasonOf, seasons} from '../src/settlement/seasons.js';
import {tuning} from '../src/settlement/definitions.js';
import {activeTownIncident, incidentChance, stepIncidents, townIncidents} from '../src/settlement/town-incidents.js';

test('a new town is a summer town and a save from before seasons opens unchanged', () => {
  assert.equal(seasonOf(newSettlement()),'summer');
  const old = {...newSettlement(), version:8};
  delete old.season;
  delete old.seasonAt;
  const restored = decodeSettlement(JSON.stringify(old));
  assert.equal(restored.version,9);
  assert.equal(restored.season,'summer','an old save must not change season on load');
  // Its season clock starts at its own clock, so it does not open by spending
  // seasons it never played.
  assert.equal(restored.seasonAt,restored.time);
  // And it looks exactly like the town it always was: no tint, no bare trees.
  assert.deepEqual(seasonLook(restored),seasonLook(newSettlement()));
});

test('a season is four in-game days, set in exactly one place', () => {
  assert.equal(tuning.seasonDays,4);
  assert.equal(seasonLength(),tuning.seasonDays*tuning.dayLength);
  assert.equal(seasonLength(),600,'four days at 150 game seconds a day');
  assert.equal('seasonLessons' in tuning,false,'the old lesson trigger is gone, not left beside the new one');
});

test('a season turns over on the town clock, once, and survives a save', () => {
  const state = newSettlement();
  state.time = seasonLength()-1;
  assert.equal(advanceSeason(state),false,'one second short is still summer');
  state.time = seasonLength();
  assert.equal(advanceSeason(state),true);
  assert.equal(seasonOf(state),'autumn');
  assert.equal(state.seasonAt,seasonLength());
  assert.equal(advanceSeason(state),false,'the same clock cannot turn two seasons');
  const restored = decodeSettlement(JSON.stringify(state));
  assert.equal(restored.season,'autumn');
  assert.equal(restored.seasonAt,state.seasonAt);
  state.time = seasonLength()*2;
  assert.equal(advanceSeason(state),true);
  assert.equal(seasonOf(state),'winter');
});

test('the year goes round in order and comes back to summer', () => {
  const state = newSettlement();
  const seen = [seasonOf(state)];
  for (let i = 1; i <= 4; i++) {
    state.time = seasonLength()*i;
    advanceSeason(state);
    seen.push(seasonOf(state));
  }
  assert.deepEqual(seen,['summer','autumn','winter','spring','summer']);
  assert.equal(state.seasonAt,seasonLength()*4);
});

test('a save opened after a long gap lands on the right season in one step, not a strobe', () => {
  const state = newSettlement();
  state.time = seasonLength()*7+5;
  assert.equal(advanceSeason(state),true);
  // summer is index 1, so seven seasons on is index (1+7)%4 = spring.
  assert.equal(seasonOf(state),'spring','seven seasons on is where it should land');
  assert.equal(state.seasonAt,seasonLength()*7);
  assert.equal(advanceSeason(state),false,'and it is settled, not one season per frame');
});

test('the settlement step is what turns the season, so nothing else has to remember to', () => {
  const state = newSettlement();
  // A town that is played, second by second, the way the loop plays it.
  for (let i = 0; i < seasonLength(); i++) stepSettlement(state,1);
  assert.equal(seasonOf(state),'autumn','a played season did not turn');
  // A town that is not played does not turn: time only moves with the child.
  const idle = newSettlement();
  idle.time = seasonLength()+1;
  assert.equal(seasonOf(idle),'summer','a town nobody played must not change season');
});

test('autumn has lost its leaves too, and kept the warmth', () => {
  const autumn = seasonLook({season:'autumn'});
  assert.equal(autumn.bare,true,'autumn stands in bare trees');
  assert.equal(autumn.cold,false,'autumn is not the cold snap');
  assert.equal(autumn.snow,false,'nothing lies on an autumn ground');
  assert.ok(autumn.ground && autumn.sun,'autumn is carried by warm ground and warm light');
});

test('winter is the cold snap without the cold snap', () => {
  const winter = seasonLook({season:'winter'});
  const spec = townIncidents.coldSnap;
  assert.equal(winter.bare,true,'winter strips the trees');
  assert.equal(winter.cold,true,'winter cools the ground and the light');
  assert.equal(winter.snow,true,'winter lies on the ground');
  assert.equal(spec.bare,true,'the cold snap still asks for the same look itself');
  assert.equal(spec.cold,true);
});

test('summer is the town with nothing done to it', () => {
  assert.deepEqual(seasonLook({season:'summer'}),{bare:false,cold:false,snow:false,ground:null,sun:null,sky:null});
  // An unknown or missing season is summer, not a crash and not a random season.
  assert.equal(seasonOf({}),'summer');
  assert.equal(seasonOf({season:'monsoon'}),'summer');
});

test('every season has a look, so none of them renders as an accident', () => {
  for (const season of seasons) {
    const look = seasonLook({season});
    assert.ok(look && typeof look.bare === 'boolean', season + ' has no look');
  }
});

test('an incident fires only in its own seasons, and an undeclared one fires in all', () => {
  assert.deepEqual(townIncidents.coldSnap.seasons,['autumn','winter']);
  assert.equal(townIncidents.fire.seasons,undefined,'fire is season-neutral on purpose');
  assert.equal(townIncidents.bees.seasons,undefined,'bees are unconstrained until he says otherwise');
});

// Walk the same cumulative roll the machinery uses, once per incident in the
// table, so every slice of the roll gets exercised and the set of kinds that
// actually came out is the set the filter lets through.
function reachableIn(season) {
  const base = newSettlement();
  base.districts.education.level = 2;
  base.season = season;
  base.time = 10_000;
  base.incidents = { nextAt: 0, active: null, lastKind: null };
  stepIncidents(base, ()=>0);
  base.incidents.active = null;
  base.incidents.lastKind = null;
  base.time = base.incidents.nextAt;
  const reached = new Set();
  let prior = 0;
  for (const kind of Object.keys(townIncidents)) {
    const sample = structuredClone(base);
    const chance = incidentChance(sample, kind);
    stepIncidents(sample, ()=>prior+chance/2);
    prior += chance;
    const incident = activeTownIncident(sample);
    if (incident) reached.add(incident.active.kind);
  }
  return reached;
}

test('a cold snap cannot fire in summer, and it can in autumn and winter', () => {
  assert.equal(reachableIn('summer').has('coldSnap'), false, 'the cold snap fired in summer');
  assert.ok(reachableIn('autumn').has('coldSnap'), 'autumn dropped the cold snap');
  assert.ok(reachableIn('winter').has('coldSnap'), 'winter dropped the cold snap');
});

test('fire is unconstrained, so it still fires in every season including winter', () => {
  for (const season of seasons) {
    assert.ok(reachableIn(season).has('fire'), 'fire stopped firing in ' + season);
  }
});
