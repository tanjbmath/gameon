import test from 'node:test';
import assert from 'node:assert/strict';
import {riverAt,riverHalfWidth} from '../src/settlement/definitions.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {decodeRealm,newRealm} from '../src/settlement/realm.js';
import {advanceRiverLine,biteSeconds,castRiverLine,castSeconds,countRiverCatch,reelRiverFish,reelSeconds,riverCastTarget,riverCatchCount} from '../src/settlement/resident-fishing.js';

const bank=(z,side=1)=>({x:riverAt(z)+side*(riverHalfWidth(z)+.8),z,yaw:side*-Math.PI/2});
const nav=makeNavigation([]);
test('either dry bank can cast into the river; inland, facing away, the bridge and blocked banks cannot',()=>{
  for(const side of [1,-1]){
    const eye=bank(12,side),target=riverCastTarget(eye,nav);
    assert.ok(target);
    assert.ok(Math.abs(target.x-riverAt(target.z))<riverHalfWidth(target.z)-1);
    assert.equal(riverCastTarget({...eye,yaw:eye.yaw+Math.PI},nav),null);
    assert.equal(riverCastTarget({...eye,x:eye.x+side*3},nav),null);
  }
  assert.equal(riverCastTarget(bank(.72),nav),null);
  assert.equal(riverCastTarget(bank(49),nav),null);
  assert.equal(riverCastTarget(bank(12),{clear:()=>true,lineClear:()=>false}),null);
});
test('a fish can only be reeled once during its bite',()=>{
  const eye=bank(12),line=castRiverLine(eye,riverCastTarget(eye,nav),()=>0);
  assert.equal(reelRiverFish(line),false);
  assert.equal(advanceRiverLine(line,castSeconds,eye),'wait');
  assert.equal(reelRiverFish(line),false);
  assert.equal(advanceRiverLine(line,line.wait,eye),'bite');
  assert.equal(reelRiverFish(line),true);
  assert.equal(reelRiverFish(line),false);
  assert.equal(advanceRiverLine(line,reelSeconds,eye),'landed');
});
test('missed bites and walking away end the current attempt without a fish',()=>{
  const eye=bank(12),line=castRiverLine(eye,riverCastTarget(eye,nav));
  assert.equal(advanceRiverLine(line,0,eye),null);
  assert.equal(advanceRiverLine(line,0,{...eye,z:14}),'left');
  advanceRiverLine(line,castSeconds,eye);
  advanceRiverLine(line,line.wait,eye);
  assert.equal(advanceRiverLine(line,biteSeconds,eye),'missed');
});
test('only the personal perch count is saved; older saves begin at zero',()=>{
  const state=newRealm();
  assert.equal(riverCatchCount(state),0);
  const old=JSON.stringify(state);
  assert.equal(countRiverCatch(state),1);
  assert.equal(countRiverCatch(state),2);
  assert.equal(riverCatchCount(decodeRealm(JSON.stringify(state))),2);
  delete state.realm.riverPerch;
  assert.equal(JSON.stringify(state),old);
});

test('seasonal catches and rod upgrades respect the personal purse and save',async()=>{
 const {buyRiverRod,landRiverCatch,riverFishBook,riverRod}=await import('../src/settlement/resident-fishing.js');
 const {residentWork}=await import('../src/settlement/resident-jobs.js');
 const s=newRealm();s.season='winter';countRiverCatch(s);
 const eye=bank(12),wet=riverCastTarget(eye,nav);
 assert.equal(castRiverLine(eye,wet,()=>.99,s).fish,'minnow');
 assert.equal(buyRiverRod(s),null);
 residentWork(s).gold=300;
 assert.equal(buyRiverRod(s).name,'Reed rod');
 assert.equal(buyRiverRod(s).name,'Copper reel');
 assert.equal(residentWork(s).gold,30);
 const line=castRiverLine(eye,wet,()=>.99,s);
 assert.equal(line.fish,'char');
 line.phase='reel';
 assert.equal(landRiverCatch(s,line).name,'Frost char');
 assert.equal(landRiverCatch(s,line),null);
 const loaded=decodeRealm(JSON.stringify(s));
 assert.equal(riverRod(loaded),2);
 assert.deepEqual(riverFishBook(loaded).filter(f=>f.count).map(f=>f.id),['perch','char']);
});
