import {bridgeLane,riverAt,riverHalfWidth,settlementBounds} from './definitions.js';

export const riverFishName='River perch';
export const castSeconds=.62, biteSeconds=7, reelSeconds=.86;
const bankGap=({x,z})=>Math.abs(x-riverAt(z))-riverHalfWidth(z);
const nearBridge=({x,z})=>bridgeLane(x,z)||Math.abs(z-.72)<1.65;
const inRiverReach=({x,z})=>x>=settlementBounds.left&&x<=settlementBounds.right&&z>=settlementBounds.top&&z<42;

export function riverCastTarget(eye,nav){
  if(!eye||!nav||!Number.isFinite(eye.yaw)||!inRiverReach(eye)||nearBridge(eye))return null;
  if(bankGap(eye)<0||bankGap(eye)>2.15||!nav.clear(eye))return null;
  const dx=Math.sin(eye.yaw),dz=Math.cos(eye.yaw);
  let onLand=true;
  for(let d=.25;d<=5;d+=.25){
    const p={x:eye.x+dx*d,z:eye.z+dz*d};
    if(!inRiverReach(p)||nearBridge(p))return null;
    const gap=bankGap(p);
    if(onLand&&gap>=0){
      if(!nav.lineClear(eye,p))return null;
    }else onLand=false;
    if(gap<=-1.22&&d>=2.5)return p;
  }
  return null;
}

export function castRiverLine(eye,water,random=Math.random){
  return {bank:{x:eye.x,z:eye.z},water,yaw:Math.atan2(water.x-eye.x,water.z-eye.z),
    phase:'cast',age:0,wait:2.6+random()*1.8};
}

export function advanceRiverLine(line,dt,eye){
  if(!eye||Math.hypot(eye.x-line.bank.x,eye.z-line.bank.z)>1.12)return 'left';
  if(!Number.isFinite(dt)||dt<=0)return null;
  line.age+=dt;
  const duration={cast:castSeconds,wait:line.wait,bite:biteSeconds,reel:reelSeconds}[line.phase];
  if(line.age<duration)return null;
  if(line.phase==='bite')return 'missed';
  if(line.phase==='reel')return 'landed';
  line.phase=line.phase==='cast'?'wait':'bite';
  line.age=0;
  return line.phase;
}

export function reelRiverFish(line){
  if(line?.phase!=='bite')return false;
  line.phase='reel';line.age=0;
  return true;
}

export function riverCatchCount(state){
  const count=state.realm.riverPerch;
  return Number.isSafeInteger(count)&&count>0?count:0;
}
export function countRiverCatch(state){
  return state.realm.riverPerch=Math.min(Number.MAX_SAFE_INTEGER,riverCatchCount(state)+1);
}
