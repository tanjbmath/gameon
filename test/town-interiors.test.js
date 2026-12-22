import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings} from '../src/settlement/definitions.js';
import {eraModel} from '../src/settlement/building-eras.js';
import {decodeRealm} from '../src/settlement/realm.js';
import {castleLayout,surveyCastle} from '../src/settlement/medieval-castle.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {allTownInteriors,townInteriors,medievalRooms,interiorNavigation,nearInteriorExit,townRoomFor,adjacentTownRooms,townDoorPoint,finishedCastleRoomSite,resolveTownRoomSite} from '../src/settlement/town-interiors.js';

test('each room has an open central aisle and a blocked wall and furniture',()=>{
  for(const room of Object.values(allTownInteriors)){
    const nav=interiorNavigation(room);
    assert.ok(nav.clear(room.spawn),room.name);
    assert.ok(nav.lineClear(room.spawn,{x:0,z:-room.depth/2+1.2}),room.name);
    for(const fixture of Object.values(room.fixtures))assert.equal(nav.clear(fixture),false);
    assert.equal(nav.clear({x:0,z:room.depth/2+.01}),false);
    assert.ok(nearInteriorExit({...room.spawn,yaw:0},room));
    assert.ok(!nearInteriorExit(room.spawn,room));
  }
});
test('doors respect saved rotation, facing, obstructions, and actual Forest variant',()=>{
  const nav={clear:()=>true,lineClear:()=>true};
  for(const kind of Object.keys(townInteriors)){
    const site={id:'specific-building',kind,x:5,z:10,angle:1.1,era:'forest'};
    const eye={...townDoorPoint(site,1.2),yaw:site.angle+Math.PI,pitch:0};
    const state={buildings:[site],jobs:[]};
    assert.equal(adjacentTownRooms(state,eye,nav)[0].site.id,site.id);
    assert.equal(adjacentTownRooms(state,{...eye,yaw:site.angle},nav).length,0);
    assert.equal(adjacentTownRooms(state,eye,{...nav,lineClear:()=>false}).length,0);
    for(const era of ['industrial','modern','space'])assert.equal(townRoomFor({...site,era}),null);
    assert.equal(townRoomFor(site,[{demolish:site}]),null);
    assert.equal(townRoomFor(site,[{demolish:site.id}]),null);
  }
});
test('unbuilt, loose props and open market art do not get a room',()=>{
  assert.equal(townRoomFor(null),null);
  assert.equal(townRoomFor({kind:'well'}),null);
  assert.equal(townRoomFor({kind:'market'}),null);
  assert.equal(townRoomFor({kind:'toString'}),null);
});

test('room art stays bounded and safe to step without optional props',async()=>{
  const {makeTownInterior}=await import('../src/settlement/town-interior-scene.js');
  for(const [kind,room] of Object.entries(allTownInteriors)){
    const art=makeTownInterior(kind,{});
    art.step(room.spawn,.064,false);
    art.step(room.spawn,.064,true);
    let meshes=0;
    art.scene.traverse(node=>{
      if(!node.isMesh)return;
      meshes++;
      assert.ok(node.geometry.attributes.position.count>0);
      assert.ok(node.position.toArray().every(Number.isFinite));
    });
    assert.ok(meshes>=8&&meshes<=(kind.startsWith('med')||kind==='historicMoonbellHall'?27:19),`${kind}: ${meshes} room meshes without shared props`);
  }
});

test('working-town rooms cover four building uses without opening stalls or scenery',()=>{
  for(const kind of ['mill','weighHouse','lodge','rangersLodge','tradeStall','greenMarket','exchange','puppetTheatre'])assert.ok(townRoomFor({kind,era:'forest'}),kind);
  for(const kind of ['field','festivalTent','orchard','gardenGate','greenWell'])
    assert.equal(townRoomFor({kind,era:'forest'}),null,kind);
});

test('the weigh house targets the doorway rather than the open forge mouth',()=>{
  const site={id:'weigh-house',kind:'weighHouse',x:1,z:5,angle:Math.PI/2};
  const entry=townDoorPoint(site,1);
  const facing={...entry,yaw:site.angle+Math.PI,pitch:0};
  const nav={clear:()=>true,lineClear:()=>true},state={buildings:[site],jobs:[]};
  assert.ok(adjacentTownRooms(state,facing,nav).length);
  assert.equal(adjacentTownRooms(state,{...facing,z:5},nav).length,0);
});


test('Medieval doors retain their own room and wait for the rendered model',()=>{
  const nav={clear:()=>true,lineClear:()=>true};
  for(const [kind,variant] of Object.entries(medievalRooms)){
    const site={id:'original',kind,era:'medieval',x:1,z:5,angle:.42};
    const eye={...townDoorPoint(site,1.22),yaw:site.angle+Math.PI,pitch:0};
    const state={buildings:[site],jobs:[]};
    assert.equal(townRoomFor(site),allTownInteriors[variant.id]);
    assert.notEqual(townRoomFor(site),townInteriors[kind]);
    assert.equal(adjacentTownRooms(state,eye,nav,()=>false).length,0);
    assert.equal(adjacentTownRooms(state,eye,nav,()=>true)[0]?.room,allTownInteriors[variant.id]);
    assert.equal(townRoomFor(site,[{replace:site.id}]),null);
    assert.equal(townRoomFor({...site,id:'store-prop'}),null);
  }
  for(const kind of ['field','gardenGate','tradeStall','nursery','well','exchange'])
    assert.equal(townRoomFor({kind,era:'medieval'}),null,kind);
});


