import {buildAreas} from './definitions.js';
import {districtReserves} from './district-reserves.js';
import {roadDistance} from './layout.js';

const angles=[0,Math.PI/2,Math.PI,-Math.PI/2];
const policies={
  medieval:{step:0},
  industrial:{step:4.8},
  modern:{step:5.4},
  space:{step:6.2},
};
const cache=new Map();

function front(x,z){
  return angles.map(angle=>({x,z,angle,
    access:roadDistance(x+Math.sin(angle)*3,z+Math.cos(angle)*3)}))
    .sort((a,b)=>a.access-b.access);
}

// Only proposes lots. The ordinary placement validator still has final say
// on roads, water, footprints and door access. Existing sites do not move.
export function plannedLots(era,sector,tier=0){
  if(!Object.hasOwn(policies,era))return [];
  const key=era+':'+sector+':'+tier;
  if(cache.has(key))return cache.get(key);
  const area=buildAreas[sector];
  const b=tier?districtReserves[sector]?.[tier-1]?.bounds:(area?.buildBounds??area?.bounds);
  if(!b)return [];
  const [l,r,t,d]=b;
  const {step}=policies[era];
  const points=tier?[[(l+r)/2,(t+d)/2]]:[...(area.plots??[]),...(area.extraPlots??[]),...(area.badge?[area.badge]:[])];
  const streets=points.map(([x,z])=>front(x,z)).sort((a,b)=>a[0].access-b[0].access).flat();
  const grid=[];
  if(step)for(let z=Math.ceil((t+2)/step)*step;z<=d-2;z+=step)
    for(let x=Math.ceil((l+2)/step)*step;x<=r-2;x+=step)grid.push(front(x,z));
  const result=[...grid.sort((a,b)=>a[0].access-b[0].access).flat(),...streets];
  cache.set(key,result);
  return result;
}
