import { industrialEra, medievalEra, isModernOrLater } from './building-eras.js';
import { buildings } from './definitions.js';

// The same handoff threshold drives the held prop and the site's visible material.
export const constructionReleaseTime = .55;

const materials = {
  timber:{asset:'wood',size:.86,angle:-.30},
  stone:{asset:'flint',size:.92,angle:.36},
  equipment:{asset:'crate',size:.86,angle:-.18},
  planting:{asset:'sack',size:.86,angle:.18},
};

export function constructionMaterial(job) {
  const {pose}=job;
  const {style}=buildings[pose.kind];
  if(isModernOrLater(pose.era))return materials.equipment;
  if(style==='field'||style==='orchard'||pose.kind==='pasture')return materials.planting;
  if(pose.era===industrialEra)return materials.equipment;
  if(pose.era===medievalEra)return materials.stone;
  return materials.timber;
}

export function releaseConstructionMaterial(job, elapsed) {
  if(!job || job.supplied || elapsed<constructionReleaseTime)return false;
  job.supplied=true;
  return true;
}

// A replacement dedicates its first fifth to removing the old structure.
// All stages, including the visible roofline, are derived from the saved job.
export function constructionPhase(job) {
  const elapsed=Math.min(1,job.elapsed/job.duration);
  const start=job.previous||job.castleClearance ? .2 : 0;
  if(elapsed<start)return {stage:-1,label:'Clearing',height:1-elapsed/start};
  const progress=(elapsed-start)/(1-start);
  const stage=Math.min(2,Math.floor(progress*3));
  return {stage,label:['Foundation','Frame','Finishing'][stage],height:Math.max(0,progress*3-2)};
}
