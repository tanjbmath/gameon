import {fitDirectionGuide} from './direction-guide.js';
import {handoffCue,residentJobCue,residentJobCarry} from './resident-job-art.js';
import {abandonResidentJob,canUseJobTarget,finishResidentClass,finishResidentStep,residentDistrictName,residentJobs,residentJobTarget} from './resident-jobs.js';
import {classroomSeat} from './resident-class.js';
import {makeClassPanel} from './resident-class-panel.js';
import {recordVisitJob} from './resident-visit-work.js';
import {pickPOVTarget} from './pov-focus.js';
import './resident.css';
import {readResidentAppearance} from './resident-profile.js';
import './realm.css';
import './realm-coop.css';
import './resident-hud.css';
import {nickname,readVisitName,saveVisitName} from './realm-coop-name.js';
import {prepareSharedRoom,resolveSharedRoom,visitDoorTarget} from './realm-coop-rooms.js';
import {createCitizens} from './citizens.js';
import {createSettlementView} from './view.js';
import {createHeroPOV} from './hero-pov.js';
import {frontier} from './realm-view.js';
import {layoutKey} from './visit-protocol.js';
import {createRealmCoop} from './realm-coop-network.js';
import {decodeSharedTown,normalizeCode,playerPose,readGuestHero,readHostAvatar,readWalkPose} from './realm-coop-protocol.js';
import {loadPOVControls,storePOVControls,povControlPreferences} from './pov-focus.js';
import {usesTouchPOV,showRotatePrompt} from './pov-device.js';

// Visits never open the host's save or tick its production. Guest wages
// are recorded separately on the guest's device and applied to their own town.
const world=document.getElementById('settlement-world');
const loading=document.getElementById('loading');
loading.hidden=true;
world.setAttribute('aria-label','First-person view in your friend’s town');
document.body.replaceChildren(world,loading);
document.body.insertAdjacentHTML('beforeend',`
  <main id="coop-guest-intro">
    <section class="plate" aria-labelledby="guest-title">
      <h1 id="guest-title">Visit a friend</h1>
      <p id="guest-state" role="status">Enter the room code from your friend.</p>
      <form id="guest-join">
        <label>Room code<input id="coop-room" maxlength="14" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>
        <label class="coop-nickname">Nickname <small>(optional)</small>
          <input id="coop-guest-name" maxlength="40" autocomplete="off" spellcheck="false" placeholder="Guest">
          <small>Pick a short name to show your host.</small>
        </label>
        <div class="coop-controls"><button class="primary" type="submit">Request to join</button></div>
      </form>
      <div class="coop-guest-actions">
        <button class="primary" id="guest-start" hidden>Walk in first person</button>
        <button id="guest-cancel" hidden>Cancel request</button>
        <a id="guest-home" href="./">Return to my town</a>
      </div>
      <p class="coop-small">Explore or earn wages from jobs. Only your own purse and skills change.</p>
    </section>
  </main>
  <section id="hero-pov" aria-label="Guest first-person controls" hidden>
    <div id="pov-surface" aria-hidden="true"></div>
    <div class="pov-head"><div class="pov-identity"><span id="guest-location" class="plate">Guest · First person</span><span class="plate" id="coop-visit-note" role="status" hidden></span></div>
      <div class="pov-actions"><button class="plate" id="guest-work">Work</button><button class="plate" id="guest-settings" aria-controls="pov-settings" aria-expanded="false">Look settings</button>
      <button class="plate" id="guest-exit">Leave visit</button></div></div>
    <div class="plate" id="pov-settings" hidden>
      <label for="guest-speed">Look speed <output id="guest-speed-value" for="guest-speed"></output></label>
      <input id="guest-speed" type="range" min="55" max="160" step="5" value="100">
      <label class="pov-check"><input type="checkbox" id="guest-no-rotate"> Skip the rotate reminder</label>
      <button id="guest-settings-done">Done</button>
    </div>
    <p class="plate" id="resident-job-guide" hidden></p>
    <p class="plate" id="guest-door-note" role="status" hidden></p>
    <span id="guest-door-focus" aria-hidden="true" hidden></span>
    <button id="pov-interact" class="plate" type="button" hidden>Open door</button>
    <span class="plate coop-remote-tag" id="host-tag" aria-hidden="true" hidden>Host</span>
    <div id="pov-stick" aria-hidden="true"><i></i></div><p class="pov-tip" id="pov-tip"></p>
    <div id="pov-rotate" role="dialog" aria-modal="true" aria-labelledby="guest-rotate-title" hidden>
      <div class="plate"><h2 id="guest-rotate-title">Turn your device sideways</h2>
      <p>Move with your left thumb. Drag to look with your right thumb.</p>
      <button id="guest-portrait">Continue in portrait</button></div>
    </div>
  </section>`);

