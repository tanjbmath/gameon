import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {acornRaceId,acornRacePose,acornRacer} from '../src/settlement/acorn-race.js';
import {createTownShowVisual} from '../src/settlement/town-show-art.js';

test('the trailing lane catches up and crosses first in the final seconds',()=>{
  assert.ok(acornRacePose(1,12).z+.20<acornRacePose(0,12).z);
  assert.ok(acornRacePose(0,18.35).z<acornRacePose(1,18.35).z);
  assert.equal(acornRacePose(1,18.35).arrived,true);
  assert.equal(acornRacePose(0,18.35).arrived,false);
  assert.equal(acornRacePose(0,20.2).z,acornRacePose(1,20.2).z);
  assert.equal(acornRacer(1,19.4).action,'cheer');
  assert.equal(acornRacer(2,19.4).action,'cheer');
  for(let i=0;i<2;i++){
    let past=-1;
    for(let age=0;age<28;age+=.019){
      const p=acornRacePose(i,age);
      assert.ok(p.z>=past-1e-9&&p.z<=.88+1e-9);
      past=p.z;
    }
  }
});

test('racers stay inside the existing show clearing and reduced motion freezes the tableau',()=>{
  for(let i=0;i<3;i++){
    for(let age=0;age<28;age+=.031){
      const p=acornRacer(i,age);
      assert.ok(Math.hypot(p.x,p.z)<1.98);
      if(p.press)assert.ok(p.press.reach>0&&p.press.reach<=1);
    }
    assert.equal(acornRacer(i,28).visible,false);
    assert.deepEqual(acornRacer(i,0,true),acornRacer(i,26,true));
  }
  for(let i=0;i<2;i++)assert.deepEqual(acornRacePose(i,0,true),acornRacePose(i,26,true));
});

test('the actual acorn meshes touch the decks throughout the race',()=>{
  const scene=new THREE.Scene();
  const event={id:acornRaceId,era:'forest',x:12,z:13};
  const floor=.70;
  let actors=0,disposed=0;
  const visual=createTownShowVisual(scene,event,()=>floor,
    ()=>{actors++;return {visible(){},draw(){},dispose(){disposed++;}}});
  assert.equal(actors,3);
  for(let age=1.2;age<=26.7;age+=.089){
    visual.draw(age,false,true);scene.updateMatrixWorld(true);
    for(const m of scene.children[0].children.filter(o=>o.name==='rolling-prop')){
      const bound=new THREE.Box3().setFromObject(m,true);
      assert.ok(Math.abs(bound.min.y-(floor+.035+.077))<.0001, 'rolling mesh must not dip or hover');
    }
  }
  visual.dispose();
  assert.equal(disposed,actors);
  assert.equal(scene.children.length,0);
});
