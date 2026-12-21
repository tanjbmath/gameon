import {tuning} from './definitions.js';

export const lanternPickup=Object.freeze({x:-10.4,z:1.36});
export const lanternPost=Object.freeze({x:-39,z:-1.35});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const lanternDay=time=>Math.floor(time/tuning.dayLength);
const dayPhase=time=>time/tuning.dayLength-lanternDay(time);

export function validLanternFavor(favor){
  return favor===undefined||!!favor&&typeof favor==='object'&&
    (favor.carrying===true||favor.carrying===false)&&
    Number.isSafeInteger(favor.completedDay)&&favor.completedDay>=-1;
}
export function lanternPhase(state){
  const favor=state.realm.lanternFavor;
  if(favor?.carrying)return 'carrying';
  if(favor?.completedDay===lanternDay(state.time))return 'done';
  const phase=dayPhase(state.time);
  return phase>=.42&&phase<.9?'available':'waiting';
}
export const lanternIsLit=state=>state.realm.lanternFavor?.completedDay===lanternDay(state.time);
export const lanternInReach=(eye,nav,point)=>!!(point&&eye&&nav)&&gap(eye,point)<2.45&&nav.lineClear(eye,point);

export function lanternKeeper(state,watch){
  if(state.realm.raid&&!state.realm.raid.resolved)return null;
  let keeper=null,distance=Infinity;
  for(const resident of watch){
    if(!state.realm.people[resident.id])continue;
    const d=gap(resident,lanternPost);
    if(d<distance){keeper=resident;distance=d;}
  }
  return keeper;
}

export function takeLantern(state,eye,nav){
  if(lanternPhase(state)!=='available'||!lanternInReach(eye,nav,lanternPickup))return false;
  state.realm.lanternFavor={completedDay:state.realm.lanternFavor?.completedDay??-1,carrying:true};
  return true;
}
export function deliverLantern(state,eye,nav,watch){
  const keeper=lanternKeeper(state,watch);
  if(lanternPhase(state)!=='carrying'||!lanternInReach(eye,nav,keeper))return null;
  state.realm.lanternFavor={completedDay:lanternDay(state.time),carrying:false};
  return keeper;
}

// A short visual beat using the existing guard rig. It does not reassign
// their job or touch raid state, and callers can skip it for reduced motion.
export function keeperLightingPose(from,patrol,age){
  if(!from||!Number.isFinite(age)||age<0||age>=3.5)return null;
  const at={x:lanternPost.x+.22,z:lanternPost.z+1};
  const toward=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  const blend=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
  if(age<1)return {...blend(from,at,age),face:toward(from,at),motion:'Walking_A'};
  if(age<2.2)return {...at,face:toward(at,lanternPost),motion:'Use_Item'};
  return {...blend(at,patrol,(age-2.2)/1.3),face:toward(at,patrol),motion:'Walking_A'};
}
