import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {decodeRealm,newRealm,townLife} from '../src/settlement/realm.js';
import {castleLayout,surveyCastle} from '../src/settlement/medieval-castle.js';
import {acceptedGuestPose,decodeSharedTown,guestDoorTransition,sharedTownFrame} from '../src/settlement/realm-coop-protocol.js';
import {resolveSharedRoom,sharedRoomId,visitDoorTarget} from '../src/settlement/realm-coop-rooms.js';
import {finishedCastleRoomSite,townDoorPoint,townInteriors,townRoomKey,townRoomFor} from '../src/settlement/town-interiors.js';
import {heroGround} from '../src/settlement/hero-pov.js';

const medievalFixture=()=>decodeRealm(readFileSync(new URL('./fixtures/castle-medieval-town.json',import.meta.url),'utf8'));
const spaceFor=site=>sharedRoomId(site,townRoomKey(site));
function findEntry(state,site,nav){
  const space=spaceFor(site);
  for(const offset of [1.22,.95,.56]){
    const eye={...townDoorPoint(site,offset),yaw:site.angle+Math.PI,pitch:0,moving:false};
    if(!nav.clear(eye))continue;
    const opened=guestDoorTransition(state,eye,nav,null,{space,yaw:eye.yaw,pitch:0},()=>true);
    if(opened)return {eye,opened};
  }
  assert.fail('No walkable guest approach for '+site.kind+' '+space);
}
function roundTrip(state,site,nav){
  const {eye,opened}=findEntry(state,site,nav),space=spaceFor(site),inside=resolveSharedRoom(state,space);
  assert.equal(opened.pose.space,space);
  assert.ok(inside.nav.clear(opened.pose));
  assert.equal(guestDoorTransition(state,eye,nav,null,{space,yaw:eye.yaw,pitch:0},()=>false),null);
  assert.equal(acceptedGuestPose(opened.pose,eye,.65,nav),null,'movement alone cannot open rooms');
  const exit={...opened.pose,x:0,z:inside.room.spawn.z,yaw:0};
  assert.equal(guestDoorTransition(state,exit,nav,opened.street,{space,yaw:Math.PI,pitch:0}),null);
  const back=guestDoorTransition(state,exit,nav,opened.street,{space,yaw:0,pitch:0});
  assert.equal(back.pose.space,undefined);
  assert.deepEqual([back.pose.x,back.pose.z],[eye.x,eye.z]);
}
test('each of the eight Forest room layouts accepts guests and returns to its own doorstep',()=>{
  const base=newRealm(()=>.5);
  for(const kind of Object.keys(townInteriors)){
    const site={id:'forest-room',kind,x:3,z:2,angle:.47,level:1};
    const state={...base,buildings:[site],jobs:[]};
    roundTrip(state,site,heroGround(state));
  }
});
test('all 30 enclosed Medieval district variants accept guests on populated plots without save changes',()=>{
  const state=medievalFixture(),nav=heroGround(state),save=JSON.stringify(state);
  const sites=state.buildings.filter(x=>townRoomFor(x));
  assert.equal(sites.length,30);
  sites.forEach(site=>roundTrip(state,site,nav));
  assert.equal(JSON.stringify(state),save);
});
test('each finished castle’s real doorway is usable from the host and visit snapshots; unfinished castle is not',()=>{
  const state=medievalFixture(),plan=surveyCastle(state);
  assert.ok(plan);
  const count=castleLayout(plan).length;
  const game=townLife(state,()=>.5);
  for(const landmark of ['hall','palace','cathedral','belfry']){
    state.realm.castle={...plan,landmark,cursor:count};
    const site=finishedCastleRoomSite(state);
    roundTrip(state,site,heroGround(state));
    const peer=decodeSharedTown(sharedTownFrame(state,game.village,false));
    assert.ok(peer?.state);
    assert.equal(resolveSharedRoom(peer.state,spaceFor(site)).name,townRoomFor(site).name);
    state.realm.castle.cursor--;
    assert.equal(resolveSharedRoom(state,spaceFor(site)),null);
  }
});
test('same layout is not the same building; changed or nonexistent doors are not usable',()=>{
  const s=newRealm(()=>.5),old=s.buildings.find(p=>p.kind==='cabin'),other={...old,id:'other-cabin',x:old.x+9};
  s.buildings.push(other);
  const nav=heroGround(s),{eye,opened}=findEntry(s,old,nav);
  const a=spaceFor(old),b=spaceFor(other),layout=resolveSharedRoom(s,a);
  assert.notEqual(a,b);
  assert.equal(acceptedGuestPose({...opened.pose,space:b},opened.pose,.3,layout.nav),null);
  assert.equal(visitDoorTarget(s,eye,nav,()=>true,undefined,b),null);
  assert.equal(guestDoorTransition(s,eye,nav,null,{space:b,yaw:eye.yaw,pitch:0}),null);
  assert.equal(resolveSharedRoom(s,'room:missing:cabin'),null);
  old.era='industrial';
  assert.equal(resolveSharedRoom(s,a),null);
});
