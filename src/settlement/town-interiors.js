import {facingRaisedDoor,raisedDoor} from './raised-doors.js';
import {elevation} from './landscape.js';
import {entrance} from './layout.js';
import {buildings,sectors,startingBuildings,expansionBuildings,healthClinic} from './definitions.js';
import {extendedDoor,extraRooms,historicDoorKinds} from './town-door-catalog.js';
import {modernDiscoveries} from './modern-discoveries.js';
import {spaceLandmarksByDistrict} from './space-landmarks.js';
import {medievalDistrictRooms,medievalPurposeGroup,districtRoomFixtures} from './medieval-room-catalog.js';
import {eraModel} from './building-eras.js';
import {standingCastle} from './medieval-castle.js';
import {availableCottage,facingDoor} from './cottage-visit.js';

const extendedMedievalRooms=Object.fromEntries(Object.entries(medievalDistrictRooms).map(([kind,[id,model,,side=0,frontDoor]])=>
  [kind,{id,model:'medieval/'+model,door:side*(buildings[kind].width*.97),frontDoor}]));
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

// The same building ID can be rebuilt over several eras. Keep room art and
// doorway position tied to the resolved exterior variant, not the town era.
export const medievalRooms=Object.freeze({
  ...extendedMedievalRooms,
  cabin:{id:'medCabin',model:'medieval/House_1',door:0},
  school:{id:'medSchool',model:'medieval/House_2',door:0,frontDoor:.405},
  clinic:{id:'medClinic',model:'medieval/House_2',door:0,frontDoor:.405},
  lodge:{id:'medLodge',model:'medieval/Inn',door:0},
});
// The four signature buildings are civic masonry, not district buildings.
const castleDoors=Object.freeze({
  hall:{id:'medGreatHall',side:-.62*.87,front:2.68*.91},
  palace:{id:'medManor',side:0,front:2.01},
  cathedral:{id:'medCathedral',side:0,front:2.088},
  belfry:{id:'medBelfry',side:.66,front:1.84},
});
export function finishedCastleRoomSite(state){
  const castle=state.realm?.castle;
  if(!castle||!Object.hasOwn(castleDoors,castle.landmark))return null;
  const site=standingCastle(state).find(p=>p.type==='landmark');
  return site?{...site,castleRoom:castle.landmark}:null;
}
export function resolveTownRoomSite(state,original){
  return original.castleRoom?finishedCastleRoomSite(state):state.buildings.find(site=>site.id===original.id);
}

const extendedInteriors=Object.fromEntries(Object.entries(medievalDistrictRooms).map(([kind,[id,,purpose]])=>{
  const group=medievalPurposeGroup[purpose];
  const width=group==='work'||group==='commerce'?8.1:7.2;
  return [id,room(buildings[kind].name,width,group==='mill'?8.5:7.9,districtRoomFixtures(group,furniture))];
}));
const eraKinds=Object.fromEntries(Object.entries(sectors).map(([sector,spec])=>[sector,new Set([
  ...(spec.developments??[]),...Object.entries(modernDiscoveries).filter(([,q])=>q.sector===sector).map(([k])=>k),...(spaceLandmarksByDistrict[sector]??[]),spec.mature,...[...startingBuildings,...expansionBuildings,healthClinic].filter(p=>p?.sector===sector).map(p=>p.kind),
])]));
const kitchenRoom=room('Honeycomb Community Kitchen',6.8,7.2,{counter:furniture(-2.1,-1.5,1.5,2.4),oven:furniture(2.13,-2.22,1.6,1.28),prep:furniture(2.12,.25,1.33,1.75),pantry:furniture(-2.18,1.05,1.1,1.25)});
const chapelRoom=room('Moonbell Hall',9.2,10.4,{pewA:furniture(-2.65,-.26,2.1,5.3),pewB:furniture(2.65,-.26,2.1,5.3),candlesA:furniture(-2.4,-4.0,1.1,.72),candlesB:furniture(2.4,-4.0,1.1,.72),lectern:furniture(1.65,-3.4,.86,1.0)});
const roomEntries=extraRooms(eraKinds);
const extendedLaterRooms=Object.fromEntries(Object.entries(roomEntries).map(([id,entry])=>[id,
  {...(entry.base==='kitchen'?kitchenRoom:entry.base==='chapel'?chapelRoom:townInteriors[entry.base]),name:entry.name,dress:entry.base==='chapel'?'medCathedral':entry.base,era:entry.era}]));
