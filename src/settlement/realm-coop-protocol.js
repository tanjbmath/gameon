import {isResidentMount,mountSpeed} from './resident-mounts.js';
import {readRestaurantPublic} from './resident-restaurant.js';
import {personalLand,homeDecor,homeCatalog,homeImprovementLevel,houseCatalog,residentHouse} from './resident-home.js';
import {reachableSeats as reachableSeatsForVisit} from './resident-seating.js';
import {acceptVerticalTransition,traversalRoute,traversalChoice,readTraversalChoice,walkingHeight} from './resident-traversal.js';
import {heroGround} from './hero-pov.js';
import {visibleRockPatches,decodeRockPatches} from './scenery-collision.js';
import {elevation} from './landscape.js';
import {residentLead,residentSkills} from './resident-jobs.js';
import {readAvatarLook} from './avatar-profile.js';
import {resolveSharedRoom,sharedRoomLayout,visitDoorTarget} from './realm-coop-rooms.js';
import {settlementBounds} from './definitions.js';
import {seasons} from './seasons.js';
import {validCastle} from './medieval-castle.js';
import {validLanternFavor} from './lantern-favor.js';
import {publicScene,decodeScene,normalizeCode} from './visit-protocol.js';

export const roomLabel='gameon-town-walk-v4';
export const roomPeerId=code=>'gameon-town-walk-v4-'+code;
export {normalizeCode};
const maxPacket=256000;
const types=new Set(['hello','accepted','declined','scene','pose','adjust','door','ping','bye','restaurant','restaurant-result']);
const heroIds=new Set(['vale','rune','orla']);
const finite=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const {left,right,top,bottom}=settlementBounds;
const defined=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o??{},k)).map(k=>[k,o[k]]));

export function encodeWalkPacket(type,payload={}){
  if(!types.has(type))throw Error('Unknown co-op message');
  const data=JSON.stringify({v:4,type,payload});
  if(data.length>maxPacket)throw Error('Co-op message is too large');
  return data;
}
export function decodeWalkPacket(raw){
  if(typeof raw!=='string'||raw.length>maxPacket)return null;
  try{
    const o=JSON.parse(raw);
    return o&&o.v===4&&types.has(o.type)&&o.payload&&typeof o.payload==='object'&&!Array.isArray(o.payload)
      ?{type:o.type,payload:o.payload}:null;
  }catch{return null;}
}
export function readWalkPose(raw){
  if(!raw||!finite(raw.yaw,-7,7)||typeof raw.moving!=='boolean')return null;
  const space=raw.space??'town';
  if(space==='town'){
    if(!finite(raw.x,left,right)||!finite(raw.z,top,bottom))return null;
  }else if(!Number.isFinite(raw.x)||!Number.isFinite(raw.z)||!sharedRoomLayout(space)?.nav.clear(raw))return null;
  const seat=raw.seat;
  if(seat!=null&&(!finite(seat.x,space==='town'?left:-20,space==='town'?right:20)||!finite(seat.z,space==='town'?top:-20,space==='town'?bottom:20)||!finite(seat.yaw,-7,7)||!finite(seat.h,.15,1.45)||Math.hypot(raw.x-seat.x,raw.z-seat.z)>2.35||raw.moving))return null;
  const vertical=Object.hasOwn(raw,'footY'),mount=raw.mount;
  if(mount!=null&&(!isResidentMount(mount)||space!=='town'||seat||raw.climbing||raw.grounded===false))return null;
  if(vertical&&(seat||space!=='town'||!finite(raw.footY,-3,40)||typeof raw.grounded!=='boolean'||typeof raw.climbing!=='boolean'||raw.climbing&&raw.grounded))return null;
  return {x:raw.x,z:raw.z,yaw:raw.yaw,moving:raw.moving,...(space!=='town'?{space}:{}),...(vertical?{footY:raw.footY,grounded:raw.grounded,climbing:raw.climbing}:{}),...(seat?{seat:{x:seat.x,z:seat.z,yaw:seat.yaw,h:seat.h}}:{}),...(mount?{mount}:{})};
}
export function playerPose(eye,moving=false,space='town'){
  const trim=n=>Math.round(n*1000)/1000;
  if(!eye)return null;
  const anchor=eye.seated&&eye.seatAnchor?eye.seatAnchor:eye;
  const seat=eye.seated&&eye.seatAnchor?{x:trim(eye.x),z:trim(eye.z),yaw:trim(eye.seatFacing??eye.yaw),h:trim(eye.eyeY-(space==='town'?walkingHeight(eye.x,eye.z):0)-.68)}:undefined;
  return readWalkPose({x:trim(anchor.x),z:trim(anchor.z),yaw:trim(eye.yaw),moving:!!moving&&!seat,space,...(seat?{seat}:{}),...(space==='town'&&!seat&&isResidentMount(eye.mount)?{mount:eye.mount}:{}),...(space==='town'&&!seat&&Number.isFinite(eye.footY)?{footY:trim(eye.footY),grounded:eye.grounded!==false,climbing:!!eye.climbing}:{})});
}
export function readHostAvatar(raw){
  const p=readWalkPose(raw);
  if(!p)return null;
  if(raw.hero==='resident'){const look=readAvatarLook(raw.look);return look?{...p,hero:'resident',look}:null;}
  return heroIds.has(raw.hero)?{...p,hero:raw.hero}:null;
}
export const guestHero=host=>host==='resident'?'resident':host==='orla'?'rune':'orla';
export const readGuestHero=raw=>['orla','rune','resident'].includes(raw)?raw:null;

