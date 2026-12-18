import {modernDiscoveries} from './modern-discoveries.js';
import {spaceLandmarks} from './space-landmarks.js';
import {goldStore} from './definitions.js';
import {placementProblem} from './layout.js';

// Historical value is authored for individual places, not inferred from
// cost, epoch or construction tier. Unrated places remain protected.
// Keep the civic castle's signature plot protected unless a separate
// commissioned castle project is explicitly given a heritage ranking.
export const heritageValue=Object.freeze({
  pocketPlanetarium:20,livingOrrery:30,
  solarCommons:20,skybridgePlayhouse:20,
  butterflyDome:30,cloudcatcher:20,
  roverTrials:20,flywheelWorks:20,
  moonsoilLab:30,pollinatorCarousel:20,
  orbitPost:20,skyhookCargo:20,
  sunrayBaths:20,gentleSteps:20,
  auroraShell:30,cometSculpture:20,
  solarWorkshop:10,waterLab:20,storySculpture:30,skyKitchen:20,
  verticalFarm:20,parcelLoop:10,therapyPavilion:20,kineticGarden:20,
});
export const isHeritage=kind=>Object.hasOwn(spaceLandmarks,kind)||Object.hasOwn(modernDiscoveries,kind)||Object.hasOwn(goldStore,kind);

export function preserveOrReplace(s,item,blocked,allowed,protect=()=>false){
  const incoming=Object.hasOwn(heritageValue,item.kind)?heritageValue[item.kind]:0;
  if(!incoming)return null;
  const candidates=s.buildings.filter(old=>old.sector===item.sector&&old.id.startsWith('building-')
    &&Object.hasOwn(heritageValue,old.kind)&&heritageValue[old.kind]<incoming&&!blocked.has(old.id)&&!protect(old.id))
    .sort((a,b)=>heritageValue[a.kind]-heritageValue[b.kind]||a.id.localeCompare(b.id));
  for(const old of candidates){
    const pose={...item,x:old.x,z:old.z,angle:old.angle,level:1,...(old.reserve?{reserve:old.reserve}:{})};
    if(allowed&&!allowed(pose))continue;
    const placed=s.buildings.filter(p=>p!==old).concat(s.jobs.filter(j=>!j.upgrade).map(j=>j.pose));
    if(!placementProblem(pose,placed,s.ownedPlots,s.reserveTiers))return {pose,upgrade:false,demolish:old,heritage:true};
  }
  return null;
}
