import {facingRaisedDoor,raisedDoor} from './raised-doors.js';
import {elevation} from './landscape.js';
import {entrance} from './layout.js';

export const cottageRoom={
  width:5.4,depth:6.2,height:3.05,
  spawn:{x:0,z:2.35,yaw:Math.PI-.11,pitch:-.13},
  exit:{x:0,z:2.58},
  door:{x:0,z:3.08},
  mira:{x:.8,z:-1.92},
  furniture:{
    bed:{x:-1.92,z:-.76,w:1.14,d:2.00},
    table:{x:1.53,z:-.12,w:1.18,d:1.65},
    bench:{x:2.27,z:-.12,w:.34,d:1.22},
    hearth:{x:-.55,z:-2.87,w:1.64,d:.62},
    cupboard:{x:-2.13,z:2.08,w:.66,d:1.05},
    desk:{x:1.99,z:2.03,w:.78,d:1.08},
  },
};

const pad=.28;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function facingDoor(eye,target){
  const dx=target.x-eye.x,dz=target.z-eye.z;
  return (Math.sin(eye.yaw)*dx+Math.cos(eye.yaw)*dz) > Math.hypot(dx,dz)*.92
    &&Math.abs(eye.pitch??0)<.62;
}
export const nearCottageExit=eye=>gap(eye,cottageRoom.exit)<1.25&&facingDoor(eye,cottageRoom.door);
export const nearCottageResident=eye=>gap(eye,cottageRoom.mira)<1.95
  &&cottageNavigation.lineClear(eye,{x:.80,z:-1.40});

export function availableCottage(state){
  const site=state.buildings.find(p=>p.id==='home-west'&&p.kind==='cottageRed'&&p.sector==='residential'
    &&(!p.era||p.era==='forest'));
  if(!site||state.jobs.some(j=>j.demolish===site.id||j.demolish?.id===site.id))return null;
  return site;
}

export function cottageDoor(state,eye,nav){
  if(!eye||!nav)return null;
  const site=availableCottage(state);
  if(!site)return null;
  const raised=raisedDoor(site);
  if(raised){
    const fallback=entrance(site,.95,raised.inverse(raised.focus).x);
    const landing=raised.world(raised.inverse(raised.focus).x,raised.frame+.59);
    const door=nav.clear(landing)?landing:fallback;
    return gap(eye,door)<2.05&&nav.clear(door)&&nav.lineClear(eye,door)&&facingRaisedDoor(eye,raised.focus)
      ?{site,door,focus:raised.focus,lift:raised.lift+raised.y-elevation(raised.focus.x,raised.focus.z)}:null;
  }
  const door=entrance(site,.95);
  return gap(eye,door)<1.75&&nav.clear(door)&&nav.lineClear(eye,door)
    &&facingDoor(eye,entrance(site,0))?{site,door,focus:entrance(site,0)}:null;
}

function intrudes(p,b,padding=pad){
  return Math.abs(p.x-b.x)<b.w*.5+padding&&Math.abs(p.z-b.z)<b.d*.5+padding;
}

const blocks=[...Object.values(cottageRoom.furniture),{...cottageRoom.mira,w:.24,d:.32}];
const clear=p=>Math.abs(p.x)<=cottageRoom.width*.5-pad&&Math.abs(p.z)<=cottageRoom.depth*.5-pad
  &&!blocks.some(b=>intrudes(p,b));
function lineClear(a,b){
  const n=Math.max(1,Math.ceil(gap(a,b)/.11));
  for(let i=0;i<=n;i++){
    const t=i/n;
    if(!clear({x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z)}))return false;
  }
  return true;
}
export const cottageNavigation={clear,lineClear};
