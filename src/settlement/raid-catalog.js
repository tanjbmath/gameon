import {districtEras} from './progression.js';

export const raidStyles={
  forest:{title:'Forest',equipment:'oakBough',suit:0x754030,foes:['mossback','redcap'],effect:'slash',color:0xc6ff72,reach:1.9},
  medieval:{title:'Medieval',equipment:'sword',suit:0x878899,foes:['warden','sentry'],effect:'slash',color:0xffdc78,reach:2.1},
  industrial:{title:'Industrial',equipment:'brassSpark',suit:0x613729,foes:['boiler','cogcrab'],effect:'ember',color:0xff9e38,reach:5.3},
  modern:{title:'Modern',equipment:'sunPulse',suit:0x273b50,foes:['voltwasp','drone'],effect:'burst',color:0xffed70,reach:6.3},
  space:{title:'Space',equipment:'prismRay',suit:0xd3dced,foes:['novaray','jelly'],effect:'beam',color:0x58ffff,reach:7},
};
export const creatures={
  mossback:{name:'Mossbacks',height:1.7},
  redcap:{name:'Redcaps',height:1.4},
  warden:{name:'Bone Wardens',height:2},
  sentry:{name:'Hollow Sentries',height:1.72},
  boiler:{name:'Boiler Beetles',height:1.48},
  cogcrab:{name:'Cog Crabs',height:1.27},
  voltwasp:{name:'Volt Wasps',height:1.12,hover:.66},
  drone:{name:'Storm Drones',height:1.16,hover:.55},
  novaray:{name:'Nova Rays',height:1.02,hover:.82},
  jelly:{name:'Star Jellies',height:1.65,hover:.38},
};

// Only completed sites set the era. Freeze the encounter until the company returns.
export function battleEra(s) {
  const index=s.buildings.reduce((best,p)=>Math.max(best,districtEras.indexOf(p.era)),-1);
  return districtEras[index]??'forest';
}
export function wave(era,count,rng) {
  const types=raidStyles[era].foes;
  const first=rng()<.5?0:1;
  return Array.from({length:count},(_,i)=>types[i<2?(first+i)%2:Number(rng()<.5)]);
}
export function restoreWave(a) {
  // Before themed raids, parties alternated the two skeleton variants.
  if(a.era===undefined&&a.foes===undefined) {
    a.era='medieval';
    a.foes=Array.from({length:a.count},(_,i)=>raidStyles.medieval.foes[i%2]);
  }
  if(!Object.hasOwn(raidStyles,a.era)||!Array.isArray(a.foes)||a.foes.length!==a.count||
      !a.foes.every(k=>raidStyles[a.era].foes.includes(k)))throw Error('Invalid raid wave');
}
export function waveName(a) {
  return [...new Set(a.foes)].map(k=>creatures[k].name).join(' and ');
}