const el=id=>document.getElementById(id),shell=el('coop-guest-intro'),hud=el('hero-pov');
const query=new URLSearchParams(location.search);
const nameField=el('coop-guest-name');
let ownName=readVisitName(),hostName='';
const ownLook=readResidentAppearance();
nameField.value=ownName;
const room=el('coop-room'),path=new URL('.',location.href);
room.value=normalizeCode(query.get('room'))??'';
if(query.has('room')){
  // Remove invitation codes from the address bar before loading scene assets.
  query.delete('room');const clean=new URL(location.href);clean.search=query.toString();history.replaceState(null,'',clean.href);
}
let state=null,village=null,view=null,controller=null,latest=null,building=false,spawn=null,avatar='',active=false;
let inside=false,doorPending=null,doorTimer=null,requestId=0,doorNoteUntil=0;
let remote=null,hostKnown=false,targets=new Map(),layout='',running=false,targetClock=0,lastFrame=0,lastPose='',sentAt=0,walking=false;
let preference=loadPOVControls(),touch=false,settings=false,leaving=false,autoHome=null;
const portrait=matchMedia('(orientation: portrait)'),rotate=el('pov-rotate'),settingsPanel=el('pov-settings');
const message=text=>{el('guest-state').textContent=text;};
const visitPurse={gold:0,job:null,skills:{}};
const localWorkState=()=>({buildings:state.buildings,realm:{residentWork:visitPurse}});
function visitorRecipient(nav){
  const job=visitPurse.job,definition=residentJobs[job?.id];
  if(!definition?.steps[job.index]?.handoff)return null;
  const id=state.realm.workLeads?.[definition.district];
  const person=village.people.find(p=>p.id===id);
  if(person){
    const appearance=village.visual(person);
    if(!appearance.hidden&&!appearance.sleeping&&!person.away&&nav.clear(person))return person;
  }
  // Older snapshots and Westwatch may not expose an NPC. The host district's
  // explicit visitor hand-in station is the available handover in that case.
  const waiting=residentJobTarget(localWorkState(),nav);
  return waiting?.stand?{...waiting.stand,id:'visitor-desk-'+definition.district,name:residentDistrictName(definition.district)+' visitor desk'}:null;
}
let lastWorkAt=-Infinity,workBusy=false,earnedHere=0;
const workDialog=document.createElement('dialog');
workDialog.id='guest-work-board';
workDialog.setAttribute('aria-labelledby','guest-work-title');
workDialog.innerHTML='<div class="home-heading"><h2 id="guest-work-title">Visitor jobs</h2><button data-close aria-label="Close jobs">×</button></div><div class="home-menu-content"><p></p><div class="personal-catalog"></div></div>';
document.body.append(workDialog);
fitDirectionGuide(document.querySelector('#hero-pov'));
const board=workDialog.querySelector('.personal-catalog'),counter=workDialog.querySelector('p');
workDialog.querySelector('[data-close]').onclick=()=>workDialog.close();
function showWork(){
  if(!active||workBusy)return;
  controller.suspend();board.replaceChildren();
  counter.textContent=earnedHere+' gold earned for your own purse on this visit.';
  if(visitPurse.job){
    const cancel=document.createElement('button');cancel.textContent='Leave current job';
    cancel.onclick=()=>{abandonResidentJob(localWorkState());workDialog.close();};board.append(cancel);
  }else for(const [id,job] of Object.entries(residentJobs).filter(([,job])=>!job.level&&!job.solo)){
    const row=document.createElement('article'),text=document.createElement('strong'),cost=document.createElement('small'),action=document.createElement('button');
    text.textContent=job.title+' · '+residentDistrictName(job.district);cost.textContent=job.wage+' gold';action.textContent='Start';
    action.setAttribute('aria-label','Start '+job.title);
    action.disabled=id==='classwork'&&!state.buildings.some(site=>site.kind==='school');
    action.onclick=()=>{
      visitPurse.job={id,index:0};
      if(id==='mine')view.resetMiningVisual();
      workDialog.close();doorNotice('Follow the job marker.');
    };
    row.append(text,cost,action);board.append(row);
  }
  workDialog.showModal();
}
const classPanel=makeClassPanel({
  ended(){if(active&&inside)view.setHeroPOV(controller.pose);},
  completed(result){
    if(!active||!inside)return null;
    return finishResidentClass(localWorkState(),result);
  },
});
async function payVisit(id){
  workBusy=true;
  try{
    const paid=await recordVisitJob(id);
    if(paid?.wage){earnedHere+=paid.wage;doorNotice('Job done! '+paid.wage+' gold for your own purse.');}
    else doorNotice(paid?.error??'No wages were recorded.');
    return paid;
  }finally{workBusy=false;}
}
function workTarget(){
  if(!active||settings||workBusy||workDialog.open||classPanel.dialog.open||!rotate.hidden||!controller?.pose||!visitPurse.job)return null;
  const eye=controller.pose,nav=controller.navigation;
  if(inside){
    const seat=visitPurse.job.id==='classwork'&&visitPurse.job.index===0&&classroomSeat(inside.site,inside.room,eye,nav);
    return seat?pickPOVTarget(eye,[{label:'Sit for arithmetic',point:seat.focus,lift:.82,seat}],view.projectPOV):null;
  }
  const target=residentJobTarget(localWorkState(),nav,visitorRecipient(nav));
  if(!canUseJobTarget(target,eye,nav))return null;
  const near=Math.hypot(eye.x-target.focus.x,eye.z-target.focus.z)<.45;
  const point=near?{x:eye.x+Math.sin(eye.yaw),z:eye.z+Math.cos(eye.yaw)}:target.focus;
  return pickPOVTarget(eye,[{label:target.label,point,lift:target.handoff?1.42:1.05,target}],view.projectPOV);
}
function visitorInteract(){
  const work=workTarget();
  if(!work){void openDoor();return;}
  if(work.seat){
    const {spot,focus}=work.seat;controller.suspend();
    view.setHeroPOV({...controller.pose,...spot,yaw:Math.atan2(focus.x-spot.x,focus.z-spot.z),pitch:-.23,eyeY:1.12,seated:true});
    classPanel.open();return;
  }
  const now=performance.now();if(now-lastWorkAt<380)return;
  const step=work.target;
  const nav=controller.navigation;
  const result=finishResidentStep(localWorkState(),step,controller.pose,nav,visitorRecipient(nav));
  if(result){
    lastWorkAt=now;
    const cue=step.handoff?handoffCue(step.carry):residentJobCue(step.id,step.index);
    if(cue)view.residentGesture(cue,step.focus,controller.pose);
    if(result.wage)void payVisit(step.id);
  }
}
function updateWorkGuide(eye,nav){
  const guide=el('resident-job-guide'),job=visitPurse.job;
  if(!job||!eye||!nav){guide.hidden=true;view.setResidentJobStation(null);return;}
  const target=!inside&&residentJobTarget(localWorkState(),nav,visitorRecipient(nav));view.setResidentJobStation(target||null);
  guide.hidden=false;
  if(!target){guide.textContent=job.id==='classwork'&&job.index===0?'Sit at a classroom desk':'Head outside to finish '+residentJobs[job.id].title;return;}
  const dx=target.stand.x-eye.x,dz=target.stand.z-eye.z;
  const angle=Math.atan2(dx,dz)-eye.yaw;
  const arrow=['↑','↗','→','↘','↓','↙','←','↖'][((Math.round(angle/(Math.PI/4))%8)+8)%8];
  guide.textContent=Math.hypot(dx,dz)>2?arrow+' '+target.spot+' · '+Math.ceil(Math.hypot(dx,dz))+' m':target.label+' · '+(target.index+1)+'/'+target.total;
}
function leave(){
  leaving=true;clearTimeout(autoHome);
  session.stop();location.assign(path);
}
function doorTarget(){
  if(!active||settings||!rotate.hidden||!controller?.pose)return null;
  return visitDoorTarget(state,controller.pose,controller.navigation,view.hasTownDoor,inside?.space);
}
function updateVisitNote(){
  const note=el('coop-visit-note');
  const where=remote?.space&&remote.space!==inside?.space?resolveSharedRoom(state,remote.space):null;
  const copy=!remote?'Waiting for host to walk':where?'Host is inside '+where.name:'';
  note.textContent=copy;note.hidden=!copy;
}
function doorNotice(copy){
  const note=el('guest-door-note');note.textContent=copy;note.hidden=!copy;
  doorNoteUntil=performance.now()+3500;
}
async function openDoor(){
  if(doorPending)return;
  const target=doorTarget();
  if(!target)return;
  const request=++requestId,space=target.space;
  doorPending={request,space,sent:false};
  doorNotice('Opening the door…');
  try{
    if(!inside){
      const room=resolveSharedRoom(state,space);
      if(!room)throw Error('Room not available');
      const scene=await prepareSharedRoom(view,room);
      if(doorPending?.request!==request)return;
      Object.assign(doorPending,{room,scene});
    }
    const eye=controller?.pose;
    if(!active||!eye||doorPending?.request!==request)return;
    if(doorTarget()?.space!==space){doorPending=null;doorNotice('Face the door and try again.');return;}
    if(!session.door({request,space,yaw:eye.yaw,pitch:eye.pitch})){
      doorPending=null;doorNotice('The door didn’t open. Try again.');return;
    }
    doorPending.sent=true;
    doorTimer=setTimeout(()=>session.stop('The visit lost its connection at the door.'),10000);
  }catch{
    if(doorPending?.request===request){doorPending=null;doorNotice('This room couldn’t open. Try again.');}
  }
}
function showSettings(open){
  settings=open;settingsPanel.hidden=!open;
  el('guest-settings').setAttribute('aria-expanded',String(open));
  if(open){controller?.suspend();el('guest-speed').value=preference.sensitivity;el('guest-no-rotate').checked=preference.portrait;
    el('guest-no-rotate').disabled=!touch;el('guest-speed-value').textContent=preference.sensitivity+'%';el('guest-speed').focus();}
  else if(active)el('guest-settings').focus();
}
function remember(values){
  preference=povControlPreferences({...preference,...values});
  storePOVControls(preference);
  el('guest-speed-value').textContent=preference.sensitivity+'%';
}
function syncRotate(){
  const show=active&&showRotatePrompt({touch,portrait:portrait.matches,continued:preference.portrait});
  if(show&&!settingsPanel.hidden)showSettings(false);
  if(show)controller?.suspend();
  rotate.hidden=!show;
  for(const child of hud.children)if(child!==rotate)child.inert=show;
  if(show)el('guest-portrait').focus();
}
function lookMode(mode){
  hud.classList.toggle('pov-mouse',mode!=='touch');
  el('pov-tip').textContent={touch:'Left joystick to move · Drag right side to look',locked:'WASD move · Mouse look · Esc frees cursor',
    ready:'WASD move · Click to capture mouse',drag:'WASD move · Drag to look'}[mode];
}
function roster(frame,first=false){
  const next=frame.state,key=layoutKey(next);
  const changed=first||key!==layout;
  if(!first){const realm=state.realm;Object.assign(realm,next.realm);Object.assign(state,next,{realm});}
  if(changed){layout=key;village.rebuild();}
  const records=new Map(next.citizens.map(p=>[p.id,p]));
  const seen=new Map();
  for(const person of village.people){
    const record=records.get(person.id);
    if(!record)continue;
    const {x,z,facing,...motion}=record;
    if(changed||Math.hypot(person.x-x,person.z-z)>5||village.visual(person).hidden)Object.assign(person,{x,z,facing});
    Object.assign(person,motion);
    seen.set(person.id,{x,z,facing});
  }
  targets=seen;running=frame.running;targetClock=next.time;
  view?.invalidate();
  if(active)updateVisitNote();
}
async function load(frame){
  if(building||state)return;
  building=true;state=frame.state;
  try{
    village=createCitizens(state,()=>.45);
    roster(frame,true);
    const front=frontier(state);
    view=await createSettlementView(world,state,village,{extension:front,showPlayerAvatar:false,visitScenery:true});
    if(session.status().stage!=='connected')return;
    if(latest!==frame)roster(latest);
    view.setCoopAvatar(remote);
    controller=createHeroPOV({surface:el('pov-surface'),joystick:el('pov-stick'),state,
      canControl:()=>active&&!settings&&!doorPending&&!workDialog.open&&!classPanel.dialog.open&&rotate.hidden&&!document.hidden,
      changed:()=>view.invalidate(),leave,interact:visitorInteract,
      sensitivity:()=>preference.sensitivity/100,lookMode});
    el('guest-start').hidden=false;
    message('Your host let you in. You’re ready to walk.');
  }catch(error){
    console.warn('Could not open the shared town',error);
    session.stop('Could not open this town. Your own save was not changed.');
  }
}
function render(now){
  if(!active||session.status().stage!=='connected')return;
  if(lastFrame&&now-lastFrame<28){requestAnimationFrame(render);return;}
  const dt=Math.min(.08,Math.max(0,(now-(lastFrame||now))/1000));lastFrame=now;
  if(session.status().stage!=='connected')return;
  for(const person of village.people){
    const target=targets.get(person.id);
    if(!target)continue;
    const a=1-Math.exp(-dt*7);
    person.x+=(target.x-person.x)*a;person.z+=(target.z-person.z)*a;
    const delta=target.facing-person.facing;person.facing+=Math.atan2(Math.sin(delta),Math.cos(delta))*a;
  }
  controller&&(!document.hidden||controller.suspend());
  const step=controller.tick(dt);
  walking=(step?.distance??0)>.002;
  if(running)state.time=Math.min(state.time+dt,targetClock+1.2);
  view.setResidentCarry(!inside?residentJobCarry(visitPurse.job):null);
  view.render(running?dt:0,active,dt,step);
  if(active){
    const other=view.coopPoint(),eye=controller.pose,nav=controller.navigation;
    const door=doorTarget(),focus=el('guest-door-focus'),button=el('pov-interact');
    const job=workTarget();
    const at=job?.at??(door&&!doorPending?view.projectPOV(door.focus.x,door.focus.z,door.lift??1.32):null);
    button.textContent=job?.label??'Open door';
    updateWorkGuide(eye,nav);
    button.hidden=focus.hidden=!at?.visible;
    if(!focus.hidden)focus.style.translate=Math.round(at.x)+'px '+Math.round(at.y)+'px';
    if(!doorPending&&now>doorNoteUntil)el('guest-door-note').hidden=true;
    const pos=other&&eye&&nav&&inside?.space===other.space&&Math.hypot(eye.x-other.x,eye.z-other.z)<18&&nav.lineClear(eye,other)
      ?view.projectPOV(other.x,other.z,2.04):null;
    const tag=el('host-tag');
    tag.hidden=!pos?.visible;
    if(!tag.hidden)tag.style.translate='calc('+Math.round(pos.x)+'px - 50%) '+Math.round(pos.y)+'px';
  }
  requestAnimationFrame(render);
}
const session=createRealmCoop({
  guestName:()=>ownName,guestLook:()=>ownLook,
  status({stage}){
    el('guest-join').hidden=stage!=='idle';
    el('guest-cancel').hidden=!['connecting','waiting'].includes(stage);
    if(stage==='connecting')message('Connecting to your friend…');
    if(stage==='waiting')message('Waiting for your host to let you in…');
  },
  ended(role,reason){
    if(leaving)return;
    const completed=Boolean(state||spawn);
    clearTimeout(doorTimer);doorPending=null;inside=false;view?.setCottage(null);
    if(classPanel.dialog.open)classPanel.dialog.close();if(workDialog.open)workDialog.close();
    active=false;controller?.exit();hud.hidden=true;shell.hidden=false;
    el('guest-start').hidden=true;el('guest-join').hidden=completed;
    message(reason||(completed?'The visit ended. Returning to your town.':'Enter a room code to try again.'));
    if(completed)autoHome=setTimeout(leave,4000);
  },
  joined(payload){
    const character=readGuestHero(payload.guest),point=readWalkPose(payload.spawn);
    if(!character||!point)return session.stop('This invitation is not compatible.');
    avatar=character;spawn=point;hostName=nickname(payload.name);
    el('host-tag').textContent=hostName||'Host';
    el('guest-cancel').hidden=true;
    message('Loading your friend’s town…');
  },
  frame(raw){
    const decoded=decodeSharedTown(raw);
    if(!decoded||!spawn)return session.stop('Could not read the shared town.');
    latest=decoded;
    if(!state)void load(decoded);
    else if(view)roster(decoded);
  },
  pose(payload){
    const previous=remote;
    remote=payload.avatar===null?null:readHostAvatar(payload.avatar);
    if(Boolean(previous)!==Boolean(remote)||previous?.space!==remote?.space||!hostKnown){
      hostKnown=true;updateVisitNote();
    }
    view?.setCoopAvatar(remote);
  },
  adjust(payload){
    const approved=readWalkPose(payload.pose);
    let pose=controller?.pose;
    if(!approved||!pose)return;
    let opened=null;
    if(payload.request!==undefined){
      if(doorPending?.request!==payload.request)return;
      opened=doorPending;
      clearTimeout(doorTimer);doorPending=null;
      if(!payload.opened){doorNotice('Move close and face an openable door.');return;}
      doorNotice('');
    }
    const changed=approved.space!==inside?.space;
    if(changed){
      if(approved.space){
        if(inside||opened?.space!==approved.space||!opened.scene||!opened.room)return session.stop('This room couldn’t open.');
        const {room,scene}=opened;
        pose=controller.enterSpace({...approved,pitch:room.spawn.pitch},room.nav);
        if(!pose)return session.stop('This room couldn’t open.');
        inside=room;
        view.setCottage(scene,room.space);
      }else{
        if(classPanel.dialog.open)classPanel.dialog.close();
        pose=controller.leaveSpace();
        inside=false;
        view.setCottage(null);
        if(!opened){clearTimeout(doorTimer);doorPending=null;doorNotice('That room changed. You’re back on the street.');}
      }
      view.setHeroPOV(pose);
      el('guest-location').textContent=(ownName||'Guest')+(inside?' · '+inside.name:' · First person');
      updateVisitNote();
    }
    pose.x=approved.x;pose.z=approved.z;
    if(changed)pose.yaw=approved.yaw;
    view.invalidate();
  },
  tick(now){
    if(!active)return;
    if(doorPending?.sent)return;
    const data=playerPose(controller.pose,walking,inside?.space??'town');
    const key=JSON.stringify(data);
    if(data&&(key!==lastPose||now-sentAt>1400)&&session.pose({avatar:data})){lastPose=key;sentAt=now;}
  }
});
el('guest-join').addEventListener('submit',e=>{
  e.preventDefault();
  ownName=saveVisitName(nameField.value);nameField.value=ownName;
  void session.join(room.value);
});
el('guest-cancel').onclick=()=>session.stop('Request cancelled.');
el('guest-start').onclick=e=>{
  if(!controller||!spawn||session.status().stage!=='connected')return;
  touch=usesTouchPOV({pointer:e.pointerType,coarse:matchMedia('(pointer:coarse)').matches,
    touchPoints:navigator.maxTouchPoints,mobile:navigator.userAgentData?.mobile,agent:navigator.userAgent,platform:navigator.platform});
  active=true;shell.hidden=true;hud.hidden=false;
  el('guest-location').textContent=(ownName||'Guest')+' · First person';
  const pose=controller.enter(avatar,{touch});
  Object.assign(pose,{x:spawn.x,z:spawn.z,yaw:spawn.yaw,pitch:-.08,look:ownLook});
  view.setHeroPOV(pose);syncRotate();
  lastFrame=0;requestAnimationFrame(render);
  if(!touch)controller.captureMouse();
};
el('guest-settings').onclick=()=>showSettings(!settings);
el('guest-settings-done').onclick=()=>showSettings(false);
settingsPanel.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();showSettings(false);}};
el('guest-speed').oninput=e=>remember({sensitivity:Number(e.target.value)});
el('guest-no-rotate').onchange=e=>remember({portrait:e.target.checked});
el('guest-portrait').onclick=()=>{remember({portrait:true});syncRotate();};
rotate.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();el('guest-portrait').click();}
  if(e.key==='Tab'){e.preventDefault();el('guest-portrait').focus();}
};
portrait.addEventListener('change',syncRotate);
el('pov-interact').onclick=visitorInteract;
el('guest-work').onclick=showWork;
el('guest-exit').onclick=leave;
el('guest-home').onclick=e=>{e.preventDefault();leave();};
window.addEventListener('pagehide',()=>{leaving=true;session.stop();});
