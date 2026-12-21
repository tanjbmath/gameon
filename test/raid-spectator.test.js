import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,townLife,hire,status} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {availableForStreetView,spectatorCamera} from '../src/settlement/raid-spectator.js';

test('only a recruited and available hero or one already at a raid can enter from Heroes',()=>{
  const s=newRealm(()=>.4);
  assert.equal(availableForStreetView(s,'vale',''),false);
  s.gold=s.lumber=s.stone=2000;assert.ok(hire(s,'vale'));
  assert.ok(availableForStreetView(s,'vale',status(s,'vale')));
  assert.equal(availableForStreetView(s,'vale','Recovering'),false);
  s.realm.raid={id:'test',ids:['vale']};
  assert.ok(availableForStreetView(s,'vale',status(s,'vale')));
});
test('the watch camera follows a real battle approach on clear ground without taking over look',()=>{
  const s=newRealm(()=>.4),nav=heroGround(s),step=spectatorCamera(nav);
  const eye={x:4,z:0,yaw:0,pitch:0,spectating:true};
  assert.ok(step(eye,{x:-39,z:1},1/60,false));
  assert.ok(nav.clear(eye));
  assert.ok(Math.abs(eye.x+39)<6&&Math.abs(eye.z-1)<5.5);
  eye.yaw=1;eye.pitch=.2;
  const before=eye.x;
  assert.ok(step(eye,{x:-42,z:0},1/30,false));
  assert.ok(eye.x<before&&eye.x>before-3);
  assert.equal(eye.yaw,1);
  assert.equal(eye.pitch,.2);
  assert.ok(nav.clear(eye));
  const saved={...eye};
  assert.equal(step(eye,null,1/60,false),false);
  assert.deepEqual(eye,saved);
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
