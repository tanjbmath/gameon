import test from 'node:test';
import assert from 'node:assert/strict';
import {heroGround} from '../src/settlement/hero-pov.js';
import {newRealm,decodeRealm,townLife,startParcelFavor,finishParcelFavor} from '../src/settlement/realm.js';
import {parcelResident,nearbyTownResident,parcelStop,canHandOver} from '../src/settlement/town-favor.js';

test('a new town has a real walkable market approach',()=>{
  const s=newRealm(()=>.4),eye={x:3.8,z:-.48},nav=heroGround(s);
  const stop=parcelStop(s,eye,nav);
  assert.equal(stop?.point.site,'coppercross-market');
  assert.ok(stop.path.length);
  assert.equal(canHandOver(eye,stop.point,nav),false);
  assert.equal(canHandOver(stop.point,stop.point,nav),true);
  assert.equal(canHandOver(stop.point,stop.point,{lineClear:()=>false}),false);
  assert.equal(parcelStop(s,eye,{clear:()=>true,route:()=>null}),null);
});

test('the closest available resident cannot offer a parcel from indoors or through a wall',()=>{
  const s=newRealm(()=>.4);
  const people=[{id:'briar',x:0,z:.5},{id:'maple',x:.3,z:0},{id:'oak',x:0,z:1}];
  for(const p of people)s.realm.people[p.id]={name:p.id};
  const village={people,visual:p=>({hidden:p.id==='maple'})};
  const nav={lineClear:(_a,b)=>b.id!=='briar'};
  assert.equal(parcelResident({state:s,village,eye:{x:0,z:0},nav})?.id,'oak');
  s.realm.parcelFavor={stage:'done',giver:'Oak'};
  assert.equal(nearbyTownResident({state:s,village,eye:{x:0,z:0},nav})?.id,'oak');
  people[2].away=true;
  assert.equal(nearbyTownResident({state:s,village,eye:{x:0,z:0},nav}),null);
});

test('the parcel survives reload, hands over once and never changes the town economy',()=>{
  let s=newRealm(()=>.4);
  townLife(s,()=>.4);
  assert.equal(decodeRealm(JSON.stringify(s)).realm.parcelFavor,undefined);
  const funds=[s.gold,s.lumber,s.stone];
  assert.equal(startParcelFavor(s,'missing'),false);
  assert.equal(startParcelFavor(s,'briar'),true);
  assert.equal(startParcelFavor(s,'maple'),false);
  s=decodeRealm(JSON.stringify(s));
  assert.deepEqual(s.realm.parcelFavor,{stage:'carrying',giver:'Briar'});
  const at=parcelStop(s,{x:3.8,z:-.48},heroGround(s)).point;
  assert.equal(finishParcelFavor(s,at),true);
  assert.equal(finishParcelFavor(s,at),false);
  assert.equal(startParcelFavor(s,'maple'),false);
  s=decodeRealm(JSON.stringify(s));
  assert.equal(s.realm.parcelFavor.stage,'done');
  assert.equal(s.realm.log.filter(e=>e.title==='Parcel delivered').length,1);
  assert.deepEqual([s.gold,s.lumber,s.stone],funds);
});
