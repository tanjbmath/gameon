import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeRealm,newRealm} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {entrance} from '../src/settlement/layout.js';
import {interiorNavigation,townInteriors} from "../src/settlement/town-interiors.js";
import {residentWork} from '../src/settlement/resident-jobs.js';
import {castleObstacles} from '../src/settlement/medieval-castle.js';
import {homeBedInReach,homeBedView,homeCottage,homeDecor,homeDoor,homeOrder,personalLand,personalLotClear,removeHomeDecoration,setUpHome} from '../src/settlement/resident-home.js';

test('personal cottage has a walkable gate and a solid fence; the town keeps the lot clear',()=>{
  const s=newRealm(()=>.4);
  assert.ok(setUpHome(s,castleObstacles(s)));
  const l=personalLand(s),door=entrance(homeCottage(s),.93);
  const nav=heroGround(s),gate={x:l.x,z:l.z+5};
  assert.ok(nav.clear(gate));
  assert.equal(nav.clear({x:l.x+3,z:l.z+5}),false);
  assert.ok(nav.route(nav.project({x:0,z:0}),door));
  assert.ok(homeDoor(s,{...door,yaw:Math.PI,pitch:0},nav));
  assert.equal(homeDoor(s,{...door,yaw:0,pitch:0},nav),null);
  assert.equal(personalLotClear(s,{...homeCottage(s),id:'town-job'}),false);
  assert.ok(setUpHome(s,castleObstacles(s)));
  assert.deepEqual(personalLand(s),l);
});

test('decorations use personal wages only and stay owned across placement, storage and reload',()=>{
  const s=newRealm(()=>.4);setUpHome(s);
  const balances=[s.gold,s.lumber,s.stone];
  assert.equal(homeOrder(s,'garden-flowers'),null);
  residentWork(s).gold=46;
  assert.deepEqual(homeOrder(s,'garden-flowers'),{paid:20});
  assert.deepEqual(homeOrder(s,'shelf-mug'),{paid:18});
  assert.equal(residentWork(s).gold,8);
  assert.deepEqual([s.gold,s.lumber,s.stone],balances);
  assert.ok(removeHomeDecoration(s,'garden-flowers'));
  assert.deepEqual(homeDecor(s,'garden'),[]);
  assert.deepEqual(homeOrder(s,'garden-flowers'),{paid:0});
  assert.equal(homeOrder(s,'__proto__'),null);
  const copy=decodeRealm(JSON.stringify(s));
  assert.equal(homeDecor(copy,'interior')[0].id,'shelf-mug');
  assert.equal(homeDecor(copy,'garden')[0].id,'garden-flowers');
  assert.equal(residentWork(copy).gold,8);
});

test('getting to bed requires the clear aisle, and only the viewing pose moves onto the pillow',()=>{
  const room=townInteriors.cabin,bed=room.fixtures.bed,nav=interiorNavigation(room);
  const before={id:'resident',x:bed.x+1.22,z:bed.z,yaw:-Math.PI/2,pitch:-.44};
  const original={...before};
  assert.ok(homeBedInReach(before,nav,bed));
  assert.equal(homeBedInReach(room.spawn,nav,bed),false);
  assert.equal(homeBedInReach({...before,x:bed.x},nav,bed),false);
  const view=homeBedView(bed,before.id);
  assert.equal(view.resting,true);
  assert.ok(view.eyeY<1.62);
  assert.deepEqual(before,original);
});

test('home improvements are sequential, saved and paid from personal wages',async()=>{
 const {homeImprovementLevel,buyHomeImprovement}=await import('../src/settlement/resident-home.js');
 const {residentSkills,residentWork}=await import('../src/settlement/resident-jobs.js');
 const s=newRealm();assert.ok(setUpHome(s));
 const wallet=residentWork(s);wallet.gold=1000;
 assert.equal(buyHomeImprovement(s,'cottage'),null);
 for(const district of Object.keys(residentSkills))wallet.skills[district]=20;
 assert.equal(buyHomeImprovement(s,'cottage').paid,120);
 assert.equal(buyHomeImprovement(s,'cottage'),null);
 assert.equal(buyHomeImprovement(s,'garden').paid,110);
 assert.equal(wallet.gold,770);
 const loaded=decodeRealm(JSON.stringify(s));
 assert.equal(homeImprovementLevel(loaded,'cottage'),1);
 assert.equal(homeImprovementLevel(loaded,'garden'),1);
});
