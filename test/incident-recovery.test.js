import assert from 'node:assert/strict';
import test from 'node:test';
import {incidentFixture} from '../preview/incidents/fixture.js';
import {activeTownIncident,incidentTiming,townIncidents} from '../src/settlement/town-incidents.js';
import {droughtCropHealth,repairProgress,recoveryWaterTargets,workshopOpenAt} from '../src/settlement/incident-recovery.js';
import {planIncidentWorkers,recoveryWorkerPose} from '../src/settlement/town-incident-workers.js';
import {fieldSpots,makeNavigation} from '../src/settlement/layout.js';

function scenario(kind){
  const {state,startedAt}=incidentFixture(kind,10), spec=townIncidents[kind],duration=spec.duration;
  const at=progress=>{
    state.time=startedAt+duration*(incidentTiming.recoveryStart+(1-incidentTiming.recoveryStart)*progress);
    return activeTownIncident(state);
  };
  const plans=planIncidentWorkers(at(.05),state.buildings,state.ownedPlots);
  return {state,at,plans};
}

test('drought wilts only this field and restores both banks in successive matched columns',()=>{
  const {at}=scenario('drought');
  const crop=(r,t)=>droughtCropHealth(at(t),'barley',r);
  assert.equal(crop(0,-.14),.24);
  assert.equal(droughtCropHealth(at(.05),'other-field',0),1);
  for(let i=0;i<3;i++){
    assert.equal(crop(i,.5),crop(i+3,.5));
    assert.ok(crop(i,.92)>.999);
  }
  assert.ok(crop(0,.5)>crop(1,.5)&&crop(1,.5)>crop(2,.5));
  assert.equal(droughtCropHealth(at(.05),'barley',2,true),1);
});

test('recovery workers are aimed at the actual rotated field locations',()=>{
  const {at,state,plans}=scenario('drought');
  assert.equal(plans.length,2);
  const nav=makeNavigation(state.buildings,state.ownedPlots);
  const plants=fieldSpots(at(.2).site).map(s=>s.plant);
  for(const plan of plans){
    const target=recoveryWaterTargets(at(.2).site,plan.index);
    for(const [i,when] of [.20,.50,.80].entries()){
      const pose=recoveryWorkerPose(plan,at(when));
      assert.equal(pose.motion,'water');
      assert.equal(pose.tool,'bucket');
      assert.deepEqual(pose.waterTarget,target[i].target);
      assert.deepEqual(pose.waterTarget,plants[3*plan.index+i]);
      assert.ok(nav.clear(pose));
      assert.ok(Math.abs(Math.sin(pose.facing)-(pose.waterTarget.x-pose.x)/Math.hypot(pose.waterTarget.x-pose.x,pose.waterTarget.z-pose.z))<1e-8);
    }
    assert.equal(recoveryWorkerPose(plan,at(.51),true).motion,'idle');
  }
});

test('fire recovery uses repair mallets, then a restarting workshop crew without changing incident state',()=>{
  const {at,state,plans}=scenario('fire');
  assert.equal(plans.length,2);
  const save=JSON.stringify(state.incidents);
  const i=at(workshopOpenAt-.08);
  assert.ok(repairProgress(i)<workshopOpenAt);
  assert.ok(plans.every(plan=>recoveryWorkerPose(plan,i).tool==='mallet'));
  const open=at(workshopOpenAt+.19);
  assert.equal(recoveryWorkerPose(plans[0],open).motion,'hammer');
  assert.equal(recoveryWorkerPose(plans[1],open).tool,'crate');
  assert.equal(JSON.stringify(state.incidents),save);
});
