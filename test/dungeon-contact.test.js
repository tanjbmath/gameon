import test from 'node:test';
import assert from 'node:assert/strict';
import {addPose,pruneTrail,sparkPoint,isClash,drawContact,metalMoves} from '../src/settlement/dungeon-contact.js';

test('blade pose ribbon retains a few recent points and cannot bridge different swings',()=>{
  const poses=[], base={x:0,y:.8,z:0},tip={x:1,y:1.5,z:0};
  for(let i=0;i<25;i++)addPose(poses,i/60,'crosscut',base,tip);
  assert.equal(poses.length,7);
  assert.ok(poses[0].time>=.3);
  addPose(poses,.41,'step-cut',base,tip);
  assert.equal(poses.length,1);
  addPose(poses,.41,'step-cut',base,tip);
  assert.equal(poses.length,1);
  pruneTrail(poses,.6);
  assert.equal(poses.length,0);
});
test('simultaneous opposing contacts clash, but two allied hits do not',()=>{
  const hit={kind:'crosscut',enemy:false,fromX:0,fromZ:0,x:1,z:0,age:.01};
  const answer={kind:'slam',enemy:true,fromX:1,fromZ:.1,x:0,z:0,age:.07};
  assert.equal(isClash(hit,answer),true);
  assert.equal(isClash(hit,{...answer,enemy:false}),false);
  assert.equal(isClash(hit,{...answer,age:.3}),false);
  assert.equal(isClash(hit,{...answer,fromX:5}),false);
  assert.ok(metalMoves.has('tidal-thrust')&&!metalMoves.has('star-bolt'));
});
test('impact particles vary, bend, and do not introduce nondeterministic simulation state',()=>{
  const a=sparkPoint(.45,2,.15,0),b=sparkPoint(.45,2,.9,0),c=sparkPoint(.45,7,.9,0);
  assert.deepEqual(sparkPoint(.45,2,.15,0),a);
  assert.notDeepEqual(b,c);
  assert.ok(b.y>a.y);
  for(const p of [a,b,c])for(const value of Object.values(p))assert.ok(Number.isFinite(value));
});
test('reduced motion keeps a small contact glint without moving sparks',()=>{
  let fills=0,strokes=0;
  const g={addColorStop(){}};
  const canvas={save(){},restore(){},translate(){},scale(){},beginPath(){},arc(){},moveTo(){},lineTo(){},
    createRadialGradient(){return g},fill(){fills++},stroke(){strokes++}};
  const hit={kind:'sweep',enemy:false,fromX:0,fromZ:0,x:1,z:0,age:.042,duration:.34};
  const project=(x,z,y)=>({x:x*35,y:z-y*35});
  drawContact(canvas,hit,project,35,{reduced:true});
  assert.equal(fills,1);assert.equal(strokes,0);
  drawContact(canvas,hit,project,35,{clash:true});
  assert.equal(strokes,12);
});
