// The main east-west lane stays open even after all reserves are filled.
export const visitors={
  mossHopper:{name:'Moss Hopper',x:-12.4,z:1.45,sector:'agriculture',item:'berries',size:1.65,
    arrival:'A little hopper has spotted a berry basket by the fields.',farewell:'The hopper took a berry and bounced back to the woods.'},
  scrapGolem:{name:'Scrap Golem',x:-11,z:-1.45,sector:'industry',item:'cog',size:2.22,
    arrival:'A clanking visitor is looking for a missing gear.',farewell:'The golem found its gear and rolled home.'},
  sporeFloater:{name:'Spore Floater',x:35.55,z:.85,sector:'environment',item:'beacon',size:2.1,
    arrival:'A drifting spore has followed the nursery lights.',farewell:'The beacon guided the floater back into the sky.'},
};
export const visitLength=22;
const byEra={forest:'mossHopper',medieval:'mossHopper',industrial:'scrapGolem',modern:'scrapGolem',space:'sporeFloater'};

export function stepVisitor(s,era,rng,record) {
  const r=s.realm,visit=r.visitor;
  if(visit) {
    if(s.time-visit.start<visitLength)return;
    const v=visitors[visit.kind];
    record(s,v.name,v.farewell,[v.x,v.z]);
    r.visitor=null;
    r.nextVisitor=s.time+100+rng()*120;
    return;
  }
  if(s.time<r.nextVisitor||r.raid||s.incidents?.active||r.nextRaid-s.time<visitLength)return;
  const kind=byEra[era],v=visitors[kind];
  r.visitor={kind,start:s.time,host:null};
  record(s,v.name,v.arrival,[v.x,v.z]);
}

// Temporarily divert a local resident between tasks. Leave their original
// task and elapsed time intact so a save or a new expedition can interrupt.
const interruptible=new Set(['idle','travel','rest','door']);
export function greetVisitor(s,people,move,face,dt) {
  const visit=s.realm?.visitor;
  if(!visit)return;
  const v=visitors[visit.kind],age=s.time-visit.start;
  const eligible=p=>!p.away&&!p.projectId&&!p.workplace&&p.role!=='builder'&&interruptible.has(p.phase);
  let host=people.find(p=>p.id===visit.host);
  if(!host && age<9) {
    const distance=p=>Math.hypot(p.x-v.x,p.z-v.z);
    const score=p=>distance(p)+(p.sector===v.sector?0:5);
    host=people.filter(p=>eligible(p)&&distance(p)<13).sort((a,b)=>score(a)-score(b))[0];
    if(!host)return;
    visit.host=host.id;
    host.path=null;
  }
  if(!host)return;
  if(age>=18||!eligible(host)) {
    host.path=null;
    host.greeting=null;
    visit.host=null;
    return;
  }
  if(move(host,{x:v.x+1.53,z:v.z-.5},dt)) {
    face(host,v);
    host.greeting=age<11?'talk':age<14?'cheer':'idle';
  } else host.greeting='walk';
  return host;
}
