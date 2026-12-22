import {raisedDoor} from '../src/settlement/raised-doors.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm} from '../src/settlement/realm.js';
import {entrance} from '../src/settlement/layout.js';
import {heroGround,moveHero} from '../src/settlement/hero-pov.js';
import {cottageRoom,cottageNavigation,cottageDoor,nearCottageExit,nearCottageResident} from '../src/settlement/cottage-visit.js';

test('the original Forest cottage opens only from a clear doorstep',()=>{
  const s=newRealm(()=>.4);
  const house=s.buildings.find(p=>p.id==='home-west'),r=raisedDoor(house),at={...r.world(r.inverse(r.focus).x,r.stairs[0][1]+.45),yaw:Math.PI+house.angle,pitch:0};
  const nav=heroGround(s);
  assert.equal(cottageDoor(s,{x:3.8,z:-.48},nav),null);
  assert.equal(cottageDoor(s,at,nav)?.site.id,house.id);
  assert.equal(cottageDoor(s,{...at,yaw:house.angle},nav),null);
  assert.equal(cottageDoor(s,{...at,pitch:1},nav),null);
  assert.equal(cottageDoor(s,house,nav),null);
  assert.equal(cottageDoor(s,at,{clear:()=>true,lineClear:()=>false}),null);
  house.era='medieval';
  assert.equal(cottageDoor(s,at,nav),null);
});

test('the indoor path allows conversation and return but blocks walls and furniture',()=>{
  const eye={...cottageRoom.spawn},towardsResident={x:0,z:-.53};
  assert.ok(cottageNavigation.clear(eye));
  assert.equal(nearCottageExit(eye),false);
  assert.ok(nearCottageExit({...eye,yaw:0}));
  assert.equal(nearCottageResident(eye),false);
  assert.ok(cottageNavigation.lineClear(eye,towardsResident));
  assert.ok(nearCottageResident(towardsResident));
  assert.equal(nearCottageExit({...towardsResident,yaw:0}),false);
  for(const p of Object.values(cottageRoom.furniture))assert.equal(cottageNavigation.clear(p),false);
  const wall={x:0,z:2.81,yaw:0};
  assert.equal(moveHero(wall,{x:0,z:-1},.06,cottageNavigation),false);
  assert.ok(cottageNavigation.lineClear(towardsResident,eye));
});
