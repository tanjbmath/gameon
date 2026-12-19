import test from 'node:test';
import assert from 'node:assert/strict';
import * as Three from 'three';
import {dirtRoadColor} from '../src/settlement/landscape.js';
import {createTownDaylight,townArtStrength} from '../src/settlement/town-daylight.js';

test('painterly daylight blends out at night and under frost',()=>{
  assert.equal(townArtStrength(1,0,0),1);
  assert.equal(townArtStrength(.5,0,0),.5);
  assert.equal(townArtStrength(0,0,0),0);
  assert.equal(townArtStrength(1,0,1),0);
  assert.equal(townArtStrength(1,.6,.2),.4);
});

test('town art changes light, fog, and dirt only, with no new scene objects',()=>{
  const scene=new Three.Scene();
  scene.fog=new Three.Fog('#aaccbb',53,155);
  const hemi=new Three.HemisphereLight('#fff4cf','#668157',2.16);
  const sun=new Three.DirectionalLight('#ffe0a0',2.15);
  for(const color of [dirtRoadColor,'#a18b74'])scene.add(new Three.Mesh(new Three.PlaneGeometry(),new Three.MeshStandardMaterial({color})));
  scene.add(hemi,sun);
  const color=scene.children[0].material.color,stone=scene.children[1].material.color;
  const restore=createTownDaylight(scene,hemi,sun);
  restore(1,0,0);
  assert.equal(scene.children.length,4);
  assert.equal(scene.fog.near,64);
  assert.notEqual(color.getHexString(),dirtRoadColor.slice(1));
  assert.equal(stone.getHexString(),'a18b74');
  restore(0,0,0);
  assert.equal(scene.fog.near,53);
  assert.equal(scene.fog.far,155);
  assert.equal(color.getHexString(),dirtRoadColor.slice(1));
  assert.equal(hemi.groundColor.getHexString(),'668157');
});
