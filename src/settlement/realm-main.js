import {sharedRoomId} from './realm-coop-rooms.js';
import {campaignExpeditions} from './campaign-features.js';
import {createTownTalk,parcelOfferLine,parcelThanksLine} from './town-dialogue.js';
import {districtWardrobes} from './workwear.js';
import {availableForStreetView,firstPersonRaidCamera} from './raid-spectator.js';
import {usesTouchPOV,showRotatePrompt} from './pov-device.js';
import {townResidentsInReach} from './town-favor.js';
import {loadPOVControls,storePOVControls,povControlPreferences,pickPOVTarget,povRaidCue} from './pov-focus.js';
import {lanternPickup,lanternPhase,lanternKeeper,lanternInReach,takeLantern} from './lantern-favor.js';
import {adjacentTownRooms,interiorNavigation,nearInteriorExit,townRoomFor,resolveTownRoomSite} from './town-interiors.js';
import {cottageRoom,cottageNavigation,cottageDoor,nearCottageExit,nearCottageResident} from './cottage-visit.js';
import {createParcelHUD} from './town-favor-ui.js';
import {createHeroPOV} from './hero-pov.js';
import {groupedLandmarks} from './landmark-catalog.js';
import {goldStore} from './definitions.js';
import {cancelLandmark,orderLandmark,storeJob,storePlacement} from './realm-store.js';
import {townGoal,projectStatus,eraHint} from './realm-progress.js';
import {districtEras} from './progression.js';
import {checkpoint,chapterHint} from './realm-idle.js';
import {bindTownControls} from './town-controls.js';
import {stepDungeon} from './dungeon.js';
import {heroGearMarkup,handleGearAction} from './hero-gear-ui.js';
import {constructionPhase} from './construction-material.js';
import {entrance} from './layout.js';
import {visitors} from './visitors.js';
import {payoutFunding} from './budget.js';
import {specialty,districtService} from './realm-economy.js';
import {raidStyles} from './raid-catalog.js';
import './realm.css';
import './realm-coop.css';
import './hero-gear.css';
import {createSettlementView} from './view.js';
import {frontier} from './realm-view.js';
import {bindWorldInput} from './input.js';
import {settlementStorage} from './persistence.js';
import {buildingName} from './building-eras.js';
import {carvedSymbol} from './carved-icons.js';
import {resources,districts,heroes,studies,gates,resumeTown,newRealm,decodeRealm,townLife,level,share,configureExpeditions,showTownJournalEntry,
  startParcelFavor,finishParcelFavor,finishLanternFavor,hire,research,researchLock,economy,status,stats,canPay,depart,isHero,descend,collectExpedition,retireExpedition} from './realm.js';

