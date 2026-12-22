import {unlockResidentSheep} from './resident-wool.js';
import {residentLead} from './resident-jobs.js';
import {personalLotClear} from './resident-home.js';
import {validLanternFavor,deliverLantern,lanternPost,lanternDay} from './lantern-favor.js';
import {isParcelFavor} from './town-favor.js';
import {cancelLandmark,planLandmark,validLandmarkOrder} from './realm-store.js';
import {castlePlacement,clearCastleFor,validCastle,validCastleClearance,stepCastle,castleLayout,castleMilestone} from './medieval-castle.js';
import {specialty,practiceLimit,townNeeds,townProduction,onMoraleBreak} from './realm-economy.js';
import {chapterTimeMet,newClock,restoreClock,checkpoint,idleRate} from './realm-idle.js';
import {createDungeon,advanceDungeon,claimDungeon,validateDungeon} from './dungeon.js';
import {ensureHeroGear,validateHeroGear,gearStats,rollGear,awardGear,gearItems} from './hero-gear.js';
import {pace,waitFor} from './realm-pacing.js';
import {gather,validGathering} from './gatherings.js';
import {appearance,districtWardrobes} from './workwear.js';
import {visitors,stepVisitor} from './visitors.js';
import {battleEra,raidStyles,restoreWave,wave,waveName} from './raid-catalog.js';
import {forestProgress,districtEnteredEra,modernDiscoveryProgress,spaceLandmarkProgress} from './progression.js';
import {isHeritage,preserveOrReplace} from './heritage.js';
import {buildingName} from './building-eras.js';
import {sectors, buildingFinishes,goldStore} from './definitions.js';
import {createCitizens} from './citizens.js';
import {recruitSite, recruitSpecs} from './recruits.js';
import {newSettlement, decodeSettlement, stepSettlement, discoverySite, developmentOptions, nextConversion, storageBlockReason} from './simulation.js';
import {restoreResidentChapters} from './resident-chapters.js';
import {restoreLanding} from './resident-landing.js';
import {clearTownTreesAt} from './town-trees.js';
import {placementProblem} from './layout.js';

import {resources,goods,receive,share,fundingMaturity,districtWeight,isResidentTown} from './budget.js';
export {resources,share} from './budget.js';
export const districts = {...sectors, watch:{name:'Westwatch',short:'Soldiers',icon:'shield',badge:[-39,0]}};
const keys = Object.keys(districts);
export const heroes = {
  vale:{name:'Vale',role:'Trail scout',model:'hero',power:4,guard:2,perk:'Brings back 50% more dungeon loot',cost:goods(450,780,265)},
  orla:{name:'Orla',role:'Warden',model:'guardian',power:6,guard:6,perk:'Halves the risk of casualties on patrol',cost:goods(620,1070,380)},
  rune:{name:'Rune',role:'Star mage',model:'keeper',power:8,guard:3,perk:'High base power in dungeon encounters',cost:goods(760,1320,470)},
};
export const studies = {
  forestry:{name:'Woodland lore',perk:'30% more lumber and stone',cost:goods(290,460,195),duration:45},
  joinery:{minLevel:2,name:'Timber framing',perk:'25% shorter construction times',cost:goods(380,590,255),duration:70},
  care:{minLevel:2,name:'Field medicine',perk:'Halves recovery time and risk of death',cost:goods(500,740,335),duration:90},
  markets:{minLevel:3,name:'Caravan routes',perk:'40% more gold from daily work',cost:goods(660,950,425),duration:105},
  cropRotation:{minLevel:3,name:'Crop rotation',perk:'Food supports two more residents',cost:goods(720,1060,510),duration:125},
  toolmaking:{minLevel:4,name:'Precision tools',perk:'12% more lumber and stone',cost:goods(980,1290,670),duration:155},
  townFairs:{minLevel:5,name:'Town fairs',perk:'Adds seven motivation points',cost:goods(1100,1550,760),duration:180},
  guilds:{era:'medieval',name:'Craft guilds',perk:'Residents earn twice the experience on duty',cost:goods(2400,3100,1600),duration:240},
  cranes:{era:'industrial',name:'Steam cranes',perk:'Crews rebuild older sites 25% faster',cost:goods(6400,8500,4200),duration:360},
  rescue:{era:'modern',name:'Rescue teams',perk:'Wounded defenders recover twice as fast',cost:goods(11500,15400,8300),duration:480},
  synthesis:{era:'space',name:'Orbital recycling',perk:'Each district project needs 20% less lumber and stone',cost:goods(21000,28000,15500),duration:600},
};
export const gates = [
  {name:'Moonlit Hollow',theme:'Crystal cave',x:0,z:-51,bonus:'stone',relic:'Sky prism'},
  {name:'Glowcap Grotto',theme:'Deep forest',x:0,z:50,bonus:'lumber',relic:'Glowcap lantern'},
  {name:'Starfall Vault',theme:'Seaside ruins',x:57,z:0,bonus:'gold',relic:'Star vault'},
];
export function showTownJournalEntry(s,event) {
  if(expeditionsEnabled(s))return true;
  return event.title!=='Dungeon discovered'
    && !gates.some(g=>event.title===g.name||event.title==='Back from '+g.name)
    && !(event.title==='Back to town'&&event.text.endsWith('They left the chest unopened.'));
}
const roles = {chop:'Lumberjack',mine:'Miner',farm:'Farmer',home:'Housekeeper',play:'Entertainer',
  study:'Teacher',trade:'Merchant',tend:'Gardener',builder:'Builder',healer:'Healer',story:'Storyteller',joiner:'Carpenter'};
