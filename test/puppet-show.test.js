import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {puppetAudiencePose,puppetPose,puppetShowId} from '../src/settlement/puppet-show.js';
import {createTownShowVisual} from '../src/settlement/town-show-art.js';

test('the puppet show gathers a staggered audience, plays, bows, then clears',()=>{
  const cast=[0,1,2];
  const crowd=t=>cast.map(i=>puppetAudiencePose(i,t,false));
  assert.ok(crowd(0).every(p=>!p.visible));
  assert.equal(crowd(.55).filter(p=>p.visible&&p.action==='walk').length,1);
  assert.ok(crowd(4).every(p=>p.visible&&p.action==='idle'));
  assert.ok([0,1].every(i=>!puppetPose(i,4,false).visible&&puppetPose(i,6,false).visible));
  assert.ok(puppetPose(0,20.1,false).lean>.7);
  assert.equal(crowd(20.2).filter(p=>p.action==='cheer').length,1);
  assert.ok(crowd(20.7).every(p=>p.action==='cheer'));
  assert.ok(crowd(28).every(p=>!p.visible));
  for(let age=0;age<28;age+=.07)
    for(const {x,z} of crowd(age))assert.ok(Math.hypot(x,z)<1.98);
});

test('reduced motion frames are still and other Town Shows keep their original actor calls',()=>{
  for(const i of [0,1,2])assert.deepEqual(puppetAudiencePose(i,.1,true),puppetAudiencePose(i,27,true));
  for(const i of [0,1])assert.deepEqual(puppetPose(i,.1,true),puppetPose(i,27,true));
  for(const [id,count] of [[puppetShowId,3],['berry-basket-race',2]]){
    const scene=new THREE.Scene(), draw=[], hidden=[], disposed=[];
    const view=createTownShowVisual(scene,{id,era:'forest',x:0,z:0},()=>0,
      i=>({draw(...args){draw.push(args)},visible(value){if(!value)hidden.push(i)},dispose(){disposed.push(i)}}));
    view.draw(20.75,false,true);
    assert.equal(draw.length,count);
    assert.equal(draw[0][7],id===puppetShowId?'cheer':undefined);
    view.draw(21,false,false);
    assert.equal(hidden.length,count);
    view.dispose();
    assert.equal(disposed.length,count);
    assert.equal(scene.children.length,0);
  }
});
