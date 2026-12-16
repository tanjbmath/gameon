import { seasonLength, seasonOf, seasonProgress } from './seasons.js';
import { incidentTiming } from './town-incidents.js';

export const canopyDuration=60;
export const tintDuration=44;
const snowDuration=52;
const blossomTail=40;
const modes={summer:0,autumn:1,winter:2,spring:3};

export const isDeciduous=name=>name==='treeSmall'||name==='treeLarge';
export function ease(value,start,end){
  const t=Math.max(0,Math.min(1,(value-start)/(end-start)));
  return t*t*(3-2*t);
}

function random(seed){
  let n=Math.imul(seed^(seed>>>16),0x45d9f3b);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/0x100000000;
}

// Identical before/after a reload, never changed by camera movement, building
// rotation, iteration order, LOD, or a pause. A live tree and its bare twin
// use the same schedule even though they contain different geometry.
export function treeSeasonKey(x,z){
  const key=Math.imul(Math.round(x*128),0x9e3779b1)^Math.imul(Math.round(z*128),0x85ebca77);
  return [random(key^0xa631),random(key^0x7217),random(key^0xac2a)];
}

export function seasonVisual(state,incident=null,settledPreview=false){
  const season=seasonOf(state), age=settledPreview?canopyDuration+6:seasonProgress(state);
  let from=season,to=season,blend=1,cold=0,snow=0,blossoms=0;
  if(season==='autumn'){from='summer';blend=ease(age,0,tintDuration);}
  if(season==='winter'){from='autumn';blend=ease(age,0,tintDuration);cold=blend;snow=ease(age,0,snowDuration);}
  if(season==='spring'){
    from='winter';blend=ease(age,0,tintDuration);cold=1-blend;snow=1-ease(age,0,snowDuration);
    blossoms=1-ease(age,seasonLength()-blossomTail,seasonLength());
    if(age>=seasonLength()-tintDuration){from='spring';to='summer';blend=ease(age,seasonLength()-tintDuration,seasonLength());}
  }
  // Authentic weather dresses the existing season. It does not turn an
  // evergreen into a broadleaf or reset the saved seasonal clock.
  const duration=incident?.spec?.duration??0;
  const frost=incident?.spec?.cold
    ? ease(incident.elapsed,0,12)*(1-ease(incident.elapsed,duration*incidentTiming.recoveryStart,duration)) : 0;
  const storm=incident?.spec?.bare ? frost : 0;
  return {season,mode:modes[season],age,from,to,blend,cold,snow,blossoms,frost,storm};
}

// The same curves describe the shader and the expected canopy stages in
// tests. World key X staggers different trees; Y varies how quickly they turn.
export function treeTiming(key){
  const [x,y]=key;
  return {autumnStart:12+x*24,autumnSpan:14+y*8,springStart:4+x*24,springSpan:14+y*7};
}
export function canopyAt(profile,key,name='treeSmall'){
  if(!isDeciduous(name))return {leaves:1,bloom:0,colour:0};
  const {age,mode,storm,blossoms}=profile;
  const {autumnStart,autumnSpan,springStart,springSpan}=treeTiming(key);
  const annual=mode===1?1-ease(age,autumnStart,autumnStart+autumnSpan)
    :mode===2?0:mode===3?ease(age,springStart,springStart+springSpan):1;
  return {
    leaves:Math.min(annual,1-storm),
    colour:mode===1?ease(age,autumnStart-11,autumnStart+1):0,
    bloom:ease(age,springStart+14,springStart+32)*blossoms*(1-storm),
  };
}
