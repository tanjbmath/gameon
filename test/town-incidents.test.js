import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeSettlement, newSettlement, stepSettlement } from '../src/settlement/simulation.js';
import { activeTownIncident, incidentChance, incidentTiming, maxConcurrentEvents, stepIncidents, townIncidents } from '../src/settlement/town-incidents.js';
import {snapshot} from '../preview/modern/fixture.js';
import {activeSantaVisit} from '../src/settlement/santa-visit.js';
import {activeDucklingVisit} from '../src/settlement/duckling-visit.js';
import {activeTownMoment} from '../src/settlement/town-moments.js';
import {activeModernTownEvent} from '../src/settlement/modern-town-events.js';
import {activeTownShow} from '../src/settlement/town-shows.js';

// Incidents now wait for a town's first completed district project. Education is
// bumped because no incident belongs to it, so the rule change moves no chance
// and no expected cost anywhere below.
function grown() {
  const state = newSettlement();
  state.districts.education.level = 2;
  return state;
}

test('incidents use active play time, recover automatically and avoid immediate repeats', () => {
  const state = grown();
  stepSettlement(state,0);
  assert.equal(state.incidents,null);
  stepIncidents(state,()=>0);
  assert.equal(state.incidents.nextAt,incidentTiming.first[0]);
  state.time = state.incidents.nextAt-1;
  stepIncidents(state,()=>0);
  assert.equal(activeTownIncident(state),null);
  state.time++;
  const baseline = structuredClone(state);
  let priorChance = 0;
  for (const kind of Object.keys(townIncidents)) {
    const sample = structuredClone(baseline);
    const chance = incidentChance(sample,kind);
    stepIncidents(sample,()=>priorChance+chance/2);
    priorChance += chance;
    assert.equal(activeTownIncident(sample).active.kind,kind);
  }
  stepIncidents(state,()=>0);
  const incident = activeTownIncident(state);
  assert.equal(incident.active.kind,'outbreak');
  assert.equal(incident.recovering,false);
  state.time += 35;
  assert.equal(activeTownIncident(state).recovering,true);
  state.time = incident.active.startedAt+incident.spec.duration;
  stepIncidents(state,()=>0);
  assert.equal(activeTownIncident(state),null);
  state.time = state.incidents.nextAt;
  stepIncidents(state,()=>0);
  assert.equal(activeTownIncident(state).active.kind,'drought');
  assert.equal(state.gold,baseline.gold-incident.active.cost.gold);
  assert.deepEqual(state.buildings,baseline.buildings);
  assert.equal(state.districts.healthcare.resource,baseline.districts.healthcare.resource-incident.active.cost.resource);
  assert.equal(state.districts.agriculture.resource,baseline.districts.agriculture.resource-state.incidents.active.cost.resource);
});

test('events skip sites under construction and survive reload without rerolling', () => {
  const state = grown();
  state.time=120;
  state.incidents={nextAt:120,lastKind:null,active:null};
  const pose=state.buildings.find(site=>site.id==='willowrest-clinic');
  state.jobs.push({id:'clinic-job',pose:{...pose,level:2},upgrade:true,elapsed:0,duration:30});
  stepIncidents(state,()=>0);
  assert.equal(activeTownIncident(state).active.kind,'drought');
  const restored=decodeSettlement(JSON.stringify(state));
  assert.deepEqual(restored.incidents,state.incidents);
  stepSettlement(restored,1);
  assert.deepEqual(restored.incidents,state.incidents);
  assert.equal(activeTownIncident(restored).elapsed,1);
});

test('older saves open and invalid optional event data cannot invalidate a village', () => {
  const state = newSettlement();
  delete state.incidents;
  assert.equal(decodeSettlement(JSON.stringify(state)).incidents,null);
  state.incidents={nextAt:220,lastKind:'unknown',active:{ kind:'unknown', startedAt:0 }};
  assert.deepEqual(decodeSettlement(JSON.stringify(state)).incidents,{nextAt:220,lastKind:null,active:null});
});

test('readiness lowers the relevant incident risk and leaves more quiet checks', () => {
  const state = grown();
  const baseline = Object.fromEntries(Object.keys(townIncidents).map(kind=>[kind,incidentChance(state,kind)]));
  for (const [kind,spec] of Object.entries(townIncidents)) {
    const upgraded = structuredClone(state);
    upgraded.districts[spec.sector].level++;
    assert.ok(incidentChance(upgraded,kind)<baseline[kind]);
    for (const other of Object.keys(baseline).filter(other=>other!==kind)) {
      assert.equal(incidentChance(upgraded,other),baseline[other]);
    }
    const building = {id:'mitigation',kind:spec.support[0],sector:spec.sector};
    upgraded.jobs.push({pose:building});
    const before = incidentChance(upgraded,kind);
    assert.equal(incidentChance(upgraded,kind),before);
    upgraded.buildings.push(building);
    assert.ok(incidentChance(upgraded,kind)<before);
  }
  state.time = 120;
  state.incidents = {nextAt:120,lastKind:null,active:null};
  const prepared = structuredClone(state);
  for (const spec of Object.values(townIncidents)) {
    prepared.districts[spec.sector].level=5;
    prepared.buildings.push({kind:spec.support[0]});
  }
  stepIncidents(state,()=>.5);
  stepIncidents(prepared,()=>.5);
  assert.ok(activeTownIncident(state));
  assert.equal(activeTownIncident(prepared),null);
  assert.ok(prepared.incidents.nextAt >= prepared.time+incidentTiming.retry[0]);
  assert.equal(prepared.gold,34);
});