const names = ['Finch','Dell','Brook','Jay','Basil','Ember','Pearl','Oak','Holly','Dawn','Rowan','Sol','Alder','Sky','Aspen','Clay'];
const pick = (list,rng) => list[Math.floor(rng()*list.length)];
function choose(list,weight,rng) {
  let n = list.reduce((sum,id)=>sum+weight(id),0)*rng();
  return list.find(id=>(n-=weight(id))<0);
}
function record(s,title,text,location) {
  s.realm.log.unshift({time:Math.floor(s.time),title,text,location});
  s.realm.log.length=Math.min(s.realm.log.length,60);
}
function resident(name,role,sector) {
  return {name,role,sector,level:1,xp:0,rest:0};
}
function enlist(s) {
  const r=s.realm, i=r.serial++;
  const name=names[i%names.length]+(i>=names.length?' '+(1+Math.floor(i/names.length)):'');
  r.people['watch-'+i]=resident(name,'Soldier','watch');
  return name;
}
export function newRealm(rng=Math.random) {
  const s=newSettlement();
  Object.assign(s,goods(80,100,55));
  s.ownedPlots.push('bridgewood');
  s.realm={version:1,clock:newClock(),serial:0,people:{},log:[],fallen:[],relics:{},known:[],study:null,
    budgets:Object.fromEntries(keys.map(id=>[id,{weight:id==='industry'?30:id==='watch'?20:10,stock:goods(0,0,0)}])),
    watch:1,training:null,gate:null,raid:null,trip:null,pacing:1,buildQuietUntil:0,
    nextGate:waitFor(pace.firstGate,pace.firstGateJitter,rng),nextRaid:waitFor(pace.firstRaid,pace.firstRaidJitter,rng),
    visitor:null,nextVisitor:12+rng()*22,gathering:null,nextGathering:27,nextArrival:pace.firstCareer,nextBuild:pace.firstBuild,nextIncome:pace.workPayout};
  s.realm.castleSeed=Math.round(s.realm.nextVisitor*1000000);
  enlist(s);
  enlist(s);
  record(s,'A new summer','Choose what to help in Districts, or just watch the town grow.',[0,0]);
  return s;
}

const validNumber = x=>Number.isFinite(x) && x>=0;
const validGoods = obj=>resources.every(k=>validNumber(obj?.[k]));
const validReceipt=(receipt,sources)=>!receipt || (sources.includes(receipt.source)
  && [receipt.gross,receipt.spent,receipt.kept].every(validGoods));
const validLevel = x=>Number.isSafeInteger(x)&&x>=1;
const validGate = i=>Number.isInteger(i)&&!!gates[i];
const validLog = event=>event && typeof event.title==='string' && typeof event.text==='string'
  && Array.isArray(event.location) && event.location.length===2 && event.location.every(Number.isFinite);
const validPerson = p=>p && Object.hasOwn(districts,p.sector) && typeof p.name==='string' && typeof p.role==='string'
  && validLevel(p.level) && validNumber(p.rest) && validNumber(p.xp);
// The flag is session policy, not part of a player-controlled save. The
// standalone simulation/expedition tests can still exercise the full engine.
const suspendedCampaigns=new WeakSet();
export const expeditionsEnabled=s=>!suspendedCampaigns.has(s);

export function configureExpeditions(s,enabled) {
  if(enabled){
    suspendedCampaigns.delete(s);
    restoreSuspendedTrip(s);
  }else{
    suspendedCampaigns.add(s);
    const r=s.realm;
    if(r.trip)r.suspendedExpedition={trip:r.trip,pausedAt:s.time};
    r.gate=null;
    r.trip=null;
  }
  return s;
}

function restoreSuspendedTrip(s) {
  const r=s.realm,parked=r.suspendedExpedition;
  if(!parked||r.gate||r.trip||parked.trip.ids.some(id=>!r.people[id]||status(s,id)))return;
  const shift=s.time-parked.pausedAt;
  r.trip={...parked.trip,start:parked.trip.start+shift,end:parked.trip.end+shift};
  delete r.suspendedExpedition;
}

