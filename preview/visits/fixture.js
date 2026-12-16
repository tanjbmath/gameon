import {snapshot} from '../modern/fixture.js';
import {fullReserveTown} from '../reserves/full-town.js';

// A finished town with a visit already standing in it. snapshot('space') only
// clears every era rather than building a Space town, so Space uses the full
// reserve town, which really is one.
export function visitFixture(era = 'modern') {
  const state = era === 'space' ? fullReserveTown(true) : snapshot(era);
  state.lessons.push({id:'visit-preview',activity:'arithmetic-practice'});
  state.districts.industry.level = 2;
  state.incidents = {nextAt:1e9,lastKind:null,active:null};
  state.districts.commerce.resource = 200;
  return state;
}
