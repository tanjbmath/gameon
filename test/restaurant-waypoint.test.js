import test from 'node:test';
import assert from 'node:assert/strict';
import {waiterWaypoint,waiterArrowPosition} from '../src/settlement/restaurant-waypoint.js';
const layout={kitchen:{x:0,z:0},dining:[{x:-1.3,z:3.35},{x:1.3,z:3.35}],compact:false};
const frame={waiter:true,orders:[{id:1,slot:2,service:'guest'}]};
test('waiter arrow is anchored above the correct table and descends as player approaches',()=>{
  const eye={x:1,z:-10,yaw:0};
  const far=waiterWaypoint(layout,frame,eye),mid=waiterWaypoint(layout,frame,{...eye,z:-1}),near=waiterWaypoint(layout,frame,{...eye,z:2.3});
  assert.equal(far.stage,'deliver');assert.equal(far.z,layout.dining[1].z);
  assert(far.lift>mid.lift&&mid.lift>near.lift);assert(near.lift>=1.18);
  assert.equal(far.x,near.x);assert.equal(far.z,near.z);
  assert.equal(waiterWaypoint(layout,{waiter:false,orders:frame.orders},eye),null);
  assert.equal(waiterWaypoint(layout,{waiter:true,orders:[]},eye),null);
  const pass=waiterWaypoint(layout,{waiter:true,orders:[{slot:0,service:'pass'}]},eye);
  assert.equal(pass.stage,'pickup');assert.equal(pass.x,1.42);
});
test('visible targets point down, offscreen target gives a turn cue, and mobile HUD stays clear',()=>{
  const eye={x:0,z:0,yaw:0},target={x:0,z:7,lift:2};
  const screen={width:844,height:390,top:50,panel:{left:644,top:58,bottom:160}};
  const p=waiterArrowPosition(eye,target,()=>({x:422,y:190,nx:0}),screen);
  assert.deepEqual(p,{x:422,y:190,rotation:0});
  const high=waiterArrowPosition(eye,target,()=>({x:422,y:-100,nx:0}),screen);
  assert.equal(high.y,112);assert.equal(high.rotation,0);
  const off=waiterArrowPosition(eye,{x:8,z:0,lift:2},()=>({x:1500,y:190,nx:2}),screen);
  assert.equal(off.rotation,-90);assert(off.y>screen.panel.bottom);
  const overlap=waiterArrowPosition(eye,target,()=>({x:750,y:130,nx:.75}),screen);
  assert(overlap.x+30<screen.panel.left);
});

test('green arrow is a real bevel extruded world mesh, scales, descends and hides without altering town geometry',async()=>{
  const THREE=await import('three');const {createWaiterWaypointArt}=await import('../src/settlement/restaurant-waypoint-art.js');
  const scene=new THREE.Scene(),art=createWaiterWaypointArt(scene,()=>.2);
  assert.equal(art.arrow.visible,false);assert.equal(art.arrow.geometry.type,'ExtrudeGeometry');assert(art.arrow.geometry.parameters.options.bevelEnabled);
  assert.equal(art.arrow.material[0].color.getHexString(),'59dc3f');
  const far=waiterWaypoint(layout,frame,{x:1,z:-10,yaw:0});art.set(far,{x:1,z:-10});assert(art.arrow.visible);const farY=art.arrow.position.y,farScale=art.arrow.scale.x;
  const near=waiterWaypoint(layout,frame,{x:1,z:2.3,yaw:0});art.set(near,{x:1,z:2.3});assert(art.arrow.position.y<farY);assert(art.arrow.scale.x<farScale);
  assert.equal(art.arrow.position.x,layout.dining[1].x);assert.equal(art.arrow.position.z,layout.dining[1].z);assert.equal(art.ghost.material.depthFunc,THREE.GreaterDepth);
  art.set(null);assert(!art.arrow.visible&&!art.ghost.visible);
});

test('shared job and story markers use exact focus, climb at distance, use a route when blocked, and remain inside room',async()=>{
  const {taskWaypoint,routedTaskWaypoint}=await import('../src/settlement/task-waypoint.js');
  const eye={x:0,z:0},focus={x:2,z:3},stand={x:2,z:2},next={x:0,z:2};
  const direct=routedTaskWaypoint(focus,stand,next,eye,{lineClear:()=>true},1);
  const indirect=routedTaskWaypoint(focus,stand,next,eye,{lineClear:()=>false},1);
  assert.equal(direct.x,focus.x);assert.equal(direct.z,focus.z);
  assert.equal(indirect.x,next.x);assert.equal(indirect.z,next.z);
  assert(taskWaypoint(focus,{x:0,z:15}).lift>taskWaypoint(focus,eye).lift);
  assert(taskWaypoint(focus,{x:0,z:15},.9,.15).lift<1.3);
  assert.equal(taskWaypoint(null,eye),null);
  const THREE=await import('three');const {createWaiterWaypointArt}=await import('../src/settlement/restaurant-waypoint-art.js');
  const outside=new THREE.Scene(),inside=new THREE.Scene(),art=createWaiterWaypointArt(outside,()=>4);
  art.set(direct,eye);assert.equal(art.arrow.position.y,4+direct.lift);
  art.set(direct,eye,inside,()=>0);assert.equal(art.arrow.parent,inside);assert.equal(art.arrow.position.y,direct.lift);assert.equal(art.ghost.parent,inside);
  art.set(null);assert(!art.arrow.visible);
});
