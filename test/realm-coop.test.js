import * as THREE from 'three';
import {prepareAsset} from '../src/view/models.js';
import {createCoopAvatar} from '../src/settlement/realm-coop-avatar.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createRealmCoop} from '../src/settlement/realm-coop-network.js';
import {acceptedGuestPose,decodeSharedTown,decodeWalkPacket,encodeWalkPacket,guestHero,playerPose,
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
  let frames=0,inputs=0,ended=0,seen=null;
  const spawn={x:6.2,z:-.72,yaw:-1.57,moving:false};
  const host=createRealmCoop({admit:()=>({guest:'orla',spawn}),scene:()=>({demo:1}),pose:()=>inputs++,ended:()=>ended++},opts);
  const guest=createRealmCoop({joined:v=>seen=v,frame:()=>frames++},opts);
  const extra=createRealmCoop({frame:()=>assert.fail('Second guest received a town')},opts);
  try{
    await host.host();await wait(()=>host.status().stage==='hosting');
    assert.ok(registry.has(roomPeerId(host.status().code)));
    await guest.join(host.status().code);await wait(()=>host.status().stage==='approval');
    assert.equal(frames,0);assert.equal(seen,null);
    assert.equal(guest.pose({avatar:spawn}),false);
    assert.equal(host.approve(true),true);
    await wait(()=>frames>0);
    assert.deepEqual(seen,{guest:'orla',spawn});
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