export const authoredTownInteriors=Object.freeze({...townInteriors,...extendedInteriors,...extendedLaterRooms,
  medGreatHall:room('Fortified Great Hall',10.4,12.4,{
    feastA:furniture(-2.75,-1.02,2.3,5.7),feastB:furniture(2.75,-1.02,2.3,5.7),
    hearth:furniture(-2.12,-5.55,2.9,1.05),chest:furniture(3.50,-5.41,1.58,1.09),
  }),
  medManor:room('Crown Manor',9.5,10.5,{
    mapTable:furniture(2.62,-1.62,2.77,2.26),sideboard:furniture(-3.14,-3.47,1.51,1.52),
    settle:furniture(-3.34,.80,1.61,2.80),bannerStand:furniture(3.29,-4.54,1.28,.54),
  }),
  medCathedral:room('Roseglass Cathedral',10.7,13.5,{
    pewA:furniture(-2.67,-.30,2.20,5.58),pewB:furniture(2.67,-.30,2.20,5.58),
    candlesA:furniture(-2.55,-5.52,1.25,.80),candlesB:furniture(2.55,-5.52,1.25,.80),
    lectern:furniture(1.75,-4.60,.86,1.07),
  }),
  medBelfry:room('Copperbell Hall',8.7,9.6,{
    bellFrame:furniture(-2.64,-2.79,2.16,2.53),workbench:furniture(2.65,-2.05,1.56,2.90),
    coils:furniture(2.69,1.51,1.45,1.28),steps:furniture(-2.70,1.34,1.45,1.65),
  }),
  medCabin:room('Greenroof Stone Cottage',6.2,7.0,{
    bed:furniture(-2.07,-1.17,1.38,2.12),hearth:furniture(-1.27,-3.05,1.89,.87),
    loom:furniture(2.10,-1.44,1.22,1.07),chest:furniture(2.20,1.17,1.24,.68),
  }),
  medSchool:room('Owlcrest Scriptorium',7.4,7.8,{
    lectern:furniture(-2.07,-2.45,1.36,1.17),library:furniture(2.08,-3.43,2.26,.62),
    deskA:furniture(-2.09,-.42,1.76,1.15),deskB:furniture(2.09,-.42,1.76,1.15),
    deskC:furniture(2.09,1.63,1.76,1.15),
  }),
  medClinic:room('Willowrest Infirmary',7.4,7.8,{
    bed:furniture(-2.09,-1.96,1.35,2.05),cabinet:furniture(1.96,-3.44,2.31,.58),
    mortar:furniture(2.31,-1.12,1.27,1.60),bench:furniture(-2.39,1.33,1.11,1.39),
    screen:furniture(-2.20,-.27,1.95,.31),
  }),
  medLodge:room('Firefly Inn',9.3,9.2,{
    hearth:furniture(-1.94,-4.11,2.66,.96),bar:furniture(2.57,-2.72,3,1.13),
    tableA:furniture(-2.73,-1.0,1.93,1.38),tableB:furniture(2.70,.63,1.97,1.38),
    settle:furniture(-2.94,1.62,1.75,1.03),
  }),
});

// Authored against the finished Forest models: these doors are left
// of the footprint centre, not at the forge mouth or the lodge patio.
// The exterior catalogue is expressed in stylised world units. Retain
// human clearance in tiny buildings and the larger civic proportions.
const publicRoomKinds={...Object.fromEntries(Object.keys(townInteriors).map(k=>[k,k])),
  ...Object.fromEntries(Object.entries(medievalRooms).map(([k,v])=>[v.id,k])),
  ...Object.fromEntries(Object.entries(roomEntries).map(([id,e])=>[id,e.kind]))};
const civicSizes={medGreatHall:[5,5.8,7.2],medManor:[5,5.8,7.2],medCathedral:[5,5.8,9.1],medBelfry:[5,5.8,5.15]};
export const allTownInteriors=Object.freeze(Object.fromEntries(Object.entries(authoredTownInteriors).map(([id,r])=>{
  const civic=civicSizes[id],spec=buildings[publicRoomKinds[id]];
  if(!spec&&!civic)return [id,r];
  const [w,d]=civic??[spec.width,spec.depth];
  const min=civic ? .84 : .64;
  const sx=Math.max(min,Math.min(1.2,w*(civic?1.8:1.25)/r.width)),
    sz=Math.max(min,Math.min(1.2,d*(civic?1.8:1.25)/r.depth));
  const height=id==='historicMoonbellHall'?9.1:civic?.[2]??Math.max(id.startsWith('med')?3.85:r.era==='industrial'?3.8:3.4,Math.min(r.era==='industrial'?4.25:4.0,2.65+Math.max(w,d)*.20));
  const transform=p=>({...p,x:p.x*sx,z:p.z*sz,...(p.w!=null?{w:p.w*sx,d:p.d*sz}:{})});
  return [id,Object.freeze({...r,width:r.width*sx,depth:r.depth*sz,height,layoutScale:{x:sx,z:sz},
    fixtures:Object.freeze(Object.fromEntries(Object.entries(r.fixtures).map(([k,v])=>[k,transform(v)]))),
    spawn:transform(r.spawn),door:transform(r.door)})];
})));
const doorSides=new Map([['workshop',-.21],['weighHouse',-1.03],['lodge',-.40]]);
function medievalRoom(site){
  if(site?.era!=='medieval'||!Object.hasOwn(medievalRooms,site.kind))return null;
  const variant=medievalRooms[site.kind];
  return eraModel(site)===variant.model?variant:null;
}
export function townDoorPoint(site,offset,shift=0){
  const elevated=raisedDoor(site);
  if(elevated)return offset?elevated.world(elevated.inverse(elevated.focus).x+shift,elevated.stairs[0][1]+Math.min(.60,offset*.49)):elevated.focus;
  const civic=castleDoors[site.castleRoom],extra=extendedDoor(site);
  const side=((elevated?.inverse(elevated.focus).x)??civic?.side??medievalRoom(site)?.door??extra?.side??doorSides.get(site.kind)??0)+shift;
  if(!civic&&(!extra||offset!==0||extra.front==null))return entrance(site,offset,side);
  const reach=offset===0?(civic?.front??extra.front):(site.depth??buildings[site.kind]?.depth??0)/2+offset;
  return {x:site.x+Math.sin(site.angle)*reach+Math.cos(site.angle)*side,
    z:site.z+Math.cos(site.angle)*reach-Math.sin(site.angle)*side};
}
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