export function spawnWalkGuest(nav){
  const point=nav.project({x:6.2,z:-.72});
  return {...point,yaw:-Math.PI/2,moving:false};
}
const guestCeilings=new WeakMap();
export function acceptedGuestPose(raw,last,seconds,nav,seats=[]){
  const next=readWalkPose(raw);
  if(!next||!last||!nav||next.space!==last.space)return null;
  const dt=Math.max(.08,Math.min(seconds,.65));
  const length=Math.hypot(next.x-last.x,next.z-last.z);
  if(length>dt*4.25*Math.max(mountSpeed(next.mount),mountSpeed(last.mount))+.1||!nav.clear(next)||!nav.lineClear(last,next))return null;
  if(next.mount&&next.footY!==undefined&&Math.abs(next.footY-walkingHeight(next.x,next.z))>.46)return null;
  if(next.seat){
    const selected=seats.find(p=>Math.hypot(p.x-next.seat.x,p.z-next.seat.z)<.035&&Math.abs(p.h-next.seat.h)<.05);
    if(!selected||!reachableSeatsForVisit([selected],next,nav).length||last.grounded===false||last.climbing||!last.space&&last.footY!=null&&Math.abs(last.footY-Math.max(walkingHeight(last.x,last.z),nav.stepFloor?.(last)??-Infinity))>.52)return null;
    return next;
  }
  if(next.footY!==undefined){
    const approved=acceptVerticalTransition(next,last,dt,nav,traversalRoute(nav),guestCeilings.get(last),Math.max(.015,Math.min(seconds,.65)));
    if(!approved)return null;
    guestCeilings.set(next,approved);return next;
  }
  if(last.footY!==undefined&&!last.space&&!last.seat)return null;
  if(nav.sceneryBlocks){
    const steps=Math.max(1,Math.ceil(length/.15));let lastPoint=last;
    for(let i=1;i<=steps;i++){
      const p={x:last.x+(next.x-last.x)*i/steps,z:last.z+(next.z-last.z)*i/steps};
      if(nav.sceneryBlocks(lastPoint,p,elevation(p.x,p.z)+.26))return null;
      lastPoint=p;
    }
  }
  return next;
}

// A door request only changes this visitor's in-memory pose. The host checks
// the visitor's own accepted location, and never applies a game interaction.
export function guestDoorTransition(state,remote,townNav,street,request,rendered){
  if(!remote||!townNav||!request||remote.seat||remote.climbing||!remote.space&&remote.footY!=null&&Math.abs(remote.footY-Math.max(walkingHeight(remote.x,remote.z),townNav.stepFloor?.(remote)??-Infinity))>.52||remote.grounded===false||!finite(request.yaw,-7,7)||!finite(request.pitch,-.974,.974)
    ||!sharedRoomLayout(request.space))return null;
  const eye={...remote,yaw:request.yaw,pitch:request.pitch};
  const target=visitDoorTarget(state,eye,townNav,rendered,remote.space,request.space);
  if(!target)return null;
  if(remote.space)return street?returnGuestToStreet(street,townNav):null;
  const room=resolveSharedRoom(state,target.space);
  if(!room||!room.nav.clear(room.spawn))return null;
  return {pose:{x:room.spawn.x,z:room.spawn.z,yaw:room.spawn.yaw,moving:false,space:room.space},
    street:{x:remote.x,z:remote.z,yaw:eye.yaw,moving:false}};
}

export function returnGuestToStreet(street,nav){
  return {pose:street?{...street,...nav.project(street),moving:false}:spawnWalkGuest(nav),street:null};
}

