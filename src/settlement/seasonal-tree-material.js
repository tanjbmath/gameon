import * as THREE from 'three';
import { canopyDuration } from './seasonal-canopy.js';

// All instances share this shader and one per-frame clock. The keyed values
// are static; no per-tree animation, transparent sorting or instance-buffer
// upload is needed. Noise rests on the tree in world coordinates; in particular
// it does not crawl when the camera pans or flicker with time.
const stageCode=`
vec2 stages(vec3 key) {
  float fallStart=12.0+key.x*24.0, fallSpan=14.0+key.y*8.0;
  float springStart=4.0+key.x*24.0, springSpan=14.0+key.y*7.0;
  float leaves=1.0, colour=0.0;
  if(seasonClock.y==1.0){
    leaves=1.0-smoothstep(fallStart,fallStart+fallSpan,seasonClock.x);
    colour=smoothstep(fallStart-11.0,fallStart+1.0,seasonClock.x);
  }else if(seasonClock.y==2.0){
    leaves=0.0;
  }else if(seasonClock.y==3.0){
    leaves=smoothstep(springStart,springStart+springSpan,seasonClock.x);
  }
  return vec2(min(leaves,1.0-seasonClock.z),colour);
}`;
const input=`uniform vec4 seasonClock;
#ifdef USE_INSTANCING
  attribute vec3 seasonKey;
#else
  uniform vec3 seasonKey;
#endif
varying vec4 vSeason;`;
const dissolve=`
float canopyNoise(vec3 p) {
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
void maskCrown(float coverage, bool bare){
  if(coverage<=0.0)discard;
  if(coverage>=1.0)return;
  // Whole little patches disappear before their neighbours. Only the narrow
  // moving edge is stippled, rather than the entire crown becoming a haze.
  vec3 p=vSeason.xyz*3.9;
  float canopyPatch=.50+.22*sin(p.x+p.y*.53+vLeafData.y*6.28)*cos(p.z*.84-p.y*.47)
    +.23*sin(p.y*.91-p.x*.41+p.z*.52);
  float threshold=bare?1.0-canopyPatch:canopyPatch;
  float edge=coverage-threshold;
  if(edge<-.055)discard;
  if(edge<.055 && canopyNoise(floor(vSeason.xyz*25.0))*.11>edge+.055)discard;
}
`;

export function createSeasonalTreeMaterials(){
  const clock={value:new THREE.Vector4()};
  const frost={value:0};
  const shared=new WeakMap();
  function decorate(source,key,bare,depth=false){
    source.customProgramCacheKey=()=>`season-canopy-${bare?'bare':'live'}-${depth?'depth':'colour'}`;
    source.onBeforeCompile=shader=>{
      shader.uniforms.seasonClock=clock;
      shader.uniforms.barkCold=frost;
      shader.uniforms.seasonKey=key;
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
${input}
varying vec2 vLeafData;
${stageCode}`).replace('#include <begin_vertex>',`#include <begin_vertex>
vec4 p=vec4(position,1.0);
#ifdef USE_INSTANCING
  p=instanceMatrix*p;
#endif
vec2 seasonStage=stages(seasonKey);
vSeason=vec4((modelMatrix*p).xyz,seasonStage.x);
vLeafData=vec2(seasonStage.y,seasonKey.z);
`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
uniform float barkCold;
varying vec4 vSeason;
varying vec2 vLeafData;
${dissolve}`).replace('#include <map_fragment>',`#include <map_fragment>
maskCrown(${bare?'1.0-vSeason.w, true':'vSeason.w, false'});
${depth?'':bare?`diffuseColor.rgb*=mix(vec3(1.0),vec3(.62,.63,.64),barkCold);`:`
  // KayKit's warm wood uses more red than green, so only the foliage turns.
  float leaf=smoothstep(.005,.055,diffuseColor.g-diffuseColor.r);
  float lum=dot(diffuseColor.rgb,vec3(.25,.60,.15));
  vec3 colour=mix(vec3(.59,.19,.043),vec3(.67,.43,.065),vLeafData.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,colour*clamp(.69+lum*1.32,.69,1.18),vLeafData.x*leaf);
`}
`);
    };
    return source;
  }
  function pair(original, key, bare){
    return {
      paint:decorate(original.clone(),key,bare),
      depth:decorate(new THREE.MeshDepthMaterial({map:original.map}),key,bare,true),
      key,
    };
  }

  // InstancedMesh owns the geometry object that carries its static keys, but
  // reuses the positions, UVs and indices of the original model.
  function addGeometryKeys(mesh,points){
    const source=mesh.geometry, geometry=new THREE.BufferGeometry();
    geometry.setIndex(source.index);
    for(const [k,v] of Object.entries(source.attributes))geometry.setAttribute(k,v);
    for(const group of source.groups)geometry.addGroup(group.start,group.count,group.materialIndex);
    geometry.boundingSphere=source.boundingSphere;
    geometry.boundingBox=source.boundingBox;
    geometry.setAttribute('seasonKey',new THREE.InstancedBufferAttribute(new Float32Array(points.flat()),3));
    mesh.geometry=geometry;
  }
  function tree(mesh,bare,points){
    const original=mesh.material;
    let style;
    if(mesh.isInstancedMesh){
      addGeometryKeys(mesh,points);
      let variants=shared.get(original);
      if(!variants){variants={};shared.set(original,variants);}
      style=variants[bare?'bare':'live']??=pair(original,{value:new THREE.Vector3()},bare);
    }else{
      style=pair(original,{value:new THREE.Vector3(...points[0])},bare);
    }
    const apply=(active,usePaint=active)=>{
      mesh.material=usePaint?style.paint:original;
      mesh.customDepthMaterial=active?style.depth:undefined;
    };
    return {apply,dispose(){if(!mesh.isInstancedMesh){style.paint.dispose();style.depth.dispose();}}};
  }

  function flowers(mesh,points){
    addGeometryKeys(mesh,points);
    mesh.material=mesh.material.clone();
    mesh.material.customProgramCacheKey=()=> 'season-blossom';
    mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.seasonClock=clock;
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
uniform vec4 seasonClock;
attribute vec3 seasonKey;
`).replace('#include <begin_vertex>',`#include <begin_vertex>
float start=18.0+seasonKey.x*24.0+seasonKey.y*4.0;
transformed*=smoothstep(start,start+12.0,seasonClock.x)*seasonClock.w*(1.0-seasonClock.z);
`);
    };
  }
  function update(profile){
    clock.value.set(Math.min(profile.age,canopyDuration+6),profile.mode,profile.storm,profile.blossoms);
    frost.value=Math.max(profile.cold,profile.frost);
  }
  return {tree,flowers,update};
}
