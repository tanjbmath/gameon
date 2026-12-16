import {tuning} from './definitions.js';
import {spaceEra} from './building-eras.js';
import {activeSantaVisit,startSantaVisit} from './santa-visit.js';
import {activeDucklingVisit,startDucklingVisit,ducklingRoute} from './duckling-visit.js';
import {activeTownShow,tryTownShow} from './town-shows.js';
import {activeModernTownEvent,tryModernTownEvent} from './modern-town-events.js';
import {activeTownMoment,inviteTownMoment,startTownMoment,startsTownMoment,fiddlerClearing,crossingKinds as crossingMomentKinds} from './town-moments.js';
import {activeTownVisit,startTownVisit,townVisitKinds} from './town-visits.js';

const baseKinds=Object.freeze(['santa','duckling','fiddler','star']);
// The crossings join the round as the town grows: the carpet in every era, the
// spaceship once a district has reached Space. The round therefore changes
// length when the town reaches Space, which reshuffles future slots. Which
// crossings need Space is the only part written here; every other crossing is
// dealt in every era, derived from the moment specs rather than listed again.
const spaceKinds=Object.freeze(['ship']);
const crossingKinds=Object.freeze(crossingMomentKinds.filter(kind=>!spaceKinds.includes(kind)));
const visitKinds=Object.freeze([...townVisitKinds]);
const kinds=baseKinds;
const first=[75,125],later=[150,255];
const maxSerial=8_000_000;
export const fiddlerLeadIn=4;
export const meteorFlights=Object.freeze([3,13,23]);

function mix(value){
  value=Math.imul(value^(value>>>16),0x45d9f3b);
  value=Math.imul(value^(value>>>16),0x45d9f3b);
  return (value^(value>>>16))>>>0;
}
const salt=(seed,cycle)=> mix((seed^Math.imul(cycle+1,0x9e3779b1))>>>0);
const delay=(seed,serial,[min,max])=>min+salt(seed^0xa98d6,serial+13)%(max-min+1);

// One round deals every kind once. The first kind takes the low bits of the
// round's salt and the rest are shuffled by the high bits, so a round of four
// keeps the exact sequence it had when the shuffle was written for four.
export function townEventKind(seed,serial,list=kinds){
  const count=list.length;
  const round=Math.floor(serial/count), shuffle=salt(seed,round);
  const first=shuffle%count, nextFirst=salt(seed,round+1)%count;
  const rest=list.filter((_,i)=>i!==first);
  let value=shuffle>>>4;
  for(let i=rest.length-1;i>0;i--){
    const j=value%(i+1);
    [rest[i],rest[j]]=[rest[j],rest[i]];
    value=Math.floor(value/(i+1));
  }
  const last=rest.length-1;
  if(rest[last]===list[nextFirst])[rest[last],rest[0]]=[rest[0],rest[last]];
  return [list[first],...rest][serial%count];
}

// The round a town deals right now. A crossing needs no ground of its own, so
// neither kind can be blocked by a crowded layout.
export function roundKinds(state){
  const space=(state.buildings??[]).some(pose=>pose.era===spaceEra);
  const round=[...kinds,...visitKinds,...crossingKinds];
  return space?[...round,...spaceKinds]:round;
}

export function restoreTownEventCycle(raw,time){
  if(!raw||!Number.isInteger(raw.seed)||raw.seed<0||raw.seed>0xffffffff
    ||!Number.isInteger(raw.serial)||raw.serial<0||raw.serial>=maxSerial
    ||!Number.isFinite(raw.nextAt)||raw.nextAt<0||raw.nextAt>time+later[1])return null;
  return {seed:raw.seed,serial:raw.serial,nextAt:raw.nextAt};
}

export function advanceTownEventCycle(state,random=Math.random){
  const moment=activeTownMoment(state);
  if(moment?.kind==='fiddler'&&moment.invitedAt==null&&state.time-moment.startedAt>=fiddlerLeadIn)
    inviteTownMoment(state,'fiddler',moment.startedAt);
  const cycle=state.townEventCycle;
  if(!cycle){
    if((!state.realm&&!state.lessons.length)||!Object.values(state.districts).some(d=>d.level>1))return;
    const seed=Math.floor(random()*2**32)>>>0;
    state.townEventCycle={seed,serial:0,nextAt:state.time+delay(seed,0,first)};
    return;
  }
  // Active legacy encounters finish uninterrupted. No event stacks on them.
  const legacyActive=Boolean(moment||activeSantaVisit(state)||activeDucklingVisit(state)||activeTownVisit(state));
  if(state.time<cycle.nextAt){
    const gap=delay(cycle.seed,cycle.serial,cycle.serial?later:first);
    tryModernTownEvent(state,cycle,gap,legacyActive||Boolean(activeTownShow(state)));
    tryTownShow(state,cycle,gap,legacyActive||Boolean(activeModernTownEvent(state)));
    return;
  }
  if(legacyActive||activeTownShow(state)||activeModernTownEvent(state))return;
  const {seed,serial}=cycle, next=(serial+1)%maxSerial;
  let kind=townEventKind(seed,serial,roundKinds(state));
  // If a heavily edited layout has no walkable route, use a sky encounter.
  if((kind==='duckling'&&!ducklingRoute(state))||(kind==='fiddler'&&!fiddlerClearing(state)))kind='star';
  const phase=(state.time % tuning.dayLength)/tuning.dayLength;
  if(kind==='star'&&(phase<.63-1e-7||phase>.74)){
    // Do not recompute layout paths on each frame while waiting for night.
    const start=state.time-state.time%tuning.dayLength;
    const nextNight=start+(phase>.74?1.63:.63)*tuning.dayLength;
    state.townEventCycle={...cycle,nextAt:nextNight};
    return;
  }
  state.townEventCycle={seed,serial:next,nextAt:state.time+delay(seed,next,later)};
  if(kind==='santa')startSantaVisit(state);
  if(kind==='duckling')startDucklingVisit(state);
  if(startsTownMoment(kind))startTownMoment(state,kind,Math.floor(serial/4));
  if(townVisitKinds.includes(kind))startTownVisit(state,kind);
}
