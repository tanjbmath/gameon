import {entrance} from './layout.js';
import {facingDoor} from './cottage-visit.js';

const furniture=(x,z,w,d)=>({x,z,w,d});
const room=(name,width,depth,fixtures)=>Object.freeze({name,width,depth,fixtures:Object.freeze(fixtures),
  spawn:{x:0,z:depth/2-.75,yaw:Math.PI,pitch:-.075},door:{x:0,z:depth/2-.08}});
export const townInteriors=Object.freeze({
  cabin:room('Greenroof Cottage',5.6,6.4,{
    bed:furniture(-1.83,-.54,1.18,1.93),hearth:furniture(-.7,-2.78,1.60,.72),
    seedBench:furniture(2.17,-1.04,.85,2.1),rack:furniture(1.52,-2.91,1.42,.43),
  }),
  workshop:room('Woodcutters’ Shop',7.2,7.6,{
    logBench:furniture(-2.28,-1.3,1.65,3.02),plankStack:furniture(2.44,-2.65,1.52,1.5),
    toolBench:furniture(2.86,.3,1.12,2.02),stump:furniture(-2.56,1.75,.91,.91),
  }),
  school:room('Owlcrest Schoolhouse',6.8,7.4,{
    teacher:furniture(-1.93,-2.81,1.45,.83),bookcase:furniture(2.35,-3.37,1.48,.56),
    deskA:furniture(-1.6,-.81,1.36,1.08),deskB:furniture(1.6,-.81,1.36,1.08),
    deskC:furniture(-1.6,1.09,1.36,1.08),deskD:furniture(1.6,1.09,1.36,1.08),
  }),
  mill:room('Windwhistle Mill',6.6,7.5,{
    hopper:furniture(-1.97,-2.13,1.74,2.31),wheels:furniture(-1.81,-3.38,2.15,.58),
    sacks:furniture(2.18,-2.67,1.37,1.51),flour:furniture(2.56,.47,1.0,1.91),
  }),
  weighHouse:room('Coppercross Weigh House',7.1,7.4,{
    balance:furniture(-1.98,-1.72,1.91,1.75),register:furniture(2.40,-1.35,1.29,2.1),
    crates:furniture(-2.32,1.21,1.36,1.34),shelves:furniture(2.25,-3.30,1.72,.56),
  }),
  lodge:room('Firefly Lodge',8.0,8.4,{
    hearth:furniture(-1.63,-3.64,2.25,.94),gathering:furniture(-2.50,.12,1.81,2.14),
    stage:furniture(2.27,-2.81,2.68,1.67),seat:furniture(2.32,.24,1.54,.71),
  }),
  rangersLodge:room('Rangers’ Lodge',6.5,7.0,{
    map:furniture(-1.71,-1.57,1.52,1.4),seeds:furniture(2.35,-1.26,1.21,2.11),
    chest:furniture(-2.32,1.12,1.19,1.0),boots:furniture(2.44,1.00,1.11,.9),
  }),
  clinic:room('Willowrest Clinic',6.8,7.0,{
    sofa:furniture(-2.54,1.7,.86,2.32),counter:furniture(-2.55,-.86,1.17,1.95),
    bed:furniture(2.04,-1.93,1.22,2.09),screen:furniture(1.96,-.54,1.95,.21),
    shelf:furniture(-2.22,-3.14,1.65,.54),plant:furniture(2.72,1.63,.49,.49),
  }),
});

// Authored against the finished Forest models: these doors are left
// of the footprint centre, not at the forge mouth or the lodge patio.
const doorSides=new Map([['workshop',-.21],['weighHouse',-1.03],['lodge',-.40]]);
export const townDoorPoint=(site,offset)=>entrance(site,offset,doorSides.get(site.kind)??0);
const pad=.28;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function interiorNavigation(room){
  const obstacles=Object.values(room.fixtures);
  function clear(p){
    return Math.abs(p.x)<=room.width/2-pad&&Math.abs(p.z)<=room.depth/2-pad
      &&!obstacles.some(b=>Math.abs(p.x-b.x)<b.w/2+pad&&Math.abs(p.z-b.z)<b.d/2+pad);
  }
  return {clear,lineClear(a,b){
    const n=Math.max(1,Math.ceil(gap(a,b)/.11));
    for(let i=0;i<=n;i++)if(!clear({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n}))return false;
    return true;
  }};
}

export function townRoomFor(site,jobs=[]){
  if(!site||!Object.hasOwn(townInteriors,site.kind)||(site.era&&site.era!=='forest'))return null;
  return jobs.some(job=>job.demolish===site.id||job.demolish?.id===site.id||job.replace===site.id)
    ?null:townInteriors[site.kind];
}

export function adjacentTownRooms(state,eye,nav){
  if(!eye||!nav)return [];
  const result=[];
  for(const site of state.buildings){
    if(Math.abs(site.x-eye.x)>6||Math.abs(site.z-eye.z)>6)continue;
    const room=townRoomFor(site,state.jobs);
    if(!room)continue;
    const access=townDoorPoint(site,.95),focus=townDoorPoint(site,0);
    if(gap(access,eye)<1.75&&facingDoor(eye,focus)&&nav.clear(access)&&nav.lineClear(eye,access))
      result.push({site,room,focus});
  }
  return result;
}

export const nearInteriorExit=(eye,room)=>gap(eye,room.door)<1.5&&facingDoor(eye,room.door);