export function decodeRealm(raw) {
  if (raw===null) return newRealm();
  const s=decodeSettlement(raw),r=s.realm;
  const present=id=>typeof id==='string' && Object.hasOwn(r.people,id);
  const validTrip=(trip,requirePresent)=>trip&&validGate(trip.index)&&validNumber(trip.start)&&validNumber(trip.end)
    &&Array.isArray(trip.ids)&&trip.ids.length>0&&trip.ids.length<=3&&new Set(trip.ids).size===trip.ids.length
    &&trip.ids.every(id=>typeof id==='string'&&(!requirePresent||present(id)));
  const validRun=trip=>!trip?.dungeon||(validateDungeon(trip.dungeon)&&trip.dungeon.index===trip.index&&
    trip.dungeon.party.length===trip.ids.length&&
    trip.dungeon.party.every(p=>trip.ids.includes(p.id)&&p.hero===isHero(p.id)));
  const validBudget=b=>validGoods(b?.stock)&&validNumber(b.weight)&&b.weight<=100;
  if (r?.version!==1 || !validGoods(s) || !r.budgets || Object.keys(r.budgets).length!==keys.length || !keys.every(k=>validBudget(r.budgets[k]))
      || !validReceipt(r.payday,['work','idle']) || !validReceipt(r.windfall,['trade','dungeon','idle'])
      || ![r.serial,r.nextArrival,r.nextBuild,r.nextIncome,r.nextGate,r.nextRaid].every(validNumber)
      || !validLevel(r.watch) || !Number.isSafeInteger(r.serial)
      || ![r.log,r.fallen,r.known].every(Array.isArray) || !r.known.every(k=>Object.hasOwn(studies,k))
      || !r.log.length || !r.log.every(validLog) || (r.report && !validLog(r.report))
      || !r.relics || !Object.values(r.relics).every(validLevel)
      || !r.people || Array.isArray(r.people) || !Object.values(r.people).every(validPerson)
      || (r.study && (!Object.hasOwn(studies,r.study.id)||!validNumber(r.study.left)))
      || (r.training && !validNumber(r.training.left)) || (r.gate && (!validGate(r.gate.index)||!validNumber(r.gate.until)))
      || (r.trip && (r.gate||r.suspendedExpedition||!validTrip(r.trip,true)))
      || (r.suspendedExpedition!=null && (!validTrip(r.suspendedExpedition.trip,false)
        || !validNumber(r.suspendedExpedition.pausedAt)||r.suspendedExpedition.pausedAt>s.time))
      || (r.raid && (!validNumber(r.raid.start)||!validLevel(r.raid.count)||r.raid.count>7||!Array.isArray(r.raid.ids)
        || (!r.raid.resolved && !r.raid.ids.every(id=>present(id)&&!r.trip?.ids.includes(id)))))) throw Error('Invalid town save');
  if(!validRun(r.trip)||!validRun(r.suspendedExpedition?.trip))throw Error('Invalid dungeon checkpoint');
  for(const id of Object.keys(heroes)){
    if(!r.people[id])continue;
    if(!validateHeroGear(r.people[id]))throw Error('Invalid hero gear');
    ensureHeroGear(r.people[id]);
  }
  if(!hasRecruitedHero(r)&&r.gate)r.gate=null;
  // Let existing jobs/encounters finish; only retime future triggers once.
  if(r.pacing==null){
    r.pacing=1;
    r.nextBuild=Math.max(r.nextBuild,s.time+45);
    r.nextArrival=Math.max(r.nextArrival,s.time+120);
    r.nextIncome=s.time+pace.workPayout;
    if(!r.gate&&!r.trip)r.nextGate=Math.max(r.nextGate,s.time+pace.gateQuiet);
    if(!r.raid)r.nextRaid=Math.max(r.nextRaid,s.time+pace.raidQuiet);
  }
  // This optional favor must not prevent an older or damaged save from opening.
  if(!isParcelFavor(r.parcelFavor))delete r.parcelFavor;
  if(!validLanternFavor(r.lanternFavor)||r.lanternFavor?.completedDay>lanternDay(s.time))delete r.lanternFavor;
  if(!validLandmarkOrder(s))throw Error('Invalid landmark order');
  restoreClock(s);
  restoreLanding(s);
  restoreResidentChapters(s);
  r.buildQuietUntil??=0;
  if(!validCastle(r.castle)||s.jobs.some(j=>j.castleClearance!==undefined&&
    (!validCastleClearance(j.castleClearance,r.castle)||j.upgrade||!j.castleClearance.every(id=>r.castle?.openings.includes(id)))))
    throw Error('Invalid castle checkpoint');
  if(r.pacing!==1||!validNumber(r.buildQuietUntil))throw Error('Invalid town pacing');
  for(const p of Object.values(r.people)){
    if(p.practice!==undefined&&(!p.practice||typeof p.practice!=='object'||Array.isArray(p.practice)||
        !Object.entries(p.practice).every(([k,n])=>Object.hasOwn(sectors,k)&&Number.isInteger(n)&&n>=0&&n<=practiceLimit)))
      throw Error('Invalid district experience');
    if(p.expeditions!==undefined&&(!Number.isSafeInteger(p.expeditions)||p.expeditions<0))
      throw Error('Invalid expedition history');
    if(p.careerSince!=null&&!validNumber(p.careerSince))throw Error('Invalid career time');
    if(p.careerSite!=null&&(!Object.hasOwn(recruitSpecs,p.sector)||
        !s.buildings.some(b=>b.id===p.careerSite&&b.sector===p.sector&&recruitSpecs[p.sector].kinds.includes(b.kind))))
      throw Error('Invalid civilian career site');
  }
  r.nextGathering??=s.time+27;
  if(!validNumber(r.marketRetry??0)||!validNumber(r.nextGathering)||!validGathering(s))throw Error('Invalid gathering');
  r.nextVisitor??=s.time+20;
  r.visitor??=null;
  const v=r.visitor;
  if(!validNumber(r.nextVisitor)||(v!==null&&(!Object.hasOwn(visitors,v.kind)||!validNumber(v.start)||
      v.start>s.time||(v.host!==null&&!present(v.host)))))throw Error('Invalid visitor');
  if(r.raid)restoreWave(r.raid);
  return s;
}
export function startParcelFavor(s,id){
  const giver=s.realm.people[id]?.name;
  const favor={stage:'carrying',giver};
  if(s.realm.parcelFavor||!isParcelFavor(favor))return false;
  s.realm.parcelFavor=favor;
  return true;
}
export function finishParcelFavor(s,point){
  const favor=s.realm.parcelFavor;
  if(favor?.stage!=='carrying'||!Number.isFinite(point?.x)||!Number.isFinite(point?.z))return false;
  favor.stage='done';
  record(s,'Parcel delivered','You took '+favor.giver+'’s parcel to Coppercross Market. Thanks!',[point.x,point.z]);
  return true;
}
export function finishLanternFavor(s,eye,nav,watch){
  const keeper=deliverLantern(s,eye,nav,watch);
  if(!keeper)return null;
  record(s,'Westwatch lantern lit','You brought a lantern to Westwatch. The keeper lit it for the night.',[lanternPost.x,lanternPost.z]);
  return keeper;
}
export function canPay(stock,cost) {
  return resources.every(k=>stock[k]>=cost[k]);
}
function pay(stock,cost) {
  if (!canPay(stock,cost)) return false;
  for (const k of resources) stock[k]-=cost[k];
  return true;
}
export const isHero=id=>Object.hasOwn(heroes,id);
const hasRecruitedHero=r=>Object.keys(heroes).some(id=>Object.hasOwn(r.people,id));
export function hire(s,id) {
  if (!Object.hasOwn(heroes,id) || s.realm.people[id] || (!isResidentTown(s)&&!pay(s,heroes[id].cost))) return false;
  const h=heroes[id],first=!hasRecruitedHero(s.realm);
  s.realm.people[id]=resident(h.name,h.role,'watch');
  ensureHeroGear(s.realm.people[id]);
  if(first)s.realm.nextGate=Math.max(s.realm.nextGate,s.time+32);
  record(s,'Hero recruited',h.name+' joined Westwatch as a '+h.role.toLowerCase()+'.',districts.watch.badge);
  return true;
}
export const researchLevel=id=>studies[id]?.minLevel??1;
export function researchLock(s,id) {
  const era=studies[id]?.era;
  if(era&&!districtEnteredEra(s,'education',era))return raidStyles[era].title+' Owlcrest';
  return s.districts.education.level<researchLevel(id)?'Owlcrest Lv '+researchLevel(id):'';
}
export function research(s,id) {
  const r=s.realm;
  if (!Object.hasOwn(studies,id)||r.study||r.known.includes(id)||researchLock(s,id)||(!isResidentTown(s)&&!pay(s,studies[id].cost))) return false;
  r.study={id,left:studies[id].duration};
  record(s,'Owlcrest','Owlcrest is learning about '+studies[id].name+'.',sectors.education.badge);
  return true;
}
export function status(s,id) {
  const r=s.realm;
  if (r.trip?.ids.includes(id)) return 'Exploring';
  if (r.people[id].rest>s.time) return 'Recovering';
  if (r.raid?.ids.includes(id)) return r.raid.resolved?'Returning':'Defending';
  return '';
}
export function stats(s,id) {
  const p=s.realm.people[id], h=heroes[id];
  const gear=h&&expeditionsEnabled(s)?gearStats(p):null;
  return {power:(h?.power??(p.sector==='watch'?3:1))+p.level-1+(gear?.power??0),
    guard:(h?.guard??2)+Math.floor((p.level-1)/2)+(gear?.guard??0)};
}
function learn(p,xp) {
  p.xp+=xp;
  while(p.xp>=p.level*60) {
    p.xp-=p.level*60;
    p.level++;
  }
}
export function depart(s,ids,rng=Math.random) {
  const r=s.realm;
  if (!expeditionsEnabled(s) || !r.gate || r.gate.until<=s.time || r.trip || r.suspendedExpedition || !Array.isArray(ids) || !ids.length ||
      ids.length>3 || new Set(ids).size!==ids.length || ids.filter(isHero).length!==1 ||
      ids.some(id=>!Object.hasOwn(r.people,id)||status(s,id))) return false;
  const index=r.gate.index;
  const party=ids.map(id=>{
    const p=r.people[id],hero=isHero(id);
    return {id,name:p.name,hero,level:p.level,...stats(s,id),...(hero?{gear:gearStats(p)}:{})};
  });
  const dungeon=createDungeon({index,party,seed:Math.floor(rng()*2**32),format:2});
  if(!dungeon)return false;
  r.trip={index,ids:[...ids],start:s.time,end:s.time,dungeon};
  const g=gates[index];
  record(s,g.name,ids.map(id=>r.people[id].name).join(', ')+' set out to explore.',[g.x,g.z]);
  r.gate=null;
  return true;
}

