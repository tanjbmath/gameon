import {mountSpeed,isResidentMount} from './resident-mounts.js';
import {restaurantObstacles} from './resident-restaurant.js';
import {westwatchObstacles,westwatchLadders} from './westwatch-layout.js';
import {raisedDoor,raisedDoorWalls,stepFloorOnDoors} from './raised-doors.js';
import {blocksScenery,sceneryTop} from './scenery-collision.js';
import {elevation} from './landscape.js';
import {footHeight,requestJump,traversalRoute,walkVertical,walkingHeight} from './resident-traversal.js';
import {landingBlocks,landingPhase} from './resident-landing.js';
import {homeBlocks} from './resident-home.js';
import { canopyObstacles,hasWalkThroughCanopy } from './hero-canopies.js';
import {touchLookDelta} from './pov-focus.js';
import {bindFloatingJoystick} from '../view/joystick.js';
import {makeNavigation} from './layout.js';
import {castleObstacles} from './medieval-castle.js';

const speed=3.5;
const pitchLimit=Math.PI*.31;
const twoPi=Math.PI*2;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

export function turnHero(eye,dx,dy){
  if(!Number.isFinite(dx)||!Number.isFinite(dy)||(!dx&&!dy))return false;
  eye.yaw=(eye.yaw-dx*.0042)%twoPi;
  eye.pitch=clamp(eye.pitch-dy*.0038,-pitchLimit,pitchLimit);
  return true;
}

export function moveHero(eye,vector,seconds,nav){
  if(!Number.isFinite(vector.x)||!Number.isFinite(vector.z)||!Number.isFinite(seconds)||seconds<=0)return false;
  const length=Math.hypot(vector.x,vector.z);
  if(length<.08)return false;
  const amount=speed*Math.min(seconds,.075)/Math.max(1,length);
  const sin=Math.sin(eye.yaw),cos=Math.cos(eye.yaw);
  const dx=(-vector.z*sin-vector.x*cos)*amount;
  const dz=(-vector.z*cos+vector.x*sin)*amount;
  const can=to=>nav.clear(to)&&nav.lineClear(eye,to)&&!(nav.sceneryBlocks?.(eye,to,elevation(to.x,to.z)+.26));
  const dest={x:eye.x+dx,z:eye.z+dz};
  if(can(dest)){eye.x=dest.x;eye.z=dest.z;return true;}
  // Slide along a building edge instead of pushing through it or stopping at
  // the first diagonal contact.
  let moved=false;
  if(Math.abs(dx)>1e-6&&can({x:dest.x,z:eye.z})){eye.x=dest.x;moved=true;}
  if(Math.abs(dz)>1e-6&&can({x:eye.x,z:dest.z})){eye.z=dest.z;moved=true;}
  return moved;
}

export function heroLayoutKey(s){
  return JSON.stringify([s.ownedPlots,s.buildings.map(p=>[p.id,p.kind,p.x,p.z,p.angle,p.era,p.finish,p.level]),
    s.jobs.filter(j=>!j.upgrade).map(j=>j.pose),s.realm.watch,Boolean(s.realm.training),s.realm.castle?.cursor,s.realm.castle?.openings,s.realm.residentHome,s.realm.landing?.z,landingPhase(s),s.realm.landing?.helped?s.realm.landing.path:null,s.realm.visitTraversal]);
}

export function heroGround(s){
  const canopies=s.buildings.filter(hasWalkThroughCanopy).flatMap(canopyObstacles);
  const stairs=s.buildings.map(raisedDoor).filter(Boolean),stairIds=new Set(stairs.map(d=>d.site.id));
  const places=s.buildings.filter(p=>!hasWalkThroughCanopy(p)&&!stairIds.has(p.id))
    .concat(s.jobs.filter(j=>!j.upgrade).map(j=>j.pose));
  const extras=castleObstacles(s).concat(westwatchObstacles(s),canopies,homeBlocks(s),landingBlocks(s),stairs.flatMap(raisedDoorWalls),restaurantObstacles(s));
  const nav=makeNavigation(places,s.ownedPlots,.36,extras);
  // Only restaurant guidance needs the extra scenery-aware survey. Normal
  // walking, jumping, NPC routes and existing jobs keep their original nav.
  // Regrowing bushes/rocks invalidate the guidance grid periodically, and
  // each line check tests their current physical height.
  let guidance=null,guidanceAt=-Infinity;
  nav.foodNavigation=()=>{
    if(!guidance||s.time-guidanceAt>=5||s.time<guidanceAt){
      guidanceAt=s.time;
      guidance=makeNavigation(places,s.ownedPlots,.36,extras,p=>sceneryTop(s,p,.19)<=elevation(p.x,p.z)+.26);
    }
    return guidance;
  };
  nav.watchLadders=westwatchLadders(s,nav);
  if(s.realm.visitTraversal)nav.visitTraversal=s.realm.visitTraversal;
  nav.stepFloor=(p,cap)=>stepFloorOnDoors(stairs,p,cap);
  nav.sceneryBlocks=(a,b,y)=>blocksScenery(s,a,b,y);
  nav.sceneryTop=(p,pad,cap)=>sceneryTop(s,p,pad,cap);
  return nav;
}

