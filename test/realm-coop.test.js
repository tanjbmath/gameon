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

test('co-op vertical samples follow real rooftop and tower supports, reject flight and preserve shared route',async()=>{
  const {footHeight,requestJump,traversalRoute,traversalChoice,walkingHeight,walkVertical}=await import('../src/settlement/resident-traversal.js');
  const s=newRealm(()=>.57),game=townLife(s);s.realm.watch=3;
  const nav=heroGround(s),route=traversalRoute(nav),frame=sharedTownFrame(s,game.village,false,nav),guest=decodeSharedTown(frame);
  assert.deepEqual(traversalChoice(traversalRoute(heroGround(guest.state))),traversalChoice(route));
  assert.equal(decodeSharedTown({...frame,traversal:{slot:99,towers:[]}}),null);
  const lastByPlayer=new WeakMap();
  function follow(p,n,dx=0,dz=0,climb=0){let last=lastByPlayer.get(p)??playerPose(p);for(let i=0;i<n;i++){walkVertical(p,dx,dz,1/60,nav,route,climb);if(i%5===4||i===n-1){const next=playerPose(p);const approved=acceptedGuestPose(next,last,(i%5+1)/60,nav);assert.ok(approved,'reject legitimate pose '+JSON.stringify({next,last}));last=approved;}}lastByPlayer.set(p,last);}
  const player={x:route.blocks[0].x-1.01,z:route.blocks[0].z,yaw:0};follow(player,30,.057);
  for(const target of route.blocks.slice(0,3)){assert.ok(requestJump(player));follow(player,10);while(player.x<target.x-.25&&player.grounded===false)follow(player,1,.057);follow(player,65);assert.ok(Math.abs(footHeight(player)-target.top)<.03);}
  for(const t of route.towers){const p={x:t.x,z:t.z+.35,yaw:Math.PI};follow(p,25);follow(p,240,0,-.04,1);assert.ok(Math.abs(footHeight(p)-t.top)<.03);follow(p,260,0,.04,-1);assert.ok(Math.abs(footHeight(p)-walkingHeight(p.x,p.z))<.03);}
  const a=spawnWalkGuest(nav);assert.equal(acceptedGuestPose({...a,footY:30,grounded:false,climbing:false},a,.09,nav),null);assert.equal(acceptedGuestPose({...a,footY:walkingHeight(a.x,a.z)+.2,grounded:false,climbing:true},a,.09,nav),null);
  const before=JSON.stringify(s);const p={...a,footY:walkingHeight(a.x,a.z)+.1,grounded:false,climbing:false};assert.ok(acceptedGuestPose(p,a,.09,nav));assert.equal(JSON.stringify(s),before);
});
test('guest sitting is visual only, must use a known reachable seat and never cross furniture',async()=>{
 const {sharedRoomLayout}=await import('../src/settlement/realm-coop-rooms.js');
 const {roomSeats,reachableSeats}=await import('../src/settlement/resident-seating.js');
 const room=sharedRoomLayout('cottage'),seat=roomSeats(room.room,'rowan')[0];assert.ok(seat);
 let point;for(let x=-2;x<2&&!point;x+=.2)for(let z=-2;z<2&&!point;z+=.2){const p={x,z,yaw:0,moving:false,space:'cottage'};if(room.nav.clear(p)&&reachableSeats([seat],p,room.nav).length)point=p;}
 assert.ok(point);const raw={...point,seat:{x:seat.x,z:seat.z,h:seat.h,yaw:seat.yaw}};
 assert.equal(acceptedGuestPose(raw,point,.1,room.nav),null);
 assert.ok(acceptedGuestPose(raw,point,.1,room.nav,[seat]));
 assert.equal(acceptedGuestPose({...raw,seat:{...raw.seat,h:1.4}},point,.1,room.nav,[seat]),null);
 assert.ok(acceptedGuestPose(point,raw,.1,room.nav,[seat]));
});
test('host cottage snapshot shows only placed décor and allows read-only entry, exact collision and exit',async()=>{
 const {setUpHome,homeOrder,removeHomeDecoration,personalLand,homeCottage,homeDecor}=await import('../src/settlement/resident-home.js');
 const {residentWork}=await import('../src/settlement/resident-jobs.js');
 const {entrance}=await import('../src/settlement/layout.js');
 const {resolveSharedRoom}=await import('../src/settlement/realm-coop-rooms.js');
 const s=newRealm(()=>.4),game=townLife(s);assert.ok(setUpHome(s));residentWork(s).gold=989898;
 assert.ok(homeOrder(s,'garden-flowers'));
 assert.ok(homeOrder(s,'shelf-mug'));assert.ok(homeOrder(s,'garden-bench'));assert.ok(removeHomeDecoration(s,'garden-bench'));
 s.realm.residentHome.secret='hidden-personal';s.realm.residentHome.unplaced=['not-rendered'];
 const nav=heroGround(s),packet=sharedTownFrame(s,game.village,false,nav),raw=JSON.stringify(packet);
 assert.doesNotMatch(raw,/989898|hidden-personal|not-rendered|garden-bench/);
 const guest=decodeSharedTown(packet).state;assert.deepEqual(personalLand(guest).lot,personalLand(s).lot);
 assert.deepEqual(homeDecor(guest,'garden').map(x=>x.id),['garden-flowers']);assert.deepEqual(homeDecor(guest,'interior').map(x=>x.id),['shelf-mug']);
 const lot=personalLand(s),fence={x:lot.x+3,z:lot.z+5};assert.equal(nav.clear(fence),false);assert.equal(heroGround(guest).clear(fence),false);
 const stand=entrance(homeCottage(s),.93),remote={...stand,yaw:Math.PI,moving:false};
 const request={space:'host-home',yaw:Math.PI,pitch:0};
 const saved=JSON.stringify(s);assert.equal(guestDoorTransition(s,spawnWalkGuest(nav),nav,null,request),null);
 const entered=guestDoorTransition(s,remote,nav,null,request);assert.equal(entered.pose.space,'host-home');
 const layout=resolveSharedRoom(guest,'host-home');assert.ok(layout.nav.clear(entered.pose));
 const exit={...entered.pose,x:layout.room.door.x,z:layout.room.door.z-.5,yaw:0};assert.ok(layout.nav.clear(exit));
 const out=guestDoorTransition(s,exit,nav,entered.street,{...request,yaw:0});assert.ok(out);assert.equal(out.pose.space,undefined);assert.equal(JSON.stringify(s),saved);
 assert.equal(decodeSharedTown({...packet,home:{...packet.home,x:999}}),null);
 assert.equal(decodeSharedTown({...packet,home:{...packet.home,items:[{id:'unknown',slot:'seat'}]}}),null);
});