export function descend(s) {
  return expeditionsEnabled(s) && !!s.realm.trip?.dungeon && advanceDungeon(s.realm.trip.dungeon);
}

export function collectExpedition(s,rng=Math.random) {
  const run=s.realm.trip?.dungeon;
  if(!expeditionsEnabled(s)||!run)return false;
  const chest=claimDungeon(run);
  if(!chest)return false;
  const leader=run.party[0].id;
  const item=rollGear(chest.seed,chest.theme);
  const hero=s.realm.people[leader];
  const earned=item&&awardGear(hero,item)?item:null;
  hero.expeditions=(hero.expeditions??0)+1;
  // Equip only the first find per slot. Never override a player's choice
  // to keep a different item equipped or return to a starter weapon.
  if(earned){
    const slot=gearItems[earned].slot;
    if(hero.gear.bag.filter(k=>gearItems[k].slot===slot).length===1)hero.gear[slot]=earned;
  }
  returnParty(s,rng,earned,leader);
  return true;
}

export function retireExpedition(s,rng=Math.random) {
  const r=s.realm,run=r.trip?.dungeon;
  if(!expeditionsEnabled(s)||!run)return false;
  r.trip=null;
  r.nextGate=s.time+waitFor(pace.gateQuiet,pace.gateJitter,rng);
  record(s,'Back to town',run.party[0].name+' came home with the team. They left the chest unopened.',districts.watch.badge);
  return true;
}

function returnParty(s,rng,earned=null,leader=null) {
  const r=s.realm,{ids,index}=r.trip, g=gates[index];
  const bonus=ids.reduce((n,id)=>n+r.people[id].level,0);
  const loot=goods();
  const gains=resources.map(k=>{
    const amount=Math.floor((7+3*bonus+rng()*20+(g.bonus===k?30:0))*(ids.includes('vale')?1.5:1));
    loot[k]=amount;
    return amount+' '+k;
  });
  const {spent}=receive(s,'dungeon',loot);
  const costs=resources.filter(k=>spent[k]).map(k=>spent[k]+' '+k);
  if(rng()<.2+ids.length*.12) {
    gains.push(g.relic);
    r.relics[g.relic]=(r.relics[g.relic]??0)+1;
  }
  if(earned){
    const item=gearItems[earned],hero=r.people[leader];
    gains.push(item.name+' for '+hero.name+(hero.gear[item.slot]===earned?' (equipped)':' (in pack)'));
  }
  for (const id of ids) learn(r.people[id],48);
  r.trip=null;
  r.nextGate=s.time+waitFor(pace.gateQuiet,pace.gateJitter,rng);
  record(s,'Back from '+g.name,ids.map(id=>r.people[id].name).join(', ')+' came home with '+gains.join(', ')+'.'+(costs.length?' The districts got '+costs.join(', ')+'.':''),districts.watch.badge);
}

