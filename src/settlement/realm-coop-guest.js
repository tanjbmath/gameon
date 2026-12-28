import {readVisitMount,isResidentMount,mountCatalog} from './resident-mounts.js';
import {taskWaypoint} from './task-waypoint.js';
import {createRestaurantGuide,waiterRestaurantGoal} from './restaurant-route.js';
import {serviceTargets,readRestaurantPublic,menu,restaurantLayout} from './resident-restaurant.js';
import './resident-restaurant.css';
import {homeBedInReach,homeBedView} from './resident-home.js';
import {woolTargets,sheepInReach,useWoolTarget} from './resident-wool.js';
import {advanceRiverLine,castRiverLine,reelRiverFish,riverCastTarget} from './resident-fishing.js';
import {waterHeight} from './fishing.js';
import {readyFernWeeds,forageInReach,foragePrompt,forageStage,takeForageAction,visitPickupPoint} from './resident-forage.js';
import {roomSeats,reachableSeats,publicSeats,homeSeats} from './resident-seating.js';
import {nearestTraversalLadder,walkingHeight} from './resident-traversal.js';
import {bindPOVTouchAction} from './pov-touch-action.js';
import {jobActionCandidate,makeJobRoute,jobGuideText,jobTaskWaypoint} from './resident-job-guidance.js';
import {fitDirectionGuide} from './direction-guide.js';
import {handoffCue,residentJobCue,residentJobCarry,forageGesture} from './resident-job-art.js';
import {abandonResidentJob,canUseJobTarget,finishResidentClass,finishResidentStep,residentDistrictName,residentJobs,residentJobTarget,residentJobUnlocked,residentWage} from './resident-jobs.js';
import {classroomSeat,classroomJobTarget} from './resident-class.js';
import {makeClassPanel} from './resident-class-panel.js';
import {recordVisitJob,recordVisitWaiter,readVisitProfile,recordVisitFish,recordVisitMaterial} from './resident-visit-work.js';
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
import {symbol as hudSymbol} from './icons.js';
import {createGuestAudio,guestSoundKey} from './realm-guest-audio.js';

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
      <div class="pov-actions"><button class="plate" id="guest-sound" type="button" aria-label="Mute sound effects" title="Mute sound effects" aria-pressed="true">${hudSymbol('speaker')}</button><button class="plate" id="guest-work">Work</button><button class="plate" id="guest-settings" aria-controls="pov-settings" aria-expanded="false">Look settings</button>
      <button class="plate" id="guest-exit">Leave visit</button></div></div>
    <div class="plate" id="pov-settings" hidden>
      <label for="guest-speed">Look speed <output id="guest-speed-value" for="guest-speed"></output></label>
      <input id="guest-speed" type="range" min="55" max="160" step="5" value="100">
      <label class="pov-check"><input type="checkbox" id="guest-no-rotate"> Skip the rotate reminder</label>
      <button id="guest-settings-done">Done</button>
    </div>
    <p class="plate" id="resident-job-guide" hidden></p>
    <p class="plate" id="resident-fishing-guide" role="status" hidden></p>
    <span id="resident-job-pin" aria-hidden="true" hidden></span>
    <section id="restaurant-orders" class="plate" hidden><div class="restaurant-heading"><strong>🍽 Waiter shift</strong><button id="waiter-finish" type="button">Finish</button></div><div id="restaurant-instruction"></div></section>
      <p class="plate" id="guest-door-note" role="status" hidden></p>
    <span id="guest-door-focus" aria-hidden="true" hidden></span>
    <button id="pov-interact" class="plate" type="button" hidden>Open door</button>
    <button id="resident-ride" class="plate" type="button" hidden>Ride</button><button id="pov-jump" class="plate" type="button" hidden><span aria-hidden="true">↑</span> Jump</button><p id="pov-climb-tip" class="plate" hidden>Move into the ladder to climb</p>
    <span class="plate coop-remote-tag" id="host-tag" aria-hidden="true" hidden>Host</span>
    <div id="pov-stick" aria-hidden="true"><i></i></div><p class="pov-tip" id="pov-tip"></p>
    <div id="pov-rotate" role="dialog" aria-modal="true" aria-labelledby="guest-rotate-title" hidden>
      <div class="plate"><h2 id="guest-rotate-title">Turn your device sideways</h2>
      <p>Move with your left thumb. Drag to look with your right thumb. Tap Jump to hop.</p>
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
let visitResting=false;
let inside=false,doorPending=null,doorTimer=null,requestId=0,doorNoteUntil=0;
let remote=null,hostKnown=false,targets=new Map(),layout='',running=false,targetClock=0,lastFrame=0,lastPose='',sentAt=0,walking=false;
let preference=loadPOVControls(),touch=false,settings=false,leaving=false,autoHome=null;
const portrait=matchMedia('(orientation: portrait)'),rotate=el('pov-rotate'),settingsPanel=el('pov-settings');
const message=text=>{el('guest-state').textContent=text;};
const visitProfile=readVisitProfile(),visitPurse=visitProfile.work,visitMount=readVisitMount();
let hostPublicForage={};
const localWeedPatches={},visitGatherKinds=new Map(),visitWool={rows:{},count:0},localForage={bag:{logs:0,stone:0},patches:localWeedPatches};
const localWorkView={};
const localWorkState=()=>Object.assign(localWorkView,{...state,realm:{...state.realm,residentWork:visitPurse,forage:localForage,riverRod:visitProfile.rod,residentCreated:true,sheepWool:visitWool.rows,craftMaterials:{wool:visitWool.count}}});
function paintVisitWeeds(){
  const patches={...hostPublicForage},local=localWorkState(),loot=[];
  for(const [id,p] of Object.entries(localWeedPatches)){
    if(p.until<=state.time)continue;
    const kind=visitGatherKinds.get(id);
    if(kind==='tree'||kind==='rock'){if(forageStage(local,{id,type:kind}).loot)loot.push(id);continue;}
    if(!Object.hasOwn(patches,id)||p.until>patches[id].until)patches[id]=p;
  }
  state.realm.forage={patches};state.realm.visitHarvestLoot=loot;state.realm.sheepWool=visitWool.rows;view?.invalidate();
}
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
  if(waiterFrame()?.waiter){const end=document.createElement('button');end.textContent='Finish waiter shift';end.onclick=()=>{waiterSend('waiter-leave');workDialog.close();};board.append(end);}
  else if(visitPurse.job){
    const cancel=document.createElement('button');cancel.textContent='Leave current job';
    cancel.onclick=()=>{abandonResidentJob(localWorkState());workDialog.close();};board.append(cancel);
  }else for(const [id,job] of Object.entries(residentJobs).filter(([id])=>residentJobUnlocked(localWorkState(),id))){
    const row=document.createElement('article'),text=document.createElement('strong'),cost=document.createElement('small'),action=document.createElement('button');
    text.textContent=job.title+' · '+residentDistrictName(job.district);cost.textContent=residentWage(localWorkState(),id)+' gold';action.textContent='Start';
    action.setAttribute('aria-label','Start '+job.title);
    action.disabled=id==='classwork'&&!state.buildings.some(site=>site.kind==='school');
    action.onclick=()=>{
      visitPurse.job={id,index:0};
      if(id==='weeding'){readyFernWeeds(localWorkState());paintVisitWeeds();}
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
const guestAudio=createGuestAudio({allowed:()=>active&&running&&!document.hidden&&!settings&&!workDialog.open&&!classPanel.dialog.open&&rotate.hidden,
  outdoors:()=>!inside});
function syncGuestSound(){
  const btn=el('guest-sound'),muted=guestAudio.isMuted(),label=muted?'Unmute sound effects':'Mute sound effects';
  btn.setAttribute('aria-pressed',String(!muted));btn.setAttribute('aria-label',label);btn.title=label;
  btn.innerHTML=hudSymbol(muted?'mute':'speaker');
}
syncGuestSound();
el('guest-sound').onclick=()=>{
  const muted=guestAudio.setMuted(!guestAudio.isMuted(),true);syncGuestSound();
  if(!muted)void guestAudio.unlock();
};
// Unlock only in response to an actual gesture. The preference survives
// returning home and subsequent visits, and matches the host's local key.
document.addEventListener('pointerdown',e=>{if(e.isTrusted&&!e.target?.closest?.('#guest-sound'))void guestAudio.unlock();},{capture:true,passive:true});
document.addEventListener('keydown',e=>{if(e.isTrusted&&!e.repeat)void guestAudio.unlock();},{passive:true});
window.addEventListener('storage',e=>{if(e.key===guestSoundKey){guestAudio.setMuted(e.newValue==='off');syncGuestSound();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)guestAudio.stop();});
async function payVisit(id){
  workBusy=true;
  try{
    const paid=await recordVisitJob(id);
    Object.assign(visitPurse,readVisitProfile().work);
    if(paid?.wage){earnedHere+=paid.wage;doorNotice('Job done! '+paid.wage+' gold for your own purse.');}
    else doorNotice(paid?.error??'No wages were recorded.');
    return paid;
  }finally{workBusy=false;}
}
function visitorAboveGround(){const p=controller?.pose,n=controller?.navigation;return !inside&&p&&Number.isFinite(p.footY)&&Math.abs(p.footY-Math.max(walkingHeight(p.x,p.z),n?.stepFloor?.(p)??-Infinity))>.52;}
function workTarget(){
  if(!active||visitResting||settings||workBusy||workDialog.open||classPanel.dialog.open||!rotate.hidden||!controller?.pose||controller.seated||controller.pose.climbing||controller.pose.grounded===false||visitorAboveGround()||!visitPurse.job)return null;
  const eye=controller.pose,nav=controller.navigation;
  if(inside){
    const seat=visitPurse.job.id==='classwork'&&visitPurse.job.index===0&&classroomSeat(inside.site,inside.room,eye,nav);
    const hit=seat&&jobActionCandidate({focus:seat.focus,classSeat:true,indoor:true},eye,view.projectPOV);return hit?{...hit,label:'Sit for arithmetic',seat}:null;
  }
  const target=residentJobTarget(localWorkState(),nav,visitorRecipient(nav));
  if(!canUseJobTarget(target,eye,nav,localWorkState()))return null;
  const hit=jobActionCandidate(target,eye,view.projectPOV);return hit?{...hit,label:target.label,target}:null;
}
function seatTarget(){
  const eye=controller?.pose,nav=controller?.navigation;
  if(!active||visitResting||!eye||!nav||settings||doorPending||workDialog.open||classPanel.dialog.open||controller.seated||eye.climbing||eye.grounded===false||visitorAboveGround())return null;
  const seats=inside?inside.space==='host-home'?homeSeats(state,'interior'):roomSeats(inside.room,inside.space==='cottage'?'rowan':inside.key,visitPurse.job?.id==='classwork'):publicSeats(state).concat(homeSeats(state,'garden'),view.nearbyPublicSeats(eye));
  return pickPOVTarget(eye,reachableSeats(seats,eye,nav).map(p=>({label:'Sit down · '+p.name,point:p,lift:p.h,seat:p})),view.projectPOV);
}
function standVisit(){if(controller?.seated){view.setHeroPOV(controller.stand());return true;}return false;}
let visitLine=null,fishNoticeUntil=0,lastFishPhase='';
function fishNotice(copy){const guide=el('resident-fishing-guide');guide.hidden=false;if(guide.textContent!==copy)guide.textContent=copy;}
function stopVisitFishing(copy=''){if(visitLine)view?.setResidentFishing(null);visitLine=null;lastFishPhase='';const guide=el('resident-fishing-guide');guide.classList.remove('bite');guide.hidden=!copy;fishNoticeUntil=copy?performance.now()+3600:0;if(copy)fishNotice(copy);}
function canFishVisit(){return active&&!inside&&!settings&&!doorPending&&!workDialog.open&&!classPanel.dialog.open&&rotate.hidden&&!controller?.seated&&controller?.pose?.grounded!==false&&!controller?.pose?.climbing&&!visitorAboveGround()&&!document.hidden;}
function fishTarget(){if(visitLine||!canFishVisit())return null;const eye=controller.pose,water=riverCastTarget(eye,controller.navigation);return water?pickPOVTarget(eye,[{label:'Cast line',point:water,lift:waterHeight-view.homeTerrainHeight(water.x,water.z)+.12}],view.projectPOV):null;}
function updateVisitFish(dt,now){
  if(!canFishVisit()){if(visitLine||!el('resident-fishing-guide').hidden)stopVisitFishing();return;}
  if(!visitLine){if(fishNoticeUntil&&now>=fishNoticeUntil)stopVisitFishing();return;}
  const phase=advanceRiverLine(visitLine,dt,controller.pose);
  if(phase==='left'||phase==='landed'){stopVisitFishing(phase==='landed'?el('resident-fishing-guide').textContent:'');return;}
  if(phase==='missed'){stopVisitFishing('It got away. Cast again!');return;}
  if(phase==='wait'){if(lastFishPhase!=='wait')guestAudio.play('splash',{volume:.55});fishNotice('Watch the float…');}
  if(phase==='bite'){if(lastFishPhase!=='bite')guestAudio.play('bobber',{volume:.85});el('resident-fishing-guide').classList.add('bite');fishNotice('Bite! Reel it in!');}
  lastFishPhase=phase;view.setResidentFishing(visitLine);
}
function gatherTarget(){
  if(visitLine||!canFishVisit())return null;const eye=controller.pose,nav=controller.navigation,local=localWorkState(),candidates=[];
  for(const n of view.nearbyForage(eye,3.6)){
    const stage=forageStage(local,n),label=foragePrompt(local,n),pickup=stage.loot?{...n,...visitPickupPoint(n)}:n;
    const point=stage.loot&&nav.clear(pickup)?pickup:n;
    if(visitPurse.job?.id==='weeding'&&n.type==='weed'||!forageInReach(local,point,eye,nav))continue;
    if(!label||!stage.loot&&forageStage(state,n).cleared&&!localWeedPatches[n.id])continue;
    candidates.push({label,point,lift:stage.loot?.32:n.type==='tree'?1.05:n.type==='rock'?.4:.27,node:point});
  }
  for(const p of woolTargets(local))if(sheepInReach(p,eye,nav))candidates.push({label:p.kind==='shear'?'Trim fleece':'Collect wool',point:p,lift:p.kind==='shear'?.62:.21,wool:p});
  return pickPOVTarget(eye,candidates,view.projectPOV);
}
function collectVisitMaterial(id,source){void recordVisitMaterial(id,localStorage,globalThis.navigator?.locks,source).then(p=>doorNotice(p?'Collected '+p.amount+' '+p.id+' for your own bag.':'That resource is still recovering or could not be saved.'));}
function visitBedTarget(){
  if(visitResting||inside?.space!=='host-home'||settings||doorPending||controller.seated||workDialog.open||classPanel.dialog.open)return null;
  const eye=controller.pose,nav=controller.navigation,bed=inside.room.fixtures.bed;
  return bed&&homeBedInReach(eye,nav,bed)?pickPOVTarget(eye,[{label:'Lie down',point:bed,lift:.8,bed}],view.projectPOV):null;
}
function stopVisitRest(){if(!visitResting)return false;visitResting=false;view.setHeroPOV(controller.pose);return true;}
let waiterRequest=0,waiterPending=null,waiterSent=0;
const waiterGuide=createRestaurantGuide();
const waiterSeen=new Set(),waiterFrame=()=>state?.realm?.visitRestaurant;
function waiterTarget(){
  if(!active||inside||visitResting||settings||doorPending||workDialog.open||classPanel.dialog.open||!rotate.hidden||controller?.seated||visitorAboveGround()||visitPurse.job||visitLine||!waiterFrame())return null;
  const eye=controller.pose,nav=controller.navigation;
  return pickPOVTarget(eye,serviceTargets(state,waiterFrame(),eye,nav),view.projectPOV);
}
function waiterSend(action){
  const now=performance.now();if(waiterPending&&now-waiterSent<2500)return;
  const request=++waiterRequest;if(session.restaurant({request,action})){waiterPending=request;waiterSent=now;}
}
el('waiter-finish').onclick=()=>waiterSend('waiter-leave');
function paintWaiter(){
  const frame=waiterFrame(),panel=el('restaurant-orders');
  panel.hidden=!frame?.waiter||!active||!!inside||settings||!rotate.hidden||workDialog.open||classPanel.dialog.open;
  if(panel.hidden)return null;
  const held=frame.orders.find(o=>o.service==='guest'),pass=frame.orders.find(o=>o.service==='pass'),l=restaurantLayout(state);
  const copy=held?'Take the meal to '+held.customer+'!':pass?'Pick up the meal!':'Wait for the chef.';
  const instruction=el('restaurant-instruction');if(instruction.textContent!==copy)instruction.textContent=copy;
  return waiterGuide.waypoint(waiterRestaurantGoal(l,frame),controller?.pose,controller?.navigation);
}

function dismountGuest(){if(!controller?.pose?.mount)return false;delete controller.pose.mount;view?.invalidate();return true;}
function canRideGuest(){
  const eye=controller?.pose;
  return active&&state?.realm?.visitMounts===true&&!inside&&!visitResting&&!visitLine&&!settings&&!doorPending&&!workDialog.open&&!classPanel.dialog.open&&rotate.hidden&&eye&&!controller.seated&&eye.grounded!==false&&!eye.climbing&&!visitorAboveGround();
}
function paintGuestRide(){
  const button=el('resident-ride'),mounted=controller?.pose?.mount;
  button.hidden=!mounted&&(!isResidentMount(visitMount)||!canRideGuest());
  if(!button.hidden){button.textContent=mounted?'Dismount':mountCatalog[visitMount].icon+' Ride';button.setAttribute('aria-label',mounted?'Dismount':'Ride '+mountCatalog[visitMount].name);}
}
function toggleGuestRide(){
  if(!dismountGuest()&&isResidentMount(visitMount)&&canRideGuest()){controller.pose.mount=visitMount;controller.pose.pitch=Math.min(controller.pose.pitch,-.23);view.invalidate();}
  paintGuestRide();
}
bindPOVTouchAction(el('resident-ride'),toggleGuestRide);el('resident-ride').onclick=toggleGuestRide;
document.addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat&&active&&!document.querySelector('dialog[open]'))toggleGuestRide();});
function visitorInteract(){
  if(dismountGuest()){paintGuestRide();return;}
  if(stopVisitRest()||standVisit())return;
  if(visitLine){
    if(!canFishVisit()||!reelRiverFish(visitLine))return;
    const line=visitLine;if(!line.counted){line.counted=true;el('resident-fishing-guide').classList.remove('bite');fishNotice('Reeling in…');void recordVisitFish(line.fish).then(p=>{if(active&&(visitLine===line||!visitLine)){if(p)guestAudio.play('catch',{volume:.8});fishNotice(p?'Caught a '+p.name.toLowerCase()+' for your own collection!':'Could not save this catch.');}});}
    view.setResidentFishing(line);return;
  }
  const targetWaiter=waiterTarget();if(targetWaiter){waiterSend(targetWaiter.id);return;}
  const work=workTarget();
  if(!work){
    const bed=visitBedTarget();if(bed){visitResting=true;controller.suspend();view.setHeroPOV(homeBedView(bed.bed,controller.pose.id));return;}
    const target=seatTarget(),p=target?.seat;
    if(p){const pose=controller.sit({x:p.x,z:p.z,yaw:p.yaw,eyeY:(inside?0:view.homeTerrainHeight(p.x,p.z))+p.h+.68});if(pose)view.setHeroPOV(pose);return;}
    const gathering=gatherTarget();if(gathering){
      const now=performance.now();if(now-lastWorkAt<380)return;
      const eye=controller.pose,nav=controller.navigation,local=localWorkState();
      if(gathering.node){const n=gathering.node;visitGatherKinds.set(n.id,n.type);const result=takeForageAction(local,n,eye,nav);if(result){lastWorkAt=now;view.residentGesture(forageGesture(result),gathering.point,eye);paintVisitWeeds();if(result.kind==='collect')collectVisitMaterial(result.item,n.id);}}
      else if(gathering.wool){const result=useWoolTarget(local,gathering.wool,eye,nav);if(result){lastWorkAt=now;visitWool.rows=local.realm.sheepWool??{};visitWool.count=local.realm.craftMaterials?.wool??0;paintVisitWeeds();view.residentGesture({prop:'',tool:'',motion:'stitch',sound:result==='shear'?'shear':'crate'},gathering.point,eye);if(result==='wool')collectVisitMaterial('wool','sheep:'+gathering.wool.i);}}
      return;
    }
    const fishing=fishTarget();if(fishing){visitLine=castRiverLine(controller.pose,fishing.point,Math.random,localWorkState());lastFishPhase='cast';guestAudio.play('splash',{volume:.45});fishNoticeUntil=0;fishNotice('Casting…');view.setResidentFishing(visitLine);return;}
    void openDoor();return;
  }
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
    if(step.weedId)paintVisitWeeds();
    if(result.wage)void payVisit(step.id);
  }
}
const nextVisitorJobPoint=makeJobRoute();
function updateWorkGuide(eye,nav){
  const guide=el('resident-job-guide'),pin=el('resident-job-pin'),job=visitPurse.job;
  const suspended=!job||!eye||!nav||visitResting||visitLine||settings||workBusy||workDialog.open||classPanel.dialog.open||!rotate.hidden||controller?.seated||doorPending;
  const target=suspended?null:inside?classroomJobTarget(job,inside.site,inside.room,nav):residentJobTarget(localWorkState(),nav,visitorRecipient(nav));
  guide.hidden=suspended;pin.hidden=true;view.setResidentJobStation(!inside?target:null);
  if(!target){nextVisitorJobPoint(null);if(!suspended&&inside){guide.textContent='Step outside to continue the job';return taskWaypoint(inside.room.door,eye,1.45,.15);}return null;}
  const next=nextVisitorJobPoint(target,eye,nav);
  const use=target.indoor?classroomSeat(inside.site,inside.room,eye,nav):canUseJobTarget(target,eye,nav,localWorkState());
  const ready=Boolean(use&&jobActionCandidate(target,eye,view.projectPOV));
  const copy=jobGuideText(target,eye,next,ready);if(guide.textContent!==copy)guide.textContent=copy;
  return jobTaskWaypoint(target,eye,nav,next);
}
function leave(){
  leaving=true;clearTimeout(autoHome);guestAudio.stop();
  session.stop();location.assign(path);
}
function doorTarget(){
  if(!active||visitResting||settings||!rotate.hidden||!controller?.pose||controller.seated||controller.pose.climbing||controller.pose.grounded===false||visitorAboveGround())return null;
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
  el('pov-tip').textContent={touch:'Left joystick to move · Drag right side to look',locked:'WASD move · Space jump · E interact',
    ready:'Click to look · WASD move · Space jump',drag:'WASD move · Drag to look · Space jump'}[mode];
}
function roster(frame,first=false){
  const next=frame.state,key=layoutKey(next);hostPublicForage={...next.realm.forage?.patches};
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
  targets=seen;running=frame.running;targetClock=next.time;paintVisitWeeds();
  view?.setRestaurantController(waiterFrame());view?.invalidate();
  if(active&&inside?.space==='host-home'){const latestRoom=resolveSharedRoom(state,inside.space);if(latestRoom&&latestRoom.nav.clear(controller.pose.seatAnchor??controller.pose)){inside=latestRoom;controller.updateSpaceNavigation(inside.nav);}}
  if(active)updateVisitNote();
}
async function load(frame){
  if(building||state)return;
  building=true;state=frame.state;
  try{
    village=createCitizens(state,()=>.45);
    roster(frame,true);
    const front=frontier(state);
    view=await createSettlementView(world,state,village,{extension:front,showPlayerAvatar:false,visitScenery:true,onWorldSound:guestAudio.scenePlay,onWorldSoundTrack:guestAudio.sceneTrack,cozyToon:new URLSearchParams(location.search).get('look')!=='original'});
    if(session.status().stage!=='connected')return;
    if(latest!==frame)roster(latest);
    view.setCoopAvatar(remote);view.setRestaurantController(waiterFrame());
    controller=createHeroPOV({surface:el('pov-surface'),joystick:el('pov-stick'),state,
      canControl:()=>active&&!visitResting&&!settings&&!doorPending&&!workDialog.open&&!classPanel.dialog.open&&rotate.hidden&&!document.hidden,
      changed:()=>view.invalidate(),leave:()=>{if(standVisit())return;if(visitLine){stopVisitFishing();return;}leave();},interact:visitorInteract,
      canTraverse:()=>true,traversalPaused:()=>Boolean(visitLine),routeChanged:route=>view.setTraversalRoute(route),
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
  guestAudio.update(controller.pose,{distance:step?.distance??0,grounded:controller.pose?.grounded!==false,
    seated:controller.seated,climbing:controller.pose?.climbing,resting:visitResting,now});
  if(running)state.time=Math.min(state.time+dt,targetClock+1.2);
  updateVisitFish(dt,now);
  const held=waiterFrame()?.orders.find(o=>o.service==='guest');
  view.setResidentCarry(!inside&&!visitLine?(held?'meal:'+held.food:residentJobCarry(visitPurse.job)):null);
  const waiterPoint=paintWaiter(),jobPoint=active?updateWorkGuide(controller.pose,controller.navigation):null;
  const task=active&&!inside&&!settings&&!visitResting&&!visitLine&&!controller.seated&&!doorPending&&!workDialog.open&&!classPanel.dialog.open&&rotate.hidden&&!visitPurse.job?waiterPoint:jobPoint;
  view.setTaskWaypoint(task,controller.pose,controller.navigation);view.render(running?dt:0,active,dt,step);

  if(active){
    const other=view.coopPoint(),eye=controller.pose,nav=controller.navigation;
    paintGuestRide();
    const trail=controller.route,canJump=!eye.mount&&!inside&&!visitResting&&!visitLine&&!settings&&!doorPending&&!classPanel.dialog.open&&!workDialog.open&&rotate.hidden&&!controller.seated;
    el('pov-jump').hidden=!(canJump&&touch);
    const ladder=nearestTraversalLadder(trail,eye),tip=el('pov-climb-tip');
    tip.hidden=!(canJump&&eye&&ladder&&!eye.climbing);
    if(!tip.hidden)tip.textContent=eye.footY>=ladder.top-.08?'Move to the ladder to climb down':'Move into the ladder to climb';
    const door=doorTarget(),focus=el('guest-door-focus'),button=el('pov-interact');
    const job=workTarget(),waiter=waiterTarget();
    const bed=visitBedTarget(),seat=seatTarget(),gather=gatherTarget(),fish=fishTarget();
    if(fish)view.setResidentFishing(null,true);
    const at=waiter?.at??job?.at??bed?.at??seat?.at??gather?.at??fish?.at??(door&&!doorPending?view.projectPOV(door.focus.x,door.focus.z,door.lift??1.32):null);
    button.textContent=visitLine?'Reel in':visitResting||controller.seated?'Get up':waiter?.label??job?.label??bed?.label??seat?.label??gather?.label??fish?.label??'Open door';

    button.hidden=eye.mount?true:visitLine?visitLine.phase!=='bite':!visitResting&&!controller.seated&&!at?.visible;focus.hidden=!!eye.mount||visitResting||!!visitLine||!at?.visible||Boolean(job&&!el('resident-job-pin').hidden)||controller.seated;
    if(!focus.hidden)focus.style.translate=Math.round(at.x)+'px '+Math.round(at.y)+'px';
    if(!doorPending&&now>doorNoteUntil)el('guest-door-note').hidden=true;
    const pos=other&&eye&&nav&&inside?.space===other.space&&Math.hypot(eye.x-other.x,eye.z-other.z)<18&&nav.lineClear(eye,other)
      ?view.projectPOV(other.x,other.z,2.04+(Number.isFinite(other.footY)&&!other.space?other.footY-view.homeTerrainHeight(other.x,other.z):0)):null;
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
    guestAudio.stop();
    if(leaving)return;
    const completed=Boolean(state||spawn);
    stopVisitRest();stopVisitFishing();clearTimeout(doorTimer);doorPending=null;inside=false;view?.setCottage(null);
    if(classPanel.dialog.open)classPanel.dialog.close();if(workDialog.open)workDialog.close();
    active=false;view?.setTaskWaypoint(null);controller?.exit();hud.hidden=true;shell.hidden=false;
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
  restaurantResult(payload){
    if(!state||payload.request!==waiterPending)return;
    waiterPending=null;const frame=readRestaurantPublic(payload.frame);if(!frame)return;
    state.realm.visitRestaurant=frame;view?.setRestaurantController(frame);
    doorNotice(typeof payload.message==='string'?payload.message.slice(0,110):'');
    if(payload.receipt&&!waiterSeen.has(payload.receipt)){
      waiterSeen.add(payload.receipt);void recordVisitWaiter(payload.receipt).then(p=>{if(p?.wage){earnedHere+=p.wage;doorNotice('Meal delivered! +4 gold for your purse.');}});
    }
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
        stopVisitRest();
        if(classPanel.dialog.open)classPanel.dialog.close();
        pose=controller.leaveSpace();
        inside=false;
        view.setCottage(null);
        if(!opened){clearTimeout(doorTimer);doorPending=null;doorNotice('That room changed. You’re back on the street.');}
      }
      guestAudio.stopBeds();
      if(opened)guestAudio.play('door',{volume:.7});
      view.setHeroPOV(pose);
      el('guest-location').textContent=(ownName||'Guest')+(inside?' · '+inside.name:' · First person');
      updateVisitNote();
    }
    if(controller.seated){if(approved.seat)return;view.setHeroPOV(controller.stand());pose=controller.pose;}
    pose.x=approved.x;pose.z=approved.z;
    if(inside||approved.climbing||approved.grounded===false)delete pose.mount;
    if(!inside&&Number.isFinite(approved.footY)){pose.footY=approved.footY;pose.grounded=approved.grounded;pose.climbing=approved.climbing;pose.vy=0;}else{delete pose.footY;delete pose.vy;pose.grounded=true;pose.climbing=false;}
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
  if(e.isTrusted)void guestAudio.unlock();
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
bindPOVTouchAction(el('pov-interact'),visitorInteract);
el('pov-interact').onclick=visitorInteract;
bindPOVTouchAction(el('pov-jump'),()=>controller?.jump());
el('pov-jump').onclick=()=>controller?.jump();
el('guest-work').onclick=showWork;
el('guest-exit').onclick=leave;
el('guest-home').onclick=e=>{e.preventDefault();leave();};
window.addEventListener('pagehide',()=>{leaving=true;guestAudio.stop();session.stop();});

document.addEventListener('keydown',event=>{if(visitResting&&!event.repeat&&(event.code==='KeyE'||event.code==='Escape')){event.preventDefault();stopVisitRest();}});