const art={
  pause:'<path fill="#ffe4a2" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
  resume:'<path fill="#ffe4a2" d="M6 3v18l14-9z"/>',
  lumber:'<path fill="#bc733e" d="M2 15 14 4q5-2 8 4v4L10 22Z"/><path stroke="#f2b865" d="m9 15 10-8m-9 11 10-8"/><ellipse cx="6.6" cy="17.5" rx="5" ry="4" fill="#f8cc83" transform="rotate(35 6 17)"/><path d="M5 17q2-2 3 1" fill="none"/>',
  stone:'<path fill="#9daebb" d="m2 16 4-9 8-3 5 3 3 11-6 3H6Z"/><path fill="#dce1df" d="m6 7 8-3 5 3-6 4Z"/><path fill="#738795" d="m13 11 6-4 3 11-6 3Z"/>',
  shield:'<path fill="#f3bd5c" d="m3 6 9-4 9 4v6q-1 7-9 10-8-3-9-10Z"/><path fill="#428887" d="m6 8 6-3 6 3v4q-1 5-6 7-5-2-6-7Z"/><path stroke="#ffe6a4" d="M12 7v9m-3-6h6"/>',
  people:'<path fill="#6caaa0" d="M2 21v-4a6 6 0 0 1 12 0v4Z"/><circle cx="8" cy="8" r="5" fill="#fdd496"/><path fill="#ce8053" d="M13 21v-3q0-6 5-6t5 6v3Z"/><circle cx="18" cy="9" r="4" fill="#ffe3b0"/>',
  crown:'<path fill="#f6b84e" d="M4 19 2 6l6 4 4-7 4 7 6-4-2 13Z"/><path fill="#ffdc84" d="M4 16h16v4H4Z"/><path fill="#e55d43" d="m12 10 2 2-2 2-2-2Z"/>',
};
const icon=k=>art[k]?`<svg viewBox="0 0 24 24" stroke="#613f29" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">${art[k]}</svg>`:carvedSymbol(k==='gold'?'coin':k);
const $=sel=>document.querySelector(sel);
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const entries=(obj,fn)=>Object.entries(obj).map(([k,v])=>fn(k,v)).join('');
const time=n=>Math.max(0,Math.ceil(n))+'s';
const tabs={districts:['Districts','map'],heroes:['Heroes','crown'],research:['Research','guide'],people:['People','people'],journal:['Journal','envelope']};
const goods=(obj,cost=false)=>`<span class="goods">${resources.map(k=>`<span title="${k}" class="${cost&&s[k]<obj[k]?'short':''}">${icon(k)}${Math.floor(obj[k]).toLocaleString('en')}<span class="sr"> ${k}</span></span>`).join('')}</span>`;
let warning='';
const storage=settlementStorage(msg=>{ warning=msg;if($('#warning'))$('#warning').textContent=msg; },{key:'gameon:alderbrook:1',decode:decodeRealm,create:newRealm});
const s=configureExpeditions(storage.state,campaignExpeditions),r=s.realm,game=townLife(s);
let away=document.hidden,returnReceipt;
function catchUp(){
  const receipt=resumeTown(s);
  if(receipt?.seconds>=60)returnReceipt=receipt;
}
const save=()=>{
  if(!away)checkpoint(r.clock,Date.now());
  return storage.transact(game.village.snapshot);
};
function presence(hidden){
  if(hidden===away)return;
  if(hidden)checkpoint(r.clock,Date.now());
  else catchUp();
  away=hidden;
  save();
}
if(!away){catchUp();save();}
const world=$('#settlement-world'),loading=$('#loading');
world.setAttribute('aria-label','Alderbrook. Drag to pan, or tap a citizen to follow.'+(campaignExpeditions?' Select a dungeon to choose explorers.':''));
document.body.replaceChildren(world,loading);
document.body.insertAdjacentHTML('beforeend',`
<div id="pins"><button id="portal" data-act="party" hidden>${icon('spark')} Explore</button></div>
<header>
  <button id="brand" class="plate" data-act="home" title="Return to town centre"><img src="./icons/epochs-emblem-v1.svg" alt=""><span>Alderbrook<small id="season"></small></span></button>
  <div id="stock" class="plate"></div>
  <div class="top-actions"><button id="gameon-coop" class="plate" aria-label="Co-op" title="Co-op">${icon('people')}</button><button id="gold-store" data-act="store" class="plate" aria-label="Gold Store" title="Gold Store">${icon('shop')}</button><div class="plate clock"><button data-act="pause" aria-label="Pause"></button><button data-act="speed">1×</button></div></div>
</header>
<div id="warning" role="alert"></div>
<aside><button data-act="in" aria-label="Zoom in">+</button><button data-act="home" aria-label="Town centre">${icon('home')}</button><button data-act="out" aria-label="Zoom out">−</button></aside>
<div id="alerts"><button id="alarm" data-act="battle" hidden></button><button id="visitor" data-act="visitor" hidden></button><button id="dungeon" data-act="gate" hidden></button></div>
<div id="bottom">
  <div class="bottom-status">
    <button id="news" class="plate" data-act="news"></button>
    <button id="town-controls-toggle" class="plate" type="button" aria-controls="town-controls" aria-expanded="true" aria-label="Collapse town controls" title="Collapse town controls"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  </div>
<nav class="plate" id="town-controls" aria-label="Town controls">${entries(tabs,(k,[name,glyph])=>`<button data-act="${k}">${icon(glyph)}${name}</button>`)}</nav>
</div>
<section id="hero-pov" aria-label="First-person hero controls" hidden>
  <div id="pov-surface" aria-hidden="true"></div>
  <div class="pov-head"><span class="plate" id="pov-name" tabindex="-1"></span><div class="pov-actions">
    <button class="plate" id="pov-fullscreen" data-act="pov-fullscreen" aria-label="Full screen" title="Full screen"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg></button>
    <button class="plate" data-act="pov-settings" aria-controls="pov-settings" aria-expanded="false">Look settings</button>
    <button class="plate" data-act="pov-exit">Town view</button></div></div>
  <div class="plate" id="pov-settings" hidden>
    <label for="pov-sensitivity">Look speed <output for="pov-sensitivity" id="pov-speed-value"></output></label>
    <input id="pov-sensitivity" type="range" min="55" max="160" step="5" value="100">
    <label class="pov-check"><input id="pov-portrait-preference" type="checkbox"> Skip the rotate reminder</label>
    <button type="button" data-act="pov-settings">Done</button>
  </div>
  <p class="plate" id="pov-screen-note" role="status" hidden></p>
  <span class="plate coop-remote-tag" id="coop-guest-tag" aria-hidden="true" hidden>Guest</span>
  <span class="plate" id="coop-visit-note" role="status" hidden></span>
  <div class="plate" id="pov-raid-cue" role="status" hidden></div>
  <div class="plate" id="pov-lantern-guide" hidden><span id="pov-lantern-arrow" aria-hidden="true">↑</span><span id="pov-lantern-label" role="status"></span></div>
  <div id="pov-target" aria-hidden="true" hidden><i></i><span></span></div>
  <div id="parcel-guide" class="plate" hidden><span id="parcel-arrow" aria-hidden="true">↑</span><span id="parcel-guide-text" role="status"></span></div>
  <span id="parcel-pin" aria-hidden="true" hidden>${icon('envelope')}</span>
  <div id="pov-dialogue" class="plate" role="status" hidden><strong></strong><span></span></div>
  <button id="pov-interact" class="plate" type="button" data-act="pov-interact" hidden></button>
  <div id="pov-stick" aria-hidden="true"><i></i></div>
  <p class="pov-tip" id="pov-tip"></p>
  <div id="pov-rotate" role="dialog" aria-modal="true" aria-labelledby="pov-rotate-title" hidden>
    <div class="plate">
      <svg width="55" height="42" viewBox="0 0 55 42" fill="none" aria-hidden="true"><rect x="12" y="14" width="37" height="24" rx="5" stroke="currentColor" stroke-width="3"/><path d="M5 15a12 12 0 0 1 15-12m-6-2 8 2-5 6M18 20v12" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h2 id="pov-rotate-title">Turn your device sideways</h2>
      <p>Left joystick to move. Drag the right side with your other finger to look around.</p>
      <button type="button" data-act="pov-portrait">Continue in portrait</button>
    </div>
  </div>
</section>
<dialog aria-labelledby="caption"><div id="title"><h1 id="caption"></h1><button data-act="close" aria-label="Close">×</button></div><div id="sheet"></div><div id="foot"></div></dialog>`);
document.body.insertAdjacentHTML('beforeend',`<dialog id="gameon-coop-dialog" aria-labelledby="gameon-coop-title">
  <div class="coop-title"><h2 id="gameon-coop-title">Visit a friend</h2><button id="coop-close" aria-label="Close co-op" type="button">×</button></div>
  <div class="coop-content">
    <p id="coop-state" role="status">Opening co-op…</p>
    <label class="coop-nickname" id="coop-name-field" hidden>Nickname <small>(optional)</small>
      <input id="coop-host-name" maxlength="40" autocomplete="off" spellcheck="false" placeholder="Host">
      <small>Pick a short name to show your guest.</small>
    </label><output id="coop-code" aria-label="Room code" hidden></output>
    <div class="coop-controls">
      <button class="primary" id="coop-host-start" type="button" hidden>Host a visit</button>
      <button id="coop-join" type="button" hidden>Join a friend</button>
      <button id="coop-copy" type="button" hidden>Copy invite link</button>
      <button id="coop-host-stop" type="button" hidden>End visit</button>
    </div>
    <div class="coop-controls" id="coop-approve" hidden>
      <button class="primary" id="coop-accept" type="button">Let them in</button>
      <button id="coop-decline" type="button">Decline</button>
    </div>
    <p class="coop-small">One guest at a time. Friends can walk around but cannot change your town.</p>
  </div>
</dialog>`);
bindTownControls($('#town-controls-toggle'),$('#town-controls'));
$('#warning').textContent=warning;
const dialog=$('dialog'),sheet=$('#sheet');
let dungeonArt;
const townFrontier=frontier(s,data=>{dungeonArt=data;});
const view=await createSettlementView(world,s,game.village,{showPlayerAvatar:false,extension:townFrontier});
let sheetMarkup='',footMarkup='',report=null;
const shelves=groupedLandmarks();
let storeShelf=shelves[0].id,storeReview='',storeNotice='';
let panel='',party=[],following='',speed=1,paused=false,news,gateIndex;
let coopHost=null,coopStarting=false,lastWalking=false;
const coopButton=$('#gameon-coop'),coopDialog=$('#gameon-coop-dialog');
coopButton.addEventListener('click',async()=>{
  if(coopHost||coopStarting)return;
  coopStarting=true;
  if(!coopDialog.open)coopDialog.showModal();
  $('#coop-close').onclick=()=>coopDialog.close();
  try{
    const {mountRealmCoopHost}=await import('./realm-coop-host.js');
    coopHost=mountRealmCoopHost({button:coopButton,dialog:coopDialog,statusNote:$('#coop-visit-note'),marker:$('#coop-guest-tag'),
      view,state:s,village:game.village,isRunning:()=>!paused&&!expeditionView,
      hostHero:()=>povHero||Object.keys(heroes).find(id=>r.people[id]),
      hostEye:()=>coopEye()});
  }catch{$('#coop-state').textContent='Co-op could not open. Reload the game to try again.';}
  finally{coopStarting=false;}
});
let povHero='',povRestoreFocus=null,cottageInside=false,townInterior=null,cottageOpening=null,talkUntil=0,povStatus='',povLookMode='touch';
const rotatePanel=$('#pov-rotate'),povRoot=$('#hero-pov'),portrait=matchMedia('(orientation: portrait)');
const coarsePointer=matchMedia('(pointer: coarse)');
let touchPOV=false,continuedPortrait=false;
let preferences=loadPOVControls(),controlsOpen=false,returnedUntil=0,lanternThanksUntil=0;
let lanternRoute=null,lanternRefresh=0,lanternNav=null,lanternRouteKey='';
const prefPanel=$('#pov-settings'),speedSlider=$('#pov-sensitivity'),portraitCheck=$('#pov-portrait-preference');
const prefToggle=$('.pov-actions [data-act="pov-settings"]');
const fullscreenButton=$('#pov-fullscreen'),screenNote=$('#pov-screen-note');
let ownedFullscreen=false,screenNoticeTimer;
function showScreenNotice(text){
  screenNote.hidden=!text;screenNote.textContent=text;
  clearTimeout(screenNoticeTimer);
  if(text)screenNoticeTimer=setTimeout(()=>showScreenNotice(''),6500);
}
document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement)ownedFullscreen=false;
  const full=!!document.fullscreenElement;
  fullscreenButton.setAttribute('aria-label',full?'Exit full screen':'Full screen');
  fullscreenButton.title=full?'Exit full screen':'Full screen';
  fullscreenButton.setAttribute('aria-pressed',String(full));
  showScreenNotice('');
  view.invalidate();
});
async function togglePOVFullscreen(){
  if(!povHero)return;
  try{
    if(document.fullscreenElement){await document.exitFullscreen();return;}
    if(!document.fullscreenEnabled||!document.documentElement.requestFullscreen)throw Error('Fullscreen unavailable');
    await document.documentElement.requestFullscreen({navigationUI:'hide'});
    if(!povHero){if(document.fullscreenElement)await document.exitFullscreen();return;}
    ownedFullscreen=true;
  }catch{
    if(povHero)showScreenNotice('Full screen isn’t available in this tab. Try opening GameOn directly in Chrome.');
  }
}
function showPreferences(open){
  controlsOpen=open;prefPanel.hidden=!open;
  povRoot.classList.toggle('pov-settings-open',open);
  prefToggle.setAttribute('aria-expanded',String(open));
  if(open){
    heroPOV.suspend();
    speedSlider.value=preferences.sensitivity;
    $('#pov-speed-value').textContent=preferences.sensitivity+'%';
    portraitCheck.checked=preferences.portrait;
    portraitCheck.disabled=!touchPOV;
    speedSlider.focus({preventScroll:true});
  }else if(!povRoot.hidden&&rotatePanel.hidden)prefToggle.focus({preventScroll:true});
}
function setPreferences(values){
  preferences=povControlPreferences({...preferences,...values});
  storePOVControls(preferences);
  $('#pov-speed-value').textContent=preferences.sensitivity+'%';
}
speedSlider.addEventListener('input',()=>setPreferences({sensitivity:Number(speedSlider.value)}));
portraitCheck.addEventListener('change',()=>setPreferences({portrait:portraitCheck.checked}));
prefPanel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();showPreferences(false);}});
function setRotatePanel(){
  const show=!!povHero&&showRotatePrompt({touch:touchPOV,portrait:portrait.matches,continued:continuedPortrait||preferences.portrait});
  if(show===!rotatePanel.hidden)return;
  if(show){if(controlsOpen)showPreferences(false);heroPOV.suspend();}
  rotatePanel.hidden=!show;
  for(const el of povRoot.children)if(el!==rotatePanel)el.inert=show;
  if(show)rotatePanel.querySelector('button').focus({preventScroll:true});
  else if(povHero)$('#pov-name').focus({preventScroll:true});
}
portrait.addEventListener('change',setRotatePanel);
rotatePanel.addEventListener('keydown',e=>{
  if(e.key==='Escape'){continuedPortrait=true;setRotatePanel();}
  if(e.key==='Tab'){e.preventDefault();rotatePanel.querySelector('button').focus();}
});
function updateLookMode(mode){
  povLookMode=mode;
  povRoot.classList.toggle('pov-mouse',mode!=='touch');
  povRoot.classList.toggle('pov-spectator',!!povStatus);
  if(povStatus){
    $('#pov-tip').textContent={touch:'Spectating · Drag right side to look',ready:'Spectating · Click to capture mouse',locked:'Spectating · Mouse look · Esc releases cursor',drag:'Spectating · Drag to look'}[mode];
    return;
  }
  $('#pov-tip').textContent={
    touch:'Left joystick to move · Drag right side to look',
    ready:'Click to capture mouse · WASD move · E interact',
    locked:'WASD move · Mouse look · E interact · Esc release',
    drag:'WASD move · Drag to look · E interact',
  }[mode];
}
const obscured=()=>[world,...document.querySelectorAll('body > :is(header,aside,#alerts,#bottom,#pins)')];
const heroPOV=createHeroPOV({surface:$('#pov-surface'),joystick:$('#pov-stick'),state:s,
  sensitivity:()=>preferences.sensitivity/100,canControl:()=>!!povHero&&!controlsOpen&&!document.hidden&&rotatePanel.hidden,lookMode:updateLookMode,changed:()=>view.invalidate(),leave:()=>cottageInside&&!povStatus?dismissPOVDialogue():exitHeroView(),interact:usePOVInteraction});

