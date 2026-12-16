import {showDuration} from './town-shows.js';

export const puppetShowId='woodland-puppet-play';
const acts={curtain:4.35,bow:19.4,cheer:20.15,exit:23.7};
const smooth=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
const between=(age,from,to)=>smooth((age-from)/(to-from));
const seats=[
  {x:-1.16,z:1.03,dx:-.29,dz:.21,inAt:.37,settled:2.05,outAt:24.1,leaves:26.3},
  {x:1.15,z:.84,dx:.47,dz:.17,inAt:1.04,settled:2.78,outAt:23.7,leaves:25.85},
  {x:1.42,z:.23,dx:.36,dz:.18,inAt:1.94,settled:3.61,outAt:24.9,leaves:27.23},
];

// Just a presentation of an existing show. These are local stage extras, not
// simulation citizens; every pose is derived from event age, not frame history.
export function puppetAudiencePose(index,age,still){
  const s=seats[index];
  if(still)return {x:s.x,z:s.z,facing:Math.atan2(-s.x,-s.z),action:'idle',time:.45,visible:true};
  const arrive=between(age,s.inAt,s.settled),depart=between(age,s.outAt,s.leaves);
  const x=s.x+s.dx*(1-arrive+depart), z=s.z+s.dz*(1-arrive+depart);
  const cheerAt=acts.cheer+index*.23;
  const action=arrive<1||depart>0?'walk':age>=cheerAt&&age<cheerAt+1.6?'cheer':'idle';
  const toward=Math.atan2(-x,-z);
  const turn=(heading,weight)=>toward+Math.atan2(Math.sin(heading-toward),Math.cos(heading-toward))*weight;
  const facing=depart>0?turn(Math.atan2(s.dx,s.dz),between(age,s.outAt,s.outAt+.35)):
    turn(Math.atan2(-s.dx,-s.dz),1-between(age,s.settled-.46,s.settled));
  const time=action==='cheer'?age-cheerAt:action==='walk'?(age-(depart>0?s.outAt:s.inAt))*1.15:age+index*.63;
  return {x,z,facing,action,time,visible:age>=s.inAt&&age<s.leaves&&age<showDuration};
}

export function puppetPose(index,age,still){
  if(still)return {visible:true,lift:.5,turn:index?-.20:.20,lean:0};
  const start=acts.curtain+index*.45;
  const up=between(age,start,start+.7)*(1-between(age,acts.exit-.55,acts.exit));
  const dialog=age-acts.curtain, talk=(dialog%4.4+(index?2.2:0))%4.4<2.2;
  const bow=between(age,acts.bow+index*.15,acts.bow+.65+index*.15)*
    (1-between(age,acts.bow+.9+index*.15,acts.bow+1.48+index*.15));
  const playing=age<acts.bow&&talk;
  return {
    visible:up>0,
    lift:.49*up+(playing?.075*Math.sin(dialog*8.2):.02*Math.sin(dialog*3.8))*up-.23*bow,
    turn:(index?-.23:.23)+(playing?.24*Math.sin(dialog*4.4):0),
    lean:(playing?.16*Math.sin(dialog*7.5):0)+bow*.81,
  };
}
