import {nickname,readVisitName,saveVisitName} from '../src/settlement/realm-coop-name.js';
import * as THREE from 'three';
import {prepareAsset} from '../src/view/models.js';
import {createCoopAvatar} from '../src/settlement/realm-coop-avatar.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createRealmCoop} from '../src/settlement/realm-coop-network.js';
import {acceptedGuestPose,guestDoorTransition,decodeSharedTown,decodeWalkPacket,encodeWalkPacket,guestHero,playerPose,
  readHostAvatar,roomPeerId,sharedTownFrame,spawnWalkGuest} from '../src/settlement/realm-coop-protocol.js';
import {newRealm,townLife} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';

test('co-op sends only the view of the host town, not private progress or account fields',()=>{
  const s=newRealm(()=>.5), game=townLife(s);
  Object.assign(s,{gold:898989,lumber:787878,studentName:'private'});
  s.realm.log.push({title:'sensitive',text:'record',location:[1,2]});
  s.trade.stock=['lumber'];s.season='winter';
  const packet=sharedTownFrame(s,game.village,true),encoded=JSON.stringify(packet);
  assert.doesNotMatch(encoded,/898989|787878|studentName|sensitive|private/);
  assert.deepEqual(packet.town.trade.stock,[]);
  const guest=decodeSharedTown(packet);
  assert.equal(guest.state.season,'winter');
  assert.equal(guest.state.buildings.length,s.buildings.length);
  assert.deepEqual(guest.state.realm.people,{});
  assert.equal(decodeSharedTown({...packet,watch:Infinity}),null);
  assert.equal(decodeSharedTown({...packet,lantern:{carrying:true,completedDay:-12}}),null);
  assert.equal(decodeWalkPacket('x'.repeat(256001)),null);
  assert.equal(decodeWalkPacket('{"v":1,"type":"reward","payload":{}}'),null);
  assert.deepEqual(decodeWalkPacket(encodeWalkPacket('ping')),{type:'ping',payload:{}});
});

test('guest movement is bounded, collision checked, and separate from the host character',()=>{
  const nav=heroGround(newRealm(()=>.5)),spawn=spawnWalkGuest(nav);
  assert.ok(nav.clear(spawn));
  assert.notEqual(guestHero('orla'),'orla');
  assert.notEqual(guestHero('vale'),'vale');
  assert.ok(acceptedGuestPose({...spawn,moving:true,x:spawn.x+.1},spawn,.09,nav));
  assert.equal(acceptedGuestPose({...spawn,moving:true,x:spawn.x+9},spawn,.09,nav),null);
  assert.equal(acceptedGuestPose({...spawn,moving:true,x:Infinity},spawn,.09,nav),null);
  assert.equal(acceptedGuestPose({...spawn,moving:true},spawn,.09,{clear:()=>true,lineClear:()=>false}),null);
  assert.equal(readHostAvatar({...spawn,hero:'constructor'}),null);
  assert.equal(playerPose(null),null);
});

const registry=new Map();
class FakePeer extends EventEmitter{
  constructor(key){
    super();
    this.id=typeof key==='string'?key:String(registry.size);
    registry.set(this.id,this);
    queueMicrotask(()=>this.emit('open'));
  }
  connect(id,{label}){
    const host=registry.get(id);
    if(!host)throw Error('Room unavailable');
    const a=new EventEmitter(),b=new EventEmitter();
    for(const [self,other] of [[a,b],[b,a]]){
      self.label=label;self.open=false;
      self.send=raw=>queueMicrotask(()=>{if(other.open)other.emit('data',raw);});
      self.close=()=>{
        if(!self.open&&!other.open)return;
        self.open=other.open=false;
        self.emit('close');other.emit('close');
      };
    }
    queueMicrotask(()=>{
      host.emit('connection',b);
      queueMicrotask(()=>{a.open=b.open=true;b.emit('open');a.emit('open');});
    });
    return a;
  }
  destroy(){registry.delete(this.id);}
}
async function wait(predicate){
  for(let i=0;i<100;i++){if(predicate())return;await new Promise(resolve=>setTimeout(resolve,15));}
  assert.fail('Peer state did not settle');
}

test('private host approval gates snapshots, a second guest is rejected, and leaving clears the room actor',async()=>{
  const fixed=()=>new Uint8Array(10);
  const opts={loadPeer:async()=>FakePeer,random:fixed};
  let frames=0,inputs=0,ended=0,seen=null,requestName=null;
  const spawn={x:6.2,z:-.72,yaw:-1.57,moving:false};
  const host=createRealmCoop({requested:name=>{requestName=name;},admit:()=>({guest:'orla',spawn,name:'Sky'}),scene:()=>({demo:1}),pose:()=>inputs++,ended:()=>ended++},opts);
  const guest=createRealmCoop({guestName:()=> '  小松鼠  ',joined:v=>seen=v,frame:()=>frames++},opts);
  const extra=createRealmCoop({frame:()=>assert.fail('Second guest received a town')},opts);
  try{
    await host.host();await wait(()=>host.status().stage==='hosting');
    assert.ok(registry.has(roomPeerId(host.status().code)));
    await guest.join(host.status().code);await wait(()=>host.status().stage==='approval');
    assert.equal(frames,0);assert.equal(seen,null);
    assert.equal(guest.pose({avatar:spawn}),false);
    assert.equal(host.approve(true),true);
    await wait(()=>frames>0);
    assert.deepEqual(seen,{guest:'orla',spawn,name:'Sky'});
    guest.pose({avatar:spawn});
    await wait(()=>inputs>0);
    await extra.join(host.status().code);
    assert.equal(host.status().stage,'connected');
    guest.stop();
    await wait(()=>host.status().stage==='hosting');
    assert.equal(ended,1);
  }finally{extra.stop();guest.stop();host.stop();}
});

