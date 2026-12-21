import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeRealm,newRealm} from '../src/settlement/realm.js';
import {aimHomeGround,canPlaceHomeDecoration,homeDecor,homeInteriorFixtures,personalLand,purchaseHomeDecoration,relocateHomeDecoration,removeHomeDecoration,setUpHome} from '../src/settlement/resident-home.js';
import {residentSkills,residentWork} from '../src/settlement/resident-jobs.js';
import {townInteriors,interiorNavigation} from '../src/settlement/town-interiors.js';

test('aim follows the eye to the first ground hit and ignores the horizon',()=>{
  assert.equal(aimHomeGround({x:0,z:0,yaw:0,pitch:0},()=>0),null);
  assert.deepEqual(aimHomeGround({x:0,z:0,yaw:Math.PI/2,pitch:-Math.PI/4},()=>0),{x:1.6,z:0});
});

test('move owned items within the garden, rejecting the gate, fences and collisions',()=>{
  const s=newRealm(()=>.4);setUpHome(s);const h=personalLand(s);
  residentWork(s).gold=80;
  for(const d of Object.keys(residentSkills))residentWork(s).skills[d]=20;
  assert.ok(purchaseHomeDecoration(s,'garden-bench'));
  assert.ok(purchaseHomeDecoration(s,'garden-barrel'));
  const tryAt=(id,x,z)=>relocateHomeDecoration(s,id,{x:h.x+x,z:h.z+z},'garden');
  assert.equal(tryAt('garden-bench',0,3.9),false,'keep the gate approach clear');
  assert.equal(tryAt('garden-bench',4.8,1),false,'keep inside the fence');
  assert.equal(tryAt('garden-bench',0,-1.7),false,'cannot place in cottage');
  assert.ok(tryAt('garden-bench',2.6,1));
  assert.equal(tryAt('garden-barrel',2.6,1),false,'no overlapping items');
  const funds=residentWork(s).gold;
  assert.ok(tryAt('garden-bench',-2.7,3.4));
  assert.equal(residentWork(s).gold,funds);
  const copy=decodeRealm(JSON.stringify(s));
  assert.deepEqual(homeDecor(copy,'garden')[0].point,{x:h.x-2.7,z:h.z+3.4});
  assert.ok(removeHomeDecoration(copy,'garden-bench'));
  assert.deepEqual(homeDecor(copy,'garden'),[]);
});

test('the cottage will not let an object block the door, bed, furniture or player',()=>{
  const s=newRealm(()=>.4);setUpHome(s);residentWork(s).gold=35;
  assert.ok(purchaseHomeDecoration(s,'hearth-basket'));
  const room=townInteriors.cabin,nav=interiorNavigation(room);
  const eye={x:0,z:1,yaw:0,pitch:0};
  const id='hearth-basket';
  assert.equal(canPlaceHomeDecoration(s,id,{x:0,z:2.73},'interior',eye,nav,room),false);
  assert.equal(canPlaceHomeDecoration(s,id,{x:-1.83,z:-.54},'interior',eye,nav,room),false);
  assert.equal(canPlaceHomeDecoration(s,id,eye,'interior',eye,nav,room),false);
  assert.ok(relocateHomeDecoration(s,id,{x:.88,z:.44},'interior',eye,nav,room));
  const fixtures=homeInteriorFixtures(s);
  assert.ok(fixtures['decor-hearth-basket']);
  assert.equal(interiorNavigation({...room,fixtures:{...room.fixtures,...fixtures}}).clear({x:.88,z:.44}),false);
});