test('restaurant handoff sends only public orders on approved guest connection and awards one receipt',async()=>{
  const {createRestaurant,restaurantPublic,restaurantLayout,diningPoint,foodSave}=await import('../src/settlement/resident-restaurant.js');
  const {recordVisitWaiter,claimVisitWork}=await import('../src/settlement/resident-visit-work.js');
  const {residentWork}=await import('../src/settlement/resident-jobs.js');
  const s=newRealm(()=>.5),game=townLife(s),nav=heroGround(s),l=restaurantLayout(s),k=l.kitchen,restaurant=createRestaurant(s,()=>0);
  foodSave(s).bag={flour:10,water:10};restaurant.tick(0);restaurant.tick(10);
  const scene=()=>({...sharedTownFrame(s,game.village,true,nav),restaurant:restaurantPublic(restaurant)});
  const frame=decodeSharedTown(scene());assert(frame.state.realm.visitRestaurant);assert.equal(frame.state.realm.residentFood,undefined);
  assert.equal(decodeSharedTown({...scene(),restaurant:{chef:true,waiter:true,orders:[{food:'constructor'}]}}),null);
  let eye={x:k.x,z:k.z+1.8,grounded:true},response=null,received=0;
  const opts={loadPeer:async()=>FakePeer,random:()=>new Uint8Array(10).fill(3)};
  const host=createRealmCoop({admit:()=>({guest:'resident',spawn:spawnWalkGuest(nav)}),scene,
    restaurant(payload){const result=restaurant.waiterAction(payload.action,12,eye,nav);host.restaurantResult({request:payload.request,frame:restaurantPublic(restaurant),receipt:result?.wage?'00000000-0000-0000-0000-000000000001:'+result.order:null});}},opts);
  const guest=createRealmCoop({frame:()=>received++,restaurantResult:payload=>response=payload},opts);
  try{
    await host.host();await wait(()=>host.status().stage==='hosting');await guest.join(host.status().code);await wait(()=>host.status().stage==='approval');
    assert.equal(guest.restaurant({action:'waiter-join'}),false);host.approve(true);await wait(()=>received>0);
    async function action(action,request){response=null;assert(guest.restaurant({action,request}));await wait(()=>response!==null);return response;}
    assert.equal((await action('waiter-join',1)).frame.waiter,true);
    eye={x:k.x+1.42,z:k.z-.32,grounded:true};const picked=await action('waiter-pickup',2);const o=picked.frame.orders.find(o=>o.service==='guest');assert(o);
    eye=diningPoint(l,o.slot);const delivered=await action('waiter-deliver',3);assert(delivered.receipt);
    assert.equal((await action('waiter-deliver',4)).receipt,null);
    const rows=new Map(),storage={getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,v)};
    assert.equal((await recordVisitWaiter(delivered.receipt,storage,null)).wage,4);assert.equal(await recordVisitWaiter(delivered.receipt,storage,null),null);
    const own=newRealm();assert.equal(claimVisitWork(own,storage),4);assert.equal(claimVisitWork(own,storage),0);assert.equal(residentWork(own).gold,4);
    assert.equal(residentWork(s).gold,0);assert.deepEqual(foodSave(s).bag,{flour:10,water:10});
  }finally{guest.stop();host.stop();}
});
