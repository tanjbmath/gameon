import * as THREE from 'three';
import {assetObject} from '../view/models.js';
import {lanternPickup,lanternPost,lanternPhase,lanternIsLit} from './lantern-favor.js';

export function createLanternFavorView(scene,ground,asset){
  function station(point,height){
    const group=assetObject(asset,height);
    group.position.set(point.x,ground(point.x,point.z),point.z);
    scene.add(group);
    const shade=group.getObjectByName('post_lantern_lantern');
    group.updateMatrixWorld(true);
    return {shade,at:new THREE.Box3().setFromObject(shade??group).getCenter(new THREE.Vector3())};
  }
  const pickup=station(lanternPickup,1.6),post=station(lanternPost,1.9);
  const size=32,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const d=Math.hypot((x+.5)*2/size-1,(y+.5)*2/size-1),i=(y*size+x)*4;
    data.set([255,214,130,Math.round(255*Math.max(0,1-d)**2)],i);
  }
  const map=new THREE.DataTexture(data,size,size);
  map.needsUpdate=true;map.magFilter=THREE.LinearFilter;
  const materials=[];
  post.shade?.traverse(mesh=>{
    if(!mesh.isMesh)return;
    mesh.material=mesh.material.clone();
    if(!mesh.material.emissive)return;
    mesh.material.emissive.setRGB(1,.54,.2);
    mesh.material.emissiveMap=mesh.material.map;
    mesh.material.emissiveIntensity=0;
    materials.push(mesh.material);
  });
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map,color:0xffbb62,transparent:true,
    opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  glow.position.copy(post.at);
  glow.position.z+=.22;
  scene.add(glow);
  let strength=0,last=null;
  function draw(state,reduced,lightingAge){
    const now=performance.now(),lit=lanternIsLit(state)&&(reduced||lightingAge==null||lightingAge>=1.25);
    const dt=last==null?0:Math.min(.08,Math.max(0,(now-last)/1000));
    if(last==null||reduced)strength=lit?1:0;
    else strength+=(Number(lit)-strength)*Math.min(1,dt*5);
    last=now;
    if(pickup.shade)pickup.shade.visible=lanternPhase(state)==='available';
    glow.visible=strength>.025;
    glow.material.opacity=strength*.92;
    glow.scale.setScalar(.5+strength*.75);
    for(const mat of materials)mat.emissiveIntensity=strength*2.4;
  }
  return {draw,pickupAnchor:{x:pickup.at.x,z:pickup.at.z,lift:pickup.at.y-ground(pickup.at.x,pickup.at.z)}};

}
