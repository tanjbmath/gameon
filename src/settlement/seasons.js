import { tuning } from './definitions.js';

// A season is the baseline the town stands in, and an incident is weather on top
// of it. The two are separate facts: a cold snap in summer is a cold snap, and a
// winter with nothing happening is still winter.
export const seasons = Object.freeze(['spring', 'summer', 'autumn', 'winter']);

// The colours a season puts on the town. Summer is the town as it always was, so
// it carries no tint at all rather than a neutral one.
const looks = Object.freeze({
  summer: Object.freeze({ bare:false, cold:false, snow:false, ground:null, sun:null, sky:null }),
  // Autumn is the bare trees under warm, dry light: the leaves are gone, the cold
  // and the snow are not here yet. Bare is not a winter-only property.
  autumn: Object.freeze({ bare:true, cold:false, snow:false, ground:'#c9b98a', sun:'#ffe0b4', sky:'#c8bb92' }),
  winter: Object.freeze({ bare:true, cold:true, snow:true, ground:'#8b9a9e', sun:'#cfdcee', sky:'#7d93a8' }),
  // Spring is a tint, not art: there is no blossom or pale-green tree in the
  // assets, so it is summer's live trees under paler, fresher ground and a sun
  // sitting higher in the sky.
  spring: Object.freeze({ bare:false, cold:false, snow:false, ground:'#d9f0c6', sun:'#fff6d8', sky:'#d3e7cf', lift:.12 }),
});

export function seasonOf(state) {
  const season = state?.season;
  return seasons.includes(season) ? season : 'summer';
}

export function seasonLook(state) {
  return looks[seasonOf(state)];
}

// A season is a length of game time, and game time only moves while the child is
// playing, so two children in the same town on the same day can be in different
// seasons and nobody's town changes while they are away.
export function seasonLength() {
  const days = tuning.seasonDays, day = tuning.dayLength;
  return Number.isFinite(days) && Number.isFinite(day) ? days * day : 0;
}

export function seasonProgress(state) {
  const now = Number.isFinite(state?.time) ? state.time : 0;
  const mark = Number.isFinite(state?.seasonAt) && state.seasonAt >= 0 ? state.seasonAt : 0;
  return Math.max(0, now - mark);
}

export function advanceSeason(state) {
  const perSeason = seasonLength();
  if (!perSeason) return false;
  const elapsed = seasonProgress(state);
  if (elapsed < perSeason) return false;
  // A save opened after a long gap catches up in one step rather than flipping a
  // season every frame until it arrives.
  const steps = Math.floor(elapsed / perSeason);
  const mark = Number.isFinite(state.seasonAt) && state.seasonAt >= 0 ? state.seasonAt : 0;
  const index = seasons.indexOf(seasonOf(state));
  state.season = seasons[(index + steps) % seasons.length];
  state.seasonAt = mark + steps * perSeason;
  return true;
}
