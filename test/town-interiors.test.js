import test from 'node:test';
import assert from 'node:assert/strict';
import {allTownInteriors,townInteriors,medievalRooms,interiorNavigation,nearInteriorExit,townRoomFor,adjacentTownRooms,townDoorPoint} from '../src/settlement/town-interiors.js';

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
    assert.ok(meshes>=8&&meshes<=(kind.startsWith('med')?27:19),`${kind}: ${meshes} room meshes without shared props`);
  }
});

test('working-town rooms cover four building uses without opening stalls or scenery',()=>{
  for(const kind of ['mill','weighHouse','lodge','rangersLodge'])assert.ok(townRoomFor({kind,era:'forest'}),kind);
  for(const kind of ['field','exchange','tradeStall','festivalTent','orchard','gardenGate','greenWell'])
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