const parcel=createParcelHUD({state:s,village:game.village,hero:heroPOV,view,$,
  take:id=>{const changed=startParcelFavor(s,id);if(changed)void save();return changed;},
  deliver:point=>{const changed=finishParcelFavor(s,point);if(changed)void save();return changed;}
});

const townTalk=createTownTalk();
let parcelOffer=null;
const povButton=$('#pov-interact'),povDialogue=$('#pov-dialogue');
const povSpeaker=povDialogue.querySelector('strong'),povLine=povDialogue.querySelector('span');
function dismissPOVDialogue(){talkUntil=0;parcelOffer=null;povDialogue.hidden=true;}
function sayInPOV(name,line,ms=6500){
  povSpeaker.textContent=name;povLine.textContent=line;
  talkUntil=performance.now()+ms;povDialogue.hidden=false;
}
const targetMarker=$('#pov-target'),targetLabel=targetMarker.querySelector('span');
const raidCue=$('#pov-raid-cue'), lanternGuide=$('#pov-lantern-guide');
const lanternLabel=$('#pov-lantern-label'), lanternArrow=$('#pov-lantern-arrow');
const setText=(element,value)=>{if(element.textContent!==value)element.textContent=value;};
function currentPOVTarget(){
  if(!povHero||povStatus||cottageOpening||controlsOpen||!rotatePanel.hidden)return null;
  const eye=heroPOV.pose,nav=heroPOV.navigation;
  if(!eye||!nav)return null;
  const targets=[];
  const add=(kind,label,point,lift,resident)=>targets.push({kind,label,point,lift,resident});
  if(cottageInside){
    if(townInterior){
      if(nearInteriorExit(eye,townInterior.room))add('exit','Open door',townInterior.room.door,1.57);
    }else{
      if(nearCottageExit(eye))add('exit','Open door',cottageRoom.door,1.32);
      if(nearCottageResident(eye))add('mira','Talk to Mira',cottageRoom.mira,1.46);
    }
  }else{
    const door=cottageDoor(s,eye,nav),market=parcel.deliveryPoint();
    if(door)add('enter','Open door',door.focus,1.28);
    for(const candidate of adjacentTownRooms(s,eye,nav,view.hasTownDoor)){
      add('town-interior','Open door',candidate.focus,candidate.site.era==='medieval'?1.45:1.28,candidate);
    }
    if(market)add('market','Deliver parcel',market,1.35);
    const watch=townFrontier.watchResidents();
    const phase=lanternPhase(s);
    const keeper=phase==='carrying'?lanternKeeper(s,watch):null;
    if(phase==='available'&&lanternInReach(eye,nav,lanternPickup)){
      const anchor=townFrontier.lanternAnchor();
      add('lantern-take','Pick up lantern',anchor??lanternPickup,anchor?.lift??1.38);
    }
    for(const person of townResidentsInReach({state:s,village:game.village,eye,nav,watch})){
      const name=r.people[person.id]?.name??person.name;
      if(person.id===keeper?.id)add('lantern-deliver','Give lantern to '+name,person,1.42,person);
      else if(person.id===parcelOffer&&performance.now()<talkUntil&&!r.parcelFavor)
        add('parcel-offer','Take parcel',person,1.42,person);
      else add('resident','Talk to '+name,person,1.42,person);
    }
  }
  return pickPOVTarget(eye,targets,view.projectPOV);
}
function updatePOVInteractions(now=performance.now()){
  const target=currentPOVTarget();
  targetMarker.hidden=povButton.hidden=!target;
  if(target){
    // Keep the right-thumb action fixed, while the mark follows the exact
    // person or object the action will affect.
    setText(povButton,target.label);
    setText(targetLabel,(povLookMode==='touch'?'':'E · ')+target.label);
    targetMarker.style.translate=Math.round(target.at.x)+'px '+Math.round(target.at.y)+'px';
  }
  if(now>=talkUntil){povDialogue.hidden=true;parcelOffer=null;}
  const cue=controlsOpen||!rotatePanel.hidden?'':povRaidCue(povStatus,returnedUntil,now);
  raidCue.hidden=!cue;
  setText(raidCue,cue);
}
function updateLanternGuide(now){
  const eye=heroPOV.pose,nav=heroPOV.navigation,phase=lanternPhase(s);
  const show=!cottageInside&&!povStatus&&!controlsOpen&&rotatePanel.hidden&&eye&&nav;
  let label='',target=null,key='';
  if(show){
    if(now<lanternThanksUntil) label='Westwatch lantern lit. Thank you!';
    else if(phase==='carrying'){
      const keeper=lanternKeeper(s,townFrontier.watchResidents());
      label=keeper?'Lantern → Westwatch keeper':'The keeper is busy. Keep the lantern for later.';
      if(keeper){target={x:keeper.x,z:keeper.z};key=keeper.id;}
    }else if(phase==='available'&&r.parcelFavor?.stage!=='carrying'){
      label='Dusk favor → Pick up a lantern';target=lanternPickup;key='pickup';
    }
  }
  lanternGuide.hidden=!label;
  lanternArrow.hidden=true;
  povRoot.classList.toggle('pov-lantern-active',!!label);
  setText(lanternLabel,label);
  if(!target)return;
  if(key!==lanternRouteKey||nav!==lanternNav||now>=lanternRefresh){
    lanternRouteKey=key;lanternNav=nav;lanternRefresh=now+700;
    lanternRoute=nav.route(eye,target);
  }
  if(!lanternInReach(eye,nav,target)&&lanternRoute?.length){
    const next=lanternRoute.find(point=>Math.hypot(point.x-eye.x,point.z-eye.z)>1.2)??target;
    lanternArrow.hidden=false;
    lanternArrow.style.rotate=(eye.yaw-Math.atan2(next.x-eye.x,next.z-eye.z))+'rad';
  }
}
// Match building identity and fitted variant, not merely the interior art.
function coopEye(){
  if(!povHero||povStatus||!heroPOV.pose)return null;
  const space=townInterior?sharedRoomId(townInterior.site,townInterior.key):cottageInside?'cottage':undefined;
  return cottageInside&&!space?null:{...heroPOV.pose,moving:lastWalking,space};
}
function cottageHeader(){
  const name=r.people[povHero].name;
  $('#pov-name').textContent=povStatus?name+' · '+povStatus:cottageInside?(townInterior?.room.name??'Rowan Cottage'):name+' · First person';
  $('[data-act="pov-exit"]').hidden=cottageInside&&!povStatus;
}
function leaveCottage(){
  if(!cottageInside)return;
  cottageInside=false;townInterior=null;dismissPOVDialogue();
  view.setCottage(null);
  view.setHeroPOV(heroPOV.leaveSpace());
  cottageHeader();
  $('#pov-name').focus({preventScroll:true});
  updatePOVInteractions();
}
function usePOVInteraction(){
  const target=currentPOVTarget();
  if(!target)return;
  const eye=heroPOV.pose;
  if(target.kind==='enter')void openCottage();
  else if(target.kind==='town-interior')void openTownInterior(target.resident);
  else if(target.kind==='exit')leaveCottage();
  else if(target.kind==='mira'){
    sayInPOV('Mira',townTalk.next({id:'mira',role:'Housekeeper',sector:'residential',season:s.season}));
    view.invalidate();
  }else if(target.kind==='market'){
    if(parcel.interact('market'))dismissPOVDialogue();
  }else if(target.kind==='lantern-take'){
    if(takeLantern(s,eye,heroPOV.navigation)){
      sayInPOV('Lantern','Take it to the keeper at Westwatch.');view.invalidate();void save();
    }
  }else if(target.kind==='lantern-deliver'){
    const keeper=finishLanternFavor(s,eye,heroPOV.navigation,townFrontier.watchResidents());
    if(keeper){
      lanternThanksUntil=performance.now()+4200;
      townFrontier.lightLantern(keeper);
      sayInPOV(r.people[keeper.id].name,'Thanks! I’ll light the way home.');
      view.invalidate();void save();
    }
  }else if(target.kind==='parcel-offer'){
    const person=target.resident;
    const name=r.people[person.id]?.name??person.name;
    const took=parcel.interact('resident',person.id);
    parcelOffer=null;
    if(took)sayInPOV(name,parcelThanksLine);
    else dismissPOVDialogue();
  }else if(target.kind==='resident'){
    const person=target.resident;
    const info=r.people[person.id],name=info?.name??person.name;
    if(!r.parcelFavor&&!person.watch&&townTalk.readyForFavor(person.id)&&parcel.canOffer(person.id)){
      parcelOffer=person.id;townTalk.madeOffer(person.id);
      sayInPOV(name,parcelOfferLine,9000);
    }else{
      parcelOffer=null;
      const role=info?.role,sector=info?.sector;
      const appearance=person.watch?{}:game.village.visual(person);
      sayInPOV(name,townTalk.next({id:person.id,role,sector,phase:person.phase,tool:appearance.tool,
        era:districtWardrobes(s)[sector],season:s.season,gathering:r.gathering?.kind}));
    }
  }
  updatePOVInteractions();
}
async function openCottage(){
  const eye=heroPOV.pose;
  if(cottageOpening||!cottageDoor(s,eye,heroPOV.navigation))return;
  const pending=Symbol();cottageOpening=pending;updatePOVInteractions();
  try{
    const room=await view.prepareCottage();
    if(cottageOpening!==pending||heroPOV.pose!==eye||!cottageDoor(s,eye,heroPOV.navigation))return;
    const localEye=heroPOV.enterSpace(cottageRoom.spawn,cottageNavigation);
    if(!localEye)return;
    cottageInside=true;dismissPOVDialogue();
    parcel.reset();
    view.setCottage(room,'cottage');view.setHeroPOV(localEye);
    cottageHeader();
    $('#pov-name').focus({preventScroll:true});
  }catch(error){
    if(cottageOpening===pending)sayInPOV('Rowan Cottage','The door didn’t open. Try again.');
    console.warn('Could not open cottage',error);
  }finally{
    if(cottageOpening===pending){cottageOpening=null;updatePOVInteractions();}
  }
}

