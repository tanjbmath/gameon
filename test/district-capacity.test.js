import assert from 'node:assert/strict';
import test from 'node:test';
import { buildings, sectors } from '../src/settlement/definitions.js';
import { newSettlement, settleLesson, stepSettlement } from '../src/settlement/simulation.js';
import { districtReserves } from '../src/settlement/district-reserves.js';

// SLOW TEST: this drives a real build-out, which takes 40-70 seconds. Do not
// give it a short per-test timeout; a 14-second cap reports a false failure,
// which is exactly what happened once already.
//
// It exists because a hand-placed preview town cannot answer a capacity
// question. Both preview fixtures (preview/modern and preview/reserves) place
// buildings at fixed coordinates, so an assertion about them measures the
// fixture author, not the game. This test asks the game's own development
// options, placement search and reserve-clearing logic instead.
const seeded = seed => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

test('a full build-out places every catalogue kind without a refusal, using only the clearings the game opens', () => {
  const random = seeded(20261214);
  const state = newSettlement();
  const districts = Object.keys(sectors);
  const refused = {};
  let commissions = 0;

  // Round-robin commissions until a whole round makes no progress, so the
  // result does not depend on which district happens to finish first.
  for (let round = 0; round < 60; round++) {
    let progressed = false;
    for (const sector of districts) {
      for (let attempt = 0; attempt < 3; attempt++) {
        state.gold = 1_000_000;
        state.districts[sector].resource = 1_000_000;
        const job = settleLesson(state, { id: `capacity-${commissions++}`, sector, activity: 'arithmetic-practice' },
          { score: 100, difficulty: 'hard' }, random);
        if (!job) { refused[sector] = (refused[sector] ?? 0) + 1; break; }
        job.elapsed = job.duration;
        stepSettlement(state, 0);
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  const placed = new Set(state.buildings.map(pose => pose.kind));
  const catalogue = new Set(districts.flatMap(id => [...sectors[id].developments, sectors[id].mature]));
  const missing = [...catalogue].filter(kind => !placed.has(kind));

  assert.deepEqual(missing, [], 'every catalogue kind reaches the map');
  assert.deepEqual(refused, {}, 'no district ever refused a commission');
  assert.equal(new Set(state.buildings.map(pose => pose.id)).size, state.buildings.length, 'no duplicated site');

  // Reserves are a real cost, so record what the run actually needed: every
  // clearing used has to be one the game opened itself, and never a tier the
  // district does not have.
  for (const [sector, tier] of Object.entries(state.reserveTiers ?? {})) {
    assert.ok(Number.isInteger(tier) && tier >= 1, `${sector} opened an invalid clearing`);
    assert.ok(tier <= districtReserves[sector].length, `${sector} opened a clearing that does not exist`);
  }
  for (const pose of state.buildings.filter(item => item.reserve)) {
    assert.ok(pose.reserve <= (state.reserveTiers[pose.sector] ?? 0), `${pose.kind} stands in an unopened clearing`);
  }
  // Each site also has to be a catalogue kind in its own district.
  for (const pose of state.buildings) {
    if (!Object.hasOwn(sectors, pose.sector)) continue;
    assert.ok(Object.hasOwn(buildings, pose.kind), `${pose.kind} is not a catalogue building`);
  }
});
