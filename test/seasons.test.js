import assert from 'node:assert/strict';
import test from 'node:test';
import {newSettlement, decodeSettlement} from '../src/settlement/simulation.js';
import {advanceSeason, seasonLook, seasonOf, seasons} from '../src/settlement/seasons.js';
import {tuning} from '../src/settlement/definitions.js';
import {townIncidents} from '../src/settlement/town-incidents.js';

const lessons = count => Array.from({length:count},(_,i)=>({id:'lesson-'+i,activity:'arithmetic-practice'}));

test('a new town is a summer town and a save from before seasons opens unchanged', () => {
  assert.equal(seasonOf(newSettlement()),'summer');
  const old = {...newSettlement(), version:8};
  delete old.season;
  delete old.seasonAt;
  const restored = decodeSettlement(JSON.stringify(old));
  assert.equal(restored.version,9);
  assert.equal(restored.season,'summer','an old save must not change season on load');
  assert.equal(restored.seasonAt,0);
  // And it looks exactly like the town it always was: no tint, no bare trees.
  assert.deepEqual(seasonLook(restored),seasonLook(newSettlement()));
});

test('a season turns over on progress, once, and survives a save', () => {
  const state = newSettlement();
  state.lessons = lessons(tuning.seasonLessons - 1);
  assert.equal(advanceSeason(state),false,'one lesson short is still summer');
  state.lessons = lessons(tuning.seasonLessons);
  assert.equal(advanceSeason(state),true);
  assert.equal(seasonOf(state),'autumn');
  assert.equal(advanceSeason(state),false,'the same lessons cannot turn two seasons');
  const restored = decodeSettlement(JSON.stringify(state));
  assert.equal(restored.season,'autumn');
  assert.equal(restored.seasonAt,state.seasonAt);
  state.lessons = lessons(tuning.seasonLessons * 2);
  assert.equal(advanceSeason(state),true);
  assert.equal(seasonOf(state),'winter');
});

test('the year goes round in order and comes back to summer', () => {
  const state = newSettlement();
  const seen = [seasonOf(state)];
  for (let i = 1; i <= 4; i++) {
    state.lessons = lessons(tuning.seasonLessons * i);
    advanceSeason(state);
    seen.push(seasonOf(state));
  }
  assert.deepEqual(seen,['summer','autumn','winter','spring','summer']);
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
