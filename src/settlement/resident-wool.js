import {animalRewards,animalRoutes,animalPose} from './roaming-animals.js';
import {occupied} from './simulation.js';
const flock=animalRewards.find(a=>a.id==='pasture-sheep');
export const sheepMilestone='Sheep arrive once Sunmeadow finishes two farm buildings.';
export const woolCooldown=150;
const caches=new WeakMap();
export function woolUnlocked(s){return s.discoveries?.includes(flock.id)===true;}
function routesFor(s){
  const built=occupied(s),signature=JSON.stringify([built.map(p=>[p.id,p.x,p.z,p.angle,p.kind]),s.ownedPlots]);
  const cached=caches.get(s);
  if(cached?.signature===signature)return cached.routes;
  const routes=animalRoutes(flock,built,s.ownedPlots);
  caches.set(s,{signature,routes});return routes;
}
export function unlockResidentSheep(s){
  if(!s.realm?.residentCreated||woolUnlocked(s)||s.buildings.filter(x=>x.sector==='agriculture').length<2||!routesFor(s).length)return false;
  s.discoveries.push(flock.id);return true;
}
function records(s){return s.realm?.sheepWool??{};}
export function woolCount(s){const v=s.realm?.craftMaterials?.wool;return Number.isSafeInteger(v)&&v>=0?v:0;}
export function woolTargets(s){
  if(!woolUnlocked(s))return [];
  const out=[];
  for(const [i,route] of routesFor(s).entries()){
    const row=records(s)[i];
    if(!row?.pickup&&(!Number.isFinite(row?.ready)||row.ready<=s.time)){
      const pose=animalPose(flock,route,s.time,i);
      out.push({x:pose.x,z:pose.z,i,kind:'shear'});
    }
  }
  return out.concat(woolPickups(s));
}
export function woolPickups(s){
  const out=[];
  for(const i of [0,1]){
    const p=records(s)[i]?.pickup;
    if(Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Math.abs(p.x)<90&&Math.abs(p.z)<90)out.push({...p,i,kind:'wool'});
  }
  return out;
}
export function sheepInReach(p,eye,nav){
  return Math.hypot(p.x-eye.x,p.z-eye.z)<2.1&&nav.lineClear(eye,p);
}
export function useWoolTarget(s,target,eye,nav){
  if(!s.realm?.residentCreated)return null;
  const p=woolTargets(s).find(p=>p.i===target.i&&p.kind===target.kind);
  if(!p||!sheepInReach(p,eye,nav))return null;
  const rows={...records(s)};
  if(p.kind==='shear'){
    if(rows[p.i]?.pickup)return null;
    const pickup={x:p.x+(eye.x-p.x)*.45,z:p.z+(eye.z-p.z)*.45};
    rows[p.i]={ready:s.time+woolCooldown,pickup};
  }else{
    const count=woolCount(s);if(count>=Number.MAX_SAFE_INTEGER)return null;
    rows[p.i]={ready:rows[p.i].ready};
    s.realm.craftMaterials={...s.realm.craftMaterials,wool:count+1};
  }
  s.realm.sheepWool=rows;return p.kind;
}
export function sheepRecentlyShorn(s,i){return records(s)[i]?.ready>s.time;}
