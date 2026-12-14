import {snapshot} from '../modern/fixture.js';

// A finished town with a visit already standing in it, so the visitor and its
// prop can be looked at at the game's own camera and scale.
export function visitFixture(era = 'modern') {
  const state = snapshot(era);
  state.lessons.push({id:'visit-preview',activity:'arithmetic-practice'});
  state.districts.industry.level = 2;
  state.incidents = {nextAt:1e9,lastKind:null,active:null};
  state.districts.commerce.resource = 200;
  return state;
}
