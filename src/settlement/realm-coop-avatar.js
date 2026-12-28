import {mountRiderPose} from './mount-rider-pose.js';
import {createResidentMountArt,residentMountRiderOffset} from './resident-mount-art.js';
import {makeAvatarVisual} from './avatar-visual.js';
import {residentLookDefaults} from './resident-profile.js';
import * as THREE from 'three';
import {assetObject} from '../view/models.js';

const models={vale:'hero',rune:'keeper',orla:'guardian'};
// A single presentation-only remote character, not part of the citizen
// roster, homes, collisions, workloads, raids or save state.
export function createCoopAvatar(scene,assets,ground,reduced,mountAssets={}){
  let root=null,model=null,target=null,mixer=null,resident=null,working='',tracks={},last=0,lastInMotion=0,animationUntil=0,mountArt=null,riderOffset=0,riderShift={x:0,z:0};
  function clear(){
    if(resident){resident.dispose();resident=null;}
    else if(root){mixer.stopAllAction();mixer.uncacheRoot(root);root.removeFromParent();}
    mountArt?.dispose();mountArt=null;riderOffset=0;riderShift={x:0,z:0};root=model=target=mixer=null;tracks={};working='';lastInMotion=0;animationUntil=0;
  }
  function set(pose){
    if(!pose){if(root)clear();return;}
    if(pose.seat)pose={...pose,x:pose.seat.x,z:pose.seat.z,yaw:pose.seat.yaw,footY:ground(pose.seat.x,pose.seat.z)+pose.seat.h,seated:true,moving:false};
    if(pose.hero==='resident'){
      const looks=pose.look??residentLookDefaults,name='resident:'+JSON.stringify(looks);
      if(name!==model){
        clear();model=name;
        const p={id:'guest-resident',x:pose.x,z:pose.z,facing:pose.yaw,moving:false};
        resident=makeAvatarVisual(scene,assets,p,looks);root=resident.group;
        root.position.set(p.x,ground(p.x,p.z),p.z);last=performance.now();
      }
      target={...pose};
      if(target.moving)lastInMotion=performance.now();
      return;
    }
    const name=models[pose.hero];
    if(!name)return;
    if(name!==model){
      clear();
      model=name;
      const asset=assets[name];
      root=assetObject(asset,1.91*Math.max(...asset.size)/asset.size.y);
      root.traverse(n=>{
        if(/^(Knife|1H_Wand|2H_Staff|Spellbook|1H_Sword|2H_Sword|.*Shield)(?:_.*)?$/i.test(n.name))n.visible=false;
      });
      scene.add(root);
      root.position.set(pose.x,ground(pose.x,pose.z),pose.z);
      root.rotation.y=pose.yaw;
      mixer=new THREE.AnimationMixer(root);
      for(const [key,clipName] of [['walk','Walking_A'],['idle','Idle'],['sit','Sit_Floor_Idle']]){
        const clip=[...asset.animations,...assets.workAnimations.animations].find(c=>c.name===clipName);
        if(clip)tracks[key]=mixer.clipAction(clip);
      }
      last=performance.now();
    }
    // The coordinates describe a pose, not an instruction to the simulation.
    target={...pose};
    if(target.moving)lastInMotion=performance.now();
  }
  function draw(){
    if(!target||!root)return null;
    const now=performance.now(),dt=Math.min(.08,Math.max(0,(now-last)/1000));
    last=now;
    root.position.x-=riderShift.x;root.position.z-=riderShift.z;riderShift={x:0,z:0};
    const distance=Math.hypot(target.x-root.position.x,target.z-root.position.z);
    const a=reduced.matches||distance>2.5?1:1-Math.exp(-dt*18);
    root.position.x+=(target.x-root.position.x)*a;
    root.position.z+=(target.z-root.position.z)*a;
    const foot=Number.isFinite(target.footY)?target.footY:ground(root.position.x,root.position.z);
    const groundY=root.position.y-riderOffset,smoothY=groundY+(foot-groundY)*a;root.position.y=smoothY;
    const turn=target.yaw-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*a;
    const motion=target.mount?'idle':target.seated?'sit':!reduced.matches&&(distance>.045||target.moving&&now-lastInMotion<250)?'walk':'idle';
    if(target.mount){
      mountArt??=createResidentMountArt(scene,{ground,...mountAssets});
      mountArt.sync(target.mount,{x:root.position.x,z:root.position.z,footY:smoothY,yaw:root.rotation.y},dt,target.moving,reduced.matches);
      riderOffset=residentMountRiderOffset(target.mount);
    }else{mountArt?.sync(null,null);riderOffset=0;}
    if(resident){
      Object.assign(resident.person,{x:root.position.x,z:root.position.z,facing:target.yaw,moving:motion==='walk',seated:target.seated===true&&!target.mount});
      resident.draw(dt,true);root.position.y=smoothY;
      if(target.mount){const o=mountRiderPose(root,target.mount,smoothY,now/1000,target.moving&&!reduced.matches);riderShift={x:o.x,z:o.z};riderOffset=o.y;}else riderOffset=0;
      return {x:root.position.x,z:root.position.z,footY:root.position.y};
    }
    if(motion!==working){
      const previous=tracks[working],next=tracks[motion];
      if(previous&&next&&!reduced.matches){
        previous.fadeOut(.10);
        next.reset().setEffectiveWeight(1).fadeIn(.10).play();
        animationUntil=now+145;
      }else{
        previous?.stop();
        next?.reset().setEffectiveWeight(1).play();
      }
      working=motion;
    }
    mixer.update(dt);root.position.y=smoothY;
    if(target.mount){const o=mountRiderPose(root,target.mount,smoothY,now/1000,target.moving&&!reduced.matches);riderShift={x:o.x,z:o.z};riderOffset=o.y;}else riderOffset=0;
    return {x:root.position.x,z:root.position.z,footY:root.position.y};
  }
  return {set,draw,get settling(){
    if(!root||!target)return false;
    const turn=target.yaw-root.rotation.y;
    return Math.hypot(target.x-(root.position.x-riderShift.x),target.z-(root.position.z-riderShift.z))>.006
      ||Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))>.006
      ||Number.isFinite(target.footY)&&Math.abs(target.footY-(root.position.y-riderOffset))>.006
      ||performance.now()-lastInMotion<275||performance.now()<animationUntil;
  }};
}
