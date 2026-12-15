import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {townShowFixture} from '../preview/town-shows/fixture.js';
import {createTownShowVisual} from '../src/settlement/town-show-art.js';
import {stageTownShow,showGroundClear,townShowViewSite} from '../src/settlement/town-shows.js';

test('old roof-hidden clearings use a readable presentation without changing the saved event',()=>{
  for(const [era,id,x,z] of [
    ['forest','puddle-hop',12.196031221985832,31.361167374640257],
    ['forest','friendship-arch',12.196031221985832,31.361167374640257],
    ['forest','the-giant-pinecone',-11.260253130112142,-13.046344415796094],
    ['medieval','the-apothecarys-mortar',12.196031221985832,31.361167374640257],
  ]){
    const state=townShowFixture(era), fresh=stageTownShow(state,id,0);
    const old={...fresh,x,z};
    assert.ok(showGroundClear(state,old),id);
    const site=townShowViewSite(state,old);
    assert.ok(site&&showGroundClear(state,site),id);
    assert.notDeepEqual([site.x,site.z],[x,z],id);
    assert.equal(site.startedAt,old.startedAt,id);
    assert.equal(site.id,old.id,id);
    assert.equal(old.x,x,id);
    assert.deepEqual(townShowViewSite(state,fresh),fresh);
  }
});

test('basket, acorn, gourd and barrel meshes stay above ground throughout their roll',()=>{
  const actor=()=>({visible(){},draw(){},dispose(){}});
  for(const [id,era,count] of [['berry-basket-race','forest',3],['acorn-roll','forest',2],['the-gourd-roller','forest',3],['rolling-barrel-run','industrial',3]]){
    const scene=new THREE.Scene(), e={id,era,x:22,z:11};
    const visual=createTownShowVisual(scene,e,()=>.62,actor), props=scene.children[0].children.filter(o=>o.name==='rolling-prop');
    assert.equal(props.length,count,id);
    for(let age=1;age<27;age+=.11){
      visual.draw(age,false,true);scene.updateMatrixWorld(true);
      for(const prop of props){
        const bounds=new THREE.Box3().setFromObject(prop,true);
        assert.ok(bounds.min.y>.62,id+' crossed the terrain at '+age);
      }
    }
    visual.dispose();
  }
});