async function openTownInterior(candidate){
  const eye=heroPOV.pose;
  const pending=Symbol();cottageOpening=pending;updatePOVInteractions();
  try{
    const scene=await view.prepareInterior(candidate.key);
    if(cottageOpening!==pending||heroPOV.pose!==eye)return;
    const valid=adjacentTownRooms(s,eye,heroPOV.navigation,view.hasTownDoor).find(c=>c.site.id===candidate.site.id&&c.room===candidate.room);
    if(!valid)return;
    const localEye=heroPOV.enterSpace(valid.room.spawn,interiorNavigation(valid.room));
    if(!localEye)return;
    townInterior=valid;cottageInside=true;dismissPOVDialogue();parcel.reset();
    view.setCottage(scene,sharedRoomId(valid.site,valid.key));view.setHeroPOV(localEye);
    cottageHeader();$('#pov-name').focus({preventScroll:true});
  }catch(error){
    if(cottageOpening===pending)sayInPOV(candidate.room.name,'The door didn’t open. Try again.');
    console.warn('Could not open town interior',error);
  }finally{
    if(cottageOpening===pending){cottageOpening=null;updatePOVInteractions();}
  }
}
function syncTownInterior(){
  if(!townInterior||povStatus)return;
  const original=townInterior.site, current=resolveTownRoomSite(s,original);
  if(townRoomFor(current,s.jobs)!==townInterior.room||
      current.x!==original.x||current.z!==original.z||current.angle!==original.angle)leaveCottage();
}

