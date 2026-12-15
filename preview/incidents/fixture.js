import {eraModel, industrialEra, medievalEra, modernEra, spaceEra} from '../../src/settlement/building-eras.js';
import {spaceSites} from '../../src/settlement/space-catalog.js';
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

const eras = new Map([medievalEra, industrialEra, modernEra, spaceEra].map(era => [era, era]));
export function applyPreviewEra(state, requested) {
  const era = eras.get(requested);
  if (!era) return;
  for (const pose of state.buildings) {
    const site = era === spaceEra && Object.hasOwn(spaceSites, pose.kind) ? spaceSites[pose.kind] : null;
    // Don't relocate a site into another logical district without moving its plot.
    // Unavailable conversions keep their previous art (e.g. Modern civic commissions).
    if (site && site.sector !== pose.sector) continue;
    if (eraModel({...pose, era})) pose.era = era;
  }
}
