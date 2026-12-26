import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {newSettlement,occupied} from '../src/settlement/simulation.js';
import {activeTownIncident} from '../src/settlement/town-incidents.js';
import {planIncidentWorkers} from '../src/settlement/town-incident-workers.js';
import {createTownIncidentScene} from '../src/settlement/town-incident-scene.js';

test('loading an ongoing outbreak with only the second worker route never stops rendering',()=>{
  const state=newSettlement();state.time=5;
  state.incidents={nextAt:1000,active:{kind:'outbreak',startedAt:0,cost:{gold:0,resource:0}}};
  // Synthetic obstruction: the clinic's left worker has no usable route,
  // while the other side remains accessible. No player's data is involved.
  state.buildings.push({id:'synthetic-obstacle',kind:'clinic',sector:'healthcare',x:9,z:43,angle:0,level:1});
  const placements=()=>occupied(state);
  assert.deepEqual(planIncidentWorkers(activeTownIncident(state),placements(),state.ownedPlots).map(p=>p.index),[1]);
  const scene=new THREE.Scene(),workers=[];
  const method=()=>{};
  const clip=()=>({reset(){return this;},fadeIn(){return this;},play(){return this;},fadeOut:method,setDuration:method,getClip:()=>({duration:1})});
  const previousDocument=globalThis.document;
  globalThis.document={createElement(){return {width:0,height:0,getContext:()=>({beginPath:method,moveTo:method,lineTo:method,closePath:method,fill:method,stroke:method,roundRect:method,arc:method})};}};
  try{
    const render=createTownIncidentScene(scene,(_name,_size,parent,x,z,y,angle)=>{
      const object=new THREE.Group();object.position.set(x??0,y??0,z??0);object.rotation.y=angle??0;parent.add(object);return object;
    },index=>{
      const group=new THREE.Group(),hand=new THREE.Group();
      group.add(hand);scene.add(group);
      const actor={index,group,hand,person:{},tools:new Map(),clips:{walk:clip(),pour:clip(),drop:clip(),idle:clip()},mixer:{update:method},lockCarry:method};
      workers.push(actor);return actor;
    },method,{matches:false});
    render(state,placements,'layout',new Set(),.016,false);
    assert.deepEqual(workers.map(w=>w.index),[1]);
    assert.equal(workers[0].group.visible,true);
    state.time+=.016;
    render(state,placements,'layout',new Set(),.016,false); // previously dereferenced the unallocated first slot
    assert.equal(workers[0].group.visible,true);
    state.incidents.active=null;
    render(state,placements,'layout',new Set(),.016,false);
    assert.equal(workers[0].group.visible,false);
  }finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
});
