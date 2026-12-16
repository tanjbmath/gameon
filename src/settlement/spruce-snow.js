import * as THREE from 'three';
import { ease } from './seasonal-canopy.js';

// Per-tree offsets fit inside the existing 52-second winter/spring ramp.
const base=Object.freeze({winter:[0,12,26,11],spring:[0,14,29,9]});
const extra=Object.freeze({winter:[23,10,14,5],spring:[0,6,13,5]});
const timing=(name,peak)=>(peak?extra:base)[name];
export function spruceSnowCoverage(mode,age,[offset,span],peak=false){
  if(mode!==2&&mode!==3)return 0;
  const [a,b,c,d]=timing(mode===2?'winter':'spring',peak);
  const start=a+b*offset;
  const spread=ease(age,start,start+c+d*span);
  return mode===2?spread:1-spread;
}
export function spruceSnowVisible(mode,age,peak=false){
  const [winterMin]=timing('winter',peak);
  const springMaximum=timing('spring',peak).reduce((sum,n)=>sum+n,0);
  return mode===2?age>winterMin:mode===3&&age<springMaximum;
}
const timeExpr=(values)=>values.map(n=>n+'.0');


export const spruceSnowClock=()=>({value:new THREE.Vector2()});

export function makeSpruceSnow(tree, asset, keys, clock, peak=false){
  let source;
  asset.traverse(node=>{if(node.isMesh)source=node;});
  const geometry=source.geometry.clone();
  geometry.applyMatrix4(source.matrixWorld);
  geometry.setAttribute('spruceKey',new THREE.InstancedBufferAttribute(new Float32Array(keys.flat()),3));
  const material=source.material.clone();
  material.customProgramCacheKey=()=> 'alderbrook-spruce-snow-'+peak;
  const [w0,w1,w2,w3]=timeExpr(timing('winter',peak));
  const [s0,s1,s2,s3]=timeExpr(timing('spring',peak));
  material.onBeforeCompile=shader=>{
    shader.uniforms.spruceClock=clock;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      uniform vec2 spruceClock;
      attribute vec3 spruceKey;
      varying vec3 vCap;
      varying vec2 vSpread;`).replace('#include <begin_vertex>',`#include <begin_vertex>
      float fallStart = ${w0}+${w1}*spruceKey.x;
      float meltStart = ${s0}+${s1}*spruceKey.x;
      float acc = spruceClock.x==2.0 ? smoothstep(fallStart, fallStart+${w2}+${w3}*spruceKey.y, spruceClock.y)
                : spruceClock.x==3.0 ? 1.0-smoothstep(meltStart, meltStart+${s2}+${s3}*spruceKey.y, spruceClock.y) : 0.0;
      vCap=position;
      vSpread=vec2(acc,spruceKey.z);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vCap;
      varying vec2 vSpread;`).replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
      float band=0.48+0.25*sin(vCap.y*9.0+vCap.x*5.0+vSpread.y*6.28)
                      +0.23*cos(vCap.z*7.5+vCap.y*3.8);
      if(vSpread.x<=0.0 || (vSpread.x<1.0 && vSpread.x<band))discard;`);
  };
  const cap=new THREE.InstancedMesh(geometry,material,tree.count);
  cap.instanceMatrix=tree.instanceMatrix;
  cap.receiveShadow=true;
  cap.visible=false;
  cap.userData.peak=peak;
  return cap;
}
