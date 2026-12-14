import {snapshot} from '../modern/fixture.js';
import {fullReserveTown} from '../reserves/full-town.js';

// A finished town of the requested era, standing still so a crossing can be
// watched at the game's own camera and scale. snapshot('space') is not a Space
// town: it only clears every building's era, which is why Forest and Space looked
// identical. The full reserve town is the real Space one.
export function crossingFixture(era = 'space') {
  const state = era === 'space' ? fullReserveTown(true) : snapshot(era);
  state.lessons.push({id:'crossing-preview',activity:'arithmetic-practice'});
  state.districts.industry.level = 2;
  state.incidents = {nextAt:1e9,lastKind:null,active:null};
  return state;
}