export function townRoomKey(site){
  if(!site)return null;
  if(site.kind==='ridgeAnnex'||historicDoorKinds.includes(site.kind))return extendedDoor(site)?.key??null;
  if(site.id?.startsWith('store-'))return null;
  if(site.castleRoom)return Object.hasOwn(castleDoors,site.castleRoom)?castleDoors[site.castleRoom].id:null;
  if(!site.era||site.era==='forest'){
    if(Object.hasOwn(townInteriors,site.kind))return site.kind;
    return extendedDoor(site)?.key??null;
  }
  const mapped=medievalRoom(site)?.id??extendedDoor(site)?.key;
  if(mapped&&Object.hasOwn(allTownInteriors,mapped))return mapped;
  return site.id==='owlcrest-school'&&site.kind==='school'&&site.era!=='medieval'?'school':null;
}

export function townRoomFor(site,jobs=[]){
  const key=townRoomKey(site);
  if(!key||jobs.some(job=>job.demolish===site.id||job.demolish?.id===site.id||job.replace===site.id))return null;
  return allTownInteriors[key];
}

export function adjacentTownRooms(state,eye,nav,rendered=()=>true){
  if(!eye||!nav)return [];
  const result=[];
  const lot=state.realm?.castle?.lot;
  const landmark=lot&&gap(lot,eye)<9?finishedCastleRoomSite(state):null;
  for(const site of landmark?[...state.buildings,landmark]:state.buildings){
    if(site===availableCottage(state))continue;
    if(Math.abs(site.x-eye.x)>6||Math.abs(site.z-eye.z)>6)continue;
    const room=townRoomFor(site,state.jobs);
    if(!room||!rendered(site))continue;
    const focus=townDoorPoint(site,0);
    const elevated=raisedDoor(site);
    if(!(elevated?facingRaisedDoor(eye,focus):facingDoor(eye,focus)))continue;
    if(elevated){
      const {x,z}=elevated.inverse(eye),base=elevated.y-elevation(focus.x,focus.z);
      const outside=townDoorPoint(site,.7);
      const tread=elevated.world(elevated.inverse(elevated.focus).x,elevated.frame+.59);
      const landing=nav.clear(tread)?tread:outside;
      if(x>elevated.left-.42&&x<elevated.right+.42&&z>elevated.frame&&gap(eye,landing)<2.05&&nav.lineClear(eye,landing))
        result.push({site,room,focus,key:townRoomKey(site),lift:elevated.lift+base,landing});
      continue;
    }
    const forwards=(eye.x-site.x)*Math.sin(site.angle)+(eye.z-site.z)*Math.cos(site.angle);
    const sides=Math.abs((eye.x-focus.x)*Math.cos(site.angle)-(eye.z-focus.z)*Math.sin(site.angle));
    if(forwards<((site.depth??buildings[site.kind]?.depth??0)/2-.05)||sides>1.35)continue;
    // Clear exterior sills and stepped porches may sit inside a footprint's
    // reserve. Use the nearest verified street-side approach to the same door.
    for(const reach of [.52,.78,1.02,1.31,1.60]){
      const access=townDoorPoint(site,reach);
      if(gap(access,eye)<1.72&&nav.clear(access)&&nav.lineClear(eye,access)){
        result.push({site,room,focus,key:townRoomKey(site),lift:extendedDoor(site)?.lift});break;
      }
    }

  }
  return result;
}

export const nearInteriorExit=(eye,room)=>gap(eye,room.door)<1.5&&facingDoor(eye,room.door);
