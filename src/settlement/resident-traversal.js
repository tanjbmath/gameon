import {bridgeLane} from './definitions.js';
import {elevation} from './landscape.js';

export const walkingHeight=(x,z)=>bridgeLane(x,z)?Math.max(.03,elevation(x,z)):elevation(x,z);
const eyeHeight=1.62;
const stepUp=.25;
const jumpSpeed=5.65;
const gravity=15;
const at=(a,b,r=0)=>Math.abs(a.x-b.x)<b.w/2+r&&Math.abs(a.z-b.z)<b.d/2+r;
const directions=[[6.2,12],[-5.5,13],[6.2,19],[-5.5,20],[19.5,17],[21,22]];
export function traversalRoute(nav){
  for(const [x,z] of directions){
    const checks=[];
    for(let i=-3;i<=3;i+=.6)for(let j=-3.5;j<=3;j+=.6)checks.push({x:x+i,z:z+j});
    const y=walkingHeight(x,z);
    if(!checks.every(p=>nav.clear(p)&&Math.abs(walkingHeight(p.x,p.z)-y)<.32))continue;
    const feet=walkingHeight(x-.73,z+3.32);
    const blocks=[
      {x:x-2.23,z,w:1.28,d:1.38,bottom:y-.16,top:y+.64,look:'stone'},
      {x:x-.73,z,w:1.33,d:1.83,bottom:y-.16,top:y+1.36,look:'shed'},
      {x:x+1.24,z,w:2.31,d:2.36,bottom:y-.16,top:y+2.08,look:'roof'},
      ...Array.from({length:7},(_,i)=>({x:x-.73,z:z+3.01-i*.335,w:1.13,d:.335,bottom:y-.32,top:feet+((y+1.34-feet)/7)*(i+1),look:'step'})),
    ];
    return {x,z,y,blocks,ladder:{x:x+1.24,z:z+1.27,top:y+2.08},towers:nav.watchLadders??[]};
  }
  return nav.watchLadders?.length?{x:null,z:null,blocks:[],ladder:null,towers:nav.watchLadders}:null;
}
export const footHeight=(eye)=>Number.isFinite(eye.footY)?eye.footY:walkingHeight(eye.x,eye.z);
const allBlocks=route=>[...(route?.blocks??[]),...(route?.towers??[]).flatMap(t=>t.blocks)];
export function nearestTraversalLadder(route,eye,range=7){
  if(!eye)return null;
  return [route?.ladder,...(route?.towers??[])].filter(Boolean).map(l=>[l,Math.hypot(eye.x-l.x,eye.z-l.z)]).filter(([,d])=>d<range).sort((a,b)=>a[1]-b[1])[0]?.[0]??null;
}
function support(route,p,height,nav){
  let y=Math.max(walkingHeight(p.x,p.z),nav.stepFloor?.(p,height)??-Infinity,nav.sceneryTop?.(p,.085,height)??-Infinity);
  for(const b of allBlocks(route))if(at(p,b,.185)&&b.top<=height)y=Math.max(y,b.top);
  return y;
}
function solid(route,p,height){
  return (allBlocks(route)).some(b=>at(p,b,.19)&&height<b.top-.015&&height+eyeHeight+.05>b.bottom);
}
function lineOkay(nav,a,b,route,height){
  return nav.clear(b)&&nav.lineClear(a,b)&&!solid(route,b,height)&&!nav.sceneryBlocks?.(a,b,height);
}
export function requestJump(eye){
  if(!eye||eye.grounded===false||eye.climbing)return false;
  eye.vy=jumpSpeed;eye.grounded=false;return true;
}
// Camera and physics share an absolute foot height. Existing map/river checks
// still run for every horizontal sweep, regardless of jump height.
export function walkVertical(eye,dx,dz,dt,nav,route,climbInput=0){
  let y=footHeight(eye),vy=eye.vy??0;
  const ladder=[route?.ladder,...(route?.towers??[])].filter(Boolean).find(l=>Math.abs(eye.x-l.x)<.44&&eye.z>l.z-.18&&eye.z<l.z+.78);
  const near=Boolean(ladder);
  if(near&&(eye.climbing||climbInput>0&&y<ladder.top-.02||y>=ladder.top-.02&&climbInput<0)&&y<=ladder.top+.02){
    eye.climbing=true;eye.vy=0;eye.grounded=false;
    const next=Math.max(walkingHeight(eye.x,eye.z),Math.min(ladder.top,y+climbInput*2.05*dt));
    const deck=ladder.deck??route.blocks[2];
    if(climbInput<0&&at(eye,deck)){eye.z+=.095;eye.footY=y;return;}
    if(next>=ladder.top-.001&&climbInput>0){
      const lip={x:eye.x,z:eye.z-.11};
      if(lineOkay(nav,eye,lip,route,ladder.top)){eye.z=lip.z;if(at(lip,deck)){eye.climbing=false;eye.grounded=true;}}
    }else if(next<=walkingHeight(eye.x,eye.z)+.01&&climbInput<0){eye.climbing=false;eye.grounded=true;}
    eye.footY=next;return;
  }
  eye.climbing=false;
  const grounded=eye.grounded!==false;
  if(!grounded)vy-=gravity*dt;
  let nextY=grounded?y:y+vy*dt;
  // A landing must cross the actual top from above. Standing on the
  // ground never selects an overhead deck as a new surface.
  if(nextY<y){
    const floor=support(route,eye,y+.018,nav);
    if(nextY<=floor){nextY=floor;vy=0;eye.grounded=true;}
  }
  y=nextY;
  function attempt(p){
    let h=y;
    if(eye.grounded!==false){
      const floor=support(route,p,y+stepUp,nav);
      if(floor>y+stepUp+.001)return false;
      if(floor>=y-.08)h=floor;
      h=Math.max(h,nav.stepFloor?.(p,y+.36)??-Infinity,nav.sceneryTop?.(p,.19,y+stepUp)??-Infinity);
      // At a stair's edge, step onto the next tread as the capsule overlaps it.
      for(const b of allBlocks(route))if(at(p,b,.19)&&b.top<=y+stepUp&&b.top>h)h=b.top;
    }
    if(!lineOkay(nav,eye,p,route,h))return false;
    eye.x=p.x;eye.z=p.z;y=h;return true;
  }
  if(dx||dz){
    if(!attempt({x:eye.x+dx,z:eye.z+dz})){
      if(dx)attempt({x:eye.x+dx,z:eye.z});
      if(dz)attempt({x:eye.x,z:eye.z+dz});
    }
  }
  if(eye.grounded!==false&&y-support(route,eye,y+.027,nav)>.085)eye.grounded=false;
  eye.footY=y;eye.vy=vy;
}
