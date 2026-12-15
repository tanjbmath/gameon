import { tuning } from './definitions.js';

// A season is the baseline the town stands in, and an incident is weather on top
// of it. The two are separate facts: a cold snap in summer is a cold snap, and a
// winter with nothing happening is still winter.
export const seasons = Object.freeze(['spring', 'summer', 'autumn', 'winter']);

// The colours a season puts on the town. Summer is the town as it always was, so
// it carries no tint at all rather than a neutral one.
const looks = Object.freeze({
  summer: Object.freeze({ bare:false, cold:false, snow:false, ground:null, sun:null, sky:null }),
  autumn: Object.freeze({ bare:false, cold:false, snow:false, ground:'#c9b98a', sun:'#ffe0b4', sky:'#c8bb92' }),
  winter: Object.freeze({ bare:true, cold:true, snow:true, ground:'#8b9a9e', sun:'#cfdcee', sky:'#7d93a8' }),
  spring: Object.freeze({ bare:false, cold:false, snow:false, ground:'#b9d49a', sun:'#fff2c4', sky:'#bcd4a8' }),
});

export function seasonOf(state) {
  const season = state?.season;
  return seasons.includes(season) ? season : 'summer';
}

export function seasonLook(state) {
  return looks[seasonOf(state)];
}

// A season turns over on the child's own progress rather than on the calendar, so
// two children in the same town on the same day can be in different seasons. The
// mark is the number of completed activities the season changed at, which keeps it
// monotonic and makes it survive a save.
export function seasonProgress(state) {
  return Array.isArray(state?.lessons) ? state.lessons.length : 0;
}

export function advanceSeason(state) {
  const perSeason = tuning.seasonLessons;
  if (!Number.isFinite(perSeason) || perSeason < 1) return false;
  const progress = seasonProgress(state);
  const mark = Number.isSafeInteger(state.seasonAt) && state.seasonAt >= 0 ? state.seasonAt : 0;
  if (progress - mark < perSeason) return false;
  const index = seasons.indexOf(seasonOf(state));
  state.season = seasons[(index + 1) % seasons.length];
  state.seasonAt = mark + perSeason;
  return true;
}