export const clashAt=10, outcomeAt=22, homeAt=32;
function invasion(s,rng) {
  const r=s.realm;
  const ids=Object.keys(r.people).filter(id=>r.people[id].sector==='watch'&&!status(s,id));
  const count=2+Math.floor(rng()*3)+Math.min(3,Math.floor(r.watch/2));
  const era=battleEra(s);
  r.raid={start:s.time,count,ids,resolved:false,era,foes:wave(era,count,rng)};
  record(s,raidStyles[era].title+' raid',waveName(r.raid)+' at the bridge. '+ids.length+' defenders went to help.',[-44,0]);
}
function outcome(s,rng) {
  const r=s.realm, a=r.raid;
  const strength=a.ids.reduce((sum,id)=>sum+stats(s,id).power,0)+r.watch;
  const held=a.ids.length>0 && strength+rng()*4>=a.count*2.6;
  const lost=[],hurt=[];
  for(const id of a.ids) {
    const p=r.people[id];
    const risk=(held ? .26 : .65)*(a.ids.includes('orla') ? .5 : 1)*2/stats(s,id).guard;
    const roll=rng();
    if(!heroes[id] && roll<risk*(r.known.includes('care') ? .14 : .28)) {
      lost.push(p.name);
      r.fallen.push({id,name:p.name,level:p.level,time:s.time});
      delete r.people[id];
    } else {
      learn(p,40);
      if(roll<risk) {
        p.rest=s.time+(r.known.includes('care')?30:60)*(r.known.includes('rescue') ? .5 : 1);
        hurt.push(p.name);
      }
    }
  }
  a.resolved=true;
  const loss=held||isResidentTown(s)?0:Math.min(14,Math.floor(s.gold));
  s.gold-=loss;
  record(s,held?'Westwatch held':'The bridge fell',
    waveName(a)+'. '+(lost.length?'We lost '+lost.join(', ')+'. ':'Everyone made it home. ')+(hurt.length?'Hurt and resting: '+hurt.join(', ')+'.':'No one was hurt.')+(loss?' Lost '+loss+' gold.':''),[-39,0]);
  r.report=r.log[0];
}
function events(s,rng) {
  const r=s.realm;
  if(expeditionsEnabled(s)){
    restoreSuspendedTrip(s);
    if(r.trip && !r.trip.dungeon && s.time>=r.trip.end) returnParty(s,rng);
    if(r.gate&&!hasRecruitedHero(r))r.gate=null;
    if(r.gate && s.time>=r.gate.until) {
      r.gate=null;
      r.nextGate=s.time+waitFor(pace.gateQuiet,pace.gateJitter,rng);
    }
    if(!r.gate&&!r.trip&&!r.suspendedExpedition&&s.time>=r.nextGate&&!r.raid&&hasRecruitedHero(r)) {
      const g=pick(gates,rng);
      r.gate={index:gates.indexOf(g),until:s.time+110};
      record(s,'Dungeon discovered',g.name+' opened at the edge of town.',[g.x,g.z]);
    }
  }
  if(!r.gathering&&(r.visitor||s.time>=r.nextVisitor))stepVisitor(s,battleEra(s),rng,record);
  if(!r.raid&&!r.visitor&&!r.gathering&&!s.incidents?.active&&s.time>=r.nextRaid&&!r.gate) invasion(s,rng);
  if(r.raid) {
    const elapsed=s.time-r.raid.start;
    if(!r.raid.resolved&&elapsed>=outcomeAt) outcome(s,rng);
    if(elapsed>=homeAt) {
      r.raid=null;
      r.nextRaid=s.time+waitFor(pace.raidQuiet,pace.raidJitter,rng);
      // Leave room for the casualty report before an overdue visit can start.
      r.nextGathering=Math.max(r.nextGathering,s.time+20);
      r.nextVisitor=Math.max(r.nextVisitor,s.time+20);
    }
  }
}

export function level(s,id) {
  return id==='watch'?s.realm.watch:s.districts[id].level;
}
export function projectCost(s,id) {
  const n=level(s,id);
  const materials=s.realm.known.includes('synthesis') ? .8 : 1;
  const gold=3+n+Math.round(4*Math.max(0,n-4)*fundingMaturity(s));
  return goods((5+n*2)*materials,gold,(3+n)*materials);
}
export const economy=s=>townNeeds(s,id=>!status(s,id));
function income(s,idleSeconds=0) {
  const {production,present}=townProduction(s,economy(s),id=>!status(s,id));
  const promotions=new Map();
  if(!idleSeconds)for(const id of present){
    const p=s.realm.people[id];
    learn(p,s.realm.known.includes('guilds')?2:1);
    if(p.sector==='watch')continue;
    const previous=specialty(p);
    p.practice??={};
    p.practice[p.sector]=Math.min(practiceLimit,(p.practice[p.sector]??0)+1);
    const rank=specialty(p);
    if(previous!==rank){
      if(!promotions.has(rank))promotions.set(rank,[]);
      promotions.get(rank).push(p);
    }
  }
  for(const [rank,people] of promotions){
    const [first]=people;
    const who=people.length===1?first.name:first.name+' and '+(people.length-1)+' more';
    record(s,'Career milestone',who+' reached '+rank.title+' rank.'+(isResidentTown(s)?'':' Their district makes '+rank.gain*100+'% more.'),districts[first.sector].badge);
  }
  if(!idleSeconds)return receive(s,'work',production);
  const payouts=idleSeconds*idleRate/pace.workPayout;
  for(const k of resources)production[k]*=payouts;
  return receive(s,'idle',production,payouts);
}
export function resumeTown(s,now=Date.now()){
  const seconds=checkpoint(s.realm.clock,now,true);
  if(!seconds||isResidentTown(s))return null;
  const receipt=income(s,seconds);
  if(seconds>=60)record(s,'Welcome back',Math.floor(seconds/60)+' min away. The town kept working at 15%: '+
    resources.map(k=>Math.floor(receipt.gross[k])+' '+k).join(', ')+'. That includes the districts’ share.',[0,0]);
  return {...receipt,seconds};
}

