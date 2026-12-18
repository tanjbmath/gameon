// Civic construction is separate from district levels, budgets and offline pay.
import {footprint,footprintsOverlap,entrance,fieldSpots,makeNavigation} from './layout.js';
import {buildings} from './definitions.js';
import {chapters} from './realm-idle.js';

export const castleMilestone=(chapters.medieval+chapters.industrial)/2;
export const masonrySeconds=18;
const spanX=5.25,spanZ=4.1,opening=2.08;
const inside=(lo,hi)=>(lo+hi)/2;
const layout=[];
function piece(id,type,x,z,angle,width,depth,side=1){
  layout.push(Object.freeze({id,type,x,z,angle,width,depth,side}));
}
// Gate arches span, but never block, the four main streets. Each corner and
// the two runs leading to it make one visible phase of the build.
for(const [name,x,z] of [['southwest',-1,1],['southeast',1,1],['northeast',1,-1],['northwest',-1,-1]]){
  piece(name+'-wall-a','wall',x*inside(opening,spanX),z*spanZ,0,spanX-opening,.72,-z);
  piece(name+'-wall-b','wall',x*spanX,z*inside(opening,spanZ),Math.PI/2,spanZ-opening,.72,-x);
  piece(name+'-tower','tower',x*spanX-(name==='northeast'?.26:0),z*spanZ+(name==='northeast'?.28:0),0,1.65,1.65,-z);
}
for(const [name,x,z,angle,side] of [['south',.12,spanZ,0,-1],['west',-spanX,.43,Math.PI/2,1],
  ['east',spanX,-.45,Math.PI/2,-1],['north',-.12,-spanZ,0,1]]){
  piece(name+'-gate','gate',x,z,angle,4.18,1.05,side);
}
export const castlePieces=Object.freeze(layout);
const ids=new Set(layout.map(p=>p.id));
const projectId='civic-keep-';
const eraRanks=['forest','medieval','industrial','modern','space'];