test('every authored Medieval district model is either a closed room or exempt by physical model',()=>{
  const outdoor=new Set(['stonePath','gardenGazebo','medieval/Well','medieval/MarketStand_1','medieval/MarketStand_2',
    'medieval/WallEntranceBricks','medieval/Stable','medieval/SmallSquareTower']);
  let covered=0;
  for(const kind of Object.keys(buildings)){
    const site={id:'district-site',kind,era:'medieval'},model=eraModel(site);
    if(!model)continue;
    assert.equal(Boolean(townRoomFor(site)),!outdoor.has(model),kind);
    if(townRoomFor(site))covered++;
  }
  assert.equal(covered,30);
});

test('all four completed castle signatures are walkably enterable, but gates and scaffolding are not rooms',()=>{
  const fixture=readFileSync(new URL('./fixtures/castle-medieval-town.json',import.meta.url),'utf8');
  const state=decodeRealm(fixture);assert.ok(state);
  const plan=surveyCastle(state);assert.ok(plan);
  const count=castleLayout(plan).length;
  const expected={hall:'Fortified Great Hall',palace:'Crown Manor',cathedral:'Roseglass Cathedral',belfry:'Copperbell Hall'};
  for(const [landmark,name] of Object.entries(expected)){
    state.realm.castle={...plan,landmark,cursor:count-1};
    assert.equal(finishedCastleRoomSite(state),null);
    assert.equal(adjacentTownRooms(state,{x:plan.lot.x,z:plan.lot.z+4,yaw:Math.PI,pitch:0},heroGround(state)).some(x=>x.site.castleRoom),false);
    state.realm.castle.cursor=count;
    const site=finishedCastleRoomSite(state),ground=heroGround(state);
    const eye={...townDoorPoint(site,1.22),yaw:site.angle+Math.PI,pitch:0};
    assert.ok(ground.clear(eye),landmark);
    assert.ok(ground.route(ground.project({x:0,z:0}),eye),landmark);
    assert.equal(adjacentTownRooms(state,eye,ground).find(x=>x.site.castleRoom)?.room.name,name);
    assert.deepEqual(resolveTownRoomSite(state,site),site);
    const reloaded=decodeRealm(JSON.stringify(state));
    assert.equal(townRoomFor(finishedCastleRoomSite(reloaded))?.name,name);
    state.realm.castle.cursor=0;
    assert.equal(resolveTownRoomSite(state,site),null);
  }
});


test('a populated Medieval town still exposes all thirty doors on tight existing plots',()=>{
  const state=decodeRealm(readFileSync(new URL('./fixtures/castle-medieval-town.json',import.meta.url),'utf8'));
  const nav=heroGround(state);
  const enclosed=state.buildings.filter(site=>townRoomFor(site));
  assert.equal(enclosed.length,30);
  for(const site of enclosed){
    const found=[1.22,.95,.56].some(offset=>{
      const eye={...townDoorPoint(site,offset),yaw:site.angle+Math.PI,pitch:0};
      return nav.clear(eye)&&adjacentTownRooms(state,eye,nav).some(room=>room.site.id===site.id);
    });
    assert.ok(found,site.kind);
  }
});

test('measured Forest steps lead to the real raised door handle and keep the closed wall solid',async()=>{
  const {newRealm,townLife}=await import('../src/settlement/realm.js');
  const {raisedDoor}=await import('../src/settlement/raised-doors.js');
  const {footHeight,walkVertical}=await import('../src/settlement/resident-traversal.js');
  const {cottageDoor}=await import('../src/settlement/cottage-visit.js');
  const state=newRealm(()=>.57);townLife(state);const nav=heroGround(state);
  for(const id of ['home-west','owlcrest-school','willowrest-clinic']){
    const site=state.buildings.find(s=>s.id===id),door=raisedDoor(site),yaw=site.angle+Math.PI;
    assert.ok(door,id);
    const eye={...door.world(door.inverse(door.focus).x,door.stairs[0][1]+.35),yaw,pitch:-.08};
    const start=footHeight(eye),rise=[];
    assert.ok(nav.clear(eye));
    for(let q=0;q<65;q++){
      walkVertical(eye,Math.sin(yaw)*.035,Math.cos(yaw)*.035,1/60,nav,null);
      rise.push(footHeight(eye));
    }
    assert.ok(Math.max(...rise)>start+.65,id+' climbs the visible stairs');
    assert.ok(door.inverse(eye).z>door.frame+.31,id+' cannot walk through the facade');
    const action=id==='home-west'?cottageDoor(state,eye,nav):adjacentTownRooms(state,eye,nav).find(t=>t.site.id===id);
    assert.ok(action,id+' door stays usable on its actual stairs');
    assert.ok(action.lift>1.5,id+' marker is at the handle, not a bottom step');
    assert.equal(id==='home-west'?cottageDoor(state,{...eye,yaw:yaw+Math.PI},nav):adjacentTownRooms(state,{...eye,yaw:yaw+Math.PI},nav).find(t=>t.site.id===id),id==='home-west'?null:undefined);
  }
});
