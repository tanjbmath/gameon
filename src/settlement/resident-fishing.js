import {residentWork} from './resident-jobs.js';
import {bridgeLane,riverAt,riverHalfWidth,settlementBounds} from './definitions.js';

export const riverFishName='River perch';
export const riverSpecies=Object.freeze({
  perch:{name:riverFishName,season:null,rod:0},
  minnow:{name:'Copper minnow',season:null,rod:0},
  roach:{name:'Blossom roach',season:'spring',rod:0},
  trout:{name:'Sunspot trout',season:'summer',rod:1},
  bream:{name:'Amber bream',season:'autumn',rod:1},
  char:{name:'Frost char',season:'winter',rod:2},
});
export const riverRods=Object.freeze([
  {name:'Twig rod',price:0,wait:1,bite:7},
  {name:'Reed rod',price:85,wait:.86,bite:8},
  {name:'Copper reel',price:185,wait:.71,bite:9},
]);
export const riverRod=state=>{
  const n=state.realm.riverRod;
  return Number.isInteger(n)&&n>=0&&n<riverRods.length?n:0;
};
export function buyRiverRod(state){
  const level=riverRod(state)+1, offer=riverRods[level],wallet=residentWork(state);
  if(!offer||wallet.gold<offer.price)return null;
  wallet.gold-=offer.price;state.realm.riverRod=level;return offer;
}
const validCount=n=>Number.isSafeInteger(n)&&n>0?n:0;
export function riverFishBook(state){
  return Object.entries(riverSpecies).map(([id,fish])=>({id,...fish,
    count:id==='perch'?riverCatchCount(state):validCount(state.realm.riverFish?.[id])}));
}
export function landRiverCatch(state,line){
  if(line?.phase!=='reel'||line.counted)return null;
  line.counted=true;
  const id=Object.hasOwn(riverSpecies,line.fish)?line.fish:'perch';
  const count=id==='perch'?countRiverCatch(state):recordOtherFish(state,id);
  return {name:riverSpecies[id].name,count};
}
function recordOtherFish(state,id){
  const book=Object.fromEntries(riverFishBook(state).filter(f=>f.id!=='perch'&&f.count>0).map(f=>[f.id,f.count]));
  book[id]=Math.min(Number.MAX_SAFE_INTEGER,(book[id]??0)+1);state.realm.riverFish=book;
  return book[id];
}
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

export function castRiverLine(eye,water,random=Math.random,state=null){
  const level=state?riverRod(state):0, rod=riverRods[level];
  const seasonal=state&&Object.entries(riverSpecies).find(([,fish])=>fish.season===state.season&&fish.rod<=level)?.[0];
  const roll=state?random():0;
  const fish=seasonal&&roll>.65?seasonal:roll>.4?'minnow':'perch';
  return {bank:{x:eye.x,z:eye.z},water,yaw:Math.atan2(water.x-eye.x,water.z-eye.z),
    phase:'cast',age:0,wait:(2.6+random()*1.8)*rod.wait,bite:rod.bite,fish};
}

export function advanceRiverLine(line,dt,eye){
  if(!eye||Math.hypot(eye.x-line.bank.x,eye.z-line.bank.z)>1.12)return 'left';
  if(!Number.isFinite(dt)||dt<=0)return null;
  line.age+=dt;
  const duration={cast:castSeconds,wait:line.wait,bite:line.bite??biteSeconds,reel:reelSeconds}[line.phase];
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