test('declining an invite never shares a scene or allows a late acceptance',async()=>{
  const opts={loadPeer:async()=>FakePeer,random:()=>new Uint8Array(10).fill(1)};
  let cause='';
  const host=createRealmCoop({admit:()=>assert.fail('Declined visitor admitted'),scene:()=>assert.fail('Scene shared')},opts);
  const guest=createRealmCoop({ended:(_,why)=>{cause=why;}},opts);
  try{
    await host.host();await wait(()=>host.status().stage==='hosting');
    await guest.join(host.status().code);await wait(()=>host.status().stage==='approval');
    assert.equal(host.approve(false),true);assert.equal(host.approve(true),false);
    await wait(()=>guest.status().stage==='idle'&&host.status().stage==='hosting');
    assert.match(cause,/declined/);
  }finally{guest.stop();host.stop();}
});


test('a remote avatar starts in an animated idle pose even when its host town is paused',()=>{
  const rig=new THREE.Group();
  const hand=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial());
  hand.name='GuestArm';rig.add(hand);
  const idle=new THREE.AnimationClip('Idle',1,[new THREE.NumberKeyframeTrack('GuestArm.rotation[z]',[0,1],[.6,.6])]);
  const mesh=prepareAsset({scene:rig,animations:[idle]});
  const scene=new THREE.Scene(),avatar=createCoopAvatar(scene,{guardian:mesh,workAnimations:{animations:[]}},()=>0,{matches:false});
  avatar.set({hero:'orla',x:0,z:0,yaw:0,moving:false});
  avatar.draw();
  assert.ok(Math.abs(scene.getObjectByName('GuestArm').rotation.z-.6)<.001);
  avatar.set(null);
  assert.equal(scene.children.length,0);
});

test('visitors can only cross the cottage door in person, without changing the host save',async()=>{
  const {cottageRoom,cottageNavigation}=await import('../src/settlement/cottage-visit.js');
  const {entrance}=await import('../src/settlement/layout.js');
  const s=newRealm(()=>.5), nav=heroGround(s), save=JSON.stringify(s);
  const site=s.buildings.find(p=>p.id==='home-west');
  const {raisedDoor}=await import('../src/settlement/raised-doors.js');
  const r=raisedDoor(site),stand=r.world(r.inverse(r.focus).x,r.stairs[0][1]+.45),door=r.focus;
  const yaw=Math.atan2(door.x-stand.x,door.z-stand.z),request={yaw,pitch:0,space:'cottage'};
  const remote={...stand,yaw,moving:false};
  assert.equal(guestDoorTransition(s,spawnWalkGuest(nav),nav,null,request),null);
  assert.equal(guestDoorTransition(s,remote,nav,null,{...request,yaw:yaw+Math.PI}),null);
  const entered=guestDoorTransition(s,remote,nav,null,request);
  assert.equal(entered.pose.space,'cottage');
  assert.ok(cottageNavigation.clear(entered.pose));
  assert.equal(acceptedGuestPose(entered.pose,remote,.2,nav),null,'pose packets cannot change rooms');
  assert.equal(acceptedGuestPose({...entered.pose,x:2.69},entered.pose,.65,cottageNavigation),null,'walls bound the room');
  assert.equal(acceptedGuestPose({...entered.pose,x:1.53,z:-.12},entered.pose,.65,cottageNavigation),null,'furniture blocks the guest');
  assert.ok(acceptedGuestPose({...entered.pose,x:.52,z:2.29},entered.pose,.1,cottageNavigation));
  assert.equal(guestDoorTransition(s,{...entered.pose,x:0,z:0},nav,entered.street,{...request,yaw:0}),null);
  assert.equal(guestDoorTransition(s,{...entered.pose,...cottageRoom.exit},nav,entered.street,{...request,yaw:Math.PI}),null);
  const exited=guestDoorTransition(s,{...entered.pose,...cottageRoom.exit},nav,entered.street,{...request,yaw:0});
  assert.equal(exited.pose.space,undefined);
  assert.ok(nav.clear(exited.pose));
  assert.ok(Math.hypot(exited.pose.x-stand.x,exited.pose.z-stand.z)<.5);
  assert.deepEqual(readHostAvatar({...entered.pose,hero:'vale'}),{...entered.pose,hero:'vale'});
  assert.equal(JSON.stringify(s),save);
  site.kind='longhouse';
  assert.equal(guestDoorTransition(s,remote,nav,null,request),null,'unavailable cottage is not enterable');
});

test('optional nicknames support international text, a clean fallback and device-only persistence',()=>{
  const map=new Map([['settlement-save','unchanged']]);
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  assert.equal(readVisitName(storage),'');
  assert.equal(nickname({toString:()=>{throw Error('Do not coerce remote data');}}),'');
  assert.equal(nickname('     '),'');
  assert.equal(nickname('---  '),'');
  assert.equal(nickname('A\u202eB<>\n'),'AB');
  assert.equal(nickname('  E\u0301lodie  小星   '),'Élodie 小星');
  assert.equal(Array.from(nickname('𠮷'.repeat(25))).length,20);
  assert.equal(saveVisitName(' Rain Cloud ',storage),'Rain Cloud');
  assert.equal(readVisitName(storage),'Rain Cloud');
  assert.equal(saveVisitName(' ',storage),'');
  assert.equal(readVisitName(storage),'');
  assert.deepEqual([...map],[['settlement-save','unchanged']]);
});
