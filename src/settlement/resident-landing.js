import {riverAt,riverHalfWidth,workSites} from './definitions.js';

export const landingName='Riverside Landing';
export const landingKeepsake='riverside-keepsake';
export const landingOpenAfter=160;
const sites=[11,15,19,22,8,27];
const bank=(z,offset)=>({x:riverAt(z)+riverHalfWidth(z)+offset,z});
const corners=(z)=>[bank(z,1.47),bank(z,2.55),bank(z-1.9,1.8),bank(z+1.9,1.8)];
export const landingPaths=Object.freeze({
  timber:{name:'Bring timber',pickup:'Pick up timber',drop:'Set down timber',source:'Timberworks chopping tree',
    point:{x:workSites.chop.x+1.65,z:workSites.chop.z-.6},carry:'wood',cue:'chop'},
  market:{name:'Bring a market crate',pickup:'Pick up the crate',drop:'Set down the crate',source:'Coppercross delivery crates',
    point:{x:workSites.tradeCrates.x,z:workSites.tradeCrates.z+1.25},carry:'crate',cue:'stock'},
  flowers:{name:'Plant flowers',drop:'Plant flowers',cue:'water'},
});
export function restoreLanding(state){
  const d=state.realm.landing;
  if(d==null)return;
  const valid=d&&sites.includes(d.z)&&Number.isFinite(d.start)&&d.start>=0&&d.start<=state.realm.clock.active&&
    typeof d.pinned==='boolean'&&typeof d.carrying==='boolean'&&typeof d.helped==='boolean'&&typeof d.rewarded==='boolean'&&
    (d.path===null||Object.hasOwn(landingPaths,d.path))&&(!d.carrying||(!d.helped&&d.path&&!!landingPaths[d.path].point))&&
    (!d.helped||d.path!==null)&&(!d.rewarded||d.helped);
  if(!valid)delete state.realm.landing;
}
export function startLanding(state,nav){
  if(!state.realm.residentCreated||state.realm.landing||!nav)return false;
  const z=sites.find(n=>corners(n).every(nav.clear)&&nav.route(nav.project({x:-19,z:.72}),bank(n,1.47)));
  if(z===undefined)return false;
  state.realm.landing={z,start:state.realm.clock.active,pinned:false,path:null,carrying:false,helped:false,rewarded:false};
  return true;
}
export function landingPhase(state){
  const d=state.realm.landing;
  if(!d)return 0;
  const age=state.realm.clock.active-d.start;
  return age>=landingOpenAfter?3:age>=65?2:1;
}
export function landingPoint(state){
  const d=state.realm.landing;
  return d?bank(d.z,1.47):null;
}
export function chooseLandingPath(state,id){
  const d=state.realm.landing;
  if(!d||d.helped||d.carrying||!Object.hasOwn(landingPaths,id))return false;
  d.path=id;d.pinned=true;return true;
}
export function landingGoal(state,nav){
  const d=state.realm.landing,site=landingPoint(state);
  if(!d||!nav)return null;
  if(d.helped)return d.rewarded?null:landingPhase(state)===3?
    {type:'reward',label:'Collect keepsake',hint:'Visit Riverside Landing',point:site}:null;
  if(!d.path)return {type:'visit',label:'Visit Riverside Landing',hint:'Visit Riverside Landing',point:site};
  const path=landingPaths[d.path];
  if(path.point&&!d.carrying){
    const p=nav.clear(path.point)?path.point:nav.project(path.point);
    return {type:'pickup',label:path.pickup,hint:path.source,point:p};
  }
  return {type:'help',label:path.drop,hint:'Riverside Landing',point:site};
}
export function applyLandingAction(state,goal,eye,nav){
  const now=landingGoal(state,nav),d=state.realm.landing;
  if(!now||!goal||now.type!==goal.type||now.type==='visit'||!eye||
      Math.hypot(eye.x-now.point.x,eye.z-now.point.z)>1.55||!nav.lineClear(eye,now.point))return null;
  if(now.type==='pickup'){d.carrying=true;return {type:now.type,path:d.path};}
  if(now.type==='help'){d.carrying=false;d.helped=true;return {type:now.type,path:d.path};}
  d.rewarded=true;d.pinned=false;return {type:now.type,path:d.path};
}
export function landingPropPositions(z){
  return {bench:bank(z,2.92),northLamp:bank(z-1.95,2.42),southLamp:bank(z+1.95,2.42),
    flowers:bank(z+.92,3.0),timber:bank(z-1.31,3.0),market:bank(z+1.84,3.0)};
}
const box=(p,x,z)=>({...p,axes:[[1,0],[0,1]],half:[x,z]});
export function landingReserve(state){
  const p=landingPoint(state);
  return p?box({x:p.x+.62,z:p.z},1.36,2.45):null;
}
export function landingBlocks(state){
  const d=state.realm.landing,phase=landingPhase(state);
  if(!d)return [];
  const p=landingPropPositions(d.z);
  return [...(phase>=3?[box(p.bench,.32,.89),box(p.northLamp,.16,.16),box(p.southLamp,.16,.16)]:[]),
    ...(d.helped&&d.path==='timber'?[box(p.timber,.35,.45)]:[]),
    ...(d.helped&&d.path==='market'?[box(p.market,.32,.32)]:[])];
}