function syncHeroAssignment(){
  if(!povHero)return;
  if(!r.people[povHero]){exitHeroView();return;}
  const next=status(s,povHero);
  if(next===povStatus)return;
  const wasSpectating=!!povStatus;
  povStatus=next;
  dismissPOVDialogue();parcel.reset();
  if(next&&!wasSpectating){
    returnedUntil=0;
    cottageOpening=null;
    view.setHeroPOV(heroPOV.spectate(),firstPersonRaidCamera());
  }else if(!next&&wasSpectating){
    returnedUntil=performance.now()+2800;
    view.setHeroPOV(heroPOV.resume());
  }
  cottageHeader();updateLookMode(povLookMode);updatePOVInteractions();
}

function enterHeroView(id,pointer){
  if(!isHero(id)||!r.people[id]||!availableForStreetView(s,id,status(s,id))||expeditionView||povHero)return;
  povRestoreFocus=document.activeElement?.dataset.act==='hero-pov'?'heroes':'people';
  if(dialog.open)dialog.close();
  povHero=id;
  cottageHeader();
  document.body.classList.add('hero-pov-active');
  for(const el of obscured())el.inert=true;
  $('#hero-pov').hidden=false;
  touchPOV=usesTouchPOV({pointer,coarse:coarsePointer.matches,touchPoints:navigator.maxTouchPoints,
    platform:navigator.platform,agent:navigator.userAgent,mobile:navigator.userAgentData?.mobile});
  continuedPortrait=false;returnedUntil=0;
  view.setHeroPOV(heroPOV.enter(id,{touch:touchPOV}));
  parcel.reset();
  $('[data-act="pov-exit"]').focus({preventScroll:true});
  setRotatePanel();syncHeroAssignment();
  if(!touchPOV)heroPOV.captureMouse();
}
function exitHeroView(){
  if(!povHero)return;
  povHero='';povStatus='';returnedUntil=0;
  showScreenNotice('');
  if(ownedFullscreen&&document.fullscreenElement){
    ownedFullscreen=false;
    void document.exitFullscreen().catch(()=>{});
  }
  updateLookMode(povLookMode);setRotatePanel();
  if(controlsOpen)showPreferences(false);
  cottageOpening=null;cottageInside=false;townInterior=null;dismissPOVDialogue();povButton.hidden=true;
  targetMarker.hidden=raidCue.hidden=lanternGuide.hidden=true;
  povRoot.classList.remove('pov-lantern-active');
  view.setCottage(null);
  heroPOV.exit();
  view.setHeroPOV(null);
  $('#hero-pov').hidden=true;
  document.body.classList.remove('hero-pov-active');
  for(const el of obscured())el.inert=false;
  if(povRestoreFocus)$('[data-act="'+povRestoreFocus+'"]')?.focus({preventScroll:true});
  povRestoreFocus=null;
}
let expeditionView, openingExpedition=false,finishingExpedition=false,townElements=[];
function leaveExpedition(){
  expeditionView?.destroy();
  expeditionView=null;
  document.body.classList.remove('expedition-active');
  for(const node of townElements)node.inert=false;
  townElements=[];
  view.invalidate();
  hud();
  $('#dungeon').focus({preventScroll:true});
}
async function finishExpedition(collect){
  if(finishingExpedition)return;
  finishingExpedition=true;
  try{
    const result=await storage.transact(game.village.snapshot,()=>collect?collectExpedition(s):retireExpedition(s));
    if(result){leaveExpedition();if(collect)open('journal');}
  }finally{finishingExpedition=false;}
}
async function openExpedition(){
  if(!campaignExpeditions)return;
  if(povHero)exitHeroView();
  if(!r.trip?.dungeon||expeditionView||openingExpedition)return;
  openingExpedition=true;
  try {
    const {mountDungeon}=await import('./dungeon-view.js');
    if(!r.trip?.dungeon)return;
    townElements=[...document.body.children];
    expeditionView=mountDungeon({...dungeonArt,people:r.people,
      onExit:()=>{leaveExpedition();save();},
      onRetreat:()=>finishExpedition(false),
      onNext:()=>{if(descend(s))save();},
      onLoot:()=>finishExpedition(true)});
    document.body.classList.add('expedition-active');
    for(const node of townElements)node.inert=true;
  } catch(error){
    console.error(error);
    $('#warning').textContent='Could not open the dungeon. Your party is saved; use Resume dungeon to retry.';
  } finally { openingExpedition=false; }
}
function centre(x,z,span=18) {
  following='';
  view.stopFollowing(false);
  view.lookAt(x,z,span);
}
function watch(id,pointer) {
  if(isHero(id)){enterHeroView(id,pointer);return;}
  dialog.close();
  const p=game.village.people.find(v=>v.id===id);
  if(!p||r.people[id]?.sector==='watch'||status(s,id)) {
    const g=gates[r.trip?.index];
    if(status(s,id)==='Exploring')centre(g.x,g.z,13);
    else centre(-40,0,15);
    return;
  }
  following=id;
  view.followCitizen(p);
}
const input=bindWorldInput(world,view,{
  markerLayer:$('#pins'),dragDraft:()=>false,pan:view.pan,
  manualCamera:()=>{following='';view.stopFollowing(false);},
  tap(x,y,type) {
    const g=campaignExpeditions&&gates[r.gate?.index],pt=g&&view.groundPoint(x,y);
    if(g&&pt&&Math.hypot(pt.x-g.x,pt.z-g.z)<3)return open('party');
    const p=view.citizenAt(x,y,type==='touch');
    if(p&&r.people[p.id])return watch(p.id);
    if(view.buildingAt(x,y)?.sector==='education')return open('research');
    if(following) {following='';view.stopFollowing(true);}
  },
});
const amount=n=>n>0&&n<.01?'<0.01':Number(n.toFixed(2)).toLocaleString('en');
function receipt({source,gross,spent,kept}) {
  const label={work:'Last work payout',trade:'Last trade',dungeon:'Last expedition',idle:'While you were away'}[source];
  return `<div class="receipt"><strong>${label}</strong>`+
    resources.map(k=>`<span title="${k}">${icon(k)}<span class="sr">${k}</span></span>`).join('')+
    [['Income',gross],['To districts',spent],['Kept in town',kept]].map(([title,sum])=>
      `<span>${title}</span>`+resources.map(k=>`<span>${amount(sum[k])}</span>`).join('')).join('')+'</div>';
}
function districtRows() {
  return `<section id="journey" aria-label="Town progress">
    <div><strong id="era-title"></strong><small id="era-label"></small></div>
    <ol>${['forest',...districtEras].map(era=>`<li data-era="${era}">${raidStyles[era].title}</li>`).join('')}</ol>
    <b id="next-goal"></b><small id="next-hint"></small>
    </section><div class="town-needs"><strong id="town-morale"></strong><small id="town-capacity"></small></div><details class="accounts"><summary>Income &amp; away earnings</summary><small id="chapter"></small><div id="payday"></div></details><small id="split"></small>`+
    entries({watch:districts.watch,...districts},(id,d)=>`<div class="budget" data-id="${id}">
    <button data-act="visit" data-id="${id}" title="Visit ${d.name}">${icon(d.icon)}<span>${d.name}<small>${id==='education'?'Knowledge':d.short}</small><small class="era-hint"></small></span></button>
    <div><label><input type="range" aria-label="${d.name} funding" min="0" max="100" value="${r.budgets[id].weight}"><output></output></label>
    <small></small><small class="district-service"></small><div class="allocation">${resources.map(k=>`<span title="${k}">${icon(k)}<b></b><span class="sr"> ${k}</span></span>`).join('')}</div></div></div>`);
}
function refreshBudgets() {
  const active=Object.values(r.budgets).some(b=>b.weight);
  const needs=economy(s);
  const shift=needs.morale<68?' · Taking breaks':'';
  $('#town-morale').textContent='Motivation '+needs.morale+'% · Work rate '+Math.round(needs.multiplier*100)+'%'+shift;
  $('#town-capacity').textContent=needs.people+' residents · Limit '+needs.capacity+
    (needs.people>=needs.capacity?' · Need more '+needs.blocked.toLowerCase():'');
  const values={
    residential:'Beds: '+needs.housing,
    healthcare:'Care capacity: '+needs.healthcare,
    agriculture:'Food for '+needs.food,
    education:'Research tier '+Math.min(5,level(s,'education')),
  };
  const progress=townGoal(s);
  $('#era-title').textContent=raidStyles[progress.era].title+' epoch';
  $('#era-label').textContent=progress.label;
  $('#next-goal').textContent=progress.goal;
  $('#next-hint').textContent=progress.hint;
  for(const li of sheet.querySelectorAll('#journey li')){
    const era=li.dataset.era;
    li.classList.toggle('reached',districtEras.indexOf(era)<=districtEras.indexOf(progress.era));
    li.setAttribute('aria-current',era===progress.era?'step':'false');
  }
  $('#chapter').textContent=chapterHint(s);
  const work=r.payday?.gross;
  const funding=work?payoutFunding(s,'work',work):null;
  $('#split').textContent=active?(funding?'Est. per payday: '+amount(funding.gold)+' gold to districts · '+amount(work.gold-funding.gold)+' kept':'Funding estimate after first payday'):'Funding paused · Income goes to town';
  const summary=(returnReceipt?receipt(returnReceipt):'')+(r.payday?receipt(r.payday):'')+(r.windfall&&(campaignExpeditions||r.windfall.source!=='dungeon')?receipt(r.windfall):'');
  if($('#payday').innerHTML!==summary)$('#payday').innerHTML=summary;
  for(const row of sheet.querySelectorAll('.budget')) {
    const id=row.dataset.id,b=r.budgets[id];
    const job=s.jobs.find(j=>j.pose.sector===id);
    row.querySelector('.era-hint').textContent=eraHint(s,id);
    const headcount=Object.values(r.people).filter(p=>p.sector===id&&(id!=='watch'||p.role==='Soldier')).length;
    const text=job?constructionPhase(job).label+' · '+buildingName(job.pose)+' · ~'+time((job.duration-job.elapsed)/game.constructionRate(job)):
      id==='watch'&&r.training?'Fortifying · ~'+time(r.training.left/(r.training.cozyRate?game.buildingPace(id):1)):projectStatus(s,game,id);
    const fraction=share(s,id);
    const percent=amount(fraction*100)+'%';
    row.querySelector('output').textContent=percent;
    row.querySelector('.district-service').textContent=values[id]??districtService[id];
    row.querySelector('div > small').textContent='Lv '+level(s,id)+' · '+headcount+(id==='watch'?' soldiers':' residents')+' · '+text;
    const slider=row.querySelector('input');
    slider.style.setProperty('--weight',b.weight+'%');
    slider.setAttribute('aria-valuetext',percent+' of the district budget');
    row.querySelectorAll('.allocation b').forEach((node,i)=>node.textContent=funding?amount(funding[resources[i]]*fraction):'—');
  }
}
function cards(isHero) {
  return (isHero?(campaignExpeditions?'<p>Recruit a hero to discover dungeons. Each hero keeps their own gear.</p>':'<p>Recruit a hero to help defend Westwatch and explore town in first person.</p>'):`<button class="link" data-act="visit" data-id="education">${icon('guide')} Visit Owlcrest · Knowledge district ›</button>`)+
    entries(isHero?heroes:studies,(id,item)=>{
      const done=isHero?r.people[id]:r.known.includes(id);
      const active=!isHero&&r.study?.id===id;
      const statsNow=done&&isHero?stats(s,id):item;
      const locked=!isHero&&!done&&!active&&researchLock(s,id);
      const disabled=done||locked||!canPay(s,item.cost)||(!isHero&&r.study);
      const label=done?(isHero?'Hired':'Learned'):active?time(r.study.left):locked?locked:isHero?'Recruit':'Study';
      return `<article><h2>${icon(isHero?'crown':'guide')}${item.name}</h2>
      <small>${isHero?item.role+' · Lv '+(done?.level??1)+' · Power '+statsNow.power+' · Guard '+statsNow.guard:(item.era?raidStyles[item.era].title+' · ':'')+item.duration+'s research'}</small>
      <p>${!campaignExpeditions&&isHero?({vale:'A scout who helps defend Westwatch.',rune:'Has the highest starting power.'}[id]??item.perk):item.perk}</p><div class="buy">${goods(item.cost,!done&&!active)}
      <button class="primary" data-act="${isHero?'hire':'study'}" data-id="${id}" ${disabled?'disabled':''}>${label}</button></div>${done&&isHero?`<button class="hero-pov-button" data-act="hero-pov" data-id="${id}" aria-label="${r.raid?.ids.includes(id)?'Spectate raid with':'First-person view as'} ${item.name}" ${!availableForStreetView(s,id,status(s,id))?'disabled':''}>${icon('compass')}${r.raid?.ids.includes(id)?'Spectate raid':status(s,id)||'First-person view'}</button>`+(campaignExpeditions?heroGearMarkup(id,done,!!status(s,id)):''):''}</article>`;
    });
}
function people(select) {
  return (select?`<p>${gates[gateIndex].theme} · Rich in ${gates[gateIndex].bonus}. Choose one hero to lead and up to two townsfolk to follow. The party is away from town duties until it returns.</p>`:'')+
    entries(Object.fromEntries(Object.entries(r.people).sort(([a],[b])=>Number(!!heroes[b])-Number(!!heroes[a]))),(id,p)=>{
      const busy=status(s,id),selected=party.includes(id);
      const worker=game.village.people.find(w=>w.id===id);
      const rank=specialty(p);
      const note=worker&&!select&&!busy?game.village.details(worker).activity:'';
      return `<button class="person" data-id="${esc(id)}" data-act="${select?'pick':'watch'}" ${select?'aria-pressed="'+selected+'"':''} ${busy&&(select||(isHero(id)&&!availableForStreetView(s,id,busy)))?'disabled':''}>
      ${icon(heroes[id]?'crown':districts[p.sector].icon)}<span>${esc(p.name)} · Lv ${p.level}<small>${rank.title?rank.title+' ':''}${esc(p.role)} · ${districts[p.sector].name}${rank.gain?' · +'+rank.gain*100+'%':''}</small>${note?'<small class="doing">'+esc(note)+'</small>':''}</span>
      <b>${!select&&isHero(id)&&r.raid?.ids.includes(id)?'Spectate ›':busy||(select?selected?'Ready':'+':isHero(id)?'First person ›':'Watch ›')}</b></button>`;
    });
}
function journal() {
  return (returnReceipt?receipt(returnReceipt):'')+(report?`<article><h2>${icon('shield')}${esc(report.title)}</h2><p>${esc(report.text)}</p></article>`:'')+
    (r.fallen.length?`<article><h2>In memory</h2>${r.fallen.map(p=>esc(p.name)+' · Lv '+p.level).join(', ')}</article>`:'')+
    (campaignExpeditions&&Object.keys(r.relics).length?`<article><h2>Westwatch treasures</h2>${entries(r.relics,(k,n)=>esc(k)+' × '+n+' ')}</article>`:'')+
    r.log.map((item,i)=>showTownJournalEntry(s,item)?`<button class="entry" data-act="event" data-id="${i}"><strong>${esc(item.title)} ›</strong><small>${esc(item.text)}</small></button>`:'').join('');
}
const coin=n=>Math.floor(n).toLocaleString('en');
const landmarkName=kind=>buildingName({kind});
function storePanel(){
  const shelf=shelves.find(cat=>cat.id===storeShelf);
  const order=r.landmarkOrder;
  const available=kind=>!order&&!storeJob(s,kind)&&!storePlacement(s,kind)&&s.gold>=goldStore[kind].price;
  const wallet=`<div class="store-wallet">${icon('gold')} <strong>${coin(s.gold)} gold</strong><small>Town treasury</small></div>`;
  const notice=`<p class="store-notice" role="status">${esc(storeNotice)}</p>`;
  if(storeReview){
    const kind=storeReview;
    return wallet+notice+`<article class="store-review"><h2>${esc(landmarkName(kind))}</h2><p>Costs ${coin(goldStore[kind].price)} gold. Townsfolk will choose a safe spot and build it. If space is tight, they may clear an old decoration, never an important building.</p><div class="store-actions"><button data-act="store-back">Back</button><button data-act="store-buy" data-id="${kind}" class="primary" ${available(kind)?'':'disabled'}>Commission</button></div></article>`;
  }
  const progress=order?`<article class="store-order"><strong>${esc(landmarkName(order.kind))}</strong><small>Waiting for a crew</small><button data-act="store-cancel">Cancel and refund</button></article>`:'';
  return wallet+(campaignExpeditions?`<div class="store-actions" aria-label="Store departments"><button data-act="store-shelf" data-id="artwork" aria-pressed="${!!shelf}">Landmarks</button><button data-act="store-shelf" data-id="equipment" aria-pressed="${!shelf}">Equipment</button></div>`:'')+notice+
    (shelf? progress+`<div class="store-filters" aria-label="Landmark categories">${shelves.map(cat=>`<button data-act="store-shelf" data-id="${cat.id}" aria-pressed="${cat===shelf}">${esc(cat.label)}</button>`).join('')}</div>`+
      shelf.items.map(([kind,item])=>{
        const built=storePlacement(s,kind),job=storeJob(s,kind);
        const state=built?'Visit':job?'View build':order?.kind===kind?'Queued':s.gold<item.price?'Need gold':'Buy';
        return `<article class="store-card"><div class="store-art" data-art="${kind}">${icon(shelf.icon)}</div><div><h2>${esc(landmarkName(kind))}</h2><small>${coin(item.price)} gold</small></div><button class="primary" data-act="${built||job?'store-visit':'store-review'}" data-id="${kind}" aria-label="${state} ${esc(landmarkName(kind))}" ${built||job||available(kind)?'':'disabled'}>${state}</button></article>`;
      }).join(''):'<p>Hero equipment will be available here in a future update.</p>');
}