export function createHeroPOV({surface,joystick,state,canControl,changed,leave,interact,canTraverse=()=>false,traversalPaused=()=>false,routeChanged=()=>{},sensitivity=()=>1,lookMode=()=>{}}){
  const saved=new Map(),keys=new Set();
  let eye=null,nav=null,layout='',remaining=0,look=null,street=null,manual=null,route=null,seatSaved=null;
  const allowed=()=>Boolean(eye&&canControl());
  let touchMode=false,lockDenied=false,lockPending=false;
  const locked=()=>document.pointerLockElement===surface;
  const lockSupported=()=>typeof surface.requestPointerLock==='function'&&!lockDenied;
  const stick=bindFloatingJoystick({world:surface,joystick,canStart:()=>allowed()&&touchMode&&!manual&&!seatSaved,
    acceptPointer:event=>event.pointerType!=='mouse'});
  const turn=(dx,dy)=>turnHero(eye,dx*sensitivity(),dy*sensitivity());
  const walkingKeys=['KeyW','KeyA','KeyS','KeyD'];
  const turningKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  function releaseLook(event){
    if(event&&look?.pointer!==event.pointerId)return;
    const p=look?.pointer;
    look=null;
    if(p!=null&&surface.hasPointerCapture(p))surface.releasePointerCapture(p);
  }
  function reset(){keys.clear();stick.release();releaseLook();}
  function announceLook(){
    lookMode(touchMode?'touch':locked()?'locked':lockSupported()?'ready':'drag');
  }
  function unlock(){if(locked())document.exitPointerLock?.();}
  function failLock(){
    if(!lockPending)return;
    lockPending=false;lockDenied=true;announceLook();
  }
  function captureMouse(){
    if(!allowed()||touchMode||locked()||lockPending||!lockSupported())return false;
    lockPending=true;
    try{
      const request=surface.requestPointerLock();
      request?.catch(failLock);
      return true;
    }catch{
      failLock();
      return false;
    }
  }
  document.addEventListener('pointerlockchange',()=>{
    const isLocked=locked();
    lockPending=false;
    reset();
    if(isLocked&&(!allowed()||touchMode)){unlock();return;}
    if(eye)announceLook();
  });
  document.addEventListener('pointerlockerror',failLock);
  document.addEventListener('mousemove',event=>{
    if(!locked()||touchMode||!allowed())return;
    const dx=clamp(event.movementX,-160,160),dy=clamp(event.movementY,-160,160);
    if(turn(dx,dy))changed();
  });
  surface.addEventListener('pointerdown',event=>{
    if(!allowed()||look||event.button!==0)return;
    if(touchMode&&event.pointerType==='mouse')return;
    if(!touchMode&&(locked()||captureMouse()))return;
    const box=surface.getBoundingClientRect();
    if(touchMode&&event.clientX<box.left+box.width/2)return;
    look={pointer:event.pointerId,x:event.clientX,y:event.clientY};
    surface.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  surface.addEventListener('pointermove',event=>{
    if(look?.pointer!==event.pointerId||!allowed())return;
    const raw=[event.clientX-look.x,event.clientY-look.y];
    const delta=touchMode?touchLookDelta(...raw,surface.clientWidth,surface.clientHeight):raw;
    if(turn(...delta))changed();
    look.x=event.clientX;look.y=event.clientY;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,releaseLook);
  surface.addEventListener('contextmenu',event=>event.preventDefault());
  document.addEventListener('keydown',event=>{
    if(!allowed()||event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.code==='Escape'){event.preventDefault();if(locked()){reset();unlock();}else leave();return;}
    if(event.code==='Space'&&verticalAllowed()&&!/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName??'')&& !event.target?.isContentEditable){event.preventDefault();if(!event.repeat)jump();return;}
    if(event.code==='KeyE'&&interact&&!manual){event.preventDefault();if(!event.repeat)interact();return;}
    if((manual||seatSaved)&&walkingKeys.includes(event.code)){event.preventDefault();return;}
    if(![...walkingKeys,...turningKeys].includes(event.code))return;
    event.preventDefault();keys.add(event.code);
  });
  document.addEventListener('keyup',event=>keys.delete(event.code));
  function suspend(){reset();unlock();}
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
  const verticalAllowed=()=>allowed()&&!street&&!manual&&!seatSaved&&canTraverse()&&!traversalPaused();
  function jump(){return verticalAllowed()&&!eye.mount&&requestJump(eye);}
  function publishRoute(next){if(route?.x===next?.x&&route?.z===next?.z&&route?.towers?.map(x=>x.tower).join()===next?.towers?.map(x=>x.tower).join())return;route=next;routeChanged(route);}
  function refresh(){
    const signature=heroLayoutKey(state);
    if(signature===layout&&nav)return;
    layout=signature;
    nav=heroGround(state);
    publishRoute(traversalRoute(nav));
    if(nav.clear(eye))return;
    const p=nav.project(eye);
    eye.x=p.x;eye.z=p.z;delete eye.footY;delete eye.vy;eye.grounded=true;eye.climbing=false;
    changed();
  }
  return {
    jump,
    get seated(){return Boolean(seatSaved);},
    sit(pose){
      if(!eye||eye.mount||manual||seatSaved||!nav?.clear(eye)||!Number.isFinite(pose.eyeY))return null;
      reset();seatSaved=eye;eye={...eye,...pose,seated:true,pitch:-.08,seatAnchor:{x:seatSaved.x,z:seatSaved.z},seatFacing:pose.yaw};changed();return eye;
    },
    stand(){
      if(!seatSaved)return eye;
      reset();const yaw=eye.yaw,pitch=eye.pitch;
      eye=seatSaved;seatSaved=null;eye.yaw=yaw;eye.pitch=pitch;
      if(!street){layout='';refresh();}
      changed();return eye;
    },
    get route(){return route;},
    get pose(){return eye;},
    get navigation(){return nav;},
    enter(id,{touch=false}={}){
      reset();touchMode=touch;lockDenied=false;lockPending=false;
      eye=saved.get(id)??{id,x:3.8,z:-.48,yaw:1.45,pitch:-.08};
      saved.set(id,eye);
      layout='';remaining=.4;refresh();announceLook();
      return eye;
    },
    enterSpace(start,interiorNav){
      if(seatSaved||!eye||eye.mount||street||!interiorNav.clear(start))return null;
      reset();street=eye;
      eye={...start,id:street.id};nav=interiorNav;
      changed();return eye;
    },
    updateSpaceNavigation(interiorNav){if(street&&eye&&interiorNav.clear(seatSaved??eye))nav=interiorNav;},
    leaveSpace(){
      if(!street)return eye;
      if(seatSaved)this.stand();
      reset();eye=street;street=null;
      layout='';remaining=.4;nav=null;refresh();
      changed();return eye;
    },
    spectate(){
      if(!eye||manual)return eye;
      if(seatSaved)this.stand();
      reset();manual=eye;
      eye={...eye,spectating:true};
      changed();return eye;
    },
    resume(){
      if(!manual)return eye;
      reset();eye=manual;manual=null;
      if(!street){layout='';remaining=.4;refresh();}
      changed();return eye;
    },
    captureMouse,suspend,
    exit(){if(seatSaved)this.stand();eye=null;nav=null;street=null;manual=null;layout='';lockPending=false;suspend();},
    tick(seconds){
      if(!allowed()||!seconds)return null;
      const dt=Math.min(seconds,.075);
      if(!street&&!manual&&!seatSaved){remaining-=dt;if(remaining<=0){remaining=.4;refresh();}}
      const v={x:stick.vector.x+Number(keys.has('KeyD'))-Number(keys.has('KeyA')),
        z:stick.vector.z+Number(keys.has('KeyS'))-Number(keys.has('KeyW'))};
      const turned=turnHero(eye,145*dt*(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))),
        145*dt*(Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))));
      const {x,z}=eye;
      let moved=false;
      if(verticalAllowed()){
        const length=Math.hypot(v.x,v.z),ride=isResidentMount(eye.mount),a=length<.08?0:speed*mountSpeed(eye.mount)*dt/Math.max(1,length);
        const sin=Math.sin(eye.yaw),cos=Math.cos(eye.yaw);
        const dx=(-v.z*sin-v.x*cos)*a,dz=(-v.z*cos+v.x*sin)*a;
        const north=ride?0:dt>0?-dz/(speed*dt):0;
        const h=footHeight(eye);
        const steps=Math.ceil(dt/.018);
        for(let i=0;i<steps;i++)walkVertical(eye,dx/steps,dz/steps,dt/steps,nav,route,north);
        moved=eye.x!==x||eye.z!==z||Math.abs(footHeight(eye)-h)>.0001;
      }else if(!manual&&!seatSaved){
        if(!street&&Number.isFinite(eye.footY)){
          delete eye.footY;delete eye.vy;eye.grounded=true;eye.climbing=false;changed();
        }
        moved=moveHero(eye,v,dt,nav);
      }
      if(eye.mount&&(eye.grounded===false||eye.climbing||Math.abs(footHeight(eye)-walkingHeight(eye.x,eye.z))>.46))delete eye.mount;
      if(turned||moved)changed();
      return {distance:Math.hypot(eye.x-x,eye.z-z),dt};
    },
  };
}
