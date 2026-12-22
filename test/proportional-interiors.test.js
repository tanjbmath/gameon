import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,sectors,startingBuildings,expansionBuildings,healthClinic} from '../src/settlement/definitions.js';
import {modernDiscoveries} from '../src/settlement/modern-discoveries.js';
import {spaceLandmarksByDistrict} from '../src/settlement/space-landmarks.js';
import {allTownInteriors,authoredTownInteriors,townRoomFor,townRoomKey,townDoorPoint,adjacentTownRooms,interiorNavigation} from '../src/settlement/town-interiors.js';
import {sharedRoomId,sharedRoomLayout} from '../src/settlement/realm-coop-rooms.js';
import {classroomDesk,classroomSeat} from '../src/settlement/resident-class.js';
import {newRealm,townLife} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {buyPlot,startPlotBuilding,stepSettlement} from '../src/settlement/simulation.js';
import {stonewatch,ridgeApron} from '../src/settlement/highlands.js';
import {makeTownInterior} from '../src/settlement/town-interior-scene.js';

const eraKinds=Object.fromEntries(Object.entries(sectors).map(([sector,spec])=>[sector,new Set([
 ...(spec.developments??[]),...Object.entries(modernDiscoveries).filter(([,q])=>q.sector===sector).map(([k])=>k),
 ...(spaceLandmarksByDistrict[sector]??[]),spec.mature,...[...startingBuildings,...expansionBuildings,healthClinic].filter(p=>p?.sector===sector).map(p=>p.kind)
])]));
const pose=(kind,sector,era)=>({id:'interior-check',kind,sector,era,x:10,z:12,angle:.67,width:buildings[kind].width,depth:buildings[kind].depth});
test('mapped closed later-era buildings and intentional open installations remain separate',()=>{
 const actual={};
 for(const era of ['industrial','modern','space']){
   const count=new Set();
   for(const [sector,kinds] of Object.entries(eraKinds))for(const kind of kinds){
     if(!buildings[kind])continue;
     const site=pose(kind,sector,era),key=townRoomKey(site),r=townRoomFor(site);
     if(!key||!key.startsWith(era))continue;
     assert.ok(r,kind);count.add(key);
     const eye={...townDoorPoint(site,1.22),yaw:site.angle+Math.PI,pitch:0};
     const candidates=adjacentTownRooms({buildings:[site],jobs:[]},eye,{clear:()=>true,lineClear:()=>true});
     assert.ok(candidates.some(q=>q.key===key),key);
     const shared=sharedRoomLayout(sharedRoomId(site,key));assert.equal(shared.room,r);assert.ok(shared.nav.clear(shared.spawn),key);
   }
   actual[era]=count.size;
 }
 assert.deepEqual(actual,{industrial:34,modern:35,space:29});
 for(const [kind,sector] of [['waterLab','environment'],['verticalFarm','agriculture'],['parcelLoop','commerce'],['therapyPavilion','healthcare'],['storySculpture','education'],['kineticGarden','entertainment']])
   assert.equal(townRoomFor(pose(kind,sector,'modern')),null,kind);
 assert.ok(townRoomFor(pose('ridgeAnnex','stonewatch','modern')));
 assert.ok(townRoomFor(pose('weatherStation','education','forest')));
});
test('room art, fixtures, spawn and door use one scale, with personal home and grand halls preserved',()=>{
 for(const [id,r] of Object.entries(allTownInteriors)){
   const original=authoredTownInteriors[id];
   if(!r.layoutScale)continue;
   const {x,z}=r.layoutScale;
   assert.equal(r.width,original.width*x,id);assert.equal(r.depth,original.depth*z,id);
   assert.equal(r.door.z,original.door.z*z,id);
   for(const [name,b] of Object.entries(r.fixtures)){
     const old=original.fixtures[name];assert.equal(b.x,old.x*x,id);assert.equal(b.z,old.z*z,id);
     assert.equal(b.w,old.w*x,id);assert.equal(b.d,old.d*z,id);
   }
   assert.ok(r.height>=2.9,id);
 }
 const small=allTownInteriors.modernSkyKitchen,grand=allTownInteriors.medCathedral;
 assert.ok(grand.width*grand.depth>small.width*small.depth*3);
 const art=makeTownInterior('cabin',{},true);assert.equal(art.scene.children.some(c=>c.isGroup&&c.scale.x!==1),false);art.dispose();
 for(const key of ['school','medSchool','industrialSchool','modernSchool','spaceSchool']){
   const room=allTownInteriors[key];assert.ok(room,key);
   const desk=classroomDesk(room),nav=interiorNavigation(room);
   const spot={x:desk.x+.19,z:desk.z+desk.d*.5+.53};
   assert.ok(classroomSeat({kind:'school'},room,spot,nav),key);
 }
});

test('all public district variants expose a walkable native navigation approach',()=>{
 const counts={};
 for(const era of ['forest','medieval','industrial','modern','space']){
   const seen=new Set();
   for(const [sector,kinds] of Object.entries(eraKinds))for(const kind of kinds){
     if(!buildings[kind])continue;
     const site={...pose(kind,sector,era),x:10,z:9},key=townRoomKey(site);
     if(!key||key.startsWith('historic')||seen.has(key)||era!=='forest'&&!key.startsWith(era==='medieval'?'med':era))continue;
     const s=newRealm(()=>.57);townLife(s);s.buildings=[site];s.jobs=[];
     const nav=heroGround(s);
     const focus=townDoorPoint(site,0);
     assert.ok([.52,.78,1.02,1.31,1.6].some(offset=>{
       const p=townDoorPoint(site,offset),eye={...p,yaw:Math.atan2(focus.x-p.x,focus.z-p.z),pitch:0};
       return nav.clear(eye)&&adjacentTownRooms(s,eye,nav).some(q=>q.key===key);
     }),key);
     seen.add(key);
   }
   counts[era]=seen.size;
 }
 assert.equal(Object.keys(allTownInteriors).length,175);
 assert.equal(counts.medieval,30);assert.equal(counts.industrial,34);assert.equal(counts.modern,35);assert.equal(counts.space,29);
});
test('Stonewatch Materials Lab has a usable doorstep on the occupied ridge',()=>{
 const s=newRealm(()=>.57);townLife(s);s.gold=100000;s.buildings.find(p=>p.kind==='workshop').era='medieval';
 assert.ok(buyPlot(s,stonewatch));const j=startPlotBuilding(s,stonewatch);assert.ok(j);j.elapsed=j.duration;stepSettlement(s,0);
 s.buildings.push({...ridgeApron});
 const nav=heroGround(s),focus=townDoorPoint(ridgeApron,0);
 assert.ok([.52,.78,1.02].some(offset=>{
   const p=townDoorPoint(ridgeApron,offset),eye={...p,yaw:Math.atan2(focus.x-p.x,focus.z-p.z),pitch:0};
   return nav.clear(eye)&&adjacentTownRooms(s,eye,nav).some(q=>q.key==='ridgeAnnexRoom');
 }));
});
