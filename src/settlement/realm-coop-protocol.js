import {cottageRoom,cottageNavigation,cottageDoor,nearCottageExit} from './cottage-visit.js';
import {settlementBounds} from './definitions.js';
import {seasons} from './seasons.js';
import {validCastle} from './medieval-castle.js';
import {validLanternFavor} from './lantern-favor.js';
import {publicScene,decodeScene,normalizeCode} from './visit-protocol.js';

export const roomLabel='gameon-town-walk-v1';
export const roomPeerId=code=>'gameon-town-walk-v1-'+code;
export {normalizeCode};
const maxPacket=256000;
const types=new Set(['hello','accepted','declined','scene','pose','adjust','door','ping','bye']);
const heroIds=new Set(['vale','rune','orla']);
const finite=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const {left,right,top,bottom}=settlementBounds;
const defined=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o??{},k)).map(k=>[k,o[k]]));

export function encodeWalkPacket(type,payload={}){
  if(!types.has(type))throw Error('Unknown co-op message');
  const data=JSON.stringify({v:1,type,payload});
  if(data.length>maxPacket)throw Error('Co-op message is too large');
  return data;
}
export function decodeWalkPacket(raw){
  if(typeof raw!=='string'||raw.length>maxPacket)return null;
  try{
    const o=JSON.parse(raw);
    return o&&o.v===1&&types.has(o.type)&&o.payload&&typeof o.payload==='object'&&!Array.isArray(o.payload)
      ?{type:o.type,payload:o.payload}:null;
  }catch{return null;}
}
export function readWalkPose(raw){
  if(!raw||!finite(raw.yaw,-7,7)||typeof raw.moving!=='boolean')return null;
  const space=raw.space??'town';
  if(space==='town'){
    if(!finite(raw.x,left,right)||!finite(raw.z,top,bottom))return null;
  }else if(space!=='cottage'||!Number.isFinite(raw.x)||!Number.isFinite(raw.z)||!cottageNavigation.clear(raw))return null;
  return {x:raw.x,z:raw.z,yaw:raw.yaw,moving:raw.moving,...(space==='cottage'?{space}:{})};
}
export function playerPose(eye,moving=false,space='town'){
  const trim=n=>Math.round(n*1000)/1000;
  if(!eye)return null;
  return readWalkPose({x:trim(eye.x),z:trim(eye.z),yaw:trim(eye.yaw),moving:!!moving,space});
}
export function readHostAvatar(raw){
  const p=readWalkPose(raw);
  return p&&heroIds.has(raw.hero)?{...p,hero:raw.hero}:null;
}
export const guestHero=host=>host==='orla'?'rune':'orla';
export const readGuestHero=raw=>raw==='orla'||raw==='rune'?raw:null;

export function spawnWalkGuest(nav){
  const point=nav.project({x:6.2,z:-.72});
  return {...point,yaw:-Math.PI/2,moving:false};
}
export function acceptedGuestPose(raw,last,seconds,nav){
  const next=readWalkPose(raw);
  if(!next||!last||!nav||next.space!==last.space)return null;
  const dt=Math.max(.08,Math.min(seconds,.65));
  if(Math.hypot(next.x-last.x,next.z-last.z)>dt*4.25+.1||!nav.clear(next)||!nav.lineClear(last,next))return null;
  return next;
}

// A door request only changes this visitor's in-memory pose. The host checks
// the visitor's own accepted location, and never applies a game interaction.
export function guestDoorTransition(state,remote,townNav,street,request){
  if(!remote||!townNav||!request||!finite(request.yaw,-7,7)||!finite(request.pitch,-.62,.62))return null;
  const eye={...remote,yaw:request.yaw,pitch:request.pitch};
  if(remote.space==='cottage'){
    if(!nearCottageExit(eye)||!street)return null;
    return {pose:{...street,...townNav.project(street),moving:false},street:null};
  }
  const door=cottageDoor(state,eye,townNav);
  if(!door)return null;
  return {pose:{x:.64,z:cottageRoom.spawn.z,yaw:cottageRoom.spawn.yaw,moving:false,space:'cottage'},
    street:{...eye,...door.door,moving:false}};
}

export function sharedTownFrame(state,village,running){
  const town=publicScene(state,village,running);
  // A view of the map, never the backing save or its trade inventory.
  town.trade={stock:[],cart:null,staffed:true};
  return {town,season:state.season,
    castle:state.realm.castle?defined(state.realm.castle,['version','lot','template','landmark','cursor','work','supplied','openings']):null,
    watch:state.realm.watch,
    lantern:state.realm.lanternFavor?defined(state.realm.lanternFavor,['carrying','completedDay']):null};
}
export function decodeSharedTown(raw){
  if(!raw||!seasons.includes(raw.season)||!Number.isInteger(raw.watch)||raw.watch<1||raw.watch>20)return null;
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
  frame.state.realm={watch,castle:safeCastle,lanternFavor:lantern,people:{},relics:{}};
  return frame;
}