export function castleBox(p,padding=0){
  const c=Math.cos(p.angle),s=Math.sin(p.angle);
  return {x:p.x,z:p.z,axes:[[c,-s],[s,c]],half:[p.width/2+padding,p.depth/2+padding]};
}
function workPoint(p){
  // Work beside the wall without standing on its footprint.
  const offset=(p.depth/2+1)*p.side;
  return {x:p.x+Math.sin(p.angle)*offset,z:p.z+Math.cos(p.angle)*offset};
}
export function castleApproach(nav,p,from){
  const dx=Math.sin(p.angle),dz=Math.cos(p.angle),seen=new Set();
  for(const normal of [1,-1,1.6,-1.6]){
    for(const tangent of [0,-.75,.75,-1.4,1.4]){
      const n=(p.depth/2+1)*p.side*normal;
      const pt=nav.project({x:p.x+dx*n+dz*tangent,z:p.z+dz*n-dx*tangent});
      const key=pt.x+','+pt.z;
      if(seen.has(key)||Math.hypot(pt.x-p.x,pt.z-p.z)>3.4)continue;
      seen.add(key);
      if(nav.lineClear(from,pt)||nav.route(from,pt))return pt;
    }
  }
  return null;
}
function hitsPoint(box,p){
  return box.axes.every(([x,z],i)=>Math.abs((p.x-box.x)*x+(p.z-box.z)*z)<box.half[i]);
}
export function interferes(p,pose){
  const wall=castleBox(p,.08);
  if(footprintsOverlap(wall,footprint(pose,.24)))return true;
  return buildings[pose.kind].style==='field'
    ?fieldSpots(pose).some(({edge})=>hitsPoint(castleBox(p,.55),edge))
    :hitsPoint(castleBox(p,.55),entrance(pose));
}
export function validCastle(c){
  if(c===undefined)return true; // legacy save
  return !!c&&Number.isInteger(c.cursor)&&c.cursor>=0&&c.cursor<=layout.length
    &&Number.isFinite(c.work)&&c.work>=0&&c.work<=masonrySeconds
    &&typeof c.supplied==='boolean'&&Array.isArray(c.openings)&&new Set(c.openings).size===c.openings.length
    &&c.openings.every(id=>ids.has(id));
}
export function standingCastle(s){
  const c=s.realm?.castle;
  if(!c)return [];
  return layout.slice(0,c.cursor).filter(p=>!c.openings.includes(p.id));
}
export function validCastleClearance(list){
  return Array.isArray(list)&&list.length>0&&new Set(list).size===list.length&&list.every(id=>ids.has(id));
}
export function castleObstacles(s){
  return standingCastle(s).filter(p=>p.type!=='gate').map(p=>castleBox(p));
}
export function castleJob(s){
  const c=s.realm?.castle;
  const p=c&&layout[c.cursor];
  if(!p||c.openings.includes(p.id))return null;
  return {id:projectId+p.id,wall:p,workPoint:workPoint(p),castle:c,
    pose:{kind:'gardenGate',sector:p.x<0?'industry':'residential',era:'medieval',...p},
    duration:masonrySeconds,elapsed:c.work,supplied:c.supplied};
}
export function castlePlacement(s,era){
  const c=s.realm.castle;
  const oldTown=era==='forest'||era==='medieval';
  if(!c&&!oldTown)return undefined;
  const wall=oldTown
    ?layout.filter(p=>!c?.openings.includes(p.id))
    :[...standingCastle(s),castleJob(s)?.wall].filter(Boolean);
  return wall.length?pose=>!wall.some(p=>interferes(p,pose)):undefined;
}
export function clearCastleFor(s,job,townEra){
  const c=s.realm.castle;
  if(!c||job.upgrade||eraRanks.indexOf(townEra)<2)return [];
  const built=standingCastle(s);
  const obstructing=[...built,castleJob(s)?.wall].filter(p=>p&&interferes(p,job.pose));
  for(const p of obstructing)c.openings.push(p.id);
  return obstructing.filter(p=>built.includes(p)).map(p=>p.id);
}
export function stepCastle(s,village,era,active,record,cancel=false){
  const r=s.realm;
  if(!r.castle&&era==='medieval'&&r.clock.active>=castleMilestone){
    r.castle={cursor:0,work:0,supplied:false,openings:[]};
    record(s,'Castle walls','The masons are starting at the town square.',[0,0]);
  }
  const c=r.castle;
  if(!c||c.cursor>=layout.length)return false;
  const p=layout[c.cursor];
  const occupied=[...s.buildings,...s.jobs.filter(j=>!j.upgrade).map(j=>j.pose)];
  if(cancel||c.openings.includes(p.id)||occupied.some(b=>interferes(p,b))){
    if(!c.openings.includes(p.id))c.openings.push(p.id);
  }else{
    const worker=village.people.find(w=>!w.away&&w.projectId===projectId+p.id&&w.phase==='build');
    if(!worker||!c.supplied)return false;
    c.work=Math.min(masonrySeconds,c.work+active);
    if(c.work<masonrySeconds)return false;
    // Do not strand the principal builder or close a door as a wall rises.
    const boxes=castleObstacles(s);
    if(p.type!=='gate'){
      const before=makeNavigation(occupied,s.ownedPlots,undefined,boxes);
      const after=makeNavigation(occupied,s.ownedPlots,undefined,[...boxes,castleBox(p)]);
      const targets=occupied.flatMap(b=>buildings[b.kind].style==='field'
        ?fieldSpots(b).map(f=>f.edge):[entrance(b)]);
      if(targets.some(point=>!after.route({x:0,z:0},point)&&before.route({x:0,z:0},point)))c.openings.push(p.id);
    }
  }
  c.cursor++;
  c.work=0;
  c.supplied=false;
  if(c.cursor===layout.length)record(s,'Castle works complete',c.openings.length
    ?'The masons kept the streets and existing buildings clear.'
    :'The last gate is finished. The old town has its castle.',[0,0]);
  return !c.openings.includes(p.id)&&p.type!=='gate';
}
