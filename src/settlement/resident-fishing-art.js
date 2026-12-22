import * as THREE from 'three';
import {fishingMotion,waterHeight} from './fishing.js';
import {castSeconds,reelSeconds} from './resident-fishing.js';

const fishLooks={perch:[1,'#ffffff'],minnow:[.70,'#e6ad79'],roach:[.88,'#ffc7c5'],
  trout:[1.14,'#f9cd7a'],bream:[1.03,'#d99d58'],char:[1.24,'#a7ddff']};
export const residentFishingAssets=['fishingRod','fishingFloat','riverFish'];

export function makeResidentFishingArt(scene,asset,ground,splash){
  const stage=new THREE.Group();
  stage.visible=false;
  scene.add(stage);
  const rod=asset('fishingRod',.57,stage);
  const staticLine=rod.getObjectByName('fishing_rod_line');
  if(staticLine)staticLine.visible=false;
  const reel=rod.getObjectByName('fishing_rod_reelhandle');
  const tip=staticLine??rod;
  const float=asset('fishingFloat',.25,stage);
  const fish=asset('riverFish',.76,stage),baseFishScale=fish.scale.clone();
  const fishMaterials=[];
  fish.traverse(object=>{
    if(!object.isMesh)return;
    const clone=material=>{
      const own=material.clone();
      if(own.color)fishMaterials.push([own.color,own.color.clone()]);
      return own;
    };
    object.material=Array.isArray(object.material)?object.material.map(clone):clone(object.material);
  });
  let fishLook='';
  const tint=new THREE.Color();

  const ribbon=new THREE.BufferAttribute(new Float32Array(9),3);
  const line=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',ribbon),
    new THREE.LineBasicMaterial({color:'#fff0cb',transparent:true,opacity:.87}));
  line.frustumCulled=false;
  stage.add(line);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.51,.55,24).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:'#b4f4ff',transparent:true,depthWrite:false}));
  stage.add(ring);
  const from=new THREE.Vector3(),to=new THREE.Vector3(),destination=new THREE.Vector3();
  let previous=null,lastPhase='';
  function draw(session,eye,reduced){
    stage.visible=Boolean(session&&eye);
    if(!stage.visible){previous=null;lastPhase='';return;}
    const {water,yaw,age,phase}=session;
    const face=Math.sin(eye.yaw-yaw)*.32;
    const handX=eye.x+Math.sin(yaw)*.54-Math.cos(yaw)*(.40+face);
    const handZ=eye.z+Math.cos(yaw)*.54+Math.sin(yaw)*(.40+face);
    const y=ground(eye.x,eye.z);
    const motion=phase==='bite'?{reach:1,pitch:1.09,height:reduced?-.06:-.10+Math.sin(age*9)*.105,reel:0}:
      fishingMotion({cast:'fishCast',wait:'fishWait',reel:'fishReel'}[phase],age,
        {cast:castSeconds,wait:session.wait,reel:reelSeconds}[phase]);
    rod.position.set(handX,y+1.055,handZ);
    rod.rotation.set(reduced&&phase==='wait'?1.2:motion.pitch,yaw,0,'YXZ');
    if(reel)reel.rotation.x=reduced?0:motion.reel;
    tip.getWorldPosition(from);
    if(phase==='cast'){
      to.copy(from).lerp(destination.set(water.x,waterHeight+.1,water.z),motion.reach);
      if(!reduced)to.y+=motion.height;
    }else if(phase==='reel'){
      const t=Math.min(1,age/reelSeconds);
      to.set(water.x,waterHeight+.08,water.z).lerp(destination.set(handX,y+1.07,handZ),t*.91);
      if(!reduced)to.y+=Math.sin(t*Math.PI)*.64;
    }else to.set(water.x,waterHeight+.10+(reduced&&phase==='wait'?0:motion.height),water.z);
    ribbon.setXYZ(0,from.x,from.y,from.z);
    ribbon.setXYZ(1,(from.x+to.x)/2,(from.y+to.y)/2-.10,(from.z+to.z)/2);
    ribbon.setXYZ(2,to.x,to.y,to.z);
    ribbon.needsUpdate=true;
    float.position.copy(to);float.visible=phase!=='reel';
    fish.visible=phase==='reel';
    if(fish.visible){
      if(fishLook!==session.fish){
        fishLook=session.fish;
        const [size,hue]=fishLooks[fishLook]??fishLooks.perch;
        fish.scale.copy(baseFishScale).multiplyScalar(size);
        tint.set(hue);
        for(const [color,original] of fishMaterials)color.copy(original).multiply(tint);
      }
      fish.position.copy(to);fish.position.y-=.12;
      fish.rotation.set(.18,yaw+Math.PI/2,reduced?0:.42*Math.sin(age*22));
    }
    ring.visible=phase==='bite'||phase==='wait'&&age<.65;
    if(ring.visible){
      const ripple=reduced?.34:phase==='bite'?(age%1):age/.65;
      ring.position.set(water.x,waterHeight+.035,water.z);
      ring.scale.setScalar(.36+ripple*.77);
      ring.material.opacity=reduced?.65:.86-ripple*.62;
    }
    if(!reduced&&(session!==previous||lastPhase!==phase)&&(phase==='bite'||phase==='reel'||phase==='wait'))splash(water,phase);
    previous=session;lastPhase=phase;
  }
  return {draw};
}
