import {fullReserveTown} from '../reserves/full-town.js';

// A finished town with one incident running at its own site, standing still so it
// can be watched at the game's own camera and scale.
export function incidentFixture(kind, elapsed = 18) {
  const state = fullReserveTown(true);
  state.lessons.push({id:'incident-preview',activity:'arithmetic-practice'});
  state.districts.industry.level = 2;
  const startedAt = state.time;
  state.incidents = {nextAt:1e9, lastKind:null, active:{kind, startedAt, cost:null}};
  // The incident workers walk between the site and its supply points, which needs
  // the plots the town owns. A fixture that leaves it out renders nothing at all.
  state.ownedPlots ??= [];
  state.jobs ??= [];
  state.time = startedAt + elapsed;
  return {state, startedAt};
}
