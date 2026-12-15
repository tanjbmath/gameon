import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visitFixture} from '../preview/visits/fixture.js';
import {newSettlement} from '../src/settlement/simulation.js';
import {makeNavigation,entrance} from '../src/settlement/layout.js';
import {startTownVisit,restoreTownVisit} from '../src/settlement/town-visits.js';
import {planLetterArrival,letterArrivalPose,pedlarArrivalPose,pedlarUnpack,visualVisitAge,pedlarDisplay} from '../src/settlement/visit-arrivals.js';

test('the pedlar opens a stationary cart then sets out three items, even when resuming an old visit',()=>{
  assert.equal(pedlarUnpack(0).open,0);
  assert.equal(pedlarUnpack(1.4).open,1);
  assert.deepEqual(pedlarUnpack(0).goods,pedlarDisplay.map(i=>i.from));
  assert.deepEqual(pedlarUnpack(6).goods.map(a=>a.map(x=>+x.toFixed(3))),pedlarDisplay.map(i=>i.to));
  assert.deepEqual(pedlarUnpack(.1,true),pedlarUnpack(42,true));
  assert.equal(pedlarArrivalPose(.5).action,'talk');
  assert.equal(pedlarArrivalPose(2.15).action,'pick');
  assert.equal(pedlarArrivalPose(20).action,'idle');
  for(let i=0;i<60;i+=.06){
    const {x,z}=pedlarArrivalPose(i);
    assert.ok(x<-.88&&Math.hypot(x,z)<1.4);
  }
});

test('the courier checks an actual, walkable doorstep and returns to the unchanged marker',()=>{
  let routes=0;
  for(const state of [newSettlement(),visitFixture('forest'),visitFixture('industrial'),visitFixture('modern'),visitFixture('space')]){
    const visit=startTownVisit(state,'letter'), snapshot=JSON.stringify(visit);
    const plan=planLetterArrival(state,visit);
    if(plan.length){
      routes++;
      const nav=makeNavigation(state.buildings,state.ownedPlots,.32);
      for(const leg of plan.legs)assert.ok(nav.lineClear(leg.from,leg.to));
      assert.deepEqual(plan.stop,entrance(plan.toward,.85));
      const arrival=Math.max(1.15,plan.length/2)+.4;
      assert.equal(letterArrivalPose(visit,plan,arrival*.6).waiting,false,'no duplicate envelope on the ground while carrying');
      const knock=letterArrivalPose(visit,plan,arrival+.3);
      assert.equal(knock.action,'talk');
      assert.equal(knock.x,plan.stop.x);
      assert.equal(knock.z,plan.stop.z);
      assert.notEqual(letterArrivalPose(visit,plan,arrival+1.8).facing,knock.facing,'looks beyond the house');
    }
    const returnPose=letterArrivalPose(visit,plan,45);
    assert.equal(returnPose.waiting,true);
    assert.equal(returnPose.x,visit.x);
    assert.equal(returnPose.z,visit.z);
    assert.deepEqual(letterArrivalPose(visit,plan,0,true),letterArrivalPose(visit,plan,45,true));
    assert.equal(JSON.stringify(visit),snapshot);
  }
  assert.ok(routes>0);
});

test('arrival age is derived deterministically from old visit saves and clamps at settlement',()=>{
  const state=newSettlement();state.time=130;
  const before=startTownVisit(state,'letter');
  const old=restoreTownVisit({...before},139);
  assert.deepEqual(old,before);
  assert.equal(visualVisitAge(old,139),9);
  assert.equal(visualVisitAge({...old,settledAt:135},139),5);
  assert.equal(visualVisitAge(old,125),0);
});