export function publicHomePreview(state){
  const home=personalLand(state);if(!home)return null;
  const items=['garden','interior'].flatMap(side=>homeDecor(state,side)).map(p=>p.point?{id:p.id,point:defined(p.point,['x','z','y','surface'])}:{id:p.id,slot:p.slot});
  return {x:home.x,z:home.z,improvements:{cottage:homeImprovementLevel(state,'cottage'),garden:homeImprovementLevel(state,'garden')},...(residentHouse(state)==='cottage'?{}:{houseStyle:residentHouse(state)}),items};
}
export function readPublicHome(raw){
  if(raw==null)return null;
  if(!raw||!Array.isArray(raw.items)||raw.items.length>Object.keys(homeCatalog).length||!['cottage','garden'].every(k=>Number.isInteger(raw.improvements?.[k])&&raw.improvements[k]>=0&&raw.improvements[k]<=3))return false;
  if(Object.hasOwn(raw,'houseStyle')&&(typeof raw.houseStyle!=='string'||!Object.hasOwn(houseCatalog,raw.houseStyle)))return false;
  const seen=new Set(),placed=[],free=[];
  for(const p of raw.items){
    if(!p||typeof p.id!=='string'||!Object.hasOwn(homeCatalog,p.id)||seen.has(p.id))return false;
    seen.add(p.id);
    if(p.point&&typeof p.point==='object'&&!Array.isArray(p.point))free.push([p.id,defined(p.point,['x','z','y','surface'])]);
    else if(typeof p.slot==='string'&&p.slot.length<=28&&!placed.some(([k])=>k===p.slot))placed.push([p.slot,p.id]);
    else return false;
  }
  const home={x:raw.x,z:raw.z,improvements:defined(raw.improvements,['cottage','garden']),owned:[...seen],placed:Object.fromEntries(placed),free:Object.fromEntries(free),...(raw.houseStyle?{houseStyle:raw.houseStyle}:{})};
  const renderOnly={realm:{residentHome:home}};
  if(!personalLand(renderOnly)||['garden','interior'].flatMap(side=>homeDecor(renderOnly,side)).length!==seen.size)return false;
  return home;
}
export function sharedTownFrame(state,village,running,nav=heroGround(state)){
  const town=publicScene(state,village,running);
  // A view of the map, never the backing save or its trade inventory.
  town.trade={stock:[],cart:null,staffed:true};
  const visible=new Set(town.citizens.map(p=>p.id));
  const workLeads=Object.fromEntries(Object.keys(residentSkills).flatMap(d=>{
    const id=residentLead(state,d);
    return visible.has(id)?[[d,id]]:[];
  }));
  return {town,season:state.season,mounts:true,workLeads,rocks:visibleRockPatches(state),traversal:traversalChoice(traversalRoute(nav)),home:publicHomePreview(state),
    castle:state.realm.castle?defined(state.realm.castle,['version','lot','template','landmark','cursor','work','supplied','openings']):null,
    // Only visual milestones are sent. Mature towns can train past the
    // previous frame cap; rank above it adds no new guest scene art.
    watch:Math.min(20,state.realm.watch),
    lantern:state.realm.lanternFavor?defined(state.realm.lanternFavor,['carrying','completedDay']):null};
}
export function decodeSharedTown(raw){
  if(!raw||!seasons.includes(raw.season)||!Number.isInteger(raw.watch)||raw.watch<1||raw.watch>20)return null;
  const visitTraversal=readTraversalChoice(raw.traversal);if(!visitTraversal)return null;
  const residentHome=readPublicHome(raw.home);if(residentHome===false)return null;
  const safeCastle=raw.castle==null?undefined:{...defined(raw.castle,['version','template','landmark','cursor','work','supplied','openings']),
    lot:defined(raw.castle.lot,['x','z'])};
  if((safeCastle?.openings?.length??0)>256||!validCastle(safeCastle))return null;
  const lantern=raw.lantern==null?undefined:defined(raw.lantern,['carrying','completedDay']);
  if(!validLanternFavor(lantern))return null;
  const frame=decodeScene(raw.town);
  if(!frame)return null;
  frame.state.season=raw.season;
  const watch=raw.watch;
  // Only pass render state to the guest. No private realm fields or player identity.
  const ids=new Set(frame.state.citizens.map(p=>p.id));
  const workLeads=Object.fromEntries(Object.keys(residentSkills).flatMap(d=>{
    const id=Object.hasOwn(raw.workLeads??{},d)&&raw.workLeads[d];
    return ids.has(id)?[[d,id]]:[];
  }));
  frame.state.realm={watch,visitMounts:raw.mounts===true,visitTraversal,residentHome:residentHome??undefined,castle:safeCastle,lanternFavor:lantern,people:{},relics:{},workLeads,forage:{patches:decodeRockPatches(raw.rocks,frame.state.time,frame.state.townTrees)}};
  if(raw.restaurant!==undefined){const restaurant=readRestaurantPublic(raw.restaurant);if(!restaurant)return null;frame.state.realm.visitRestaurant=restaurant;}
  return frame;
}
