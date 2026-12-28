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
