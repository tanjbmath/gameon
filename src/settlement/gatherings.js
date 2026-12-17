import {buildingName} from './building-eras.js';
import {entrance} from './layout.js';

const eligiblePhases=new Set(['idle','travel','rest','door']);
const near=(p,point)=>Math.hypot(p.x-point.x,p.z-point.z);
const available=p=>!p.away&&!p.projectId&&!p.workplace&&p.role!=='builder'&&eligiblePhases.has(p.phase);
const duration=18;

export function validGathering(s) {
  const {gathering:a,opening}=s.realm;
  if(opening!=null&&(typeof opening.site!=='string'||!Number.isFinite(opening.until)
    ||opening.until>s.time+duration))return false;
  if(a==null)return true;
  return !s.realm.raid&&!s.realm.visitor&&['market','opening'].includes(a.kind)&&Number.isFinite(a.start)&&a.start>=0&&a.start<=s.time
    &&s.buildings.some(b=>b.id===a.site)&&Array.isArray(a.ids)&&a.ids.length>=2&&a.ids.length<=3
    &&new Set(a.ids).size===a.ids.length&&a.ids.every(id=>typeof id==='string'&&Object.hasOwn(s.realm.people,id)
      &&s.realm.people[id].sector!=='watch');
}

function meetingPoint(site) {
  // Stay on the public side of the doors, clear of people entering the site.
  return entrance(site,1.85);
}
export function gather(s,people,completed,rng,record) {
  const r=s.realm;
  // A neighbour can finish their task and still arrive in time to celebrate.
  if(r.opening&&r.opening.until<=s.time)r.opening=null;
  if(completed.length&&!r.gathering&&!r.raid&&rng()<.65){
    r.opening={site:completed[0].pose.id,until:s.time+duration};
  }
  if(r.visitor||r.raid||r.gathering||s.incidents?.active||s.time<r.nextGathering||
      r.nextRaid-s.time<duration || r.nextVisitor-s.time<duration)return;
  const opening=r.opening&&s.buildings.find(b=>b.id===r.opening.site);
  if(!opening&&s.time<(r.marketRetry??0))return;
  const site=opening??s.buildings.find(b=>b.id==='coppercross-market');
  if(!site)return;
  const point=meetingPoint(site);
  const guests=people.filter(p=>available(p)&&!r.trip?.ids.includes(p.id)&&near(p,point)<15)
    .sort((a,b)=>near(a,point)-near(b,point)).slice(0,3);
  if(guests.length<2) {
    // Keep listening for a completed project without polling a busy market every frame.
    if(!opening)r.marketRetry=s.time+4;
    return;
  }
  r.opening=null;
  for(const p of guests)p.path=null;
  r.gathering={kind:opening?'opening':'market',site:site.id,start:s.time,ids:guests.map(p=>p.id)};
  // Leave the next opening a chance to draw a crowd before the market reopens.
  r.nextGathering=s.time+2*duration;
  r.marketRetry=s.time+55+55*rng();
  const names=guests.map(p=>p.name);
  const company=names.slice(0,-1).join(', ')+' and '+names.at(-1);
  record(s,opening?'Opening day':'Market break',company+(opening?
    ' are celebrating the new '+buildingName(site)+'.':' are meeting for a drink at Coppercross.'),[point.x,point.z]);
}

// A short detour borrows the regular walking routes. It never changes a
// worker's job phase or work timer. Paths are recreated when work resumes.
export function joinGathering(s,people,move,face,dt) {
  const a=s.realm?.gathering;
  if(!a)return;
  const site=s.buildings.find(b=>b.id===a.site),age=s.time-a.start;
  const participants=a.ids.map(id=>people.find(p=>p.id===id)).filter(Boolean);
  const guests=participants.filter(available);
  const done=!site||age>=duration||guests.length<2;
  for(const p of participants)if(done||!guests.includes(p)){
    p.gatheringMotion=null;
    p.path=null;
  }
  if(done){s.realm.gathering=null;return;}
  if(guests.length!==participants.length){
    for(const p of guests)p.path=null;
    a.ids=guests.map(p=>p.id);
  }
  const point=meetingPoint(site);
  for(const p of guests){
    const i=a.ids.indexOf(p.id);
    const target=entrance(site,i===2?3.05:1.85,[1.17,-1.17,0][i]);
    if(!move(p,target,dt)){
      p.gatheringMotion={motion:'walk'};
      continue;
    }
    face(p,a.kind==='market'?point:site);
    const turn=(age+i*1.6)%4.8;
    // A shared cheer reads as a celebration even when viewed from town zoom.
    const cheer=age>=5.5 && (age-5.5)%5.2<2.4;
    const motion=a.kind==='opening'?(cheer?'cheer':'talk'):(turn<2.5?'talk':'idle');
    p.gatheringMotion={motion,tool:a.kind==='market'?'mug':null};
  }
}
