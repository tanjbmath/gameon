import {homeDoor,homeCottage,homeInteriorFixtures,personalHomeRoom,houseRoom} from './resident-home.js';
import {availableCottage,cottageDoor,cottageNavigation,cottageRoom,nearCottageExit} from './cottage-visit.js';
import {adjacentTownRooms,allTownInteriors,finishedCastleRoomSite,interiorNavigation,nearInteriorExit,townRoomFor,townRoomKey,townInteriors} from './town-interiors.js';

const tokenPattern=/^room:([a-zA-Z0-9_-]{1,64}):([a-zA-Z0-9_]{1,40})$/;
const navigation=new WeakMap();
const identifiers=space=>typeof space==='string'&&space.length<=111?tokenPattern.exec(space):null;
export function sharedRoomId(site,key){
  const id='room:'+site?.id+':'+key;
  return identifiers(id)&&Object.hasOwn(allTownInteriors,key)?id:null;
}

const baseHomeRoom=townInteriors.cabin,homeLayouts=new WeakMap();
// Packet decoding has no town state yet: permit bounded coordinates across
// possible homes, but the host subsequently validates against actual fixtures
// and real current floorplan in resolveSharedRoom/acceptedGuestPose.
const envelopeHome={...houseRoom('orbital'),fixtures:{}};
const baseHomeLayout={space:'host-home',key:'host-home',name:'Host’s home',room:baseHomeRoom,nav:interiorNavigation(envelopeHome),exit:eye=>nearInteriorExit(eye,baseHomeRoom),spawn:{...baseHomeRoom.spawn,x:.64}};
export function sharedRoomLayout(space){
  if(space==='host-home')return baseHomeLayout;
  if(space==='cottage')return {space,name:'Rowan Cottage',room:cottageRoom,nav:cottageNavigation,
    exit:nearCottageExit,spawn:{...cottageRoom.spawn,x:.64}};
  const id=identifiers(space);
  if(!id||!Object.hasOwn(allTownInteriors,id[2]))return null;
  const key=id[2],room=allTownInteriors[key];
  if(!navigation.has(room))navigation.set(room,interiorNavigation(room));
  return {space,key,name:room.name,room,nav:navigation.get(room),exit:eye=>nearInteriorExit(eye,room),
    spawn:{...room.spawn,x:.64}};
}

export function resolveSharedRoom(state,space){
  if(space==='host-home'){
    const site=homeCottage(state);if(!site)return null;
    const plan=personalHomeRoom(state),fixtures={...plan.fixtures,...homeInteriorFixtures(state)},stamp=JSON.stringify([plan.name,fixtures]);
    let cached=homeLayouts.get(state);
    if(!cached||cached.stamp!==stamp){
      const room={...plan,fixtures};
      cached={stamp,layout:{...baseHomeLayout,name:plan.name,room,nav:interiorNavigation(room),
        exit:eye=>nearInteriorExit(eye,room),spawn:{...room.spawn,x:.64}}};
      homeLayouts.set(state,cached);
    }
    return {...cached.layout,site};
  }
  const layout=sharedRoomLayout(space);
  if(!layout)return null;
  const id=identifiers(space);
  const civic=id&&finishedCastleRoomSite(state);
  const site=space==='cottage'?availableCottage(state):civic?.id===id[1]?civic:state.buildings.find(p=>p.id===id[1]);
  if(!site||space!=='cottage'&&(townRoomKey(site)!==layout.key||!townRoomFor(site,state.jobs)))return null;
  return {...layout,site};
}

export function visitDoorTarget(state,eye,nav,rendered,space,requested){
  if(space){
    const inside=resolveSharedRoom(state,space);
    return inside&&(!requested||requested===space)&&inside.exit(eye)?{space,focus:inside.room.door}:null;
  }
  // Narrow requests to the exact building shown to the visitor. The host
  // independently checks facing, distance, the active model and street access.
  const home=homeDoor(state,eye,nav);
  if(home&&(!requested||requested==='host-home'))return {space:'host-home',focus:home.focus,lift:1.28,landing:home.curb};
  const old=cottageDoor(state,eye,nav);
  if(old&&(!requested||requested==='cottage'))return {space:'cottage',focus:old.focus,lift:old.lift,landing:old.door};
  const usable=adjacentTownRooms(state,eye,nav,rendered)
    .map(candidate=>({...candidate,space:sharedRoomId(candidate.site,candidate.key)}))
    .filter(candidate=>candidate.space&&(!requested||candidate.space===requested));
  return usable.sort((a,b)=>Math.hypot(a.focus.x-eye.x,a.focus.z-eye.z)-Math.hypot(b.focus.x-eye.x,b.focus.z-eye.z))[0]??null;
}

export function prepareSharedRoom(view,layout){
  return layout.space==='host-home'?view.preparePersonalHome():layout.space==='cottage'?view.prepareCottage():view.prepareInterior(layout.key);
}
