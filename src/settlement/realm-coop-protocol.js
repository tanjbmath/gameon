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

export const roomLabel='gameon-town-walk-v3';
export const roomPeerId=code=>'gameon-town-walk-v3-'+code;
export {normalizeCode};
const maxPacket=256000;
const types=new Set(['hello','accepted','declined','scene','pose','adjust','door','ping','bye']);
const heroIds=new Set(['vale','rune','orla']);
const finite=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const {left,right,top,bottom}=settlementBounds;
const defined=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o??{},k)).map(k=>[k,o[k]]));

export function encodeWalkPacket(type,payload={}){
  if(!types.has(type))throw Error('Unknown co-op message');
  const data=JSON.stringify({v:3,type,payload});
  if(data.length>maxPacket)throw Error('Co-op message is too large');
  return data;
}
export function decodeWalkPacket(raw){
  if(typeof raw!=='string'||raw.length>maxPacket)return null;
  try{
    const o=JSON.parse(raw);
    return o&&o.v===3&&types.has(o.type)&&o.payload&&typeof o.payload==='object'&&!Array.isArray(o.payload)
      ?{type:o.type,payload:o.payload}:null;
  }catch{return null;}
}
export function readWalkPose(raw){
  if(!raw||!finite(raw.yaw,-7,7)||typeof raw.moving!=='boolean')return null;
  const space=raw.space??'town';
  if(space==='town'){
    if(!finite(raw.x,left,right)||!finite(raw.z,top,bottom))return null;
  }else if(!Number.isFinite(raw.x)||!Number.isFinite(raw.z)||!sharedRoomLayout(space)?.nav.clear(raw))return null;
  return {x:raw.x,z:raw.z,yaw:raw.yaw,moving:raw.moving,...(space!=='town'?{space}:{})};
}
export function playerPose(eye,moving=false,space='town'){
  const trim=n=>Math.round(n*1000)/1000;
  if(!eye)return null;
  return readWalkPose({x:trim(eye.x),z:trim(eye.z),yaw:trim(eye.yaw),moving:!!moving,space});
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
export function acceptedGuestPose(raw,last,seconds,nav){
  const next=readWalkPose(raw);
  if(!next||!last||!nav||next.space!==last.space)return null;
  const dt=Math.max(.08,Math.min(seconds,.65));
  const length=Math.hypot(next.x-last.x,next.z-last.z);
  if(length>dt*4.25+.1||!nav.clear(next)||!nav.lineClear(last,next))return null;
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
  if(!remote||!townNav||!request||!finite(request.yaw,-7,7)||!finite(request.pitch,-.974,.974)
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

export function sharedTownFrame(state,village,running){
  const town=publicScene(state,village,running);
  // A view of the map, never the backing save or its trade inventory.
  town.trade={stock:[],cart:null,staffed:true};
  const visible=new Set(town.citizens.map(p=>p.id));
  const workLeads=Object.fromEntries(Object.keys(residentSkills).flatMap(d=>{
    const id=residentLead(state,d);
    return visible.has(id)?[[d,id]]:[];
  }));
  return {town,season:state.season,workLeads,rocks:visibleRockPatches(state),
    castle:state.realm.castle?defined(state.realm.castle,['version','lot','template','landmark','cursor','work','supplied','openings']):null,
    // Only visual milestones are sent. Mature towns can train past the
    // previous frame cap; rank above it adds no new guest scene art.
    watch:Math.min(20,state.realm.watch),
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
  const ids=new Set(frame.state.citizens.map(p=>p.id));
  const workLeads=Object.fromEntries(Object.keys(residentSkills).flatMap(d=>{
    const id=Object.hasOwn(raw.workLeads??{},d)&&raw.workLeads[d];
    return ids.has(id)?[[d,id]]:[];
  }));
  frame.state.realm={watch,castle:safeCastle,lanternFavor:lantern,people:{},relics:{},workLeads,forage:{patches:decodeRockPatches(raw.rocks,frame.state.time)}};
  return frame;
}