test('recovery spends the right balances once, even after reload, and caps tight budgets', () => {
  for (const [kind,spec] of Object.entries(townIncidents)) {
    const state = grown();
    state.time = 120;
    state.incidents = {nextAt:120,lastKind:null,active:null};
    state.gold = 200;
    state.districts[spec.sector].resource = 200;
    const kinds = Object.keys(townIncidents);
    const previous = kinds.slice(0,kinds.indexOf(kind));
    const roll = previous.reduce((total,id)=>total+incidentChance(state,id),0)+incidentChance(state,kind)/2;
    stepIncidents(state,()=>roll);
    assert.deepEqual(activeTownIncident(state).active.cost,spec.cost);
    assert.equal(state.gold,200-spec.cost.gold);
    assert.equal(state.districts[spec.sector].resource,200-spec.cost.resource);
    const reloaded = decodeSettlement(JSON.stringify(state));
    reloaded.time += 2;
    stepIncidents(reloaded,()=>0);
    assert.equal(reloaded.gold,state.gold);
    assert.deepEqual(reloaded.districts,state.districts);
    assert.deepEqual(reloaded.incidents,state.incidents);
  }
  const tight = grown();
  tight.time=120;
  tight.incidents={nextAt:120,lastKind:null,active:null};
  tight.gold=2;
  tight.districts.healthcare.resource=3;
  stepIncidents(tight,()=>0);
  assert.deepEqual(activeTownIncident(tight).active.cost,{gold:0,resource:0});
  assert.equal(tight.gold,2);
  assert.equal(tight.districts.healthcare.resource,3);
});

test('free incidents from an older save stay free after the update', () => {
  const state = newSettlement();
  state.time=120;
  state.incidents={nextAt:410,lastKind:'fire',active:{kind:'fire',startedAt:110}};
  const restored=decodeSettlement(JSON.stringify(state));
  stepIncidents(restored,()=>0);
  assert.deepEqual(activeTownIncident(restored).active.cost,{gold:0,resource:0});
  assert.equal(restored.gold,state.gold);
  assert.deepEqual(restored.districts,state.districts);
});

test('larger districts pay more for recovery and retain the recorded fee on reload', () => {
  for (const [level,gold,resource] of [[1,36,16],[5,154,44],[10,175,60],[30,175,60]]) {
    const state = grown();
    state.time = 120;
    state.incidents = {nextAt:120,lastKind:null,active:null};
    state.gold = 500;
    state.districts.industry = {...state.districts.industry,level,resource:200};
    const roll = incidentChance(state,'outbreak')+incidentChance(state,'drought')+incidentChance(state,'fire')/2;
    stepIncidents(state,()=>roll);
    assert.deepEqual(activeTownIncident(state).active.cost,{gold,resource});
    assert.equal(state.gold,500-gold);
    assert.equal(state.districts.industry.resource,200-resource);
    assert.deepEqual(decodeSettlement(JSON.stringify(state)).incidents,state.incidents);
  }
});

test('a young town pays a share of its available balances for the same fire', () => {
  const state = grown();
  state.time = 120;
  state.incidents = {nextAt:120,lastKind:null,active:null};
  const roll = incidentChance(state,'outbreak')+incidentChance(state,'drought')+incidentChance(state,'fire')/2;
  stepIncidents(state,()=>roll);
  assert.deepEqual(activeTownIncident(state).active.cost,{gold:11,resource:3});
  assert.equal(state.gold,23);
  assert.equal(state.districts.industry.resource,8);
});

test('a new town has no incidents until its first district project finishes', () => {
  const state = newSettlement();
  for (let i = 0; i < 600; i++) stepSettlement(state, 1);
  assert.equal(activeTownIncident(state), null);
  assert.equal(state.incidents.active, null);
  // A finished quiz is not the gate; a completed district project is.
  state.lessons.push({ id: 'lesson', activity: 'arithmetic-practice' });
  for (let i = 0; i < 60; i++) stepSettlement(state, 1);
  assert.equal(activeTownIncident(state), null);
  state.districts.education.level = 2;
  const due = state.time + incidentTiming.first[0];
  assert.equal(state.incidents.nextAt, due);
  state.time = due - 1;
  stepIncidents(state, () => 0);
  assert.equal(activeTownIncident(state), null);
  state.time = due;
  stepIncidents(state, () => 0);
  assert.ok(activeTownIncident(state));
});

test('a third family is never added to two that are already running', () => {
  const busy = grown();
  busy.time = 120;
  busy.incidents = { nextAt: 120, lastKind: null, active: null };
  stepIncidents(busy, () => 0, maxConcurrentEvents);
  assert.equal(activeTownIncident(busy), null);
  assert.ok(busy.incidents.nextAt >= busy.time + incidentTiming.retry[0]);
  // One other family is allowed: that is the two-at-once the README states.
  const paired = grown();
  paired.time = 120;
  paired.incidents = { nextAt: 120, lastKind: null, active: null };
  stepIncidents(paired, () => 0, maxConcurrentEvents - 1);
  assert.ok(activeTownIncident(paired));
});

test('a live town never carries more than two event families at once', () => {
  const state = snapshot('modern');
  state.lessons.push({ id: 'lesson', activity: 'arithmetic-practice' });
  state.districts.education.level = 2;
  let busiest = 0;
  for (let i = 0; i < 6000; i++) {
    stepSettlement(state, 1);
    const families = [activeSantaVisit(state), activeDucklingVisit(state), activeTownMoment(state),
      activeModernTownEvent(state), activeTownShow(state), activeTownIncident(state)].filter(Boolean).length;
    busiest = Math.max(busiest, families);
    assert.ok(families <= maxConcurrentEvents, `t=${state.time}: ${families} families`);
  }
  assert.ok(busiest >= 2, 'an incident should share a moment with a scheduled event at least once');
});
