import {heroHandFraming,stepHandSwing} from "../src/settlement/hero-hands.js";
import test from 'node:test';
import assert from 'node:assert/strict';
import {heroGround,moveHero,turnHero} from '../src/settlement/hero-pov.js';
import {newRealm} from '../src/settlement/realm.js';
import {riverAt,settlementBounds} from '../src/settlement/definitions.js';

const clear=()=>true;
const nav={clear,lineClear:clear};
test('first-person movement follows the facing direction and caps diagonal speed',()=>{
  const eye={x:0,z:0,yaw:0,pitch:0};
  assert.ok(moveHero(eye,{x:0,z:-1},.05,nav));
  assert.equal(eye.x,0);
  assert.ok(eye.z>0);
  const before={...eye};
  moveHero(eye,{x:1,z:-1},.05,nav);
  assert.ok(eye.x<0);
  assert.ok(Math.abs(Math.hypot(eye.x-before.x,eye.z-before.z)-.175)<1e-9);
  eye.yaw=Math.PI/2;
  const beforeX=eye.x;
  moveHero(eye,{x:0,z:-1},.05,nav);
  assert.ok(eye.x>beforeX);
  assert.equal(moveHero(eye,{x:0,z:.02},.05,nav),false);
});
test('look is clamped without roll and background-sized steps cannot leap forward',()=>{
  const eye={x:0,z:0,yaw:0,pitch:0};
  turnHero(eye,100,10000);
  assert.ok(eye.yaw<0&&eye.pitch> -Math.PI/2);
  const low=eye.pitch;
  turnHero(eye,0,10000);
  assert.equal(eye.pitch,low);
  moveHero(eye,{x:0,z:-1},8,nav);
  assert.ok(Math.hypot(eye.x,eye.z)<.27);
});
test('walking slides by blocked buildings without squeezing diagonally through them',()=>{
  const n={clear:p=>p.x>=0,lineClear:(a,b)=>b.x>=0};
  const eye={x:.03,z:0,yaw:0,pitch:0};
  moveHero(eye,{x:1,z:-1},.075,n);
  assert.equal(eye.x,.03);
  assert.ok(eye.z>0);
});
test('game navigation blocks building interiors, water outside bridges and the map boundary',()=>{
  const s=newRealm(),map=heroGround(s),b=s.buildings[0];
  assert.equal(map.clear(b),false);
  assert.equal(map.clear({x:riverAt(16),z:16}),false);
  assert.equal(map.clear({x:settlementBounds.right+1,z:0}),false);
  const spawn=map.project({x:3.8,z:-.48});
  assert.ok(map.clear(spawn));
  const insideJob={id:'test-hut',kind:'cottageBlue',sector:'residential',x:spawn.x,z:spawn.z,angle:0,level:1};
  s.jobs.push({pose:insideJob,upgrade:false});
  assert.equal(heroGround(s).clear(spawn),false);
});

test('first-person hands swing with distance, settle at rest and obey reduced motion',()=>{
  const gait={phase:0,amount:0};
  stepHandSwing(gait,.15,.05,false);
  assert.ok(gait.phase>0&&gait.amount>0);
  const phase=gait.phase,amount=gait.amount;
  stepHandSwing(gait,0,.05,false);
  assert.equal(gait.phase,phase);
  assert.ok(gait.amount<amount);
  for(let i=0;i<14;i++)stepHandSwing(gait,0,.05,false);
  assert.equal(gait.amount,0);
  stepHandSwing(gait,.15,.05,true);
  assert.deepEqual(gait,{phase:0,amount:0});
});

test('first-person wrists stay near opposite screen edges across aspect ratios',()=>{
  for(const [aspect,fov] of [[390/844,67],[844/390,55],[1280/900,55]]){
    const {halfHeight,inward,sideOffset}=heroHandFraming(aspect,fov);
    const palmDistance=.34;
    const palmX=sideOffset-palmDistance*Math.sin(inward);
    const palmDepth=.52+palmDistance*Math.cos(inward);
    const palmNdc=palmX/(halfHeight*aspect*palmDepth);
    assert.ok(palmNdc>.68&&palmNdc<.83,'wrist near the side, not lost offscreen');
    assert.ok(sideOffset/(halfHeight*aspect*.52)>1,'shoulder cropped at the edge');
  }
});
