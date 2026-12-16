import {entrance,fieldSpots} from './layout.js';
import {incidentTiming} from './town-incidents.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const ramp=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function repairProgress(incident){
  if(!incident?.recovering)return 0;
  return clamp((incident.elapsed/incident.spec.duration-incidentTiming.recoveryStart)/(1-incidentTiming.recoveryStart));
}

// Field plots are stored in two banks of three; the two workers start from
// the same end and water matching patches on either side of the bed.
export function droughtCropHealth(incident,site,row,reduced=false){
  if(!incident || incident.active.kind!=='drought' || incident.site.id!==site)return 1;
  if(reduced)return incident.recovering ? 1 : .24;
  const start=[.16,.46,.76][row%3];
  return incident.recovering ? .24+.76*ramp(start,start+.15,repairProgress(incident))
    : 1-.76*ramp(0,4,incident.elapsed);
}

export const waterSlots=[
  {arrive:.13,pour:.13,end:.26},
  {arrive:.43,pour:.43,end:.56},
  {arrive:.73,pour:.73,end:.86},
];

export function recoveryWaterTargets(site,index){
  return fieldSpots(site).slice(index*3,index*3+3).map(({plant,edge})=>({target:plant,stop:edge}));
}
export const workshopOpenAt=.56;
export function workshopRecoverySpot(site,index){
  return entrance(site,.82,index?1.35:-1.35);
}
