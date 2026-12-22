// Seat coordinates match rendered furniture, never worktables or barrels.
import {authoredTownInteriors} from './town-interiors.js';
import {homeDecor,homeDecorPosition} from './resident-home.js';
import {medievalRoomStyle,medievalPurposeGroup} from './medieval-room-catalog.js';
import {landingPhase,landingPropPositions} from './resident-landing.js';
const seat=(name,p,yaw,h,w=p.w,d=p.d)=>({name,x:p.x,z:p.z,yaw,h,w,d});
export function roomSeats(room,key,lesson=false){
  if(room?.layoutScale&&authoredTownInteriors[key]){
    const {x,z}=room.layoutScale;
    return roomSeats({...room,layoutScale:null,fixtures:authoredTownInteriors[key].fixtures},key,lesson)
      .map(s=>({...s,x:s.x*x,z:s.z*z,w:s.w*x,d:s.d*z}));
  }
  const f=room?.fixtures??room?.furniture??{},out=[];
  const add=(name,p,yaw,h,w,d)=>{if(p)out.push(seat(name,p,yaw,h,w,d));};
  if(key==='rowan')add('Bench',f.bench,-Math.PI/2,.476);
  else if(['industrial','modern','space'].includes(room?.era)){
    add('Sofa',f.sofa,0,.625);add('Seat',f.seat,0,.625);
    if(!lesson&&room.dress==='school')for(const k of ['deskA','deskB','deskC','deskD']){const p=f[k];if(p)add('School bench',{...p,z:p.z+.36},Math.PI,.44,p.w-.19,.30);}
  }else {
    add('Sofa',f.sofa,Math.PI/2,.635);
    add('Seat',f.seat,Math.PI,.565);
    if(key==='medManor')add('Settle',f.settle,Math.PI/2,.645);
    if(key==='medLodge')add('Settle',f.settle,0,.505);
    if(key==='medClinic')add('Waiting bench',f.bench,0,.455);
    if(medievalPurposeGroup[medievalRoomStyle[key]?.purpose]==='care')add('Waiting bench',f.bench,0,.485);
    if(key==='medGreatHall')for(const b of [f.feastA,f.feastB])if(b)for(const side of [-1,1]){
      add('Feast bench',{x:b.x+side*(b.w/2-.04),z:b.z},-side*Math.PI/2,.5375,.30,b.d*.87);
    }
    if(!lesson&&(key==='school'||room?.dress==='school'))for(const k of ['deskA','deskB','deskC','deskD']){
      const p=f[k];if(p)add('School bench',{...p,z:p.z+.36},Math.PI,.445,p.w,.42);
    }
    if(key==='medCathedral'||key==='historicMoonbellHall')for(const k of ['pewA','pewB']){
      const p=f[k];if(!p)continue;
      const side=p.x<0?1:-1;
      for(let i=0;i<4;i++)add('Cathedral pew',{x:p.x+side*.73,z:p.z+(i-1.5)*1.33},Math.PI,.5275,.74,.54);
    }
  }
  return out;
}
export function homeSeats(state,side){
  const items=homeDecor(state,side);
  return items.filter(item=>item.asset==='gardenBench'&&!item.point?.surface&&!items.some(other=>other.point?.surface?.endsWith(':'+item.id)))
    .flatMap(item=>{
      const p=homeDecorPosition(state,item);
      if(side==='interior'&&(p.y??0)>.12)return [];
      return [seat(item.name,p,0,item.size*.25,item.size,item.size*.375)];
    });
}
export function publicSeats(state){
  return landingPhase(state)>=3?[seat('Riverside bench',landingPropPositions(state.realm.landing.z),-Math.PI/2,.49,.56,1.7)]:[];
}
// Require an actual reachable position near this seat. Keep the original
// standing pose for exit rather than moving the player through furniture.
export function reachableSeats(seats,eye,nav){
  if(!eye||!nav||eye.seated)return [];
  return seats.filter(p=>{
    const dx=eye.x-p.x,dz=eye.z-p.z,dist=Math.hypot(dx,dz);
    if(dist<.24||dist>2.35||!nav.clear(eye))return false;
    const vx=dx/dist,vz=dz/dist;
    const edge=Math.min(Math.abs(vx)>.001?p.w*.5/Math.abs(vx):Infinity,Math.abs(vz)>.001?p.d*.5/Math.abs(vz):Infinity);
    // Stop outside the seat's own collision volume; no reaching through walls.
    return [.39,.58,.76].some(offset=>{
      const approach={x:p.x+vx*(edge+offset),z:p.z+vz*(edge+offset)};
      return nav.clear(approach)&&nav.lineClear(eye,approach)&&Math.hypot(eye.x-approach.x,eye.z-approach.z)<1.05;
    });
  });
}
