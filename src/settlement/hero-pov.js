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
  const can=to=>nav.clear(to)&&nav.lineClear(eye,to);
  const dest={x:eye.x+dx,z:eye.z+dz};
  if(can(dest)){eye.x=dest.x;eye.z=dest.z;return true;}
  // Slide along a building edge instead of pushing through it or stopping at
  // the first diagonal contact.
  let moved=false;
  if(Math.abs(dx)>1e-6&&can({x:dest.x,z:eye.z})){eye.x=dest.x;moved=true;}
  if(Math.abs(dz)>1e-6&&can({x:eye.x,z:dest.z})){eye.z=dest.z;moved=true;}
  return moved;
}

function worldLayout(s){
  return JSON.stringify([s.ownedPlots,s.buildings.map(p=>[p.id,p.kind,p.x,p.z,p.angle]),
    s.jobs.filter(j=>!j.upgrade).map(j=>j.pose),s.realm.castle?.cursor,s.realm.castle?.openings]);
}

export function heroGround(s){
  const places=s.buildings.concat(s.jobs.filter(j=>!j.upgrade).map(j=>j.pose));
  return makeNavigation(places,s.ownedPlots,.36,castleObstacles(s));
}

export function createHeroPOV({surface,joystick,state,canControl,changed,leave,interact}){
  const saved=new Map(),keys=new Set();
  let eye=null,nav=null,layout='',remaining=0,look=null,street=null;
  const allowed=()=>Boolean(eye&&canControl());
  const stick=bindFloatingJoystick({world:surface,joystick,canStart:allowed});
  const walkingKeys=['KeyW','KeyA','KeyS','KeyD'];
  const turningKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  function releaseLook(event){
    if(event&&look?.pointer!==event.pointerId)return;
    const p=look?.pointer;
    look=null;
    if(p!=null&&surface.hasPointerCapture(p))surface.releasePointerCapture(p);
  }
  function reset(){keys.clear();stick.release();releaseLook();}
  surface.addEventListener('pointerdown',event=>{
    if(!allowed()||look||event.button!==0)return;
    const box=surface.getBoundingClientRect();
    if(event.clientX<box.left+box.width/2)return;
    look={pointer:event.pointerId,x:event.clientX,y:event.clientY};
    surface.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  surface.addEventListener('pointermove',event=>{
    if(look?.pointer!==event.pointerId||!allowed())return;
    if(turnHero(eye,event.clientX-look.x,event.clientY-look.y))changed();
    look.x=event.clientX;look.y=event.clientY;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,releaseLook);
  surface.addEventListener('contextmenu',event=>event.preventDefault());
  document.addEventListener('keydown',event=>{
    if(!allowed()||event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.code==='Escape'){event.preventDefault();leave();return;}
    if(event.code==='KeyE'&&interact){event.preventDefault();if(!event.repeat)interact();return;}
    if(![...walkingKeys,...turningKeys].includes(event.code))return;
    event.preventDefault();keys.add(event.code);
  });
  document.addEventListener('keyup',event=>keys.delete(event.code));
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  function refresh(){
    const signature=worldLayout(state);
    if(signature===layout&&nav)return;
    layout=signature;
    nav=heroGround(state);
    if(nav.clear(eye))return;
    const p=nav.project(eye);
    eye.x=p.x;eye.z=p.z;
    changed();
  }
  return {
    get pose(){return eye;},
    get navigation(){return nav;},
    enter(id){
      reset();
      eye=saved.get(id)??{id,x:3.8,z:-.48,yaw:1.45,pitch:-.08};
      saved.set(id,eye);
      layout='';remaining=.4;refresh();
      return eye;
    },
    enterSpace(start,interiorNav){
      if(!eye||street||!interiorNav.clear(start))return null;
      reset();street=eye;
      eye={...start,id:street.id};nav=interiorNav;
      changed();return eye;
    },
    leaveSpace(){
      if(!street)return eye;
      reset();eye=street;street=null;
      layout='';remaining=.4;nav=null;refresh();
      changed();return eye;
    },
    exit(){reset();eye=null;nav=null;street=null;layout='';},
    tick(seconds){
      if(!allowed()||!seconds)return null;
      const dt=Math.min(seconds,.075);
      if(!street){remaining-=dt;if(remaining<=0){remaining=.4;refresh();}}
      const v={x:stick.vector.x+Number(keys.has('KeyD'))-Number(keys.has('KeyA')),
        z:stick.vector.z+Number(keys.has('KeyS'))-Number(keys.has('KeyW'))};
      const turned=turnHero(eye,145*dt*(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))),
        145*dt*(Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))));
      const {x,z}=eye;
      const moved=moveHero(eye,v,dt,nav);
      if(turned||moved)changed();
      return {distance:Math.hypot(eye.x-x,eye.z-z),dt};
    },
  };
}
