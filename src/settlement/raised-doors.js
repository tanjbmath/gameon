import {eraModel} from './building-eras.js';
import {buildings} from './definitions.js';
import {elevation} from './landscape.js';

// Local geometry surveyed by downward rays on the actual authored GLB.
// Values are metres at the reference model size and scale with each skin.
const cottage={size:5.1,left:.02,right:1.10,doorX:.60,doorZ:.85,handle:1.65,
  stairs:[[1.91,2.19,.209],[1.64,1.91,.418],[1.36,1.64,.627],[.84,1.36,.836]]};
const lodge={size:6.5,left:-1.24,right:.05,doorX:-.58,doorZ:1.53,handle:1.78,
  stairs:[[2.78,3.11,.244],[2.45,2.78,.489],[2.13,2.45,.733],[1.53,2.13,.977]]};
const models={cottageRed:cottage,schoolhouse:cottage,clinic:cottage,guestHouse:cottage,birchInfirmary:cottage,lodge,hearthHall:lodge,recoveryLodge:lodge};
export function raisedDoor(site){
  const spec=buildings[site?.kind],template=spec&&Object.hasOwn(models,spec.model)?models[spec.model]:null;
  if(!template||eraModel(site)||site.id?.startsWith('store-')||!Number.isFinite(site.x)||!Number.isFinite(site.z))return null;
  const scale=spec.size/template.size,s=Math.sin(site.angle??0),c=Math.cos(site.angle??0);
  const x=site.x,z=site.z,y=elevation(x,z);
  const world=(side,front)=>({x:x+c*side+s*front,z:z-s*side+c*front});
  return {site,world,y,left:template.left*scale,right:template.right*scale,
    frame:template.doorZ*scale,focus:world(template.doorX*scale,template.doorZ*scale),
    access:world(template.doorX*scale,(template.doorZ+.44)*scale),
    lift:template.handle*scale,stairs:template.stairs.map(([a,b,h])=>[a*scale,b*scale,h*scale]),
    inverse:p=>({x:(p.x-x)*c-(p.z-z)*s,z:(p.x-x)*s+(p.z-z)*c}),axes:[[c,-s],[s,c]]};
}
// Carve only the front stair channel: sides and the closed facade stay solid.
export function raisedDoorWalls(door){
  const spec=buildings[door.site.kind],hx=spec.width/2,hz=spec.depth/2;
  const make=(x1,x2,z1,z2)=>({...door.world((x1+x2)/2,(z1+z2)/2),axes:door.axes,half:[(x2-x1)/2,(z2-z1)/2]});
  return [make(-hx,hx,-hz,door.frame+.14),
    make(-hx,door.left,door.frame,hz),make(door.right,hx,door.frame,hz)];
}
export function stepFloorOnDoors(doors,p,cap=Infinity){
  let result=-Infinity;
  for(const door of doors){
    if(Math.abs(p.x-door.site.x)>4||Math.abs(p.z-door.site.z)>4)continue;
    const q=door.inverse(p);
    if(q.x<door.left-.045||q.x>door.right+.045)continue;
    for(const [a,b,h] of door.stairs){
      const y=door.y+h;
      if(q.z>=a-.075&&q.z<=b+.075&&y<=cap)result=Math.max(result,y);
    }
  }
  return result;
}

export function facingRaisedDoor(eye,point){
  const x=point.x-eye.x,z=point.z-eye.z;
  return Math.abs(eye.pitch??0)<.974&&(Math.sin(eye.yaw)*x+Math.cos(eye.yaw)*z)>Math.hypot(x,z)*.92;
}
