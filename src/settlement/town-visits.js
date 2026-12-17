import {buildings,sectors,tuning} from './definitions.js';
import {makeNavigation} from './layout.js';

// Four small visits in the same family as Santa and the duckling: something
// arrives, the player taps it, and something small and friendly happens. They
// share one record shape because they differ only in what the tap settles.
export const townVisits = Object.freeze({
  pedlar: Object.freeze({window:60, sector:'commerce'}),
  dog: Object.freeze({window:60, sector:'residential'}),
  letter: Object.freeze({window:60, sector:null}),
  travellers: Object.freeze({window:45, sector:'residential'}),
});
export const townVisitKinds = Object.freeze(Object.keys(townVisits));

const maxSerial = 8_000_000;
const radius = 1.4;
const stableGround = [[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
const mix = value => {
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return (value ^ (value >>> 16)) >>> 0;
};
// Everything a visit pays out comes from the visit itself, so a reload cannot
// reroll a better reward.
const roll = (visit, salt) => mix((Math.round(visit.startedAt * 1000) ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0);

const occupied = state => [...state.buildings, ...state.jobs.filter(job => !job.upgrade).map(job => job.pose)];
const inSector = (x, z, sector) => {
  const [left, right, top, bottom] = sectors[sector].bounds;
  return x >= left + radius && x <= right - radius && z >= top + radius && z <= bottom - radius;
};

// The spot is derived from the town: open ground beside a building the player
// already has, nearest the town centre first. Nothing is hardcoded, so a new
// building can never quietly take a visit's place away.
export function visitSpot(state, kind) {
  const spec = townVisits[kind];
  if (!spec) return null;
  const usable = state.buildings.filter(pose => !pose.id?.startsWith('store-')
    && Object.hasOwn(sectors, pose.sector) && buildings[pose.kind]);
  // Prefer the district that suits the visit, but never leave a slot empty just
  // because the town has not built that district yet: a pedlar with no market to
  // stand beside still turns up near the nearest building.
  const venues = spec.sector ? usable.filter(pose => pose.sector === spec.sector) : usable;
  const places = venues.length ? venues : usable;
  if (!places.length) return null;
  const centre = places.reduce((all, pose) => ({x:all.x + pose.x / places.length, z:all.z + pose.z / places.length}), {x:0,z:0});
  const nav = makeNavigation(occupied(state), state.ownedPlots, radius);
  const ordered = places.slice().sort((one, two) =>
    Math.hypot(one.x - centre.x, one.z - centre.z) - Math.hypot(two.x - centre.x, two.z - centre.z));
  for (const pose of ordered) {
    const {width, depth} = buildings[pose.kind];
    for (const step of [.4, 1.1, 2, 3.2]) for (const [u, v] of stableGround) {
      const x = pose.x + u * (width * .5 + radius + step);
      const z = pose.z + v * (depth * .5 + radius + step);
      if (inSector(x, z, pose.sector) && nav.clear({x,z}))
        return {x, z, siteId:pose.id, siteX:pose.x, siteZ:pose.z, district:pose.sector};
    }
  }
  return null;
}

export function startTownVisit(state, kind) {
  const spec = townVisits[kind], spot = visitSpot(state, kind);
  if (!spec || !spot) return null;
  state.townVisit = {kind, ...spot, startedAt:state.time, settledAt:null, choice:null};
  return state.townVisit;
}

export function restoreTownVisit(raw, time) {
  if (!raw || !Object.hasOwn(townVisits, raw.kind)) return null;
  const spec = townVisits[raw.kind];
  const {startedAt, settledAt} = raw;
  if (!Number.isInteger(raw.serial ?? 0) || (raw.serial ?? 0) < 0 || (raw.serial ?? 0) >= maxSerial) return null;
  if (!Number.isFinite(startedAt) || startedAt < 0 || startedAt > time) return null;
  if (![raw.x, raw.z, raw.siteX, raw.siteZ].every(Number.isFinite) || typeof raw.siteId !== 'string' || raw.siteId.length > 90) return null;
  if (!Object.hasOwn(sectors, raw.district)) return null;
  if (settledAt != null && (!Number.isFinite(settledAt) || settledAt < startedAt || settledAt > time
    || settledAt >= startedAt + spec.window)) return null;
  return {kind:raw.kind, x:raw.x, z:raw.z, siteId:raw.siteId, siteX:raw.siteX, siteZ:raw.siteZ, district:raw.district,
    startedAt, settledAt:settledAt ?? null, choice:typeof raw.choice === 'string' ? raw.choice : null};
}

export function activeTownVisit(state) {
  const visit = state.townVisit;
  if (!visit || !Object.hasOwn(townVisits, visit.kind)) return null;
  const spec = townVisits[visit.kind];
  const anchor = state.buildings.find(pose => pose.id === visit.siteId);
  // Moving the host ends the visit rather than leaving a visitor on ground the
  // player may now be using for something else.
  if (!anchor || anchor.x !== visit.siteX || anchor.z !== visit.siteZ) return null;
  const gone = visit.settledAt != null && state.time >= visit.settledAt + 4;
  return state.time < visit.startedAt + spec.window && !gone ? visit : null;
}

// What the tap settles. Returns what the town gained so the caller can say it,
// or {nothing:true} when there is nothing worth trading.
export function settleTownVisit(state, kind, startedAt, choice = null) {
  const visit = activeTownVisit(state);
  if (!visit || visit.kind !== kind || visit.startedAt !== startedAt || visit.settledAt != null) return null;
  const district = state.districts[visit.district];
  if (!district) return null;
  let gold = 0, resource = 0;
  if (kind === 'pedlar') {
    // The pedlar buys what the district has already made, so a busy district is
    // worth more than a quiet one.
    const units = Math.min(Math.floor(district.resource * .20), 100);
    if (units < 20) return {nothing:true};
    district.resource -= units;
    gold = Math.min(300, Math.max(60, units * 3));
  } else if (kind === 'letter') {
    resource = 25 + roll(visit, 2) % 21;
  } else if (kind === 'dog') {
    // No purse and no stock: the dog speeds the next project in its district.
    state.dogBoost = {district:visit.district, startedAt:visit.startedAt};
  } else if (kind === 'travellers') {
    const welcomed = choice === 'gardener' ? 'gardener' : 'trader';
    if (welcomed === 'gardener') resource = 30 + roll(visit, 3) % 21;
    else gold = 120 + roll(visit, 4) % 81;
    state.townVisit = {...visit, choice:welcomed};
  }
  if (resource) district.resource = Math.min(99999, district.resource + resource);
  if (gold) state.gold = Math.min(tuning.goldLimit, state.gold + gold);
  const settled = state.townVisit ?? visit;
  state.townVisit = {...settled, settledAt:state.time};
  return {gold, resource, district:visit.district};
}

// How much faster the dog makes the next project in its district.
export const dogBoostPercent = 15;
export function clearDogBoost(state, district) {
  if (state.dogBoost?.district === district) state.dogBoost = null;
}
