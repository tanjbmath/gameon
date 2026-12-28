import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {newRealm} from '../src/settlement/realm.js';
import {foodSave,gatherFood,growthSeconds} from '../src/settlement/resident-restaurant.js';
import {makeRestaurantArt} from '../src/settlement/resident-restaurant-art.js';

// Test the real Three.js scene graph and motion transforms with minimal actor
// and canvas substitutes. This checks that animation is driven by gameplay
// state; browser preview additionally checks actual model framing/appearance.
test('restaurant presentation follows ingredient actions, crop readiness and NPC service without adding objects per frame',()=>{
 const original=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({}, {get:(target,k)=>target[k]??(()=>{}),set:(target,k,v)=>(target[k]=v,true)})})};
 try{
  const scene=new THREE.Scene(),s=newRealm(()=>.4),actors=new Map();s.realm.residentCreated=true;
  const actorFactory=person=>{
   const group=new THREE.Group();scene.add(group);let a;
   const clips=Object.fromEntries(['walk','sit','sitDown','wake','drop','talk','pour','idle'].map(clip=>[clip,{reset(){return this;},play(){a.clip=clip;},stop(){},fadeIn(){},fadeOut(){}}]));
   a={group,clips,mixer:{update(){}},clip:'idle'};actors.set(person.id,a);return a;
  };
  const draw=makeRestaurantArt(scene,s,()=>0,actorFactory),find=name=>scene.getObjectByName(name);
  const controller={chef:true,waiter:false,phase:{id:1,food:'eggToast',stage:'selected',loaded:{}},orders:[{id:1,slot:0,food:'eggToast',service:'waiting',serviceAt:0,arrives:0}]};
  draw(controller,.016);let count=0;scene.traverse(()=>count++);
  gatherFood(s,'grain');s.time+=growthSeconds/4;draw(controller,.016);assert(find('grain shoots').visible);assert(!find('grain harvest ready').visible);
  s.time=growthSeconds;draw(controller,.016);assert(find('grain mature').visible);assert(find('grain harvest ready').visible);
  gatherFood(s,'grain');gatherFood(s,'mill');controller.gesture={kind:'mill',at:s.time};s.time+=.6;draw(controller,.016);assert(Math.abs(find('Hand grinder').rotation.y)>1);
  assert(!find('grain harvest ready').visible);
  controller.gesture={kind:'insert',ingredient:'egg',at:s.time};controller.phase={...controller.phase,stage:'loading',loaded:{egg:1}};s.time+=.2;draw(controller,.016);assert(find('Cooking ingredient animation').visible);
  controller.phase={...controller.phase,stage:'cooking',readyAt:s.time+7};s.time+=2;draw(controller,.016);assert(find('Stir the cooking pan').visible);assert(!find('Cooking ingredient animation').visible);
  controller.phase={...controller.phase,stage:'ready'};draw(controller,.016);assert(find('Meal ready').visible);assert(!find('Stir the cooking pan').visible);
  controller.orders[0].service='npc';controller.orders[0].serviceAt=s.time;s.time+=1.5;draw(controller,.016);assert(find('Waiter meal').visible);assert.equal(actors.get('hearthside-waiter').clip,'walk');
  controller.orders[0].service='eating';controller.orders[0].serviceAt=s.time;draw(controller,.016);assert.equal(actors.get('restaurant-customer-0').clip,'sit');
  s.time+=5.2;draw(controller,.016);assert.equal(actors.get('restaurant-customer-0').clip,'wake');
  s.time+=1.6;draw(controller,.016);assert.equal(actors.get('restaurant-customer-0').clip,'walk');
  controller.orders=[];draw(controller,.016);assert(!actors.get('restaurant-customer-0').group.visible);
  let after=0;scene.traverse(()=>after++);assert.equal(after,count);
  scene.traverse(o=>{assert(Number.isFinite(o.position.x));assert(Number.isFinite(o.position.y));assert(Number.isFinite(o.position.z));});
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});
