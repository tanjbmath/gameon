import {elevation,landscapeDecor} from './landscape.js';
import {forageStage,resourceNode,fernWeeds,plantedResource} from './resident-forage.js';

// Surveyed with downward rays on the actual mountain GLB at uniform .053
// fractions of its longest dimension (renderer scales the same way).
const mountainRows=[
[0,0,0,0,0,0,0,37,38,0,0,0,0,0,0,0,0,0,0],
[0,0,0,0,0,36,36,37,38,38,0,67,42,0,0,0,0,0,0],
[0,0,0,0,35,36,36,37,38,68,68,68,68,68,0,0,0,0,0],
[0,0,33,34,35,36,36,69,69,69,69,91,90,89,69,69,0,0,0],
[28,33,33,34,35,36,36,70,70,93,92,91,90,89,88,70,70,0,0],
[28,33,33,34,35,36,36,71,71,93,92,91,90,89,88,71,71,0,0],
[28,33,33,34,35,57,58,72,72,93,92,91,90,89,88,72,72,0,0],
[28,33,33,54,55,57,58,74,74,93,92,91,90,89,88,74,74,0,0],
[28,33,33,54,55,57,58,75,75,93,92,91,90,89,88,75,75,49,0],
[28,33,33,54,55,57,58,76,76,76,92,91,90,89,76,76,76,49,34],
[28,33,33,54,55,57,58,59,77,77,77,77,77,77,77,51,50,49,34],
[28,33,33,34,55,57,58,59,38,38,78,78,78,54,52,51,50,49,34],
[28,33,33,34,35,36,36,37,38,38,39,56,55,54,52,51,50,49,34],
[0,0,33,34,35,36,36,37,38,38,39,40,55,54,52,51,50,49,0],
[0,0,0,7,35,36,36,37,38,38,39,40,28,54,52,51,0,0,0],
[0,0,0,0,28,36,36,37,38,38,28,28,28,28,0,0,0,0,0],
[0,0,0,0,0,27,27,37,38,27,27,27,27,0,0,0,0,0,0],
[0,0,0,0,0,0,0,27,27,27,27,0,0,0,0,0,0,0,0],
[0,0,0,0,0,0,0,0,27,27,0,0,0,0,0,0,0,0,0],
];
const grid=6, index=new Map(), world=landscapeDecor();
const key=(x,z)=>x+':'+z;
const store=(item,span)=>{
  for(let a=Math.floor((item.x-span)/grid);a<=Math.floor((item.x+span)/grid);a++)
    for(let b=Math.floor((item.z-span)/grid);b<=Math.floor((item.z+span)/grid);b++){
      const k=key(a,b),entries=index.get(k)??[];entries.push(item);index.set(k,entries);
    }
};
const bind=item=>({...item,y:elevation(item.x,item.z),c:Math.cos(item.rotation),s:Math.sin(item.rotation),node:resourceNode(item)});
for(const item of world)if(['mountain','rock','rockTall','bush'].includes(item.name))
  store(bind(item),item.size*.65+.35);
