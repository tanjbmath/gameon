import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from 'three';
import {houseCatalog,residentHouse,ownedHouses,residentHouseUnlocked,buyResidentHouse,validResidentHouses,homeCottage,homeDecor,personalHomeRoom,houseSize,homeCraftBench,homeDoor} from '../src/settlement/resident-home.js';
import {publicHomePreview,readPublicHome} from '../src/settlement/realm-coop-protocol.js';
import {makeLuxuryExterior,makeLuxuryInterior,disposeHouseArt} from '../src/settlement/resident-house-art.js';
import {dressResidentRoom} from '../src/settlement/resident-home-art.js';
import {makeTownInterior} from '../src/settlement/town-interior-scene.js';
const sample=(era='forest',gold=100000)=>({buildings:[{era}],realm:{residentWork:{gold,job:null,skills:{}},residentHome:{x:8.4,z:24.8,owned:['built-cedar-table','shelf-mug','zodiac-aries','garden-bench'],placed:{flowerWest:'zodiac-aries',seat:'garden-bench'},free:{'built-cedar-table':{x:-.7,z:.15,y:0},'shelf-mug':{x:-.7,z:.15,y:.7,surface:'cabin:built-cedar-table'}},improvements:{cottage:3,garden:2}}}});
test('legacy home starts with a free cottage without migration',()=>{
  const s=sample();const before=structuredClone(s);
  assert.equal(residentHouse(s),'cottage');assert.deepEqual(ownedHouses(s),['cottage']);assert.ok(validResidentHouses(s.realm.residentHome));
  assert.deepEqual(s,before);
});
test('all luxury homes cost thousands and gated houses cannot debit wallet',()=>{
  const s=sample('forest',2499),before=structuredClone(s);
  assert.equal(buyResidentHouse(s,'woodland'),null);
  assert.equal(buyResidentHouse(s,'orbital'),null);
  assert.equal(buyResidentHouse(s,'toString'),null);
  assert.equal(residentHouseUnlocked(s,'villa'),false);
  assert.deepEqual(s,before);
  assert.deepEqual(Object.values(houseCatalog).map(v=>v.price),[0,2500,6000,15000,35000,70000]);
});
test('house deeds replace shell and return every placed decoration to storage atomically',()=>{
  const s=sample('space'),home=s.realm.residentHome,old=structuredClone(home),pose=homeCottage(s);
  assert.deepEqual(buyResidentHouse(s,'villa'),{paid:35000,returned:4,name:houseCatalog.villa.name});
  assert.equal(s.realm.residentWork.gold,65000);
  assert.deepEqual(home.owned,old.owned);
  assert.deepEqual(home.improvements,old.improvements);
  assert.deepEqual(home.placed,{});
  assert.deepEqual(home.free,{});
  assert.equal(homeCottage(s).x,pose.x);assert.equal(homeCottage(s).kind,pose.kind);assert.ok(homeCottage(s).width>4.1);
  assert.equal(residentHouse(s),'villa');assert.deepEqual(ownedHouses(s),['cottage','villa']);
  assert.ok(validResidentHouses(home));
  home.placed.seat='garden-bench';
  assert.equal(buyResidentHouse(s,'villa').returned,0);
  assert.equal(home.placed.seat,'garden-bench');
  assert.equal(buyResidentHouse(s,'cottage').returned,1);
  s.buildings=[];
  assert.equal(buyResidentHouse(s,'villa').paid,0);
  assert.equal(s.realm.residentWork.gold,65000);
  assert.ok(validResidentHouses(home));
});
test('malformed house metadata is rejected while legacy metadata is accepted',()=>{
  const home=sample().realm.residentHome;
  for(const extra of [{houseStyle:'bogus'},{houseStyle:'orbital'},{houseStyle:null},{ownedHouses:null},{ownedHouses:['nope']},{ownedHouses:['cottage','cottage']},{houseStyle:'villa',ownedHouses:['woodland']}])assert.equal(validResidentHouses({...home,...extra}),false);
  assert.ok(validResidentHouses({...home,houseStyle:'villa',ownedHouses:['cottage','villa']}));
});
test('only equipped shell is sent to co-op guests, never private deeds',()=>{
  const s=sample('space');
  const legacy=publicHomePreview(s);assert.ok(!('houseStyle' in legacy));assert.ok(readPublicHome(legacy));
  buyResidentHouse(s,'woodland');buyResidentHouse(s,'manor');
  const publicHome=publicHomePreview(s);
  assert.equal(publicHome.houseStyle,'manor');assert.ok(!('ownedHouses' in publicHome));assert.ok(!('gold' in publicHome));
  const guest=readPublicHome(publicHome);assert.equal(guest.houseStyle,'manor');assert.ok(!('ownedHouses' in guest));
  assert.equal(readPublicHome({...publicHome,houseStyle:'constructor'}),false);
});
test('five mobile-light shells match actual upgraded footprints and distinct silhouettes',()=>{
  const heights=[];
  for(const id of Object.keys(houseCatalog).filter(id=>id!=='cottage')){
    const g=makeLuxuryExterior(id),bounds=new THREE.Box3().setFromObject(g);
    const [w,d]=houseSize(id);assert.ok(bounds.min.x>=-w/2-.001&&bounds.max.x<=w/2+.001&&bounds.min.z>=-d/2-.001&&bounds.max.z<=d/2+.001,id);
    assert.ok(g.children.length<=7,id);
    heights.push(bounds.max.y);
    disposeHouseArt(g);
    const room=makeLuxuryInterior(id);assert.ok(room.children.length<=14);disposeHouseArt(room);
  }
  assert.equal(new Set(heights).size,5);
});
test('indoor theme switches restore original room and discard luxury geometry',()=>{
  const s=sample('space'),room=makeTownInterior('cabin',{},true),original=[...room.scene.children];
  const decorated=dressResidentRoom(room,s,{});
  buyResidentHouse(s,'orbital');decorated.step({},.016,true);
  assert.ok(original.filter(o=>!o.isLight).every(o=>o.parent===null));
  buyResidentHouse(s,'cottage');decorated.step({},.016,true);
  assert.ok(original.every(o=>o.parent===room.scene));
  decorated.dispose();assert.equal(room.scene.children.length,0);
});
test('luxury deeds and switched furniture storage survive old realm JSON and portable backup',async()=>{
  const {newRealm,decodeRealm}=await import('../src/settlement/realm.js');
  const {setUpHome}=await import('../src/settlement/resident-home.js');
  const {residentWork}=await import('../src/settlement/resident-jobs.js');
  const {encodeResidentSave,parseResidentSave}=await import('../src/settlement/resident-save-transfer.js');
  const s=newRealm(()=>.4);assert.ok(setUpHome(s));residentWork(s).gold=3000;
  s.realm.residentHome.owned=['shelf-mug'];
  s.realm.residentHome.placed={shelf:'shelf-mug'};
  assert.equal(buyResidentHouse(s,'woodland').paid,2500);
  const restored=decodeRealm(JSON.stringify(s));assert.equal(residentHouse(restored),'woodland');assert.equal(residentWork(restored).gold,500);
  const portable=parseResidentSave(encodeResidentSave(s,{getItem(){return null}}));
  assert.equal(residentHouse(portable),'woodland');assert.deepEqual(ownedHouses(portable),['cottage','woodland']);
  assert.deepEqual(portable.realm.residentHome.owned,['shelf-mug']);assert.deepEqual(portable.realm.residentHome.placed,{});
});
test('progressively purchased homes have genuinely larger walkable rooms and clear bed/exit paths',async()=>{
  const {interiorNavigation,nearInteriorExit}=await import('../src/settlement/town-interiors.js');
  const {resolveSharedRoom}=await import('../src/settlement/realm-coop-rooms.js');
  const s=sample('space',1000000);let previous=0,prevWidth=0,prevDepth=0;
  for(const id of Object.keys(houseCatalog)){
    assert.ok(buyResidentHouse(s,id));const room=personalHomeRoom(s),nav=interiorNavigation(room),shared=resolveSharedRoom(s,'host-home');
    assert.ok(room.width>prevWidth&&room.depth>prevDepth,id);prevWidth=room.width;prevDepth=room.depth;
    let area=0;for(let x=-room.width/2;x<room.width/2;x+=.25)for(let z=-room.depth/2;z<room.depth/2;z+=.25)if(nav.clear({x,z}))area++;
    assert.ok(area>previous,id);previous=area;
    assert.ok(nav.clear(room.spawn),id);assert.ok(nav.clear(shared.spawn),id);assert.equal(shared.room.width,room.width);
    assert.ok(nav.lineClear(room.spawn,{x:0,z:0}),id);
    const b=room.fixtures.bed,stand={x:b.x+b.w/2+.34,z:b.z};assert.ok(nav.clear(stand),id);
    assert.ok(nav.lineClear({x:0,z:0},stand),id);
    const exit={x:0,z:room.depth/2-.4,yaw:0,pitch:0};assert.ok(nearInteriorExit(exit,room),id);assert.ok(shared.exit(exit),id);
  }
});
test('largest estate is reachable on original reserved lot and leaves crafting bench accessible',async()=>{
  const {newRealm}=await import('../src/settlement/realm.js');
  const {setUpHome}=await import('../src/settlement/resident-home.js');
  const {residentWork}=await import('../src/settlement/resident-jobs.js');
  const {heroGround}=await import('../src/settlement/hero-pov.js');
  const {footprint,entrance,footprintsOverlap}=await import('../src/settlement/layout.js');
  const s=newRealm(()=>.4);assert.ok(setUpHome(s));residentWork(s).gold=100000;
  const land={...s.realm.residentHome};s.buildings.push({era:'space',kind:'cabin',id:'test-future-house',x:-25,z:-15,angle:0,level:1,sector:'residential'});
  assert.ok(buyResidentHouse(s,'orbital'));
  const p=homeCottage(s),nav=heroGround(s),door=entrance(p,.93),f=footprint(p);
  assert.ok(Math.abs(p.x-land.x)+f.half[0]<4.9&&Math.abs(p.z-land.z)+f.half[1]<4.9);
  assert.ok(nav.clear(door));assert.ok(nav.route(nav.project({x:0,z:0}),door));
  assert.ok(homeDoor(s,{...door,yaw:Math.PI,pitch:0},nav));
  const bench=homeCraftBench(s);assert.ok(bench);assert.ok(!footprintsOverlap(f,bench.solid));assert.ok(nav.clear(bench.stand));
});