const storeArt=new Map();
let portraits;
function loadStoreArt(){
  for(const card of sheet.querySelectorAll('[data-art]')){
    const kind=card.dataset.art;
    if(!storeArt.has(kind))continue;
    const url=storeArt.get(kind);
    if(!url)continue;
    const img=new Image();img.src=url;img.alt='';card.replaceChildren(img);
  }
  portraits?.disconnect();
  portraits=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue;
      portraits?.unobserve(target);
      const kind=target.dataset.art;
      if(storeArt.has(kind))continue;
      storeArt.set(kind,null);
      import('./storage-portraits.js').then(m=>m.storagePortrait({kind})).then(url=>{
        storeArt.set(kind,url);
        if(!url||panel!=='store'||!dialog.open)return;
        const fresh=sheet.querySelector('[data-art="'+kind+'"]');
        if(fresh){const img=new Image();img.src=url;img.alt='';fresh.replaceChildren(img);}
      }).catch(()=>{});
    }
  },{root:sheet});
  for(const card of sheet.querySelectorAll('[data-art]'))if(!storeArt.has(card.dataset.art))portraits.observe(card);
}

function renderPanel() {
  if(!dialog.open)return;
  const top=sheet.scrollTop;
  if(panel==='districts'&&sheet.querySelector('.budget'))return refreshBudgets();
  const html=panel==='districts'?districtRows():panel==='heroes'?cards(true):panel==='research'?cards(false):
    panel==='journal'?journal():panel==='store'?storePanel():people(panel==='party');
  if(sheetMarkup!==html) {
    sheetMarkup=html;
    const focused=document.activeElement?.dataset;
    sheet.innerHTML=html;
    if(focused?.id) Array.from(sheet.querySelectorAll('button')).find(el=>el.dataset.id===focused.id&&el.dataset.act===focused.act)?.focus({preventScroll:true});
    sheet.scrollTop=top;
    if(panel==='store')loadStoreArt();
  }
  if(panel==='districts')refreshBudgets();
  if(panel==='party') {
    const ready=r.gate?.index===gateIndex;
    const leader=party.find(isHero);
    const footer=ready?`<button class="primary" data-act="send" ${leader?'':'disabled'}>${leader?'Enter dungeon · '+party.length+'/3':'Select a hero to lead'}</button>`:'The gate has closed.';
    if(footer!==footMarkup) {footMarkup=footer;$('#foot').innerHTML=footer;}
  }
}
function open(name) {
  if(name==='party'&&!campaignExpeditions)return;
  panel=name;
  report=name==='journal'?r.report:null;
  if(report){r.report=null;save();}
  gateIndex=r.gate?.index;
  if(name==='party'&&!r.gate)return;
  party=[];
  $('#caption').textContent=name==='store'?'Gold Store':tabs[name]?.[0]??gates[gateIndex].name;
  if(name==='store'){storeReview='';storeNotice='';}
  sheetMarkup=footMarkup='';
  sheet.replaceChildren();
  $('#foot').replaceChildren();
  dialog.showModal();
  renderPanel();
}
sheet.addEventListener('input',e=>{
  if(e.target.type!=='range')return;
  r.budgets[e.target.closest('.budget').dataset.id].weight=e.target.valueAsNumber;
  refreshBudgets();
});
sheet.addEventListener('change',save);
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
document.body.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-act]');
  if(!btn)return;
  const {act,id}=btn.dataset;
  if(tabs[act]||act==='party'||act==='store')return open(act);
  if(act.startsWith('store-'))queueMicrotask(renderPanel);
  switch(act) {
    case 'close':dialog.close();break;
    case 'store-shelf':if(id==='equipment'&&!campaignExpeditions)break;storeShelf=id;storeReview='';storeNotice='';sheet.scrollTop=0;break;
    case 'store-review':storeReview=id;storeNotice='';sheet.scrollTop=0;break;
    case 'store-back':storeReview='';storeNotice='';break;
    case 'store-buy':{
      const result=orderLandmark(s,id,game.village.people);
      if(result==='ordered'){storeReview='';storeNotice='Ordered. A crew will start as soon as it can.';save();}
      else storeNotice=result==='no-site'?'No safe site is available. No gold was spent.':'This item isn’t available to order right now.';
      break;
    }
    case 'store-cancel':if(cancelLandmark(s)){storeNotice='Order cancelled. Gold returned.';save();}break;
    case 'store-visit':{
      const pose=storePlacement(s,id)??storeJob(s,id)?.pose;
      if(pose){dialog.close();centre(pose.x,pose.z,15);}
      break;
    }
    case 'watch':watch(id,e.pointerType);break;
    case 'hero-pov':enterHeroView(id,e.pointerType);break;
    case 'pov-exit':exitHeroView();break;
    case 'pov-settings':showPreferences(!controlsOpen);break;
    case 'pov-portrait':continuedPortrait=true;setPreferences({portrait:true});setRotatePanel();break;
    case 'pov-fullscreen':void togglePOVFullscreen();break;
    case 'pov-interact':usePOVInteraction();break;
    case 'visit':dialog.close();centre(...districts[id].badge,id==='watch'?16:22);break;
    case 'event':dialog.close();centre(...r.log[id].location);break;
    case 'news':if(following){following='';view.stopFollowing(true);}else if(news.title==='Welcome back')open('journal');else centre(...news.location);break;
    case 'hire':if(hire(s,id))save();break;
    case 'study':if(research(s,id))save();break;
    case 'gear':if(campaignExpeditions&&handleGearAction(s,btn))save();break;
    case 'pick':
      if(!campaignExpeditions)break;
      if(party.includes(id))party=party.filter(v=>v!==id);
      else if(!status(s,id)){
        if(isHero(id))party=[id,...party.filter(v=>!isHero(v)).slice(0,2)];
        else if(party.filter(v=>!isHero(v)).length<2)party.push(id);
      }
      break;
    case 'send':
      if(campaignExpeditions&&r.gate?.index===gateIndex&&depart(s,party)){dialog.close();save();void openExpedition();}
      break;
    case 'gate':{
      if(!campaignExpeditions)break;
      if(r.trip?.dungeon){void openExpedition();break;}
      const g=gates[(r.gate??r.trip)?.index];
      if(g)centre(g.x,g.z,14);
      if(r.gate)open('party');
      break;
    }
    case 'visitor':{
      if(r.gathering){
        const site=s.buildings.find(p=>p.id===r.gathering.site);
        if(site){
          const point=entrance(site,1.85);
          centre(point.x,point.z,12);
        }
        break;
      }
      const v=visitors[r.visitor?.kind];
      if(v)centre(v.x,v.z,12);
      break;
    }
    case 'battle':
      if(r.report&&(!r.raid||r.raid.resolved))open('journal');
      else if(r.raid)centre(-43.9,0,raidStyles[r.raid.era].reach>3?15:11);
      break;
    case 'pause':paused=!paused;break;
    case 'speed':speed=speed===4?1:speed*2;paused=false;break;
    case 'home':centre(0,0,31);break;
    case 'in':view.zoom(.76);break;
    case 'out':view.zoom(1.32);break;
  }
  view.invalidate();
  hud();
});