export const trailMountain=world.find(p=>p.name==='mountain'&&p.z===-52&&p.rotation===-.34);
const makeTrail=(m)=>{
  const c=Math.cos(m.rotation),s=Math.sin(m.rotation),y=elevation(m.x,m.z);
  const point=(u,v)=>({x:m.x+(c*u+s*v)*m.size,z:m.z+(-s*u+c*v)*m.size});
  const waypoints=[[.04,.72,.59],[.01,.635,1.25],[.055,.55,1.92],[.10,.478,2.62],
    [.14,.425,3.28],[.145,.355,3.96],[.18,.30,4.62],[.205,.245,5.29],
    [.23,.185,5.97],[.23,.126,6.63],[.252,.065,7.29],[.243,.005,7.96]];
  const feet=point(.04,.82),offset=Math.max(0,elevation(feet.x,feet.z)-y);
  return waypoints.map(([u,v,h],id)=>{
    const p=point(u,v),top=y+h+offset*(1-id/11);
    const modelBase=y+(mountainRows[Math.round(v/.053)+9]?.[Math.round(u/.053)+9]??0)*.01*m.size;
    const base=Math.min(top-.30,Math.max(elevation(p.x,p.z),modelBase)-.12);
    return {...p,id,y:top,w:1.19,d:1.16,h:top-base,angle:m.rotation};
  });
};
export const mountainSteppingStones=trailMountain?makeTrail(trailMountain):[];
for(const route of mountainSteppingStones)store({...route,name:'trail-rock',c:Math.cos(route.angle),s:Math.sin(route.angle)},.86);
const mountainAt=(item,x,z)=>{
  const i=Math.round(z/(item.size*.053))+9,j=Math.round(x/(item.size*.053))+9;
  return (mountainRows[i]?.[j]??0)*.01*item.size;
};
const local=(item,p)=>{const dx=p.x-item.x,dz=p.z-item.z;return {x:dx*item.c-dz*item.s,z:dx*item.s+dz*item.c};};
function top(state,item,p,margin){
  const {x,z}=local(item,p);
  if(item.name==='mountain'){
    const h=mountainAt(item,x,z);
    if(h)return item.y+h-.035;
    // Retain a slight body margin without inventing a second plateau.
    if(margin){const near=Math.max(mountainAt(item,x+margin,z),mountainAt(item,x-margin,z),mountainAt(item,x,z+margin),mountainAt(item,x,z-margin));if(near)return item.y+near-.05;}
    return -Infinity;
  }
  if(item.name==='trail-rock')return Math.abs(x)<item.w*.43+margin&&Math.abs(z)<item.d*.43+margin?item.y:-Infinity;
  const scale=item.node?forageStage(state,item.node).scale:1;if(scale<.23)return -Infinity;
  const size=scale*item.size,rx=size*(item.name==='bush'?.46:.39),rz=size*(item.name==='bush'?.46:.44);
  const radius=(x/(rx+margin))**2+(z/(rz+margin))**2;
  if(radius>1)return -Infinity;
  return item.y+size*(item.name==='bush'?.71:.88)*(1-.16*Math.min(1,radius));
}
export function sceneryTop(state,p,margin=0,cap=Infinity){
  const list=index.get(key(Math.floor(p.x/grid),Math.floor(p.z/grid)))??[];
  let y=-Infinity;
  for(const item of list){const h=top(state,item,p,margin);if(h<=cap)y=Math.max(y,h);}
  return y;
}
// A jump can clear a solid by reaching its top; regular co-op stays horizontal.
export function blocksScenery(state,from,to,foot){
  const h=sceneryTop(state,to,.19);
  const start=sceneryTop(state,from,.19);
  return h>foot+.015&&(start<=foot+.02||h>start+.025||sceneryTop(state,to,0)>sceneryTop(state,from,0)+.035);
}

// Public visible changes only. The host's inventory, pickups and private
// resource records never travel over the connection. This includes the
// rendered foliage as well as the collision-bearing rock geometry.
const staticProps=new Map([...world.map(resourceNode).filter(Boolean),...fernWeeds].map(n=>[n.id,n.type]));
const knownProps=trees=>new Map([...staticProps,...(trees??[]).map(plantedResource).filter(Boolean).map(n=>[n.id,n.type])]);
export function visibleRockPatches(state){
  const current=state.realm?.forage?.patches??{},known=knownProps(state.townTrees);
  return Object.entries(current).filter(([id,p])=>known.has(id)&&p?.until>state.time).slice(0,360)
    .map(([id,p])=>[id,p.hits,p.until]);
}
export function decodeRockPatches(raw,time,trees=[]){
  if(!Array.isArray(raw)||raw.length>360)return {};
  const known=knownProps(trees);
  return Object.fromEntries(raw.flatMap(row=>{
    if(!Array.isArray(row)||row.length!==3)return [];
    const [id,hits,until]=row,kind=known.get(id),heavy=kind==='rock'||kind==='tree';
    const limit=heavy?3:1,maxTime=heavy&&hits<3?451:heavy?151:61;
    return kind&&Number.isInteger(hits)&&hits>=1&&hits<=limit&&typeof until==='number'&&until>time&&until<=time+maxTime
      ?[[id,{hits,until,loot:false}]]:[];
  }));
}