// Only reuse a plot after the normal placement search, including reserves, fails.
// Leave the original in place unless a legal replacement has been found.
export function planSite(s,id,rng=Math.random,people=[]) {
  const conversion=nextConversion(s,id);
  if(conversion&&chapterTimeMet(s,conversion[1])&&personalLotClear(s,conversion[0])) {
    const [p,era]=conversion;
    return {pose:{...p,era,level:p.level+1},upgrade:true};
  }
  const eraNow=battleEra(s), fitting=castlePlacement(s,eraNow),heritageFitting=castlePlacement(s,eraNow,true);
  const allowed=p=>personalLotClear(s,p)&&(fitting?.(p)??true),historic=p=>personalLotClear(s,p)&&(heritageFitting?.(p)??true);
  const canClearWalls=eraNow!=='medieval'&&eraNow!=='forest';
  const allowFallback=allowed&&(!s.realm.castle||canClearWalls);
  const inUse=new Set([...people.map(p=>p.placeId),...Object.values(s.realm.people).map(p=>p.careerSite)]);
  inUse.add(s.realm.gathering?.site);
  // Use the existing district catalogues. These sites are optional and
  // never replace an ordinary plot needed for an era threshold.
  const discovery=modernDiscoveryProgress(s,id);
  const landmarks=spaceLandmarkProgress(s,id);
  for(const reward of [...(discovery?[discovery]:[]),...landmarks]){
    const era=reward===discovery?'modern':'space';
    if(!chapterTimeMet(s,era)||(!reward.guaranteed&&rng()>=.18))continue;
    const item={id:'building-'+s.nextId,kind:reward.kind,sector:id,era};
    const pose=discoverySite(s,item,allowed,eraNow)??(allowFallback?discoverySite(s,item,historic,eraNow):null);
    if(pose)return {pose,upgrade:false};
    // Even a wall-clearing site takes priority over retiring a wonder.
    if(s.realm.castle&&eraNow==='medieval')continue;
    const replacement=preserveOrReplace(s,item,inUse,historic,id=>storageBlockReason(s,id));
    if(replacement)return replacement;
  }
  let options=developmentOptions(s,id,allowed,eraNow);
  if(!options.length&&allowFallback)options=developmentOptions(s,id,historic,eraNow);
  if(options.length) return {pose:pick(options,rng),upgrade:false};
  // A full district can improve its finishes once. Don't demolish the
  // same houses indefinitely while the next chapter is still locked.
  const mature=forestProgress(s).ready && level(s,id)>=6;
  const candidates=s.buildings.filter(p=>p.sector===id&&p.id.startsWith('building-')&&
      !isHeritage(p.kind)&&
      (!mature||p.finish==null)&&!inUse.has(p.id)&&!storageBlockReason(s,p.id))
    .sort((a,b)=>a.level-b.level);
  for (const old of candidates) {
    const others=s.buildings.filter(p=>p!==old).concat(s.jobs.filter(j=>!j.upgrade).map(j=>j.pose));
    // Maintain a converted site in place so its district can't lose an
    // earned era, wardrobe or study while the work is underway.
    if(old.era)return {pose:{...old,level:old.level+1,finish:1},upgrade:true};
    const kinds=sectors[id].developments.filter(k=>!s.buildings.some(p=>p.sector===id&&p.kind===k));
    for(const kind of [...kinds,old.kind]) {
      const pose={...old,kind,id:'building-'+s.nextId,level:old.level+1,finish:((old.finish??0)+1)%buildingFinishes.length};
      if((!historic||historic(pose))&&(!s.realm.castle||!allowed||canClearWalls||allowed(pose))&&!placementProblem(pose,others,s.ownedPlots,s.reserveTiers)) return {pose,upgrade:false,demolish:old};
    }
  }
  return null;
}

export function residentLandmarkCandidate(s){
    const r=s.realm;
    const era=['forest','medieval','industrial','modern','space'].indexOf(battleEra(s));
    if(era<1||r.clock.active<16*3600)return null;
    const total=Object.keys(sectors).reduce((n,k)=>n+level(s,k),0);
    const all=Object.keys(goldStore).sort((a,b)=>goldStore[a].price-goldStore[b].price||a.localeCompare(b));
    const phase=Math.min(Math.floor((r.clock.active-16*3600)/(4*3600)),Math.floor((total-36)/4),(era-1)*4+3);
    if(phase<0)return null;
    return all.slice(0,phase+1).find(kind=>!s.buildings.some(p=>p.kind===kind)&&!s.jobs.some(j=>j.pose.kind===kind)&&
      !s.storedBuildings?.some(p=>p.kind===kind)&&!s.unplacedLandmarks?.includes(kind))??null;
  }

