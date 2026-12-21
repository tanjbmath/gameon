import test from 'node:test';
import assert from 'node:assert/strict';
import {townInteriors,interiorNavigation,nearInteriorExit,townRoomFor,adjacentTownRooms} from '../src/settlement/town-interiors.js';
import {entrance} from '../src/settlement/layout.js';

test('each room has an open central aisle and a blocked wall and furniture',()=>{
  for(const room of Object.values(townInteriors)){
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
    const eye={...entrance(site,1.2),yaw:site.angle+Math.PI,pitch:0};
    const state={buildings:[site],jobs:[]};
    assert.equal(adjacentTownRooms(state,eye,nav)[0].site.id,site.id);
    assert.equal(adjacentTownRooms(state,{...eye,yaw:site.angle},nav).length,0);
    assert.equal(adjacentTownRooms(state,eye,{...nav,lineClear:()=>false}).length,0);
    for(const era of ['medieval','industrial','modern','space'])assert.equal(townRoomFor({...site,era}),null);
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
  for(const [kind,room] of Object.entries(townInteriors)){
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
    assert.ok(meshes>=8&&meshes<=19,`${kind}: ${meshes} room meshes without shared props`);
  }
});
