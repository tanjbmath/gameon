import {personalLotClear} from './resident-home.js';
import {goldStore} from './definitions.js';
import {isHeritage} from './heritage.js';
import {placementProblem} from './layout.js';
import {castlePlacement} from './medieval-castle.js';
import {battleEra} from './raid-catalog.js';
import {storageBlockReason,storeBuildSites} from './simulation.js';

// Deliberately narrow: these are old ornamental plots, not a ranking of
// functional buildings. Do not clear a workshop, service, home, or wonder.
const replaceable=new Set(['gardenGate','lanternPost']);
export const storePlacement=(s,kind)=>s.buildings.find(p=>p.kind===kind);
export const storeJob=(s,kind)=>s.jobs.find(j=>j.commission&&j.pose.kind===kind);

export function planLandmark(s,kind,people=[],skipBusy=true){
  if(!Object.hasOwn(goldStore,kind))return null;
  const era=battleEra(s),clearCastle=castlePlacement(s,era);
  const busy=new Set(skipBusy?s.jobs.map(j=>j.pose.sector):[]);
  const allowed=pose=>personalLotClear(s,pose)&&!busy.has(pose.sector)&&Math.hypot(pose.x+39,pose.z)>8&&(!clearCastle||clearCastle(pose));
  const pose=storeBuildSites(s,kind,{limit:1,allowed,planningEra:era})[0];
  if(pose)return {pose};
  return retireDecorationFor(s,kind,people,allowed);
}

export function retireDecorationFor(s,kind,people,allowed){
  if(!Object.hasOwn(goldStore,kind))return null;
  const inUse=new Set(people.flatMap(p=>[p.placeId,p.workplace,p.homeId]));
  for(const p of Object.values(s.realm.people))inUse.add(p.careerSite);
  inUse.add(s.realm.gathering?.site);
  inUse.add(s.realm.opening?.site);
  const occupiedJobs=s.jobs.filter(j=>!j.upgrade).map(j=>j.pose);
  const candidates=s.buildings.filter(p=>replaceable.has(p.kind)&&!p.era&&p.id.startsWith('building-')&&
    !isHeritage(p.kind)&&!inUse.has(p.id)&&!storageBlockReason(s,p.id))
    .sort((a,b)=>a.level-b.level||a.id.localeCompare(b.id));
  for(const old of candidates){
    const replacement={id:'store-'+kind,kind,sector:old.sector,x:old.x,z:old.z,angle:old.angle,level:1,
      ...(old.reserve?{reserve:old.reserve}:{})};
    if(allowed(replacement)&&!placementProblem(replacement,s.buildings.filter(p=>p!==old).concat(occupiedJobs),s.ownedPlots,s.reserveTiers))
      return {pose:replacement,demolish:old};
  }
  return null;
}

export function orderLandmark(s,kind,people){
  if(!Object.hasOwn(goldStore,kind)||s.realm.landmarkOrder||s.unplacedLandmarks.includes(kind)||
    s.gold<goldStore[kind].price||storePlacement(s,kind)||storeJob(s,kind))return 'unavailable';
  if(!planLandmark(s,kind,people,false))return 'no-site';
  const price=goldStore[kind].price;
  s.gold-=price;
  s.realm.landmarkOrder={kind,price};
  return 'ordered';
}

export function cancelLandmark(s){
  const order=s.realm.landmarkOrder;
  if(!order)return null;
  s.gold+=order.price;
  delete s.realm.landmarkOrder;
  return order.kind;
}

export function validLandmarkOrder(s){
  const order=s.realm.landmarkOrder;
  return order===undefined||(order&&Object.hasOwn(goldStore,order.kind)&&Number.isSafeInteger(order.price)&&
    order.price>0&&order.price<=goldStore[order.kind].price&&!s.unplacedLandmarks.includes(order.kind)&&
    !storePlacement(s,order.kind)&&!storeJob(s,order.kind));
}
