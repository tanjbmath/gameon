import assert from 'node:assert/strict';
import test from 'node:test';
import {newRealm,decodeRealm} from '../src/settlement/realm.js';
import {createResident,residentLookDefaults} from '../src/settlement/resident-profile.js';
import {setUpHome,restoreLandingKeepsake,purchaseHomeDecoration,personalLotClear} from '../src/settlement/resident-home.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {riverCastTarget} from '../src/settlement/resident-fishing.js';
import {applyLandingAction,chooseLandingPath,landingGoal,landingKeepsake,landingPaths,landingPhase,landingPoint,startLanding} from '../src/settlement/resident-landing.js';

function resident(){
  const s=newRealm(()=>.4);
  createResident(s,'River',residentLookDefaults);setUpHome(s);
  assert.ok(startLanding(s,heroGround(s)));
  return s;
}
test('landing opens independently; the casting spot stays navigable',()=>{
  const s=resident(),p=landingPoint(s);
  assert.equal(startLanding(s,heroGround(s)),false);
  assert.equal(landingPhase(s),1);
  s.realm.clock.active=65;
  assert.equal(landingPhase(s),2);
  s.realm.clock.active=160;
  assert.equal(landingPhase(s),3);
  const nav=heroGround(s);
  assert.ok(nav.route({x:3.8,z:-.48},p));
  assert.ok(riverCastTarget({...p,yaw:-Math.PI/2},nav));
  assert.equal(s.realm.landing.helped,false);
  assert.equal(s.realm.landing.pinned,false);
  assert.equal(personalLotClear(s,{...p,kind:'cabin',angle:0}),false);
});
for(const id of Object.keys(landingPaths))test(id+' is optional, saved and rewarded once',()=>{
  let s=resident(),nav=heroGround(s);
  const prior=[s.gold,s.lumber,s.stone,s.realm.residentWork];
  assert.equal(purchaseHomeDecoration(s,landingKeepsake),null);
  assert.ok(chooseLandingPath(s,id));
  let g=landingGoal(s,nav);
  assert.equal(applyLandingAction(s,g,{x:60,z:30},nav),null);
  if(landingPaths[id].point){
    assert.equal(g.type,'pickup');
    assert.ok(nav.route({x:3.8,z:-.48},g.point));
    assert.equal(applyLandingAction(s,g,g.point,nav)?.type,'pickup');
    assert.equal(applyLandingAction(s,g,g.point,nav),null);
    assert.equal(chooseLandingPath(s,'flowers'),false);
    s=decodeRealm(JSON.stringify(s));
    nav=heroGround(s);g=landingGoal(s,nav);
    assert.equal(s.realm.landing.carrying,true);
  }
  assert.equal(g.type,'help');
  assert.equal(applyLandingAction(s,g,g.point,nav)?.type,'help');
  assert.equal(landingGoal(s,nav),null);
  s.realm.clock.active=160;nav=heroGround(s);
  g=landingGoal(s,nav);assert.equal(g.type,'reward');
  assert.equal(applyLandingAction(s,g,g.point,nav)?.type,'reward');
  assert.equal(applyLandingAction(s,g,g.point,nav),null);
  assert.equal(restoreLandingKeepsake(s),true);
  assert.equal(restoreLandingKeepsake(s),false);
  assert.deepEqual([s.gold,s.lumber,s.stone,s.realm.residentWork],prior);
  const loaded=decodeRealm(JSON.stringify(s));
  assert.equal(loaded.realm.residentHome.owned.filter(x=>x===landingKeepsake).length,1);
  assert.equal(loaded.realm.landing.pinned,false);
  assert.equal(landingGoal(loaded,nav),null);
});
test('older saves remain valid; invalid optional story progress never bricks a town',()=>{
  const s=newRealm(()=>.4);
  assert.equal(startLanding(s,heroGround(s)),false);
  assert.equal(decodeRealm(JSON.stringify(s)).realm.landing,undefined);
  s.realm.landing={z:999,path:'unknown'};
  assert.equal(decodeRealm(JSON.stringify(s)).realm.landing,undefined);
});
