import {goods} from './budget.js';

export const districtService={
  industry:'Lumber and stone',
  commerce:'Gold',
  residential:'Housing and resident capacity',
  healthcare:'Care capacity and recovery',
  entertainment:'Motivation',
  education:'Study unlocks and research speed',
  agriculture:'Food to support population',
  environment:'Wood and wellbeing',
  watch:'Town defense',
};

const level=(s,id)=>s.districts[id].level;
const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
export function townNeeds(s,working=()=>true){
  const entries=Object.entries(s.realm.people);
  const people=entries.length;
  const workers=id=>entries.filter(([key,p])=>p.sector===id && p.role!=='Builder' && working(key)).length;
  // A starter town can support itself. Services regulate future arrivals;
  // they never eject or kill existing residents, even if a town is crowded.
  const housing=19+3*(level(s,'residential')-1);
  const healthcare=20+3*(level(s,'healthcare')-1)+(s.realm.known.includes('care')?2:0);
  const food=19+3*(level(s,'agriculture')-1)+Math.min(3,Math.max(-1,workers('agriculture')-2))+
    (s.realm.known.includes('cropRotation')?2:0);
  const capacity=Math.min(housing,healthcare,food);
  const amusement=18+3*(level(s,'entertainment')-1)+workers('entertainment');
  const upkeep=Math.max(0,people-capacity);
  const raw=.83+.037*(amusement-people)+Math.min(.05,.009*(level(s,'environment')-1))-
    Math.min(.19,upkeep*.035)+(s.realm.known.includes('townFairs')?.07:0);
  const morale=Math.round(limit(raw,.36,1)*100);
  const multiplier=1+(morale-90)*.007;
  const blocked=capacity===housing?'Housing':capacity===food?'Food':'Healthcare';
  return {people,housing,healthcare,food,capacity,morale,multiplier,blocked};
}

export function onMoraleBreak(id,p,needs,now){
  if(p.sector==='watch' || ['Builder','Healer'].includes(p.role) || needs.morale>=68)return false;
  let hash=0;
  for(let i=0;i<id.length;i++)hash=(Math.imul(hash,31)+id.charCodeAt(i))>>>0;
  // Rotate short roster breaks, not a town-wide work stoppage.
  return ((hash+Math.floor(now/20)*17)>>>0)%100<Math.min(32,68-needs.morale);
}

// Practice stays with the district when a resident changes jobs. At the
// ordinary payout cadence these are half an hour and three hours on duty.
export const practiceRanks=[
  {at:0,title:'',gain:0},
  {at:225,title:'Skilled',gain:.05},
  {at:1350,title:'Master',gain:.10},
];
export const practiceLimit=practiceRanks.at(-1).at;
export const specialty=p=>practiceRanks.findLast(rank=>rank.at<=(p.practice?.[p.sector]??0));

function output(p) {
  switch(p.sector){
    case 'industry':
      if(p.role==='Lumberjack')return [1.9,0,.20];
      if(p.role==='Miner')return [.20,0,2.1];
      return [.88,0,.78];
    case 'commerce':return [0,2.90,0];
    case 'agriculture':return [.78,0,0]; // Farm supplies; food itself is tracked as capacity.
    case 'environment':return [1.55,0,.28];
    case 'residential':return [p.role==='Builder'?.56:.48,0,.11];
    case 'healthcare':return [.10,0,.28];
    case 'entertainment':return [0,.37,0]; // Stalls and events generate a little trade.
    case 'education':return [0,.24,0];
    default:return [0,0,0];
  }
}

export function townProduction(s,needs,working=()=>true) {
  const production=goods(1,1,1),present=[];
  for(const [id,p] of Object.entries(s.realm.people)){
    if(!working(id) || onMoraleBreak(id,p,needs,s.time))continue;
    present.push(id);
    if(p.sector==='watch')continue;
    const [wood,gold,stone]=output(p);
    const districtGain=({industry:.13,commerce:.20,environment:.08})[p.sector]??.04;
    const boost=(1+specialty(p).gain)*(1+.06*(p.level-1))*(1+districtGain*(level(s,p.sector)-1))*needs.multiplier;
    production.lumber+=wood*boost;
    production.gold+=gold*boost;
    production.stone+=stone*boost;
  }
  const known=s.realm.known;
  if(known.includes('forestry')){production.lumber*=1.3;production.stone*=1.3;}
  if(known.includes('markets'))production.gold*=1.4;
  if(known.includes('toolmaking')){production.lumber*=1.12;production.stone*=1.12;}
  return {production,present};
}
