import * as T from 'three';
import {residentMountSeatHeight} from './resident-mount-art.js';
// Local coordinates of the real seat, controls and stirrups/pedals.
export const riderContact={
 trailPony:{back:-.20,hand:[.19,1.37,.32],foot:[.35,.74,-.13],knees:[.40,1.13,.02]},
 medievalHorse:{back:-.23,hand:[.22,1.55,.39],foot:[.40,.85,-.16],knees:[.46,1.29,.02]},
 bicycle:{back:-.27,hand:[.30,1.04,.36],foot:[.17,.39,-.10],knees:[.20,.69,.04]},
 scooter:{back:-.39,hand:[.35,1.07,.38],foot:[.20,.34,.12],knees:[.22,.69,.15]},
 hoverboard:{back:-.03,hand:[.38,.86,.34],foot:[.17,.22,.16],knees:[.18,.44,.16]}
};
// Aim a joint along its actual rest bone axis, preserving skin and wardrobe.
function aim(bone,next,target){
 if(!bone||!next)return;
 bone.updateWorldMatrix(true,false);next.updateWorldMatrix(true,false);
 const a=bone.getWorldPosition(new T.Vector3()),b=next.getWorldPosition(new T.Vector3());
 const d=target.clone().sub(a);if(d.lengthSq()<1e-7||b.distanceToSquared(a)<1e-7)return;
 const q=new T.Quaternion().setFromUnitVectors(b.sub(a).normalize(),d.normalize());
 const world=bone.getWorldQuaternion(new T.Quaternion()).premultiply(q);
 const parent=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();bone.quaternion.copy(parent.multiply(world));
 bone.updateWorldMatrix(true,true);
}
// The normal idle/rest animation runs first. Mounts then get deliberate
// straddling/bent knees and hands steering instead of Sit_Floor_Idle.
export function mountRiderPose(root,id,ground,phase=0,moving=false){
 const bone=name=>root.getObjectByName(name)??root.getObjectByName(name.replaceAll('.',''));
 const c=riderContact[id],hips=bone('hips');
 if(!c||!hips)return {x:0,y:0,z:0};
 const base=root.position.clone(),yaw=root.rotation.y,board=id==='hoverboard';
 root.updateMatrixWorld(true);
 const h=hips.getWorldPosition(new T.Vector3()).y-base.y;
 const seat=residentMountSeatHeight(id),bob=moving&&!board&&id.includes('Horse')?.025*Math.sin(phase*10):0;
 const y=board?seat+.02:seat+.045-h;
 const offset={x:Math.sin(yaw)*c.back,y:y+bob,z:Math.cos(yaw)*c.back};
 root.position.set(base.x+offset.x,ground+offset.y,base.z+offset.z);root.updateMatrixWorld(true);
 const toWorld=(x,y,z)=>new T.Vector3(base.x+Math.cos(yaw)*x+Math.sin(yaw)*z,ground+y,base.z-Math.sin(yaw)*x+Math.cos(yaw)*z);
 for(const [side,s] of [['l',1],['r',-1]]){
  const upper=bone('upperleg.'+side),lower=bone('lowerleg.'+side),foot=bone('foot.'+side);
  if(!board){
   const k=c.knees, f=c.foot, pedal=id==='bicycle'&&moving?Math.sin(phase*8+(s<0?Math.PI:0))*.13:0;
   aim(upper,lower,toWorld(s*k[0],k[1]+pedal*.35,k[2]));
   aim(lower,foot,toWorld(s*f[0],f[1]+pedal,f[2]));
  }
  const arm=bone('upperarm.'+side),elbow=bone('lowerarm.'+side),hand=bone('hand.'+side),h=c.hand;
  const shoulder=arm?.getWorldPosition(new T.Vector3());
  if(shoulder){
   const target=toWorld(s*h[0],h[1],h[2]);
   const bend=shoulder.clone().lerp(target,.5);bend.y-=.12;
   aim(arm,elbow,bend);aim(elbow,hand,target);
  }
 }
 return offset;
}