function hud() {
  $('#stock').innerHTML=goods(s);
  $('#season').textContent=s.season+' · '+Object.keys(r.people).length+' people';
  const pause=$('[data-act="pause"]');
  pause.innerHTML=icon(paused?'resume':'pause');
  pause.setAttribute('aria-label',paused?'Resume':'Pause');
  $('[data-act="speed"]').textContent=speed+'×';
  const alarm=$('#alarm'),dungeon=$('#dungeon');
  alarm.hidden=!r.report&&!r.raid;
  alarm.innerHTML=icon('shield')+(r.raid&&!r.raid.resolved?('Watch defense · '+raidStyles[r.raid.era].title):r.report?'Battle report':'Returning');
  const visitor=$('#visitor');
  visitor.hidden=!r.visitor&&!r.gathering;
  if(r.gathering)visitor.innerHTML=icon('leaf')+(r.gathering.kind==='market'?'Market break':'Opening day');
  if(r.visitor)visitor.innerHTML=icon('leaf')+'Watch '+visitors[r.visitor.kind].name;
  dungeon.hidden=!campaignExpeditions||!r.gate&&!r.trip;
  dungeon.innerHTML=icon('spark')+(r.gate?'Dungeon · '+time(r.gate.until-s.time):r.trip?.dungeon?'Resume dungeon · Floor '+r.trip.dungeon.floor:r.trip?'Exploring · '+time(r.trip.end-s.time):'');
  news=r.log.find(item=>showTownJournalEntry(s,item))??{title:'Town life',text:'See how the town is growing.',location:[0,0]};
  const p=r.people[following];
  const worker=following&&game.village.people.find(w=>w.id===following);
  const activity=worker&&game.village.details(worker).activity;
  $('#news').innerHTML=p?`<strong>${esc(p.name)} · Lv ${p.level}</strong><span>${esc(activity||p.role)}</span> ×`:
    `${icon('leaf')}<span><strong>${esc(news.title)}</strong> ${esc(news.text)}</span> ›`;
  if(following&&status(s,following)){following='';view.stopFollowing(true);}

  if(panel==='party'&&dialog.open) party=party.filter(id=>r.people[id]&&!status(s,id));
  renderPanel();
}
let last=performance.now(),nextSave=last,nextHud=0;
function frame(now) {
  const overlay=expeditionView,run=r.trip?.dungeon;
  const elapsed=document.hidden?0:Math.min(1,Math.max(0,(now-last)/1000));
  const raw=(overlay?overlay.paused:paused)?0:elapsed;
  const multiplier=overlay?1:speed,delta=raw*multiplier;
  last=now;
  for(let left=delta;left>0;left-=.2) {
    const dt=Math.min(left,.2);
    for(const job of game.step(dt,dt/multiplier))view.reveal(job.pose);
  }
  if(overlay&&run){
    // Keep warnings visible across slow frames without slowing town income.
    if(raw&&!finishingExpedition){
      const vector=overlay.input();
      for(let tail=Math.min(raw,.1);tail>.0001;tail-=.05)stepDungeon(run,Math.min(tail,.05),vector);
    }
    overlay.render(run,Math.min(.08,raw));
  }else{
    let heroWalk=null;
    if(povHero){
      syncHeroAssignment();syncTownInterior();
      heroWalk=heroPOV.tick(elapsed);
      lastWalking=(heroWalk?.distance??0)>.002;
    }else input.flush();
    if(now<lanternThanksUntil)view.invalidate();
    view.render(delta,!!povHero||input.active(),Math.min(.25,delta),heroWalk);
    if(povHero){if(!cottageInside&&!povStatus)parcel.sync(now);updateLanternGuide(now);updatePOVInteractions(now);}
    coopHost?.draw(coopEye());
    const pin=$('#portal'),g=campaignExpeditions&&gates[r.gate?.index];
    const spot=!povHero&&g&&view.project(g.x,g.z,4);
    pin.hidden=!spot?.visible;
    if(spot)pin.style.transform=`translate(${spot.x}px,${spot.y}px) translate(-50%,-100%)`;
  }
  if(now>=nextHud){hud();nextHud=now+550;}
  if(now>=nextSave){save();nextSave=now+3500;}
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{last=performance.now();presence(document.hidden);});
window.addEventListener('pagehide',()=>presence(true));
window.addEventListener('pageshow',()=>{last=performance.now();presence(document.hidden);});
centre(0,0,31);
loading.hidden=true;
hud();
requestAnimationFrame(frame);
