import {mountCatalog,selectedResidentMount,isResidentMount} from './resident-mounts.js';
import {createRestaurantGuide} from './restaurant-route.js';
import {taskWaypoint,routedTaskWaypoint} from './task-waypoint.js';
import {createRestaurant,restaurantLayout,foodBag,ingredients,ingredientIcons,menu,gatherFood,missingIngredients,restaurantStation,supplyGoal} from './resident-restaurant.js';
import './resident-restaurant.css';
import {jobActionCandidate,makeJobRoute,jobGuideText,jobTaskWaypoint} from './resident-job-guidance.js';
import {nearestTraversalLadder,traversalRoute} from './resident-traversal.js';
import {roomSeats,homeSeats,publicSeats,reachableSeats} from './resident-seating.js';
import {woolTargets,sheepInReach,useWoolTarget,woolCount} from './resident-wool.js';
import {mountCraftPanel} from './resident-craft-panel.js';
import {walkingHeight as traversalGround} from './resident-traversal.js';
import {forageInReach,foragePrompt,takeForageAction} from './resident-forage.js';
import {fitDirectionGuide} from './direction-guide.js';
import {storyPlace} from './resident-chapters.js';
import {districtMeetingName} from './resident-posts.js';
import {activeResidentStory,guidedResidentStory,activateResidentChapter,chapterGoal,chapterOpen,discoverResidentChapters,finishChapterStep,residentChapterDecor,residentChapterIds} from './resident-chapters.js';
import {residentStoryCatalog as chapterCatalog} from './resident-story-catalog.js';
import {applyLandingAction,chooseLandingPath,landingGoal,landingName,landingPaths,landingPhase,landingPropPositions,startLanding} from './resident-landing.js';
import {advanceRiverLine,castRiverLine,landRiverCatch,reelRiverFish,riverCastTarget} from './resident-fishing.js';
import {waterHeight} from './fishing.js';
import {claimVisitWork,visitWorkKey} from './resident-visit-work.js';
import {classroomSeat,classroomJobTarget} from './resident-class.js';
import {makeClassPanel} from './resident-class-panel.js';
import {equipResidentGear,mountResidentPersonalUI} from './resident-personal-store.js';
import {forageGesture,handoffCue,residentJobCarry,residentJobCue} from './resident-job-art.js';
import {aimHomeGround,atHomeGarden,craftBenchInReach,canPlaceHomeDecoration,homeCatalog,homeDecorFootprint,homeInteriorFixtures,homeBedInReach,homeBedView,homeDoor,personalHomeRoom,personalLand,relocateHomeDecoration,restoreChapterKeepsakes,restoreLandingKeepsake,setUpHome} from './resident-home.js';
import {mountResidentHomeMenu} from './resident-home-menu.js';
import {castleObstacles} from './medieval-castle.js';
import {interiorNavigation as personalNavigation} from './town-interiors.js';
import {residentId,residentLook,residentName,rememberResidentAppearance} from './resident-profile.js';
import {mountResidentCreator} from './resident-creator.js';
import {setupResidentTown} from './resident-town.js';
import {canUseJobTarget,jobRecipient,residentJobChoices,residentJobUnlocked,residentJobs,residentLead,residentWork,startResidentJob,residentJobTarget,finishResidentStep,abandonResidentJob,finishResidentClass,residentSkill,residentWage,residentDistrictName} from './resident-jobs.js';
import './resident.css';
import {sharedRoomId} from './realm-coop-rooms.js';
import {campaignExpeditions} from './campaign-features.js';
import {createTownTalk,parcelOfferLine,parcelThanksLine} from './town-dialogue.js';
import {districtWardrobes} from './workwear.js';
import {usesTouchPOV,showRotatePrompt} from './pov-device.js';
import {townResidentsInReach} from './town-favor.js';
import {loadPOVControls,storePOVControls,povControlPreferences,pickPOVTarget,povRaidCue} from './pov-focus.js';
import {lanternPickup,lanternPhase,lanternKeeper,lanternInReach,takeLantern} from './lantern-favor.js';
import {adjacentTownRooms,interiorNavigation,nearInteriorExit,townRoomFor,resolveTownRoomSite} from './town-interiors.js';
import {cottageRoom,cottageNavigation,cottageDoor,nearCottageExit,nearCottageResident} from './cottage-visit.js';
import {createParcelHUD} from './town-favor-ui.js';
import {createHeroPOV,heroGround,heroLayoutKey} from './hero-pov.js';
import {checkpoint} from './realm-idle.js';
import {bindTownControls} from './town-controls.js';
import {stepDungeon} from './dungeon.js';
import {entrance} from './layout.js';
import {visitors} from './visitors.js';
import {specialty} from './realm-economy.js';
import {raidStyles} from './raid-catalog.js';
import './realm.css';
import './realm-coop.css';
import './hero-gear.css';
import './resident-hud.css';
import {bindPOVTouchAction} from './pov-touch-action.js';
import {createSettlementView} from './view.js';
import {frontier} from './realm-view.js';
import {bindWorldInput} from './input.js';
import {settlementStorage} from './persistence.js';
import {encodeResidentSave,parseResidentSave,replaceResidentSave,readResidentSaveBackup,residentSaveMaxBytes} from './resident-save-transfer.js';
import {buildingName} from './building-eras.js';
import {carvedSymbol} from './carved-icons.js';
import {symbol as hudSymbol} from './icons.js';
import {createWorldSounds} from './world-sounds.js';
import {createOceanAmbience,createRiverAmbience} from './river-ambience.js';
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
const tabs={jobs:['Jobs','map'],people:['People','people'],journal:['Quests','map']};
let warning='';
const storage=settlementStorage(msg=>{ warning=msg;if($('#warning'))$('#warning').textContent=msg; },{key:'gameon:alderbrook:1',decode:decodeRealm,create:newRealm});
const s=configureExpeditions(storage.state,campaignExpeditions),r=s.realm,makeTownDecisions=setupResidentTown(s),game=townLife(s);
const restaurant=createRestaurant(s);
let away=document.hidden,transferringSave=false;
function catchUp(){
  resumeTown(s);
}
const save=()=>{
  if(transferringSave)return Promise.resolve();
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
claimVisitWork(s);
window.addEventListener('storage',e=>{if(e.key===visitWorkKey&&claimVisitWork(s))void save();});
if(!away){catchUp();save();}
const world=$('#settlement-world'),loading=$('#loading');
world.setAttribute('aria-label','Alderbrook. Drag to pan, or tap a citizen to follow.'+(campaignExpeditions?' Select a dungeon to choose explorers.':''));
document.body.replaceChildren(world,loading);
document.body.classList.add("resident-campaign");
document.body.insertAdjacentHTML('beforeend',`
<div id="pins"><span id="local-resident-star" hidden aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="m12 2.1 2.94 6.18 6.81 .89-4.98 4.78 1.29 6.78L12 17.37l-6.06 3.36 1.29-6.78-4.98-4.78 6.81-.89z" fill="#ffdc65" stroke="#573717" stroke-width="1.7" stroke-linejoin="round"/></svg></span><button id="portal" data-act="party" hidden>${icon('spark')} Explore</button></div>
<header>
  <button id="brand" class="plate" data-act="home" title="Return to town centre"><img src="./icons/epochs-emblem-v1.svg" alt=""><span class="town-brand-copy"><span class="town-brand-name">Alderbrook</span><small id="season"></small></span></button>
  <span id="resident-purse" class="plate"></span>
  <div class="top-actions"><button id="sound-toggle" class="plate" data-act="sound" aria-label="Sound effects" aria-pressed="true" title="Sound effects">${hudSymbol('speaker')}</button><button id="gameon-coop" class="plate" aria-label="Co-op" title="Co-op">${icon('people')}</button><button class="plate" data-act="player" aria-label="Player" title="Skills and equipment">${icon('crown')}<span>Player</span></button><button class="plate" data-act="personal-store" aria-label="Store" title="Personal store">${icon('shop')}<span>Store</span></button><button class="plate" data-act="find-home" aria-label="Find my home" title="Find my home">${icon('home')}</button><button class="plate" id="resident-walk" data-act="resident-walk" aria-label="Walk in first person"><span class="hud-wide">Walk in first person</span><span class="hud-short" aria-hidden="true">First person</span></button></div>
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
<section id="hero-pov" aria-label="First-person resident controls" hidden>
  <div id="pov-surface" aria-hidden="true"></div>
  <div class="pov-head"><div class="pov-identity"><span class="plate" id="pov-name" tabindex="-1"></span><span class="plate" id="pov-personal-gold"></span><span class="plate" id="coop-visit-note" role="status" hidden></span></div><div class="pov-actions">
    <button class="plate" id="pov-sound" data-act="sound" aria-label="Sound effects" aria-pressed="true" title="Sound effects">${hudSymbol('speaker')}</button>
    <button class="plate" id="pov-coop" aria-label="Co-op" title="Co-op">${icon('people')}</button>
    <button class="plate" id="pov-fullscreen" data-act="pov-fullscreen" aria-label="Full screen" title="Full screen"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg></button>
    <button class="plate" id="resident-home-decor" data-act="decorate-home" aria-label="Decorate home" hidden><span class="hud-wide">Decorate</span><span class="hud-short" aria-hidden="true">Decor</span></button>
    <button class="plate" id="pov-story-journal" data-act="journal" aria-label="Quests" title="Quests">${icon('map')}</button>
    <button class="plate" data-act="pov-settings" aria-controls="pov-settings" aria-expanded="false" aria-label="Look settings"><span class="hud-wide">Look settings</span><span class="hud-short" aria-hidden="true">Look</span></button>
    <button class="plate" data-act="pov-exit" aria-label="Town view"><span class="hud-wide">Town view</span><span class="hud-short" aria-hidden="true">Town</span></button></div></div>
  <div class="plate" id="pov-settings" hidden>
    <label for="pov-sensitivity">Look speed <output for="pov-sensitivity" id="pov-speed-value"></output></label>
    <input id="pov-sensitivity" type="range" min="55" max="160" step="5" value="100">
    <label class="pov-check"><input id="pov-portrait-preference" type="checkbox"> Skip the rotate reminder</label>
    <button type="button" data-act="pov-settings">Done</button>
  </div>
  <p class="plate" id="pov-screen-note" role="status" hidden></p>
  <span class="plate coop-remote-tag" id="coop-guest-tag" aria-hidden="true" hidden>Guest</span>
  <div class="plate" id="resident-job-guide" role="status" hidden></div>
  <span id="resident-job-pin" aria-hidden="true" hidden></span>
  <section id="restaurant-orders" class="plate" aria-label="Restaurant food queue" hidden><div class="restaurant-heading"><strong>🍳 Food queue</strong><button type="button" id="restaurant-stop" aria-label="End chef shift">Finish</button></div><div id="restaurant-instruction"></div><div id="restaurant-queue"></div><div id="restaurant-bag"></div></section>
  <div id="restaurant-route" class="plate" hidden><span id="restaurant-arrow" aria-hidden="true">↑</span><span id="restaurant-route-label" role="status"></span><button type="button" id="restaurant-route-cancel" aria-label="Stop ingredient guidance">×</button></div>
  <button class="plate" id="resident-landing-guide" data-act="journal" hidden></button>
  <p class="plate" id="resident-fishing-guide" role="status" hidden></p>
  <div class="plate" id="pov-raid-cue" role="status" hidden></div>
  <div class="plate" id="pov-lantern-guide" hidden><span id="pov-lantern-arrow" aria-hidden="true">↑</span><span id="pov-lantern-label" role="status"></span></div>
  <div id="pov-target" aria-hidden="true" hidden><i></i><span></span></div>
  <div id="parcel-guide" class="plate" hidden><span id="parcel-arrow" aria-hidden="true">↑</span><span id="parcel-guide-text" role="status"></span></div>
  <span id="parcel-pin" aria-hidden="true" hidden>${icon('envelope')}</span>
  <div id="pov-dialogue" class="plate" role="status" hidden><strong></strong><span></span><div class="resident-job-options" hidden></div></div>
  <button id="resident-ride" class="plate" type="button" hidden>Ride</button>
  <button id="pov-jump" class="plate" type="button" data-act="pov-jump" hidden><span aria-hidden="true">↑</span> Jump</button>
  <p id="pov-climb-tip" class="plate" hidden>Move into the ladder to climb</p>
  <button id="pov-interact" class="plate" type="button" data-act="pov-interact" hidden></button>
  <div id="home-place-hud" class="plate" hidden><span id="home-place-instructions" role="status"></span><button data-act="home-place-cancel" type="button">Cancel</button></div>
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
document.body.insertAdjacentHTML('beforeend',`<dialog id="resident-creator" aria-labelledby="resident-creator-title">
  <form class="resident-create-form">
    <h2 id="resident-creator-title">Create your townsperson</h2>
    <p>Pick a look, then make yourself at home in Alderbrook.</p>
    <div class="resident-create-grid">
      <figure class="resident-portrait"><canvas width="180" height="208" aria-label="Your character preview"></canvas>
        <button type="button" id="resident-shuffle">Shuffle look</button></figure>
      <div class="resident-create-fields"><label>Name<input name="resident-name" maxlength="48" placeholder="Robin" autocomplete="off"></label><div class="resident-create-fields" id="resident-creator-fields"></div></div>
    </div>
    <p id="resident-name-error" role="alert" hidden>Choose a name with up to 24 letters or numbers.</p>
    <div class="resident-create-actions"><button type="button" id="resident-dismiss">Cancel</button><button type="submit">Start exploring</button></div>
  </form>
</dialog>`);
document.body.insertAdjacentHTML('beforeend',`<dialog id="resident-craft" aria-labelledby="resident-craft-title">
  <div class="home-heading"><h2 id="resident-craft-title">Crafting bench</h2><button type="button" data-close aria-label="Close crafting">×</button></div>
  <form><p class="craft-intro">Make things with materials you gathered.</p>
    <div class="craft-bag" aria-label="Your materials"></div>
    <label>Choose a recipe<select name="recipe"></select></label>
    <p class="craft-details"></p><p class="craft-swatch" hidden></p><p class="craft-notice" role="status"></p>
    <button type="submit" data-craft-action>Put materials on bench</button>
    <button type="button" data-craft-wear hidden>Wear</button>
  </form>
</dialog>`);
document.body.insertAdjacentHTML('beforeend',`<dialog id="resident-home-menu" aria-labelledby="home-menu-title">
  <div class="home-heading"><h2 id="home-menu-title">Decorate your home</h2><button id="home-close" aria-label="Close decorations">×</button></div>
  <div class="home-menu-content"><p id="home-wallet"></p><nav aria-label="Decoration area"><button data-home-side="garden">Garden & exterior</button><button data-home-side="interior">Interior</button><button data-home-side="zodiac">Flowers</button></nav>

  <button type="button" id="home-shop">Open Store</button><p id="home-notice" role="status"></p><div id="home-catalog"></div></div>
</dialog>`);
document.body.insertAdjacentHTML('beforeend',`<dialog id="personal-store" aria-labelledby="personal-store-title">
  <div class="home-heading"><h2 id="personal-store-title">Personal Store</h2><button type="button" data-close aria-label="Close Store">×</button></div>
  <div class="home-menu-content"><p class="personal-wallet"></p><nav aria-label="Store categories">
  <button data-store-section="mounts">Mounts</button><button data-store-section="houses">Houses</button><button data-store-section="equipment">Equipment</button><button data-store-section="materials">Materials</button><button data-store-section="garden">Garden & exterior</button><button data-store-section="interior">Interior</button><button data-store-section="fishing">Fishing</button><button data-store-section="upgrades">Home upgrades</button><button data-store-section="zodiac">Zodiac Flowers</button></nav>
  <p role="status"></p><div class="personal-catalog"></div></div>
</dialog>
<dialog id="resident-player" aria-labelledby="resident-player-title">
  <div class="home-heading"><h2 id="resident-player-title" class="player-title">Player</h2><button type="button" data-close aria-label="Close Player">×</button></div>
  <div class="home-menu-content"><p class="personal-wallet"></p><div class="resident-create-grid">
  <figure class="resident-portrait"><canvas width="168" height="198" aria-label="Your equipped character"></canvas></figure>
  <div><h3>Equipment</h3><div class="equipment-fields"></div></div></div>
  <div class="player-actions"><button data-customize>Customize character</button><button data-shop>Open Store</button></div>
  <button type="button" class="resident-install-app" data-install-app><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg> Install app</button>
  <details class="resident-save-transfer"><summary>Save &amp; transfer</summary>
    <p>Save locally. Download a save file to move your town and character to another device.</p>
    <div class="player-actions"><button type="button" id="resident-save-export">Download save</button><label class="save-file-label" for="resident-save-file">Choose save file</label><input id="resident-save-file" type="file" accept=".json,application/json" aria-label="Choose GameOn save file"></div>
    <button type="button" id="resident-save-backup" hidden>Download previous save backup</button>
    <p id="resident-save-status" role="status" aria-live="polite"></p>
    <div id="resident-save-confirm" hidden>
      <p>This will replace your current local town and reload the game. A backup of your existing save will be kept.</p>
      <div class="player-actions"><button type="button" id="resident-save-replace">Replace local save</button><button type="button" id="resident-save-cancel">Cancel</button></div>
    </div>
  </details>
  <h3>District skills</h3><ul class="player-skills"></ul></div>
</dialog>`);
bindTownControls($('#town-controls-toggle'),$('#town-controls'));
$('#warning').textContent=warning;
const dialog=$('dialog'),sheet=$('#sheet');
let dungeonArt;
const townFrontier=frontier(s,data=>{dungeonArt=data;});
const soundKey='gameon:alderbrook:sound';
let audioCtx=null,soundMuted=false,lastFishPhase='',stepDistance=0,lastStepAt=0;
try{soundMuted=localStorage.getItem(soundKey)==='off';}catch{/* optional preference */}
const sfxActive=()=>!soundMuted&&!document.hidden&&!paused&&!document.querySelector('dialog[open]');
const worldSounds=createWorldSounds(()=>audioCtx,sfxActive);
const riverAmbience=createRiverAmbience(()=>audioCtx,()=>sfxActive()&&!cottageInside&&!expeditionView);
const oceanAmbience=createOceanAmbience(()=>audioCtx,()=>sfxActive()&&!cottageInside&&!expeditionView);
function syncSoundButtons(){
  const markup=hudSymbol(soundMuted?'mute':'speaker');
  for(const btn of [$('#sound-toggle'),$('#pov-sound')]){
    if(!btn)continue;
    btn.setAttribute('aria-pressed',String(!soundMuted));
    btn.setAttribute('aria-label',soundMuted?'Unmute sound effects':'Mute sound effects');
    btn.title=soundMuted?'Unmute sound effects':'Mute sound effects';
    btn.innerHTML=markup;
  }
}
function unlockAudio(){
  if(soundMuted||!window.AudioContext)return;
  audioCtx??=new AudioContext();
  if(audioCtx.state==='suspended')void audioCtx.resume().catch(()=>{});
}
function toggleSound(){
  soundMuted=!soundMuted;
  try{localStorage.setItem(soundKey,soundMuted?'off':'on');}catch{/* optional preference */}
  if(soundMuted){worldSounds.stop();riverAmbience.stop();oceanAmbience.stop();}
  else if(window.AudioContext){
    audioCtx??=new AudioContext();
    void audioCtx.resume().then(()=>worldSounds.play('gift',{volume:.5})).catch(()=>{});
  }
  syncSoundButtons();
}
syncSoundButtons();
document.addEventListener('pointerdown',e=>{if(e.isTrusted&&!e.target?.closest?.('[data-act="sound"]'))unlockAudio();},{capture:true,passive:true});
document.addEventListener('keydown',e=>{if(e.isTrusted&&!e.repeat)unlockAudio();},{passive:true});
const view=await createSettlementView(world,s,game.village,{showPlayerAvatar:false,residentScenery:true,extension:townFrontier,onWorldSound:worldSounds.play,onWorldSoundTrack:worldSounds.track,cozyToon:new URLSearchParams(location.search).get('look')!=='original'});
view.setRestaurantController(restaurant);
let townTraversalStamp='',townTraversalNext=0;
function syncTownTraversal(now,visit=false){
  if(now<townTraversalNext)return;
  townTraversalNext=now+900;
  const stamp=String(visit)+heroLayoutKey(s);
  if(stamp===townTraversalStamp)return;
  townTraversalStamp=stamp;
  view.setTraversalRoute(traversalRoute(heroGround(s)));
}
syncTownTraversal(performance.now());
let sheetMarkup='',footMarkup='',report=null;
let panel='',party=[],following='',speed=1,paused=false,news,gateIndex;
let coopHost=null,coopStarting=false,lastWalking=false;
const coopButton=$('#gameon-coop'),povCoopButton=$('#pov-coop'),coopDialog=$('#gameon-coop-dialog');
async function openCoop(){
  if(povHero){heroPOV.suspend();dismissPOVDialogue();}
  if(coopHost||coopStarting)return;
  coopStarting=true;
  if(!coopDialog.open)coopDialog.showModal();
  $('#coop-close').onclick=()=>coopDialog.close();
  try{
    const {mountRealmCoopHost}=await import('./realm-coop-host.js');
    coopHost=mountRealmCoopHost({button:coopButton,additionalButtons:[povCoopButton],dialog:coopDialog,statusNote:$('#coop-visit-note'),marker:$('#coop-guest-tag'),
      view,state:s,restaurant,village:game.village,isRunning:()=>!paused&&!expeditionView,
      hostHero:()=>residentId,
      hostEye:()=>coopEye()});
  }catch{$('#coop-state').textContent='Co-op could not open. Reload the game to try again.';}
  finally{coopStarting=false;}
}
for(const control of [coopButton,povCoopButton])control.addEventListener('click',openCoop);
let povHero='',povRestoreFocus=null,cottageInside=false,personalInside=false,homePlacement=null,restingAtHome=false,classSession=null,townInterior=null,cottageOpening=null,talkUntil=0,povStatus='',povLookMode='touch';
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
  if(povRoot.classList.contains('pov-sitting')){
    $('#pov-tip').textContent=mode==='touch'?'Seated · Drag to look · Tap Get up':'Seated · Look around · E to get up';return;
  }
  if(restingAtHome){
    $('#pov-tip').textContent=mode==='touch'?'Resting · Tap Get up':'Resting · E to get up';
    return;
  }
  if(povStatus){
    $('#pov-tip').textContent={touch:'Spectating · Drag right side to look',ready:'Spectating · Click to capture mouse',locked:'Spectating · Mouse look · Esc releases cursor',drag:'Spectating · Drag to look'}[mode];
    return;
  }
  $('#pov-tip').textContent={
    touch:'Left: move · Right: look',
    ready:'Click to look · WASD move · Space jump',
    locked:'WASD move · Space jump · E interact',
    drag:'WASD move · Drag to look · Space jump',
  }[mode];
}
let lastTraversalVisit=false;
const obscured=()=>[world,...document.querySelectorAll('body > :is(header,aside,#alerts,#bottom,#pins)')];
const heroPOV=createHeroPOV({surface:$('#pov-surface'),joystick:$('#pov-stick'),state:s,
  canTraverse:()=>true,traversalPaused:()=>Boolean(riverLine||homePlacement),
  routeChanged:route=>view.setTraversalRoute(route),
  sensitivity:()=>preferences.sensitivity/100,canControl:()=>!!povHero&&!cottageOpening&&!restingAtHome&&!classSession&&!controlsOpen&&!craftDialog.open&&!homeMenuDialog.open&&!personalStoreDialog.open&&!dialog.open&&!coopDialog.open&&!document.hidden&&rotatePanel.hidden,lookMode:updateLookMode,changed:()=>view.invalidate(),leave:()=>heroPOV.seated?standFromSeat():riverLine?stopResidentFishing():homePlacement?cancelHomePlacement():cottageInside&&!povStatus?dismissPOVDialogue():exitHeroView(),interact:usePOVInteraction});

const parcel=createParcelHUD({state:s,village:game.village,hero:heroPOV,view,$,
  take:id=>{const changed=startParcelFavor(s,id);if(changed)void save();return changed;},
  deliver:point=>{const changed=finishParcelFavor(s,point);if(changed)void save();return changed;}
});

const townTalk=createTownTalk();
let parcelOffer=null,jobLeadOffer=null,lastJobStep=-Infinity;
const povButton=$('#pov-interact'),povDialogue=$('#pov-dialogue'),rideButton=$('#resident-ride');
function dismountResident(){
  const eye=heroPOV.pose;if(!eye?.mount)return false;delete eye.mount;view.invalidate();return true;
}
function canRideResident(){
  const eye=heroPOV.pose;
  return !!povHero&&!!eye&&!cottageInside&&!cottageOpening&&!povStatus&&!heroPOV.seated&&!restingAtHome&&!riverLine&&!homePlacement&&!controlsOpen&&!classSession&&!dialog.open&&!personalStoreDialog.open&&!coopDialog.open&&!craftDialog.open&&!homeMenuDialog.open&&rotatePanel.hidden&&eye.grounded!==false&&!eye.climbing&&Math.abs((eye.footY??traversalGround(eye.x,eye.z))-traversalGround(eye.x,eye.z))<.46;
}
function toggleResidentRide(){
  if(dismountResident()){paintRideButton();updatePOVInteractions();return;}
  const id=selectedResidentMount(s);if(!isResidentMount(id)||!canRideResident())return;
  const eye=heroPOV.pose;eye.mount=id;eye.pitch=Math.min(eye.pitch,-.23);dismissPOVDialogue();view.invalidate();paintRideButton();updatePOVInteractions();
}
function paintRideButton(){
  const id=selectedResidentMount(s),mounted=heroPOV.pose?.mount;
  rideButton.hidden=!mounted&&(!isResidentMount(id)||!canRideResident());
  if(!rideButton.hidden){setText(rideButton,mounted?'Dismount':mountCatalog[id].icon+' Ride');rideButton.title=mounted?'Dismount':mountCatalog[id].name;rideButton.setAttribute('aria-label',mounted?'Dismount': 'Ride '+mountCatalog[id].name);}
}
bindPOVTouchAction(rideButton,toggleResidentRide);rideButton.onclick=toggleResidentRide;
document.addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat&&povHero&&!document.querySelector('dialog[open]'))toggleResidentRide();});

// A second finger may not emit a compatibility click. Act on its own
// pointerdown; never suspend/release the independent joystick capture.
bindPOVTouchAction($('#pov-jump'),()=>heroPOV.jump());
bindPOVTouchAction(povButton,usePOVInteraction);
$('#pov-surface').addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch')povRoot.classList.add('pov-active-touch');
},{passive:true});
const povSpeaker=povDialogue.querySelector('strong'),povLine=povDialogue.querySelector('span');
fitDirectionGuide(document.querySelector('#hero-pov'));
const jobOptions=povDialogue.querySelector('.resident-job-options'),jobGuide=$('#resident-job-guide'),jobPin=$('#resident-job-pin');
function clearJobOffer(){jobLeadOffer=null;jobOptions.hidden=true;jobOptions.replaceChildren();}
function dismissPOVDialogue(){talkUntil=0;parcelOffer=null;clearJobOffer();povDialogue.hidden=true;}
function updatePocket(){
  const value=residentWork(s).gold;
  setText($('#resident-purse'),value.toLocaleString('en')+' earned gold');
  setText($('#pov-personal-gold'),value.toLocaleString('en')+' gold');
}
function offerJobs(person,name,district){
  clearJobOffer();
  if(residentWork(s).job){sayInPOV(name,'Finish your current job first.');return;}
  jobLeadOffer={id:person.id,district};
  sayInPOV(name,'Want to help out in '+residentDistrictName(district)+'?',20000);
  for(const id of residentJobChoices(s,district)){
    const job=residentJobs[id],button=document.createElement('button');
    button.type='button';button.dataset.act='accept-job';button.dataset.id=id;
    button.disabled=!residentJobUnlocked(s,id);
    button.textContent=job.title+' · '+(button.disabled?'Lv '+job.level:residentWage(s,id)+' gold');
    jobOptions.append(button);
  }
  jobOptions.hidden=false;
}
function activeJobRecipient(){
  const job=residentWork(s).job,definition=residentJobs[job?.id];
  if(!definition?.steps[job.index]?.handoff)return null;
  return jobRecipient(s,definition.district,game.village.people,townFrontier.watchResidents(),p=>{
    if(definition.district==='watch')return !p.away&&heroPOV.navigation?.clear(p);
    const appearance=game.village.visual(p);
    return !appearance.hidden&&!appearance.sleeping&&heroPOV.navigation?.clear(p);
  });
}
const nextJobPoint=makeJobRoute();
const indoorExit=()=>personalInside?personalHomeRoom(s).door:townInterior?.room.door??cottageRoom.door;
function updateJobGuide(){
  const eye=heroPOV.pose,nav=heroPOV.navigation,job=residentWork(s).job;
  const suspended=!job||!eye||!nav||riverLine||povStatus||controlsOpen||classSession||homePlacement||!rotatePanel.hidden||dialog.open||craftDialog.open||homeMenuDialog.open||personalStoreDialog.open||coopDialog.open||heroPOV.seated||restingAtHome;
  const target=suspended?null:cottageInside?classroomJobTarget(job,townInterior?.site,townInterior?.room,nav):residentJobTarget(s,nav,activeJobRecipient());
  view.setResidentJobStation(!cottageInside?target:null);
  jobGuide.hidden=suspended||(!target&&!cottageInside);jobPin.hidden=true;
  if(!target){nextJobPoint(null);if(!suspended&&cottageInside){setText(jobGuide,'Step outside to continue the job');return taskWaypoint(indoorExit(),eye,1.45,.15);}return null;}
  const next=nextJobPoint(target,eye,nav);
  const use=target.indoor?classroomSeat(townInterior?.site,townInterior?.room,eye,nav):canUseJobTarget(target,eye,nav,s);
  const ready=Boolean(use&&jobActionCandidate(target,eye,view.projectPOV));
  setText(jobGuide,jobGuideText(target,eye,next,ready));
  return jobTaskWaypoint(target,eye,nav,next);
}
function sayInPOV(name,line,ms=6500){
  povSpeaker.textContent=name;povLine.textContent=line;
  talkUntil=performance.now()+ms;povDialogue.hidden=false;
}
const targetMarker=$('#pov-target'),targetLabel=targetMarker.querySelector('span');
const raidCue=$('#pov-raid-cue'), lanternGuide=$('#pov-lantern-guide');
const lanternLabel=$('#pov-lantern-label'), lanternArrow=$('#pov-lantern-arrow');
const setText=(element,value)=>{if(element.textContent!==value)element.textContent=value;};
const privateBed=()=>personalHomeRoom(s).fixtures.bed;
function personalRoomNavigation(omit=''){
  const room=personalHomeRoom(s);
  return personalNavigation({...room,fixtures:{...room.fixtures,...homeInteriorFixtures(s,omit)}});
}
function cancelHomePlacement(){
  if(!homePlacement)return;
  homePlacement=null;
  $('#home-place-hud').hidden=true;
  povRoot.classList.remove('home-placing');
  view.homePlacementMarker(null);
  if(personalInside)heroPOV.updateSpaceNavigation(personalRoomNavigation());
}
function aimHomeDecoration(id,side){
  if(!povHero||!Object.hasOwn(homeCatalog,id)||restingAtHome||heroPOV.seated)return;
  if(side==='interior'?!personalInside:cottageInside||!atHomeGarden(s,heroPOV.pose))return;
  homePlacement={id,side};
  povRoot.classList.add('home-placing');
  if(side==='interior')heroPOV.updateSpaceNavigation(personalRoomNavigation(id));
  dismissPOVDialogue();updatePOVInteractions();view.invalidate();
}
function homePlacementPoint(fresh=false){
  if(!homePlacement)return null;
  const eye=heroPOV.pose,{id,side}=homePlacement;
  const inside=side==='interior';
  if(inside?!personalInside:cottageInside||!atHomeGarden(s,eye))return null;
  const stamp=[eye.x,eye.z,eye.yaw,eye.pitch].map(v=>Math.round(v*80)).join(':');
  const now=performance.now();
  if(!fresh&&homePlacement.stamp===stamp&&now-(homePlacement.t??0)<450)return homePlacement.hit;
  if(!fresh&&now-(homePlacement.t??0)<75)return homePlacement.hit;
  const ground=aimHomeGround(eye,inside?()=>0:view.homeTerrainHeight),item=homeCatalog[id];
  const size={...view.homePlacementSize(item,homeDecorFootprint(item)),floorOnly:item.floorOnly||item.paint||item.slot==='seat'||item.asset==='treeSmall'||item.slot==='door'};
  const surface=view.probeHomeSurface(eye,side,ground,size,id);
  const p=surface?.point??ground;
  const hit=p?{p,valid:surface?.ok!==false&&canPlaceHomeDecoration(s,id,p,side,eye,heroPOV.navigation,personalHomeRoom(s))}:null;
  Object.assign(homePlacement,{stamp,t:now,hit});
  return hit;
}
function confirmHomePlacement(){
  const hit=homePlacementPoint(true);
  if(!hit?.valid)return;
  const {id,side}=homePlacement;
  if(!relocateHomeDecoration(s,id,hit.p,side,heroPOV.pose,heroPOV.navigation,personalHomeRoom(s)))return;
  cancelHomePlacement();view.invalidate();void save();updatePOVInteractions();
}

let riverLine=null,riverNoticeUntil=0;
const riverGuide=$('#resident-fishing-guide');
function fishMessage(text){
  riverGuide.hidden=false;
  setText(riverGuide,text);
}
function stopResidentFishing(text=''){
  if(riverLine)view.setResidentFishing(null);
  riverLine=null;
  riverGuide.classList.remove('bite');
  riverNoticeUntil=text?performance.now()+3600:0;
  if(text)fishMessage(text);
  else riverGuide.hidden=true;
}
function canFishHere(){
  return !!povHero&&!povStatus&&!cottageInside&&!cottageOpening&&!homePlacement&&!controlsOpen
    &&!personalStoreDialog.open&&!homeMenuDialog.open&&rotatePanel.hidden&&!document.hidden;
}
function updateResidentFishing(dt,now){
  if(!canFishHere()){
    if(riverLine||!riverGuide.hidden)stopResidentFishing();
    return;
  }
  if(!riverLine){
    if(riverNoticeUntil&&now>=riverNoticeUntil)stopResidentFishing();
    return;
  }
  const phase=advanceRiverLine(riverLine,dt,heroPOV.pose);
  if(phase==='left'||phase==='landed'){lastFishPhase='';stopResidentFishing(phase==='landed'?riverGuide.textContent:'');return;}
  if(phase==='missed'){lastFishPhase='';stopResidentFishing('It got away. Cast again!');return;}
  if(phase==='wait'){
    if(lastFishPhase!=='wait')worldSounds.play('splash',{volume:.55});
    fishMessage('Watch the float…');
  }
  if(phase==='bite'){
    if(lastFishPhase!=='bite')worldSounds.play('bobber',{volume:.85});
    riverGuide.classList.add('bite');
    fishMessage('Bite! Reel it in!');
  }
  lastFishPhase=phase;
  view.setResidentFishing(riverLine);
}

function currentPOVTarget(){
  if(!povHero||povStatus||cottageOpening||controlsOpen||dialog.open||coopDialog.open||craftDialog.open||homeMenuDialog.open||personalStoreDialog.open||classSession||!rotatePanel.hidden)return null;
  const eye=heroPOV.pose,nav=heroPOV.navigation;
  if(!eye||!nav||eye.mount||riverLine||eye.climbing||(!cottageInside&&Number.isFinite(eye.footY)&&Math.abs(eye.footY-Math.max(traversalGround(eye.x,eye.z),nav.stepFloor?.(eye)??-Infinity))>.52))return null;
  const targets=[];
  const add=(kind,label,point,lift,resident)=>targets.push({kind,label,point,lift,resident});
  if(cottageInside){
    if(personalInside){
      if(nearInteriorExit(eye,personalHomeRoom(s)))add('exit','Open door',personalHomeRoom(s).door,1.45);
      if(homeBedInReach(eye,nav,privateBed()))add('rest','Lie down',privateBed(),.80);
    }else if(townInterior){
      const seat=residentWork(s).job?.id==='classwork'&&residentWork(s).job.index===0&&classroomSeat(townInterior.site,townInterior.room,eye,nav);
      if(seat)add('class-seat','Sit for arithmetic',seat.focus,.9,seat);
      if(nearInteriorExit(eye,townInterior.room))add('exit','Open door',townInterior.room.door,1.57);
    }else{
      if(nearCottageExit(eye))add('exit','Open door',cottageRoom.door,1.32);
      if(nearCottageResident(eye))add('mira','Talk to Mira',cottageRoom.mira,1.46);
    }
  }else{
    const door=cottageDoor(s,eye,nav),market=parcel.deliveryPoint();
    if(door)add('enter','Open door',door.focus,door.lift??1.28);
    const bench=craftBenchInReach(s,eye,nav);
    if(bench)add('craft','Use crafting bench',bench,.9,bench);
    const home=homeDoor(s,eye,nav);
    if(home)add('personal-home','Open my door',home.focus,1.28);
    for(const candidate of adjacentTownRooms(s,eye,nav,view.hasTownDoor)){
      add('town-interior','Open door',candidate.focus,candidate.lift??(candidate.site.era==='medieval'?1.45:1.28),candidate);
    }
    const storyId=visibleStoryId(),story=currentStoryGoal(storyId,nav);
    if(story&&story.type!=='visit'&&Math.hypot(eye.x-story.point.x,eye.z-story.point.z)<1.55&&nav.lineClear(eye,story.point)){
      const here=Math.hypot(story.point.x-eye.x,story.point.z-eye.z)<.65;
      let focus=here?{x:eye.x+Math.sin(eye.yaw),z:eye.z+Math.cos(eye.yaw)}:story.point;
      if(storyId==='landing'&&story.type!=='pickup'){
        const props=landingPropPositions(r.landing.z);
        focus=story.type==='reward'?props.bench:props[r.landing.path];
      }
      add('landing-step',story.label,focus,.95,{...story,chapter:storyId});
    }
    const work=residentJobTarget(s,nav,activeJobRecipient());
    if(canUseJobTarget(work,eye,nav,s)){const hit=jobActionCandidate(work,eye,view.projectPOV);if(hit)add('job-step',work.label,hit.point,hit.lift,work);}
    for(const node of view.nearbyForage(eye)){
      if((work?.id==='weeding'&&node.type==='weed')||!forageInReach(s,node,eye,nav))continue;
      const label=foragePrompt(s,node);
      if(label)add('forage',label,node,label.startsWith('Collect')?.38:node.type==='tree'?1.05:node.type==='rock'?.4:.27,node);
    }
    for(const p of woolTargets(s))if(sheepInReach(p,eye,nav))add(p.kind,p.kind==='shear'?'Trim fleece':'Collect wool',p,p.kind==='shear'?.62:.21,p);
    for(const p of restaurant.targets(eye,nav))add('restaurant',p.id==='help'&&residentWork(s).job?'Finish current job first':p.label,p.point,p.lift,p);
    const water=riverCastTarget(eye,nav);
    if(water)add('fish','Cast line',water,waterHeight-view.homeTerrainHeight(water.x,water.z)+.12);
    if(market)add('market','Deliver parcel',market,1.35);
    const watch=townFrontier.watchResidents();
    const phase=lanternPhase(s);
    const keeper=phase==='carrying'?lanternKeeper(s,watch):null;
    if(phase==='available'&&lanternInReach(eye,nav,lanternPickup)){
      const anchor=townFrontier.lanternAnchor();
      add('lantern-take','Pick up lantern',anchor??lanternPickup,anchor?.lift??1.38);
    }
    for(const person of townResidentsInReach({state:s,village:game.village,eye,nav,watch})){
      if(work?.handoff&&work.recipient===person.id&&canUseJobTarget(work,eye,nav,s))continue;
      const name=r.people[person.id]?.name??person.name;
      const district=r.people[person.id]?.sector;
      if(person.id===keeper?.id)add('lantern-deliver','Give lantern to '+name,person,1.42,person);
      else if(person.id===parcelOffer&&performance.now()<talkUntil&&!r.parcelFavor)
        add('parcel-offer','Take parcel',person,1.42,person);
      else if(district&&residentLead(s,district)===person.id)add('job-lead','Talk to '+name+' · District lead',person,1.42,person);
      else add('resident','Talk to '+name,person,1.42,person);
    }
  }
  {
    const lesson=residentWork(s).job?.id==='classwork';
    const seats=personalInside?homeSeats(s,'interior'):townInterior?roomSeats(townInterior.room,townInterior.key,lesson):cottageInside?roomSeats(cottageRoom,'rowan'):publicSeats(s).concat(homeSeats(s,'garden'),view.nearbyPublicSeats(eye));
    for(const p of reachableSeats(seats,eye,nav))add('sit','Sit down · '+p.name,p,p.h,p);
  }
  const active=targets.find(t=>t.kind==='job-step'||t.kind==='class-seat');
  if(active){const h=jobActionCandidate({focus:active.point,classSeat:active.kind==='class-seat',indoor:active.kind==='class-seat',...(active.kind==='job-step'?active.resident:{})},eye,view.projectPOV);if(h)return {...active,at:h.at};}
  return pickPOVTarget(eye,targets,view.projectPOV);
}
function updatePOVInteractions(now=performance.now()){
  if(homePlacement){
    const hit=homePlacementPoint(),{id,side}=homePlacement;
    targetMarker.hidden=true;povButton.hidden=false;
    povButton.disabled=!hit?.valid;setText(povButton,'Place here');
    $('#home-place-hud').hidden=false;
    setText($('#home-place-instructions'),hit?.valid?'Place '+homeCatalog[id].name+' here':hit?'That spot is blocked or too small':'Aim at clear ground or a flat surface');
    view.homePlacementMarker(hit?.p,side,hit?.p?.surface?view.homePlacementSize(homeCatalog[id],homeDecorFootprint(homeCatalog[id])):homeDecorFootprint(homeCatalog[id]),hit?.valid);
    return;
  }
  povButton.disabled=false;
  if(restingAtHome||heroPOV.seated){
    targetMarker.hidden=true;povButton.hidden=false;setText(povButton,'Get up');
    return;
  }
  if(riverLine){
    targetMarker.hidden=true;
    povButton.hidden=riverLine.phase!=='bite';
    if(!povButton.hidden)setText(povButton,'Reel in');
    return;
  }
  const target=currentPOVTarget();
  if(target?.kind==='fish')view.setResidentFishing(null,true);
  const taskActive=target&&(target.kind==='job-step'||target.kind==='class-seat');
  povButton.hidden=!target;targetMarker.hidden=!target||Boolean(taskActive&&!jobPin.hidden);
  if(target){
    // Keep the right-thumb action fixed, while the mark follows the exact
    // person or object the action will affect.
    setText(povButton,taskActive&&povLookMode!=='touch'?'E · '+target.label:target.label);
    setText(targetLabel,(povLookMode==='touch'?'':'E · ')+target.label);
    targetMarker.style.translate=Math.round(target.at.x)+'px '+Math.round(target.at.y)+'px';
  }
  if(now>=talkUntil){povDialogue.hidden=true;parcelOffer=null;clearJobOffer();}
  const cue=controlsOpen||!rotatePanel.hidden?'':povRaidCue(povStatus,returnedUntil,now);
  raidCue.hidden=!cue;
  setText(raidCue,cue);
}
function updateLanternGuide(now){
  const eye=heroPOV.pose,nav=heroPOV.navigation,phase=lanternPhase(s);
  const show=!residentWork(s).job&&!riverLine&&!cottageInside&&!povStatus&&!controlsOpen&&rotatePanel.hidden&&eye&&nav;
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
  const next=lanternRoute?.find(point=>Math.hypot(point.x-eye.x,point.z-eye.z)>1.2)??target;
  return routedTaskWaypoint(target,target,next,eye,nav,phase==='carrying'?1.72:.95);
}
// Match building identity and fitted variant, not merely the interior art.
function coopEye(){
  if(!povHero||povStatus||!heroPOV.pose)return null;
  const space=personalInside?'host-home':townInterior?sharedRoomId(townInterior.site,townInterior.key):cottageInside?'cottage':undefined;
  return cottageInside&&!space?null:{...heroPOV.pose,moving:lastWalking,space,look:residentLook(s)};
}
function cottageHeader(){
  const name=residentName(s);
  $('#pov-name').textContent=povStatus?name+' · '+povStatus:cottageInside?(personalInside?'My home':townInterior?.room.name??'Rowan Cottage'):name+' · First person';
  $('#pov-name').title=$('#pov-name').textContent;
  $('[data-act="pov-exit"]').hidden=false;
}
function leaveCottage(){
  if(!cottageInside)return;
  standFromSeat();
  stopResidentFishing();
  cancelHomePlacement();
  if(classSession)classDialog.close();
  restAtHome(false);cottageInside=false;personalInside=false;townInterior=null;dismissPOVDialogue();
  worldSounds.play('door',{volume:.7});
  view.setCottage(null);
  view.setHeroPOV(heroPOV.leaveSpace());
  cottageHeader();
  $('#pov-name').focus({preventScroll:true});
  updatePOVInteractions();
}
function restAtHome(on){
  if(restingAtHome===on)return;
  if(on&&(!personalInside||!homeBedInReach(heroPOV.pose,heroPOV.navigation,privateBed())))return;
  restingAtHome=on;
  heroPOV.suspend();
  povRoot.classList.toggle('pov-resting',on);
  view.setHeroPOV(on?homeBedView(privateBed(),heroPOV.pose.id):heroPOV.pose);
  updateLookMode(povLookMode);
  updatePOVInteractions();
}
document.addEventListener('keydown',event=>{
  if(!restingAtHome||document.querySelector('dialog[open]')||controlsOpen||event.repeat||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.code!=='KeyE'&&event.code!=='Escape')return;
  event.preventDefault();restAtHome(false);
});
function standFromSeat(){
  if(!heroPOV.seated)return;
  view.setHeroPOV(heroPOV.stand());povRoot.classList.remove('pov-sitting');
  updateLookMode(povLookMode);updatePOVInteractions();
}
function usePOVInteraction(){
  if(dismountResident()){paintRideButton();updatePOVInteractions();return;}
  if(heroPOV.seated){standFromSeat();return;}
  if(homePlacement){confirmHomePlacement();return;}
  if(restingAtHome){restAtHome(false);return;}
  if(riverLine){
    if(!canFishHere()||!reelRiverFish(riverLine))return;
    const catchResult=landRiverCatch(s,riverLine);
    riverGuide.classList.remove('bite');
    if(catchResult){worldSounds.play('catch',{volume:.8});fishMessage('Caught a '+catchResult.name.toLowerCase()+'! · '+catchResult.count+' caught');}
    lastFishPhase='';
    view.setResidentFishing(riverLine);
    void save();return;
  }
  const target=currentPOVTarget();
  if(!target)return;
  const eye=heroPOV.pose;
  if(target.kind==='sit'){
    const p=target.resident,base=cottageInside?0:view.homeTerrainHeight(p.x,p.z);
    const pose=heroPOV.sit({x:p.x,z:p.z,yaw:p.yaw,eyeY:base+p.h+.68});
    if(pose){stopResidentFishing();dismissPOVDialogue();view.setHeroPOV(pose);povRoot.classList.add('pov-sitting');updateLookMode(povLookMode);updatePOVInteractions();}
    return;
  }
  if(target.kind==='restaurant'){
    useRestaurant(target);return;
  }
  if(target.kind==='wool'||target.kind==='shear'){
    const result=useWoolTarget(s,target.resident,eye,heroPOV.navigation);
    if(!result)return;
    view.residentGesture({prop:'',tool:'',motion:'stitch',sound:'shear'},target.point,eye);
    sayInPOV(result==='shear'?'Sunmeadow sheep':'Gathered',result==='shear'?'Soft wool is on the ground. The fleece will grow back.':woolCount(s)+' wool in your bag.',1600);
    view.invalidate();void save();
  }else if(target.kind==='forage'){
    const now=performance.now();
    if(now-lastJobStep<380)return;
    const result=takeForageAction(s,target.resident,eye,heroPOV.navigation);
    if(!result)return;
    lastJobStep=now;
    view.residentGesture(forageGesture(result),target.point,eye);
    if(result.kind==='collect')sayInPOV('Gathered',result.total+' '+(result.item==='logs'?'logs':'stone')+' in your inventory.',1600);
    void save();
  }else if(target.kind==='fish'){
    if(!canFishHere())return;
    dismissPOVDialogue();
    riverLine=castRiverLine(eye,target.point,Math.random,s);
    lastFishPhase='cast';
    riverNoticeUntil=0;
    worldSounds.play('splash',{volume:.45});
    fishMessage('Casting…');
    view.setResidentFishing(riverLine);
  }else if(target.kind==='landing-step'){
    const goal=target.resident;
    if(goal.chapter!=='landing'){takeChapterStep(s,goal,eye);updatePOVInteractions();return;}
    const result=applyLandingAction(s,goal,eye,heroPOV.navigation);
    if(!result)return;
    dismissPOVDialogue();
    if(result.type==='pickup'){
      const prop=landingPaths[result.path].carry;
      view.residentGesture({...residentJobCue('stock',0),prop,tool:prop},goal.point,eye);
      sayInPOV(landingName,'Take it down to the river.');
    }else if(result.type==='help'){
      const path=landingPaths[result.path],flowers=result.path==='flowers';
      const cue=residentJobCue(flowers?'water':'stock',1);
      view.residentGesture(flowers?cue:{...cue,prop:path.carry,tool:path.carry},goal.point,eye);
      sayInPOV(landingName,landingPhase(s)===3?'Thanks for helping! Your keepsake is ready.':'That helps! Come back when the landing opens.');
    }else{
      restoreLandingKeepsake(s);
      if(r.residentStory==='landing')delete r.residentStory;
      sayInPOV(landingName,'You earned a Riverside sketchbook! Find it under Decorate in your cottage.');
    }
    view.setLandingStory();updateLandingGuide();void save();
  }else if(target.kind==='job-lead'){
    const person=target.resident,info=r.people[person.id];
    if(!offerTownStory(person))offerJobs(person,info?.name??person.name,info?.sector);
  }else if(target.kind==='job-step'){
    const now=performance.now();
    if(now-lastJobStep<380)return;
    const result=finishResidentStep(s,target.resident,eye,heroPOV.navigation,activeJobRecipient());
    if(result){
      lastJobStep=now;
      const cue=target.resident.handoff?handoffCue(target.resident.carry):residentJobCue(target.resident.id,target.resident.index);
      if(cue)view.residentGesture(cue,target.resident.focus,eye);
      if(result.wage)sayInPOV('Job finished',result.title+' · You earned '+result.wage+' gold.'+(result.levelUp?' '+result.levelUp.name+' reached level '+result.levelUp.level+'.':''));
      updatePocket();void save();
    }
  }else if(target.kind==='craft'){
    dismissPOVDialogue();heroPOV.suspend();craftPanel.open();
  }else if(target.kind==='personal-home')void openPersonalHome();
  else if(target.kind==='enter')void openCottage();
  else if(target.kind==='town-interior')void openTownInterior(target.resident);
  else if(target.kind==='exit')leaveCottage();
  else if(target.kind==='rest')restAtHome(true);
  else if(target.kind==='class-seat')openArithmeticClass(target.resident);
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
    if(offerTownStory(person))return;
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
async function openPersonalHome(){
  const eye=heroPOV.pose;
  if(!homeDoor(s,eye,heroPOV.navigation)||cottageOpening)return;
  const pending=Symbol();cottageOpening=pending;updatePOVInteractions();
  try{
    const room=await view.preparePersonalHome();
    if(cottageOpening!==pending||heroPOV.pose!==eye||!homeDoor(s,eye,heroPOV.navigation))return;
    const cottage=personalHomeRoom(s);
    const next=heroPOV.enterSpace(cottage.spawn,personalRoomNavigation());
    if(!next)return;
    personalInside=cottageInside=true;dismissPOVDialogue();
    worldSounds.play('door',{volume:.7});
    view.setCottage(room,'host-home');view.setHeroPOV(next);
    cottageHeader();
  }catch{if(cottageOpening===pending)sayInPOV('My home','The door didn’t open. Try again.');}
  finally{if(cottageOpening===pending){cottageOpening=null;updatePOVInteractions();}}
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
    worldSounds.play('door',{volume:.7});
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
    worldSounds.play('door',{volume:.7});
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

function enterResidentView(pointer){
  if(!r.residentCreated){residentCreator.open(true);return;}
  if(povHero)return;
  povRestoreFocus='resident-walk';
  if(dialog.open)dialog.close();
  povHero=residentId;
  cottageHeader();
  document.body.classList.add('hero-pov-active');
  povRoot.classList.remove('pov-active-touch');
  for(const el of obscured())el.inert=true;
  $('#hero-pov').hidden=false;
  touchPOV=usesTouchPOV({pointer,coarse:coarsePointer.matches,touchPoints:navigator.maxTouchPoints,
    platform:navigator.platform,agent:navigator.userAgent,mobile:navigator.userAgentData?.mobile});
  continuedPortrait=false;returnedUntil=0;
  view.setHeroPOV(heroPOV.enter(residentId,{touch:touchPOV}));
  parcel.reset();
  $('[data-act="pov-exit"]').focus({preventScroll:true});
  setRotatePanel();
  if(!touchPOV)heroPOV.captureMouse();
}
function exitHeroView(){
  if(!povHero)return;dismountResident();
  restaurant.stop(s.time);paintRestaurant();
  view.setResidentJobStation(null);view.setTaskWaypoint(null);jobPin.hidden=true;
  townTraversalStamp='';townTraversalNext=0;
  standFromSeat();
  craftPanel.close();
  stopResidentFishing();
  cancelHomePlacement();
  if(classSession)classDialog.close();
  restAtHome(false);
  const street=cottageInside?heroPOV.leaveSpace():heroPOV.pose;
  view.showResident(residentLook(s),street);
  povHero='';povStatus='';returnedUntil=0;
  showScreenNotice('');
  if(ownedFullscreen&&document.fullscreenElement){
    ownedFullscreen=false;
    void document.exitFullscreen().catch(()=>{});
  }
  updateLookMode(povLookMode);setRotatePanel();
  if(controlsOpen)showPreferences(false);
  cottageOpening=null;cottageInside=false;personalInside=false;townInterior=null;dismissPOVDialogue();povButton.hidden=true;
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
    if(result){leaveExpedition();if(collect)open('history');}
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

    if(following) {following='';view.stopFollowing(true);}
  },
});
function people(select) {
  return (select?`<p>${gates[gateIndex].theme} · Rich in ${gates[gateIndex].bonus}. Choose one hero to lead and up to two townsfolk to follow. The party is away from town duties until it returns.</p>`:'')+
    entries(Object.fromEntries(Object.entries(r.people).sort(([a],[b])=>Number(!!heroes[b])-Number(!!heroes[a]))),(id,p)=>{
      const busy=status(s,id),selected=party.includes(id);
      const worker=game.village.people.find(w=>w.id===id);
      const rank=specialty(p);
      const note=worker&&!select&&!busy?game.village.details(worker).activity:'';
      return `<button class="person" data-id="${esc(id)}" data-act="${select?'pick':'watch'}" ${select?'aria-pressed="'+selected+'"':''} ${busy&&select?'disabled':''}>
      ${icon(heroes[id]?'crown':districts[p.sector].icon)}<span>${esc(p.name)} · Lv ${p.level}<small>${rank.title?rank.title+' ':''}${esc(p.role)} · ${districts[p.sector].name}${rank.gain?' · +'+rank.gain*100+'%':''}</small>${note?'<small class="doing">'+esc(note)+'</small>':''}</span>
      <b>${busy||'Watch ›'}</b></button>`;
    });
}
let journalStory=null;
function offerTownStory(person){
  const info=r.people[person.id],district=info?.sector;
  const nearby=[...residentChapterIds].reverse().find(id=>chapterCatalog[id].lead===district&&
    r.residentChapters?.[id]&&!r.residentChapters[id].choice&&!r.residentChapters[id].helped);
  const d=r.landing;
  const id=nearby&&(person.watch||residentLead(s,district)===person.id)?nearby:
    person.id==='moss'&&d&&!d.helped&&!d.path?'landing':null;
  if(!id)return false;
  if(!residentWork(s).job&&info&&residentLead(s,district)===person.id)offerJobs(person,info.name,district);
  else clearJobOffer();
  parcelOffer=null;
  const text=id==='landing'?(landingPhase(s)===3?'The riverside landing is open!':'We’re building a landing by the river.'):
    chapterOpen(s,id)?chapterCatalog[id].open:chapterCatalog[id].setup;
  sayInPOV(info?.name??person.name,text,17000);
  const story=document.createElement('button');
  story.type='button';story.dataset.act='story-open';story.dataset.id=id;story.textContent='See ways to help';
  jobOptions.prepend(story);jobOptions.hidden=false;return true;
}
function visibleStoryId(){
  return guidedResidentStory(s);
}
function currentStoryGoal(id,nav){
  return id==='landing'?landingGoal(s,nav):id?chapterGoal(s,id,nav):null;
}
function takeChapterStep(state,goal,eye){
  const result=finishChapterStep(state,goal.chapter,goal,eye,heroPOV.navigation);
  if(!result)return;
  dismissPOVDialogue();
  const c=chapterCatalog[goal.chapter],{type,path}=result;
  if(type==='pickup'){
    view.residentGesture({...residentJobCue('stock',0),prop:path.carry,tool:path.carry},goal.point,eye);
    sayInPOV(c.title,'Take it to '+storyPlace(s,goal.chapter)+'.');
  }else if(type==='help'){
    const cue=residentJobCue(path.job,1);
    if(cue)view.residentGesture(cue,goal.point,eye);
    sayInPOV(c.title,chapterOpen(s,goal.chapter)?'Thanks for helping! Your keepsake is ready.':'Thanks! Come back when we open.');
  }else{
    restoreChapterKeepsakes(s);
    sayInPOV(c.title,'You earned a '+c.reward.toLowerCase()+'! Find it in Decorate.');
  }
  refreshChapterScenes();updateLandingGuide();void save();
}
let storyNav,storyLayout='';
function refreshChapterScenes(){
  if(discoverResidentChapters(s))void save();
  if(!Object.keys(r.residentChapters??{}).length)return;
  const signature=heroLayoutKey(s);
  if(!storyNav||signature!==storyLayout){storyLayout=signature;storyNav=heroGround(s);}
  view.setChapterDecor(residentChapterDecor(s,storyNav));
}
let landingRoute=null,landingRouteKey='',landingRouteUntil=0;
function updateLandingGuide(now=performance.now()){
  const guide=$('#resident-landing-guide'),eye=heroPOV.pose,nav=heroPOV.navigation,id=visibleStoryId();
  const active=id&&povHero&&eye&&nav&&!riverLine&&!controlsOpen&&!residentWork(s).job&&!restaurant.chef&&
    !dialog.open&&!homePlacement&&rotatePanel.hidden&&!povStatus;
  guide.hidden=!active;
  if(!active)return;
  const goal=currentStoryGoal(id,cottageInside?(storyNav??heroGround(s)):nav);
  if(!goal){
    guide.hidden=!!residentWork(s).job||r.parcelFavor?.stage==='carrying'||lanternPhase(s)==='carrying';
    setText(guide,(id==='landing'?'Riverside':chapterCatalog[id].title)+' · Come back when it opens');return;
  }
  if(cottageInside){setText(guide,"Step outside to continue the story");return taskWaypoint(indoorExit(),eye,1.45,.15);}
  const dist=Math.hypot(goal.point.x-eye.x,goal.point.z-eye.z);
  const key=id+':'+goal.type+':'+goal.point.x+':'+goal.point.z;
  if(key!==landingRouteKey||now>=landingRouteUntil){
    landingRouteKey=key;landingRouteUntil=now+1250;
    landingRoute=dist>2?nav.route(eye,goal.point):null;
  }
  const next=landingRoute?.find(p=>Math.hypot(p.x-eye.x,p.z-eye.z)>1.2)??goal.point;
  setText(guide,dist>2?goal.label+' · '+goal.hint:goal.type==='visit'?'Choose how to help':goal.label);
  let focus=goal.point;
  if(id==='landing'&&goal.type!=='pickup'&&goal.type!=='visit'){
    const props=landingPropPositions(r.landing.z);focus=goal.type==='reward'?props.bench:props[r.landing.path]??goal.point;
  }
  return routedTaskWaypoint(focus,goal.point,next,eye,nav,.95);
}
function landingJournal(){
  const ids=[...(r.landing?['landing']:[]),...residentChapterIds.filter(id=>r.residentChapters?.[id])];
  const active=activeResidentStory(s),working=!!residentWork(s).job;
  const data=id=>id==='landing'?r.landing:r.residentChapters[id];
  const ready=id=>id==='landing'?landingPhase(s)===3:chapterOpen(s,id);
  const title=id=>id==='landing'?landingName:chapterCatalog[id].title;
  const available=ids.filter(id=>!data(id).rewarded&&(!data(id).helped||ready(id)));
  const pending=active&&!available.includes(active)&&!data(active)?.rewarded;
  const selected=available.includes(journalStory)?journalStory:available.includes(active)?active:available.at(-1);
  const intro=working?'<div class="quest-job-notice"><strong>Finish your current job first.</strong><button type="button" data-act="quest-return-job">Back to job</button></div>':'';
  if(!selected)return intro+'<article class="quest-empty"><h2>'+ (pending?'More quests coming soon!':'No quest ready yet')+'</h2><p>'+ (pending?'Your next reward will be ready when the town opens it.':'Explore the town and check back later.')+'</p></article>';
  const landing=selected==='landing',d=data(selected),choices=landing?landingPaths:chapterCatalog[selected].choices,choice=landing?d.path:d.choice;
  const era=landing?'Forest':chapterCatalog[selected].era;
  const goal=choice?(landing?landingGoal(s,storyNav??heroGround(s)):chapterGoal(s,selected,storyNav??heroGround(s))):null;
  const keys=['timber','market','flowers'];
  const options='<div class="landing-choices">'+Object.entries(choices).map(([key,p],i)=>'<button type="button" data-act="landing-choice" data-theme="'+keys[i]+'" data-id="'+selected+':'+key+'" aria-pressed="'+(choice===key)+'">'+esc(p.name)+'</button>').join('')+'</div>';
  const arrow='<svg class="quest-arrow" viewBox="0 0 32 32" aria-hidden="true"><path d="M5 28 C5 18 25 20 25 10" fill="none" stroke="#58c96e" stroke-width="6" stroke-linecap="round"/><circle cx="25" cy="6" r="4" fill="#64df45"/></svg>';
  const target=goal?'<p class="quest-next-label">Next step</p><p class="quest-next-action">'+esc(goal.label)+'</p>'+
    (goal.hint&&goal.hint!==goal.label?'<small class="quest-location">'+esc(goal.hint)+'</small>':'')+
    (!working?'<button type="button" class="quest-follow" data-act="landing-choice" data-id="'+selected+':">'+arrow+'<span>Follow green path</span></button>':''):choice?'<p class="quest-next-action">Come back when the quest location is ready.</p>':'<p class="quest-next-action">Choose one way to help</p>'+(!working?options:'');
  const change=choice&&!d.carrying&&!d.helped&&!working?'<details class="quest-change"><summary>Choose a different task</summary>'+options+'</details>':'';
  const others=available.filter(id=>id!==selected).sort((a,b)=>a===active?-1:b===active?1:0);
  return intro+'<section class="quest-only"><article class="quest-active"><div class="quest-kicker">'+(active===selected?'YOUR QUEST':d.helped?'REWARD READY':'QUEST AVAILABLE')+' · '+esc(era)+'</div><h2>'+esc(title(selected))+'</h2>'+target+change+'</article>'+
    (others.length?'<h2 class="quest-list-title">Other quests</h2><div class="quest-list">'+others.map(id=>{
      const v=data(id);return '<button type="button" class="quest-list-row" data-act="quest-select" data-id="'+id+'"><span><strong>'+esc(title(id))+'</strong><small>'+esc(id==='landing'?'Forest':chapterCatalog[id].era)+' · '+(id===active?'In progress':v.helped?'Reward ready':(id==='landing'?v.path:v.choice)?'Continue':'Choose a task')+'</small></span><b aria-hidden="true">›</b></button>';
    }).join('')+'</div>':'')+'</section>';
}
function residentJournalText(value){
  if(/^\d+ min away\./.test(value))return 'Welcome home! See what’s happening in town.';
  if(value==='Choose what to help in Districts, or just watch the town grow.')return 'Walk into town and meet the neighbours.';
  return value.replace(/ Lost [\d,.]+ gold\.$/,'').replace(/ Gold returned\.$/,'');
}
function jobBoard(){
  const work=residentWork(s);
  const intro=work.job?'On the job: '+residentJobs[work.job.id].title+'.':'Meet a district lead in first person to take on a job.';
  const bag=foodBag(s);
  const foodCard='<article class="restaurant-board"><h2>🍳 Hearthside Kitchen</h2><p>Collect supplies, then cook for customers.</p>'+(work.job?'<p class="food-action">Finish your current job before starting chef work or following a supply route.</p>':'')+'<small>'+Object.entries(bag).map(([k,n])=>ingredientIcons[k]+' '+esc(ingredients[k])+' '+n).join(' · ')+'</small><div class="food-recipes">'+Object.entries(menu).map(([id,d])=>'<div><b>'+d.icon+' '+esc(d.name)+'</b> <small>'+d.gold+' gold</small><div class="food-recipe-chips">'+Object.entries(d.ingredients).map(([k,n])=>'<button type="button" class="food-chip '+(bag[k]>=n?'food-have':'food-need')+'" data-act="find-supply" data-id="'+id+':'+k+'" '+(bag[k]>=n||work.job?'disabled':'')+'>'+ingredientIcons[k]+' '+n+' '+esc(ingredients[k])+(bag[k]>=n?' ✓':' ›')+'</button>').join('')+'</div></div>').join('')+'</div><button class="link" data-act="find-food" data-id="farm" '+(work.job?'disabled':'')+'>Find farm ›</button> <button class="link" data-act="find-food" data-id="kitchen" '+(work.job?'disabled':'')+'>Find kitchen ›</button></article>';
  return '<p>'+esc(intro)+'</p>'+foodCard+(work.job?'<button class="link" data-act="leave-job">Leave current job</button>':'')+Object.entries(districts).map(([district,info])=>{
    const lead=r.people[residentLead(s,district)],skill=residentSkill(s,district);
    return '<article><h2>'+icon(info.icon)+esc(info.name)+'</h2><p>'+esc(lead?'Lead: '+lead.name+' · Usually by '+districtMeetingName(district):'No lead on duty yet')+
      '</p><p><strong>'+esc(skill.name)+' · Lv '+skill.level+'</strong>'+(skill.toNext?' · '+skill.toNext+' job'+(skill.toNext===1?'':'s')+' to next level':'')+'</p><small>'+esc(residentJobChoices(s,district).map(id=>residentJobs[id].title+' ('+(residentJobUnlocked(s,id)?residentWage(s,id)+' gold':'Lv '+residentJobs[id].level)+')').join(' · '))+
      '</small> <button class="link" data-act="visit" data-id="'+district+'">Find district ›</button></article>';
  }).join('');
}
function townHistory() {
  return (report?`<article><h2>${icon('shield')}${esc(report.title)}</h2><p>${esc(residentJournalText(report.text))}</p></article>`:'')+
    (r.fallen.length?`<article><h2>In memory</h2>${r.fallen.map(p=>esc(p.name)+' · Lv '+p.level).join(', ')}</article>`:'')+
    (campaignExpeditions&&Object.keys(r.relics).length?`<article><h2>Westwatch treasures</h2>${entries(r.relics,(k,n)=>esc(k)+' × '+n+' ')}</article>`:'')+
    r.log.map((item,i)=>showTownJournalEntry(s,item)?`<button class="entry" data-act="event" data-id="${i}"><strong>${esc(item.title)} ›</strong><small>${esc(residentJournalText(item.text))}</small></button>`:'').join('');
}
function renderPanel() {
  if(!dialog.open)return;
  const top=sheet.scrollTop;
  const html=panel==='jobs'?jobBoard():panel==='journal'?landingJournal():panel==='history'?townHistory():panel==='people'?'<button class="link" data-act="town-history">Town history ›</button>'+people(false):people(false);
  if(sheetMarkup!==html) {
    sheetMarkup=html;
    const focused=document.activeElement?.dataset,chapterFocused=document.activeElement?.id==='journal-chapter';
    sheet.innerHTML=html;
    if(chapterFocused)$('#journal-chapter')?.focus({preventScroll:true});
    if(focused?.id) Array.from(sheet.querySelectorAll('button')).find(el=>el.dataset.id===focused.id&&el.dataset.act===focused.act)?.focus({preventScroll:true});
    sheet.scrollTop=top;
  }
  if(panel==='party') {
    const ready=r.gate?.index===gateIndex;
    const leader=party.find(isHero);
    const footer=ready?`<button class="primary" data-act="send" ${leader?'':'disabled'}>${leader?'Enter dungeon · '+party.length+'/3':'Select a hero to lead'}</button>`:'The gate has closed.';
    if(footer!==footMarkup) {footMarkup=footer;$('#foot').innerHTML=footer;}
  }
}
function open(name,questId=null) {
  if(name==='party'&&!campaignExpeditions)return;
  if(povHero){heroPOV.suspend();dismissPOVDialogue();}
  panel=name;
  if(name==='journal')journalStory=questId??activeResidentStory(s);
  report=name==='history'?r.report:null;
  if(report){r.report=null;save();}
  gateIndex=r.gate?.index;
  if(name==='party'&&!r.gate)return;
  party=[];
  $('#caption').textContent=name==='history'?'Town history':tabs[name]?.[0]??gates[gateIndex].name;
  sheetMarkup=footMarkup='';
  sheet.replaceChildren();
  $('#foot').replaceChildren();
  dialog.showModal();
  renderPanel();
}
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
sheet.addEventListener('change',e=>{
  if(e.target.id==='journal-chapter'){journalStory=e.target.value;renderPanel();}
});
document.body.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-act]');
  if(!btn)return;
  const {act,id}=btn.dataset;
  if(tabs[act])return open(act);
  switch(act) {
    case 'close':dialog.close();break;
    case 'story-open':
      open('journal',id);break;
    case 'quest-select':
      journalStory=id;renderPanel();sheet.scrollTop=0;break;
    case 'quest-return-job':
      dialog.close();if(!povHero)enterResidentView(e.pointerType);break;
    case 'town-history':
      dialog.close();open('history');break;
    case 'landing-choice':{
      if(residentWork(s).job)break;
      const [chapter,path]=id.split(':');
      const selected=chapter==='landing'?(path?chooseLandingPath(s,path):!!r.landing?.path&&!r.landing.rewarded):
        activateResidentChapter(s,chapter,path);
      if(selected){
        if(chapter==='landing'){r.residentStory='landing';r.landing.pinned=true;}
        journalStory=chapter;
        dialog.close();
        if(!povHero)enterResidentView(e.pointerType);
        updateLandingGuide();void save();
      }
      break;
    }
    case 'watch':watch(id,e.pointerType);break;
    case 'resident-walk':enterResidentView(e.pointerType);break;
    case 'player':personalUI.openPlayer();break;
    case 'personal-store':personalUI.openStore();break;
    case 'leave-job':
      if(abandonResidentJob(s)){dialog.close();void save();}
      break;
    case 'accept-job':{
      const offer=jobLeadOffer,lead=offer&&r.people[offer.id];
      if(offer&&lead&&residentJobs[id]?.district===offer.district&&townResidentsInReach({state:s,village:game.village,eye:heroPOV.pose,nav:heroPOV.navigation,watch:townFrontier.watchResidents()}).some(p=>p.id===offer.id)
         &&startResidentJob(s,id,offer.id)){
        if(id==='mine')view.resetMiningVisual();
        clearJobOffer();sayInPOV(lead.name,id==='classwork'?'Pass the class, then bring back your sheet.':'Follow the job marker. Bring back your finished work to get paid.');void save();
      }else{clearJobOffer();sayInPOV('Jobs','Talk to the district lead again to start work.');}
      break;
    }
    case 'find-home':{
      const home=personalLand(s);
      if(home){centre(home.x,home.z,19);view.invalidate();}
      else if(!r.residentCreated)residentCreator.open(true);
      break;
    }
    case 'decorate-home':
      if(!restingAtHome&&!heroPOV.seated&&(personalInside||(!cottageInside&&atHomeGarden(s,heroPOV.pose)))){
        heroPOV.suspend();homeMenu.open(personalInside?'interior':'garden');
      }
      break;
    case 'pov-exit':exitHeroView();break;
    case 'pov-settings':showPreferences(!controlsOpen);break;
    case 'pov-portrait':continuedPortrait=true;setPreferences({portrait:true});setRotatePanel();break;
    case 'pov-fullscreen':void togglePOVFullscreen();break;
    case 'pov-jump':heroPOV.jump();break;
    case 'pov-interact':usePOVInteraction();break;
    case 'home-place-cancel':cancelHomePlacement();updatePOVInteractions();break;
    case 'find-food':{const l=restaurantLayout(s);if(!l||!['farm','kitchen'].includes(id))break;foodSupply=null;foodDestination=id;dialog.close();if(!povHero)centre(l[id].x,l[id].z,15);break;}
    case 'find-supply':{const [food,ingredient]=id.split(':');if(beginSupplyRun(food,ingredient)){dialog.close();const goal=supplyGoal(s,restaurantLayout(s),food,ingredient);if(!povHero&&goal)centre(goal.stand.x,goal.stand.z,15);}break;}
    case 'visit':dialog.close();centre(...districts[id].badge,id==='watch'?16:22);break;
    case 'event':dialog.close();centre(...r.log[id].location);break;
    case 'news':if(following){following='';view.stopFollowing(true);}else if(news.title==='Welcome back')open('journal');else centre(...news.location);break;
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
      if(r.report&&(!r.raid||r.raid.resolved))open('history');
      else if(r.raid)centre(-43.9,0,raidStyles[r.raid.era].reach>3?15:11);
      break;
    case 'home':centre(0,0,31);break;
    case 'sound':toggleSound();break;
    case 'in':view.zoom(.76);break;
    case 'out':view.zoom(1.32);break;
  }
  view.invalidate();
  hud();
});

function hud() {
  updatePocket();
  $('[data-act="find-home"]').hidden=!personalLand(s);
  $('#season').textContent=s.season+' · '+(Object.keys(r.people).length+1)+' people';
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
    `${icon('leaf')}<span><strong>${esc(news.title)}</strong> ${esc(residentJournalText(news.text))}</span> ›`;
  if(following&&status(s,following)){following='';view.stopFollowing(true);}

  if(panel==='party'&&dialog.open) party=party.filter(id=>r.people[id]&&!status(s,id));
  renderPanel();
}
const residentStar=$('#local-resident-star');
let lastStarPosition='';
function updateResidentStar(point){
  residentStar.hidden=!point;
  if(!point)return;
  const position=Math.round(point.x)+'px '+Math.round(point.y)+'px';
  if(position!==lastStarPosition){lastStarPosition=position;residentStar.style.translate=position;}
}
let foodDestination=null,foodSupply=null,restaurantStamp='';
const foodGuide=createRestaurantGuide();
const foodQueue=$('#restaurant-orders'),queueList=$('#restaurant-queue'),queueInstruction=$('#restaurant-instruction'),queueBag=$('#restaurant-bag'),foodRoute=$('#restaurant-route');
function clearFoodRoute(){foodDestination=null;foodSupply=null;foodGuide.clear();foodRoute.hidden=true;}
function beginSupplyRun(food,ingredient){
  if(residentWork(s).job||!Object.hasOwn(menu,food)||!Object.hasOwn(menu[food].ingredients,ingredient)||!restaurantLayout(s))return false;
  // Hand the stove back to the NPC while shopping for personal ingredients.
  // No partially loaded ingredients are debited and no order is reserved.
  restaurant.stop(s.time);foodSupply={food,ingredient};foodDestination='supplies';foodGuide.clear();restaurantStamp='';paintRestaurant();view.invalidate();return true;
}
function paintRestaurant(){
  const visible=!!povHero&&restaurant.chef&&!cottageInside&&!controlsOpen&&!povStatus&&rotatePanel.hidden;
  foodQueue.hidden=!visible;if(!visible)return;
  const bag=foodBag(s),phase=restaurant.phase,orders=restaurant.orders,remaining=phase?.stage==='cooking'?Math.max(0,Math.ceil(phase.readyAt-s.time)):null;
  const stamp=JSON.stringify([orders.map(o=>[o.id,o.service]),phase?.id,phase?.stage,phase?.loaded,remaining,bag,restaurant.notice,restaurant.relocating]);
  if(stamp===restaurantStamp)return;restaurantStamp=stamp;
  const waiting=orders.filter(o=>o.service==='waiting'),others=waiting.filter(o=>o.id!==phase?.id);
  queueList.replaceChildren(...others.map(o=>{
    const d=menu[o.food],row=document.createElement('button'),need=missingIngredients(s,o.food);
    row.type='button';row.className='restaurant-order';row.disabled=!!phase&&phase.stage!=='selected';
    row.innerHTML='<span class="order-icon" aria-hidden="true">'+d.icon+'</span><span><b>'+esc(d.name)+'</b><small>'+esc(o.customer)+' · '+(need.length?'Needs supplies':d.gold+' gold')+'</small></span>';
    row.onclick=()=>{restaurant.select(o.id);paintRestaurant();};return row;
  }));
  queueInstruction.replaceChildren();
  const detail=phase?menu[phase.food]:null,nextIngredient=restaurant.nextIngredient();
  if(!detail){queueInstruction.textContent=restaurant.relocating?'Kitchen moved! Follow the green path.':'Waiting for a customer…';}
  else{
    const customer=orders.find(o=>o.id===phase.id)?.customer??'';
    const active=document.createElement('div');active.className='food-active-order';
    active.innerHTML='<span class="order-icon" aria-hidden="true">'+detail.icon+'</span><span><b>'+esc(detail.name)+'</b><small>'+esc(customer)+' · '+detail.gold+' gold</small></span>';
    queueInstruction.append(active);
    const action=document.createElement('strong');action.className='food-action';
    const absent=nextIngredient&&bag[nextIngredient]<=(phase.loaded[nextIngredient]??0);
    action.textContent=restaurant.relocating?'Kitchen moved! Follow the green path.':nextIngredient?(absent?'Find '+ingredients[nextIngredient].toLowerCase()+' first':'Add '+ingredients[nextIngredient].toLowerCase()+' ('+(phase.loaded[nextIngredient]??0)+'/'+detail.ingredients[nextIngredient]+')'):phase.stage==='cooking'?'Cooking · '+remaining+'s':phase.stage==='ready'?'✓ Ready! Pick up the meal.':restaurant.notice.startsWith('Wait for')&&orders.some(o=>o.service==='pass')?'Wait for the counter to clear':'Carry to the SERVE counter';
    queueInstruction.append(action);
    if(nextIngredient){
      const chips=document.createElement('div');chips.className='food-recipe-chips';
      for(const [k,n]of Object.entries(detail.ingredients)){
        const loaded=phase.loaded[k]??0,have=bag[k]>=n,done=loaded>=n,chip=document.createElement('button');
        chip.type='button';chip.className='food-chip '+(have?'food-have':'food-need');chip.disabled=have||done;
        chip.textContent=ingredientIcons[k]+' '+n+' '+ingredients[k]+(done?' ✓':have?' ✓':' ›');
        chip.setAttribute('aria-label',have?ingredients[k]+' available':'Find '+ingredients[k]);if(!have)chip.onclick=()=>beginSupplyRun(phase.food,k);
        chips.append(chip);
      }
      queueInstruction.append(chips);
    }
    if(phase.stage!=='selected'){const cancel=document.createElement('button');cancel.type='button';cancel.className='restaurant-small food-cancel';cancel.textContent='Cancel order';cancel.onclick=()=>{restaurant.cancel();paintRestaurant();};queueInstruction.append(cancel);}
  }
  if(others.length){const more=document.createElement('div');more.className='food-more-label';more.textContent=others.length+' more order'+(others.length===1?'':'s');queueList.prepend(more);}
  queueBag.replaceChildren(...Object.entries(bag).map(([k,n])=>{const chip=document.createElement('span');chip.title=ingredients[k];chip.setAttribute('aria-label',ingredients[k]+' '+Math.max(0,n-(phase?.loaded?.[k]??0)));chip.textContent=ingredientIcons[k]+' '+Math.max(0,n-(phase?.loaded?.[k]??0));return chip;}));
}
$('#restaurant-stop').onclick=()=>{restaurant.stop(s.time);clearFoodRoute();paintRestaurant();view.invalidate();};
$('#restaurant-route-cancel').onclick=()=>{clearFoodRoute();view.invalidate();};
document.addEventListener('keydown',e=>{
  if(!restaurant.chef||!povHero||e.repeat||document.querySelector('dialog[open]'))return;
  if(e.code==='KeyQ'){restaurant.stop(s.time);clearFoodRoute();paintRestaurant();view.invalidate();}
  if(['Digit1','Digit2','Digit3'].includes(e.code)){const o=restaurant.orders.filter(o=>o.service==='waiting')[Number(e.code.at(-1))-1];if(o){restaurant.select(o.id);paintRestaurant();}}
});
function useRestaurant(target){
  const id=target.resident.id,now=performance.now();if(now-lastJobStep<350)return;
  if(!restaurant.targets(heroPOV.pose,heroPOV.navigation).some(p=>p.id===id))return;
  let result=null;
  if(id==='help'){if(residentWork(s).job){sayInPOV('Hearthside Kitchen','Finish your current job first, then help as a chef.',2600);return;}if(!restaurant.help(s.time))return;clearFoodRoute();restaurantStamp='';paintRestaurant();view.invalidate();return;}
  const ingredient=id==='insert'?restaurant.nextIngredient():id==='eggs'?'egg':id==='mill'?'flour':id;
  if(id==='insert'&&ingredient&&foodBag(s)[ingredient]<=(restaurant.phase.loaded[ingredient]??0)){beginSupplyRun(restaurant.phase.food,ingredient);return;}
  if(['insert','pickup','serve'].includes(id))result=restaurant.perform(id,s.time);
  else result=gatherFood(s,id);
  if(!result)return;
  lastJobStep=now;
  if(result.motion){
    const motion=result.motion==='mill'?'saw':result.motion==='water'||result.motion==='insert'?'pour':result.motion==='pickup'||result.motion==='harvest'?'gather':result.motion==='plant'?'till':'write';
    const tool=result.motion==='water'?'bucket':null;
    const sound=result.motion==='insert'?({flour:'foodFlour',water:'foodPour',egg:'foodEggCrack',carrot:'foodCarrot'}[ingredient]):result.motion==='serve'||result.motion==='pickup'?'foodPlate':result.motion==='water'?'foodWaterFill':result.motion==='mill'?'millGrind':result.motion==='plant'?'cropPlant':id==='eggs'?'eggCollect':'cropHarvest';
    restaurant.setGesture(result.motion,ingredient,s.time);view.restaurantGesture({tool,motion,sound},target.point);
    if(result.motion==='insert'&&restaurant.phase?.stage==='cooking')worldSounds.play('foodSizzle',{volume:.58});
  }
  if(!restaurant.chef||result.gold||!result.motion)sayInPOV(result.gold?'Customer':'Sunmeadow supplies',result.message,2300);
  if(result.motion||result.gold)void save();paintRestaurant();view.invalidate();
}
function foodWaypoint(goal,eye){
  return foodGuide.waypoint(goal,eye,heroPOV.navigation);
}
function updateFoodRoute(){
  const l=restaurantLayout(s),eye=heroPOV.pose;
  foodRoute.hidden=true;$('#restaurant-arrow').hidden=true;
  if(!l||!eye||controlsOpen||povStatus||!rotatePanel.hidden||residentWork(s).job)return null;
  if(restaurant.chef&&!cottageInside){
    if(restaurant.relocating){const id=restaurant.phase?.stage==='carrying'?'serve':restaurant.phase?.stage==='ready'||restaurant.nextIngredient()?'pan':'help';return foodWaypoint(restaurantStation(l,id),eye);}
    const ingredient=restaurant.nextIngredient();
    if(ingredient&&foodBag(s)[ingredient]<=(restaurant.phase.loaded[ingredient]??0))return null;
    if(ingredient||restaurant.phase?.stage==='ready')return foodWaypoint(restaurantStation(l,'pan'),eye);
    if(restaurant.phase?.stage==='carrying')return foodWaypoint(restaurantStation(l,'serve'),eye);
    return null;
  }
  if(!foodDestination)return null;
  if(cottageInside){foodRoute.hidden=false;setText($('#restaurant-route-label'),'Step outside');return taskWaypoint(indoorExit(),eye,1.45,.15);}
  const goal=foodDestination==='supplies'&&foodSupply?supplyGoal(s,l,foodSupply.food,foodSupply.ingredient):restaurantStation(l,foodDestination==='farm'?'grain':'help');
  if(!goal)return null;
  if(foodDestination!=='supplies'&&Math.hypot(goal.stand.x-eye.x,goal.stand.z-eye.z)<2.2){clearFoodRoute();return null;}
  setText($('#restaurant-route-label'),foodDestination==='supplies'?goal.label:foodDestination==='farm'?'Sunmeadow ingredients':'Hearthside Kitchen');foodRoute.hidden=false;
  return foodWaypoint(goal,eye);
}
function updateTaskGuides(now){
  if(!cottageInside&&!povStatus)parcel.sync(now);
  const job=updateJobGuide(),food=updateFoodRoute(),story=updateLandingGuide(now),lantern=updateLanternGuide(now);
  const blocked=controlsOpen||homePlacement||restingAtHome||heroPOV.seated||riverLine||povStatus||classSession||cottageOpening||!rotatePanel.hidden||dialog.open||coopDialog.open||craftDialog.open||homeMenuDialog.open||personalStoreDialog.open;
  let target=null;
  if(blocked)foodRoute.hidden=true;
  if(!blocked){
    if(residentWork(s).job)target=job;
    else if(restaurant.chef||foodDestination)target=food;
    else if(story)target=story;
    else if(!cottageInside)target=lantern??parcel.waypoint();
    else if(r.parcelFavor?.stage==='carrying'||lanternPhase(s)==='carrying')target=taskWaypoint(indoorExit(),heroPOV.pose,1.45,.15);
  }
  if(restaurant.chef||foodDestination){lanternGuide.hidden=true;$('#resident-landing-guide').hidden=true;$('#parcel-guide').hidden=true;}
  if(story){lanternGuide.hidden=true;$('#parcel-guide').hidden=true;}
  else if(lantern&&!residentWork(s).job&&!restaurant.chef&&!foodDestination)$('#resident-landing-guide').hidden=true;
  view.setTaskWaypoint(target,heroPOV.pose,heroPOV.navigation);
  return target;
}

let last=performance.now(),nextSave=last,nextHud=0,drawnLandingPhase=-1;
function frame(now) {
  const overlay=expeditionView,run=r.trip?.dungeon;
  const elapsed=document.hidden?0:Math.min(1,Math.max(0,(now-last)/1000));
  const raw=(overlay?overlay.paused:paused||residentCreatorDialog.open)?0:elapsed;
  const multiplier=overlay?1:speed,delta=raw*multiplier;
  last=now;
  for(let left=delta;left>0;left-=.2) {
    const dt=Math.min(left,.2);
    for(const job of game.step(dt,dt/multiplier))view.reveal(job.pose);
  }
  if(delta&&makeTownDecisions())void save();
  if(delta&&r.residentCreated){const before=restaurant.phase?.stage;restaurant.tick(s.time,!!restaurantLayout(s));if(before==='cooking'&&restaurant.phase?.stage==='ready'&&restaurant.chef)worldSounds.play('foodReady',{volume:.78});}
  if(restaurant.chef&&restaurant.syncChefLocation(s.time,heroPOV.pose,!!povHero&&!cottageInside&&!povStatus&&!residentWork(s).job))view.invalidate();
  paintRestaurant();
  const chapterPhase=landingPhase(s);
  if(chapterPhase!==drawnLandingPhase){
    drawnLandingPhase=chapterPhase;view.setLandingStory();
  }
  if(overlay&&run){
    updateResidentStar(null);
    // Keep warnings visible across slow frames without slowing town income.
    if(raw&&!finishingExpedition){
      const vector=overlay.input();
      for(let tail=Math.min(raw,.1);tail>.0001;tail-=.05)stepDungeon(run,Math.min(tail,.05),vector);
    }
    overlay.render(run,Math.min(.08,raw));
  }else{
    let heroWalk=null;
    if(povHero){
      syncTownInterior();
      heroWalk=heroPOV.tick(elapsed);
      lastWalking=(heroWalk?.distance??0)>.002;
      if(heroPOV.pose?.mount&&(povStatus||cottageInside||heroPOV.seated||riverLine))dismountResident();
      paintRideButton();
      const eye=heroPOV.pose,trail=heroPOV.route,canJump=!eye?.mount&&!heroPOV.seated&&!cottageInside&&!povStatus&&!riverLine&&!homePlacement&&!controlsOpen&&rotatePanel.hidden&&!dialog.open&&!coopDialog.open&&!craftDialog.open&&!personalStoreDialog.open&&!homeMenuDialog.open;
      $('#pov-jump').hidden=!(canJump&&touchPOV);
      const ladder=nearestTraversalLadder(trail,eye);
      const climbTip=$('#pov-climb-tip'),byLadder=ladder&&eye&&Math.hypot(eye.x-ladder.x,eye.z-ladder.z)<2;
      climbTip.hidden=!(canJump&&eye&&trail&&(ladder||Number.isFinite(trail.x)&&Math.hypot(eye.x-trail.x,eye.z-trail.z)<7)&&!eye.climbing);
      if(!climbTip.hidden)setText(climbTip,ladder?.tower?(byLadder&&eye.footY>=ladder.top-.08?'Move to the ladder to climb down':byLadder?'Move forward to climb':ladder.name+' · Climb the ladder'):byLadder?'Move into the ladder to climb':'Timber Lookout · Try the stairs or jump up');
      if(lastTraversalVisit!==Boolean(coopHost?.visitActive())){
        lastTraversalVisit=Boolean(coopHost?.visitActive());view.setTraversalRoute(trail);
      }
    }else{input.flush();view.setResidentJobStation(null);syncTownTraversal(now,Boolean(coopHost?.visitActive()));}
    if(now<lanternThanksUntil)view.invalidate();
    if(povHero)updateResidentFishing(elapsed,now);
    const work=residentWork(s).job,chapterId=visibleStoryId(),chapter=r.residentChapters?.[chapterId];
    const storyCarry=chapterId==='landing'?
      r.landing?.carrying&&landingPaths[r.landing.path]?.carry:
      chapter?.carrying&&chapterCatalog[chapterId]?.choices[chapter.choice]?.carry;
    view.setResidentCarry(povHero&&!heroPOV.seated&&!cottageInside&&!riverLine?(restaurant.phase?.stage==='carrying'?'meal:'+restaurant.phase.food:storyCarry||residentJobCarry(work)):null);
    const taskTarget=povHero?updateTaskGuides(now):null;
    if(!povHero)view.setTaskWaypoint(null);
    view.render(delta,!!povHero||input.active(),Math.min(.25,delta),heroWalk);

    updateResidentStar(!povHero?view.residentMarkerPoint():null);
    if(povHero){
      updatePOVInteractions(now);
      $('#resident-home-decor').hidden=Boolean(homePlacement)||restingAtHome||heroPOV.seated||!(personalInside||(!cottageInside&&atHomeGarden(s,heroPOV.pose)));
      if(heroWalk?.distance>0&&!heroPOV.seated&&!heroPOV.pose?.climbing){
        stepDistance+=heroWalk.distance;
        if(stepDistance>=1.35&&now-lastStepAt>=330){
          stepDistance=0;lastStepAt=now;
          worldSounds.play('step',{volume:.22});
        }
      }else if(!lastWalking){
        stepDistance=0;
      }
      riverAmbience.update(heroPOV.pose,{pov:true});
      oceanAmbience.update(heroPOV.pose,{pov:true});
    }else{
      const focus=view.cameraFocus();
      riverAmbience.update(focus,{pov:false});
      oceanAmbience.update(focus,{pov:false});
    }
    coopHost?.draw(coopEye());
    const pin=$('#portal'),g=campaignExpeditions&&gates[r.gate?.index];
    const spot=!povHero&&g&&view.project(g.x,g.z,4);
    pin.hidden=!spot?.visible;
    if(spot)pin.style.transform=`translate(${spot.x}px,${spot.y}px) translate(-50%,-100%)`;
  }
  if(now>=nextHud){refreshChapterScenes();hud();nextHud=now+550;}
  if(now>=nextSave){save();nextSave=now+3500;}
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopResidentFishing();worldSounds.stop();riverAmbience.stop();oceanAmbience.stop();}last=performance.now();presence(document.hidden);});
window.addEventListener('pagehide',()=>presence(true));
window.addEventListener('pageshow',()=>{last=performance.now();presence(document.hidden);});

const classPanel=makeClassPanel({
  ended(){
    classSession=null;
    if(povHero&&cottageInside)view.setHeroPOV(heroPOV.pose);
    updatePOVInteractions();
  },
  completed(result){
    if(!classSession||townInterior?.site.id!==classSession.site)return null;
    const earned=finishResidentClass(s,result);
    if(earned){updatePocket();void save();}
    return earned;
  },
});
const classDialog=classPanel.dialog;
function openArithmeticClass(seat){
  if(!seat||classSession||residentWork(s).job?.id!=='classwork'||residentWork(s).job.index!==0||!townInterior)return;
  classSession={site:townInterior.site.id};
  const {spot,focus}=seat;
  heroPOV.suspend();
  view.setHeroPOV({...heroPOV.pose,...spot,yaw:Math.atan2(focus.x-spot.x,focus.z-spot.z),pitch:-.23,eyeY:1.12,seated:true});
  classPanel.open();
}

const personalStoreDialog=$('#personal-store');
const personalUI=mountResidentPersonalUI({store:personalStoreDialog,player:$('#resident-player'),state:s,
  preview:view.residentPortrait,luxuryPreview:view.luxuryPreview,customize:()=>residentCreator.open(false),canReplaceHouse:()=>!cottageInside&&!cottageOpening&&!heroPOV.seated&&!restingAtHome&&!homePlacement,
  changed(equipped,kind){
    if(kind==='mount'||kind==='house')dismountResident();
    if(equipped){const look=residentLook(s);rememberResidentAppearance(look);view.showResident(look);}
    updatePocket();view.invalidate();void save();
  }});
const savePlayerDialog=$('#resident-player'),saveFile=$('#resident-save-file'),saveStatus=$('#resident-save-status'),saveConfirm=$('#resident-save-confirm');
const saveExport=$('#resident-save-export'),saveReplace=$('#resident-save-replace'),saveCancel=$('#resident-save-cancel'),saveBackup=$('#resident-save-backup');
let selectedSave=null,saveSelection=0;
function downloadResidentFile(text,label='save'){
  const blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;link.download='gameon-alderbrook-'+label+'-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function resetSaveSelection(){
  saveSelection++;selectedSave=null;saveFile.value='';saveConfirm.hidden=true;saveStatus.textContent='';
}
savePlayerDialog.addEventListener('close',resetSaveSelection);
function updateSaveBackup(){try{saveBackup.hidden=!readResidentSaveBackup();}catch{saveBackup.hidden=true;}}
updateSaveBackup();
saveBackup.addEventListener('click',()=>{
  try{
    const text=readResidentSaveBackup();
    if(text)downloadResidentFile(text,'previous-backup');
    else saveStatus.textContent='No previous save backup is available.';
  }catch{saveStatus.textContent='Could not download the previous save backup.';}
});
saveCancel.addEventListener('click',resetSaveSelection);
saveExport.addEventListener('click',async()=>{
  if(transferringSave)return;
  saveExport.disabled=true;
  try{
    await save();
    downloadResidentFile(encodeResidentSave(s));
    saveStatus.textContent='Save prepared for download. Send this file to your other device and choose it here.';
  }catch(error){saveStatus.textContent=error?.message||'Could not download the save. Please try again.';}
  finally{saveExport.disabled=false;}
});
saveFile.addEventListener('change',async()=>{
  const attempt=++saveSelection;selectedSave=null;saveConfirm.hidden=true;saveStatus.textContent='';
  const file=saveFile.files?.[0];if(!file)return;
  if(file.size>residentSaveMaxBytes){saveStatus.textContent='This file is too large to be a GameOn save.';saveFile.value='';return;}
  try{
    const parsed=parseResidentSave(await file.text());
    if(attempt!==saveSelection)return;
    selectedSave=parsed;saveConfirm.hidden=false;
    saveStatus.textContent='Save file checked: '+file.name;
  }catch(error){if(attempt===saveSelection){saveFile.value='';saveStatus.textContent=error?.message||'This is not a valid GameOn save.';}}
});
saveReplace.addEventListener('click',async()=>{
  if(!selectedSave||transferringSave)return;
  if(coopHost?.visitActive()){saveStatus.textContent='End your co-op visit before replacing the save.';return;}
  const imported=selectedSave,latestSave=save();
  transferringSave=true;saveReplace.disabled=true;saveFile.disabled=true;saveCancel.disabled=true;saveExport.disabled=true;
  try{
    await latestSave;
    await replaceResidentSave(storage,imported,backup=>downloadResidentFile(backup,'backup'));
    updateSaveBackup();
    saveStatus.textContent='Save restored. Reloading Alderbrook…';
    location.reload();
  }catch(error){
    transferringSave=false;saveReplace.disabled=false;saveFile.disabled=false;saveCancel.disabled=false;saveExport.disabled=false;
    saveStatus.textContent=error?.message||'The save could not be imported. Your current save was not replaced.';
  }
});
const craftDialog=$('#resident-craft');
const craftPanel=mountCraftPanel({dialog:craftDialog,state:s,
  allowed:()=>Boolean(povHero&&!povStatus&&!cottageInside&&craftBenchInReach(s,heroPOV.pose,heroPOV.navigation)),
  preview:work=>view.setCraftPreview(work),
  gesture(recipe){
    const eye=heroPOV.pose,point=craftBenchInReach(s,eye,heroPOV.navigation);
    if(!point)return;
    if(recipe.motion==='stitch')view.residentGesture({tool:null,motion:'write',visual:'post',stage:1,sound:'gift'},point,eye);
    else view.residentGesture({tool:recipe.motion,motion:recipe.motion==='handSaw'?'saw':'strike',visual:'planks',stage:1,sound:recipe.motion==='handSaw'?'saw':'hammer'},point,eye);
  },
  wear(id){
    if(!equipResidentGear(s,id))return false;
    const look=residentLook(s);rememberResidentAppearance(look);view.showResident(look);view.setHeroPOV(heroPOV.pose);
    void save();return true;
  },
  changed(){view.invalidate();updatePocket();void save();},reduced:()=>matchMedia('(prefers-reduced-motion: reduce)').matches,
});
const homeMenuDialog=$('#resident-home-menu');
const homeMenu=mountResidentHomeMenu({dialog:homeMenuDialog,state:s,openStore:side=>personalUI.openStore(side),aimPlacement:aimHomeDecoration,changed(){
  if(personalInside)heroPOV.updateSpaceNavigation(personalRoomNavigation());
  updatePocket();view.invalidate();void save();
}});
function ensurePersonalHome(){
  if(setUpHome(s,castleObstacles(s)))view.invalidate();
  if(!r.landing&&r.residentCreated&&startLanding(s,heroGround(s)))view.setLandingStory();
  const riversideReward=restoreLandingKeepsake(s);
  if(restoreChapterKeepsakes(s)||riversideReward)view.invalidate();
}
const residentCreatorDialog=$('#resident-creator');
const residentCreator=mountResidentCreator({dialog:residentCreatorDialog,state:s,preview:view.residentPortrait,done(initial){
  const look=residentLook(s);rememberResidentAppearance(look);view.showResident(look);ensurePersonalHome();void save();
  if(initial)enterResidentView();
}});
centre(0,0,31);
loading.hidden=true;
if(!r.residentCreated)residentCreator.open(true);
else{rememberResidentAppearance(residentLook(s));view.showResident(residentLook(s));ensurePersonalHome();void save();}

refreshChapterScenes();
hud();
requestAnimationFrame(frame);
