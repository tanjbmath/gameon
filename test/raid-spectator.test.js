import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,townLife,hire,status} from '../src/settlement/realm.js';
import {availableForStreetView,firstPersonRaidCamera,raidHandPose} from '../src/settlement/raid-spectator.js';

test('only a recruited and available hero or one already at a raid can enter from Heroes',()=>{
  const s=newRealm(()=>.4);
  assert.equal(availableForStreetView(s,'vale',''),false);
  s.gold=s.lumber=s.stone=2000;assert.ok(hire(s,'vale'));
  assert.ok(availableForStreetView(s,'vale',status(s,'vale')));
  assert.equal(availableForStreetView(s,'vale','Recovering'),false);
  s.realm.raid={id:'test',ids:['vale']};
  assert.ok(availableForStreetView(s,'vale',status(s,'vale')));
});
test('the raid camera starts at the defender’s eyes and only follows translation',()=>{
  const step=firstPersonRaidCamera();
  const eye={x:4,z:0,yaw:0,pitch:0,spectating:true};
  const at={x:-39,z:1,y:1.55,yaw:-Math.PI/2};
  assert.ok(step(eye,at,1/60,false));
  assert.equal(eye.x,at.x);
  assert.equal(eye.z,at.z);
  assert.equal(eye.eyeY,at.y);
  assert.equal(eye.yaw,at.yaw);
  eye.yaw=1;eye.pitch=.2;
  assert.ok(step(eye,{x:-42,z:0,y:1.57,yaw:0},1/30,false));
  assert.ok(eye.x<-39&&eye.x>-42);
  assert.equal(eye.yaw,1);
  assert.equal(eye.pitch,.2);
  const saved={...eye};
  assert.equal(step(eye,null,1/60,false),0);
  assert.deepEqual(eye,saved);
});
test('the weapon viewmodel follows the raid swing clock and honors reduced motion',()=>{
  assert.equal(raidHandPose(-1,'sword',false),0);
  assert.ok(raidHandPose(.51,'sword',false)<raidHandPose(.51,'staff',false));
  assert.equal(raidHandPose(.51,'sword',true),0);
  assert.equal(raidHandPose(1.4,'sword',false),0);
});
test('watching does not alter the existing raid lifecycle or raid participants',()=>{
  const s=newRealm(()=>.99);s.gold=s.lumber=s.stone=4000;
  const game=townLife(s,()=>.99);
  assert.ok(hire(s,'vale'));
  s.realm.nextRaid=0;s.realm.nextVisitor=s.realm.nextGathering=s.realm.nextGate=9999;
  game.step(.12,.12);
  assert.ok(s.realm.raid?.ids.includes('vale'));
  assert.equal(status(s,'vale'),'Defending');
  for(let i=0;i<125;i++)game.step(.2,.2);
  assert.equal(status(s,'vale'),'Returning');
  for(let i=0;i<40;i++)game.step(.2,.2);
  assert.equal(s.realm.raid,null);
  assert.equal(status(s,'vale'),'');
});
