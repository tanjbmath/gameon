import {snapshot} from '../modern/fixture.js';

// A finished town of the requested era, standing still so a crossing can be
// watched at the game's own camera and scale.
export function crossingFixture(era = 'space') {
  const state = snapshot(era);
  state.lessons.push({id:'crossing-preview',activity:'arithmetic-practice'});
  state.districts.industry.level = 2;
  state.incidents = {nextAt:1e9,lastKind:null,active:null};
  return state;
}