export function townLife(s,rng=Math.random) {
  const village=createCitizens(s,rng),r=s.realm;
  let leadPosts=new Map();
  function register() {
    const eras=districtWardrobes(s);
    const fallen=new Set(r.fallen.map(p=>p.id));
    for(const p of village.people) {
      if(fallen.has(p.id)){p.away=true;continue;}
      const origin=village.originalJob(p);
      const originalRole=origin.recruitSite?recruitSpecs[origin.sector].occupation:roles[origin.role];
      const member=r.people[p.id]??=resident(p.name,originalRole,origin.sector);
      village.setCareer(p,member.careerSite?{sector:member.sector,site:member.careerSite}:null);
      const role=member.sector==='watch'?'Soldier':member.careerSite?recruitSpecs[member.sector].occupation:originalRole;
      if(p.profession!==role) p.attire=appearance(p.id,role);
      p.profession=role;
      p.attire.era=eras[p.sector]??'forest';
      p.mustered=member.sector==='watch';
      p.away=p.mustered||!!status(s,p.id);
    }
    leadPosts=new Map(isResidentTown(s)?Object.keys(sectors).flatMap(district=>{
      const id=residentLead(s,district);
      return id?[[id,district]]:[];
    }):[]);
    village.setLeadPosts(leadPosts);
  }
  register();

  function arrive() {
    const soldiers=Object.values(r.people).filter(p=>p.role==='Soldier').length;
    const watchShare=share(s,'watch');
    const targetSoldiers=Math.min(9,r.watch+2,2+Math.floor(watchShare*7));
    const filled=new Set(Object.values(r.people).map(p=>p.careerSite));
    const sites=Object.fromEntries(keys.filter(k=>k!=='watch').map(k=>[k,recruitSite(s,k)]));
    // A named volunteer can complete their shift before changing jobs. Protect
    // essential posts, active deliveries, patients, gatherings and explorers.
    const suitable=village.people.filter(p=>{
      const m=r.people[p.id], origin=village.originalJob(p);
      if(!m||leadPosts.has(p.id)||(isResidentTown(s)&&p.id===residentLead(s,'watch'))||status(s,p.id)||p.workplace||origin.recruitSite||origin.role==='builder'||
          ['healer','study','trade','chop','mine'].includes(origin.role)||
          s.time-(m.careerSince??0)<pace.careerStay||r.gathering?.ids.includes(p.id)||r.visitor?.host===p.id)return false;
      if(m.sector==='watch')return soldiers>targetSoldiers && !r.raid;
      const staffing=village.people.filter(other=>!other.away&&other.sector===m.sector&&other.role!=='builder').length;
      return staffing>1&& !p.projectId&&p.careSlot==null&&['idle','travel','rest','social'].includes(p.phase);
    });
    const needs=economy(s);
    if(soldiers<2&&!r.raid&&needs.people<needs.capacity){
      const name=enlist(s);
      record(s,'Westwatch volunteer',name+' joined the watch to help guard the bridge.',districts.watch.badge);
      return;
    }
    const choices=[];
    if(!r.raid&&soldiers<Math.max(2,targetSoldiers)){
      for(const p of suitable.filter(p=>r.people[p.id].sector!=='watch'))choices.push({p,target:'watch'});
    }
    for(const p of suitable){
      const m=r.people[p.id], home=village.originalJob(p).sector;
      for(const [target,site] of Object.entries(sites)){
        if(site&&!filled.has(site.id)&&target!==m.sector&&target!==home&&share(s,target)>.14)
          choices.push({p,target,site:site.id});
      }
      if(m.sector!==home && (m.sector==='watch'||share(s,m.sector)<.1))
        choices.push({p,target:home,home:true});
    }
    if(choices.length){
      const offer=choose(choices,c=>c.home ? .20 : share(s,c.target),rng);
      const {p,target}=offer,m=r.people[p.id],origin=village.originalJob(p);
      const old=m.sector;
      m.sector=target;
      m.role=target==='watch'?'Soldier':offer.home?roles[origin.role]:recruitSpecs[target].occupation;
      if(offer.site)m.careerSite=offer.site;else delete m.careerSite;
      m.careerSince=s.time;
      if(old==='watch'&&target!=='watch') village.resumeCareer(p,{x:-35,z:.8});
      register();
      record(s,'A change of work',m.name+' chose to become a '+m.role.toLowerCase()+
        ' in '+districts[target].name+' and kept level '+m.level+'.',districts[target].badge);
      return;
    }
    if(needs.people>=needs.capacity)return;
    const openings=Object.entries(sites).filter(([k,site])=>site&&!filled.has(site.id)&&share(s,k)>=.10).map(([k])=>k);
    const id=choose(openings,k=>districtWeight(s,k),rng);
    if(!id)return;
    s.recruits[id]=sites[id].id;
    village.rebuild();
    register();
    const spec=recruitSpecs[id];
    record(s,'A new face',spec.name+' became a '+spec.occupation.toLowerCase()+' in '+districts[id].name+'.',districts[id].badge);
  }

  function buildingPace(id){
    const fraction=share(s,id);
    if(id==='watch'){
      const onDuty=Object.entries(r.people).filter(([id,p])=>p.role==='Soldier'&&!status(s,id)).length;
      return .78 + Math.min(.37,fraction*.45) + Math.min(.16,Math.max(0,onDuty-2)*.04);
    }
    const hands=village.people.filter(p=>!p.away&&p.sector===id&&p.role!=='builder').length;
    return Math.min(1.22,.72+Math.min(.30,fraction*.6)+Math.min(.20,hands*.10));
  }

  function constructionRate(job){
    return (job.cozyRate?buildingPace(job.pose.sector):1)*(job.upgrade&&r.known.includes('cranes')?1.25:1);
  }

  // Remember failed searches until the layout changes. The HUD must never
  // run the placement search or draw from the simulation's random source.
  const noSite=new Set();
  function crewSlots(){
    return Math.min(2,village.people.filter(p=>p.role==='builder'&&!p.away).length);
  }
  let milestoneCheck=0;
  function commission(autoKind=null){
    if((!r.landmarkOrder&&!autoKind)||s.jobs.length>=crewSlots())return false;
    const kind=autoKind??r.landmarkOrder.kind;
    const site=planLandmark(s,kind,village.people);
    if(!site||!personalLotClear(s,site.pose)){
      if(!s.jobs.length&&!isResidentTown(s)){
        cancelLandmark(s);
        record(s,'Landmark refunded','There’s no safe spot for '+buildingName({kind})+'. Gold returned.',[0,0]);
      }
      return false;
    }
    const {pose,demolish}=site;
    if(demolish)s.buildings.splice(s.buildings.indexOf(demolish),1);
    if(!autoKind)delete r.landmarkOrder;
    clearTownTreesAt(s,pose);
    s.jobs.push({id:'project-'+s.nextId++,pose,commission:true,upgrade:false,elapsed:0,duration:155,
      cozyRate:true,...(demolish?{previous:demolish}:{})});
    noSite.clear();
    r.buildQuietUntil=s.time+pace.buildQuiet;
    record(s,'Landmark works',buildingName(pose)+(demolish?' replaces '+buildingName(demolish)+'.':' is being built.'),[pose.x,pose.z]);
    return true;
  }
  const fundedForBuild=id=>districtWeight(s,id)>0&&(isResidentTown(s)||canPay(r.budgets[id].stock,projectCost(s,id)));
  const districtFree=id=>!s.jobs.some(j=>j.pose.sector===id);
  function firstEraRebuilds(){
    return keys.filter(id=>{
      if(id==='watch'||!fundedForBuild(id)||!districtFree(id))return false;
      const change=nextConversion(s,id);
      return change&&chapterTimeMet(s,change[1])&&!districtEnteredEra(s,id,change[1]);
    });
  }
  function build(civilianRoom,priority=[]) {
    const ready=priority.length?[...priority]:keys.filter(id=>fundedForBuild(id) &&
      (id==='watch'?!r.training:civilianRoom&&districtFree(id)));
    // Keep funded districts in the draw. Give an eligible era rebuild a
    // head start over cosmetic work, especially the first site on each path.
    const weights={};
    for(const k of ready){
      const change=k!=='watch'&&nextConversion(s,k);
      const due=change&&chapterTimeMet(s,change[1]);
      weights[k]=districtWeight(s,k)*(due?(districtEnteredEra(s,k,change[1])?2:5):1);
    }
    let id,site;
    while(ready.length){
      id=choose(ready,k=>weights[k],rng);
      if(id==='watch')break;
      site=planSite(s,id,rng,village.people);
      if(site){noSite.delete(id);break;}
      noSite.add(id);
      ready.splice(ready.indexOf(id),1);
    }
    if(!site&&id!=='watch')return;
    const duration=(pace.constructionBase+Math.min(64,level(s,id)*pace.constructionPerLevel))*(r.known.includes('joinery') ? .75 : 1);
    if(id==='watch') {
      r.buildQuietUntil=s.time+pace.buildQuiet;
      if(!isResidentTown(s))pay(r.budgets[id].stock,projectCost(s,id));
      r.training={left:duration,duration,cozyRate:true};
      record(s,'Westwatch','The crew started building up Westwatch for rank '+(r.watch+1)+'.',districts.watch.badge);
      return;
    }
    const {pose,upgrade,demolish,heritage}=site;
    r.buildQuietUntil=s.time+pace.buildQuiet;
    if(!isResidentTown(s))pay(r.budgets[id].stock,projectCost(s,id));
    if(demolish){
      s.buildings.splice(s.buildings.indexOf(demolish),1);
      if(heritage){
        // Archive the original record: no longer in the town, but still
        // discovered, with its original ID and era.
        s.storedBuildings.push(demolish);
        record(s,'Town heritage',buildingName(demolish)+' is now in storage. There’s room to build '+buildingName(pose)+'.',[pose.x,pose.z]);
      }
    }
    if(pose.reserve>(s.reserveTiers[id]??0)) s.reserveTiers[id]=pose.reserve;
    clearTownTreesAt(s,pose);
    const job={id:'project-'+s.nextId++,pose,upgrade,elapsed:0,duration,cozyRate:true,...(demolish?{previous:demolish}:{})};
    const cleared=clearCastleFor(s,job,battleEra(s));
    if(cleared.length){
      job.castleClearance=cleared;
      record(s,'Old castle walls','The crew is taking down part of the wall for '+buildingName(pose)+'.',[pose.x,pose.z]);
    }
    s.jobs.push(job);
    village.rebuild();
    if(demolish)register();
    let message=(upgrade?'Renovating ':'Building ')+buildingName(pose);
    if(demolish)message=demolish.kind===pose.kind
      ?'Rebuilding '+buildingName(pose)+' at level '+pose.level
      :'Clearing '+buildingName(demolish)+' for '+buildingName(pose);
    record(s,districts[id].name,message+'.',[pose.x,pose.z]);
  }

  let lastMoraleShift=-1,civic,nextCommission=0;
  function step(dt,activeSeconds=dt) {
    const foreground=Math.max(0,Math.min(1,dt,activeSeconds));
    r.clock.active+=foreground;
    for(const d of Object.values(s.districts)) d.activity=100;
    const shift=Math.floor(s.time);
    if(lastMoraleShift!==shift){lastMoraleShift=shift;civic=economy(s);}
    for(const p of village.people) {
      const member=r.people[p.id];
      p.away=!member||member.sector==='watch'||!!status(s,p.id);
      p.discontent=Boolean(!p.away&&onMoraleBreak(p.id,member,civic,s.time));
    }
    const before=s.jobs.length?battleEra(s):null;
    const completed=stepSettlement(s,dt,constructionRate);
    if(completed.length) {
      noSite.clear();
      village.rebuild();
      register();
      for(const {pose} of completed) record(s,'Building complete',buildingName(pose)+' opened in '+districts[pose.sector].name+'.',[pose.x,pose.z]);
      const era=battleEra(s);
      if(before!==era){
        const p=completed.find(j=>j.pose.era===era).pose;
        const study=Object.keys(studies).find(id=>studies[id].era===era);
        const note=study&&!researchLock(s,study)?' Owlcrest can now study '+studies[study].name+'.':'';
        record(s,raidStyles[era].title+' epoch',buildingName(p)+' opened.'+note,[p.x,p.z]);
      }
    }
    if(isResidentTown(s)&&unlockResidentSheep(s))record(s,'Sunmeadow','Sheep arrived! Gather wool to make cloth.',districts.agriculture.badge);
    village.step(dt);
    if(foreground>0&&r.clock.active>=castleMilestone&&(!r.castle||r.castle.cursor<castleLayout(r.castle).length)&&
        stepCastle(s,village,r.castle?null:battleEra(s),foreground,record,village.wallInaccessible()))village.rebuild();
    events(s,rng);
    gather(s,village.people,completed,rng,record);
    if(r.study) {
      const scholar=village.people.some(p=>p.sector==='education'&&!p.away);
      r.study.left-=dt*(scholar?1:.5)*(1+Math.min(.6,(s.districts.education.level-1)*.08));
      if(r.study.left<=0) {
        const {id}=r.study;
        r.known.push(id);
        r.study=null;
        record(s,'Research complete',studies[id].name+' · '+studies[id].perk+'.',sectors.education.badge);
      }
    }
    if(r.training && (r.training.left-=dt*(r.training.cozyRate===true?buildingPace('watch'):1))<=0) {
      r.watch++;
      r.training=null;
      record(s,'Westwatch','The new defenses are ready. Westwatch is now rank '+r.watch+'.',districts.watch.badge);
    }
    if(s.time>=r.nextIncome) {
      r.nextIncome=s.time+pace.workPayout;
      income(s);
    }
    const reviewDue=s.time>=r.nextBuild;
    const resident=isResidentTown(s);
    let milestone=null;
    if(resident&&s.time>=milestoneCheck){
      milestoneCheck=s.time+45;
      if(!r.landmarkOrder)milestone=residentLandmarkCandidate(s);
    }
    const orderDue=(r.landmarkOrder||milestone)&&s.time>=Math.max(nextCommission,r.buildQuietUntil);
    // A paid decoration cannot keep bumping a first era rebuild. Reserve
    // the last crew slot until the ordinary build review; don't take over
    // a job that a builder has already started.
    const lastCrew=r.landmarkOrder&&(reviewDue||orderDue)&&crewSlots()-s.jobs.length===1;
    const priority=lastCrew?firstEraRebuilds():[];
    if(orderDue){
      nextCommission=s.time+2;
      if(!priority.length)commission(milestone);
    }
    if(reviewDue) {
      const review=Math.min(210,Math.max(0,(r.clock.active-900)/20));
      r.nextBuild=s.time+review+waitFor(pace.buildReview,pace.buildJitter,rng);
      if(s.time>=r.buildQuietUntil)build(s.jobs.length<crewSlots(),priority);
    }
    if(s.time>=r.nextArrival) {
      arrive();
      r.nextArrival=s.time+waitFor(pace.careerReview,pace.careerJitter,rng);
    }
    return completed;
  }
  return {village,step,buildingPace,constructionRate,crewSlots,noSite};
}
