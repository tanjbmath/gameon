import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {bandstandId,bandstandPose,reelBeat} from '../src/settlement/bandstand-reel.js';
import {createTownShowVisual} from '../src/settlement/town-show-art.js';

test('Bandstand Reel builds from one musician to two dancers and a finale',()=>{
  assert.equal(reelBeat(0,3).active,true);
  assert.equal(reelBeat(1,3).active,false);
  assert.equal(reelBeat(1,8).active,true);
  assert.equal(bandstandPose(2,5).action,'walk');
  assert.equal(bandstandPose(2,12).action,'walk');
  assert.equal(bandstandPose(3,12).action,'idle');
  assert.equal(bandstandPose(3,16).action,'walk');
  assert.ok([2,3].every(i=>bandstandPose(i,23).action==='cheer'));
  assert.ok([0,1,2,3].every(i=>!bandstandPose(i,28).visible));
});

test('Bandstand Reel fits the existing clearing and has static reduced-motion poses',()=>{
  for(let i=0;i<4;i++){
    assert.deepEqual(bandstandPose(i,0,true),bandstandPose(i,27,true));
    for(let t=0;t<28;t+=.025){
      const p=bandstandPose(i,t);
      assert.ok(Math.hypot(p.x,p.z)<1.98);
      assert.ok(p.bob>=0);
    }
  }
  for(let i=0;i<2;i++)assert.deepEqual(reelBeat(i,2,true),reelBeat(i,16,true));
});

test('Bandstand Reel draws four local extras and releases meshes and actors',()=>{
  const scene=new THREE.Scene(), draw=[], hiding=[], retired=[];
  const visual=createTownShowVisual(scene,{id:bandstandId,era:'industrial',x:11,z:16},()=>.5,
    i=>({draw(...args){draw.push(args)},visible(v){if(!v)hiding.push(i)},dispose(){retired.push(i)}}));
  visual.draw(16,false,true);
  assert.equal(draw.length,4);
  assert.ok(draw.slice(0,2).every(call=>call[8].tip.length===3));
  assert.ok(draw.slice(2).every(call=>call[8].tip===null));
  assert.equal(scene.children[0].children.filter(o=>o.name==='reel-tone-bar').length,5);
  visual.draw(16,false,false);
  assert.equal(hiding.length,4);
  visual.dispose();
  assert.equal(retired.length,4);assert.equal(scene.children.length,0);
});
