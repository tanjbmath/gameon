import {districtEras} from './progression.js';

const careers={
  Farmer:'Grove',Gardener:'Grove',Ranger:'Grove',Lumberjack:'Grove',
  Builder:'Forge',Miner:'Forge',Artisan:'Forge',Carpenter:'Forge',
  Researcher:'Hall',Teacher:'Hall',Entertainer:'Stage',Storyteller:'Stage',
  Healer:'Clinic',Herbalist:'Clinic',Housekeeper:'Market',Merchant:'Market',
};

// Stable IDs already survive save/reload and expeditions. Derive the same
// appearance for older saves without drawing from the simulation's RNG.
export function appearance(id,profession) {
  let seed=2166136261;
  for(const c of id)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
  return {hat:careers[profession],pin:profession,hair:'Locks'+seed%6,side:seed&8?1:-1};
}

export function districtWardrobes(s) {
  const eras={};
  for(const p of s.buildings) {
    if(districtEras.indexOf(p.era)>districtEras.indexOf(eras[p.sector]))eras[p.sector]=p.era;
  }
  return eras;
}
