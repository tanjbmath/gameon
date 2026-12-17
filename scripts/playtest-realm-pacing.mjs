import {newRealm,townLife,canPay,heroes,studies} from '../src/settlement/realm.js';

function seeded(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
}
const seconds=Number(process.argv[2]??900);
const presets={balanced:undefined,watchHeavy:{watch:100,other:5},civilian:{watch:0,other:10}};
const realRandom=Math.random;
const rows=[];
try {
  for(const seed of [11,29,73])for(const [preset,weights] of Object.entries(presets)){
    const rng=seeded(seed);
    Math.random=rng; // Shared incident simulation also uses Math.random.
    const s=newRealm(rng),g=townLife(s,rng),r=s.realm;
    if(weights)for(const [id,b] of Object.entries(r.budgets))b.weight=id==='watch'?weights.watch:weights.other;
    const initial=Object.values(r.people).filter(p=>p.sector!=='watch').length;
    let build=null,gate=null,raid=null,fort=null,research=null,hero=null,firstMove=null,completed=0,maxSoldiers=0,firstWatchSpend=null;
    for(let frame=0;frame<seconds;frame++){
      completed+=g.step(1).length;
      if(completed)build??=s.time;
      if(r.watch>1)fort??=s.time;
      if(r.gate)gate??=s.time;
      if(r.raid)raid??=s.time;
      if(r.training)firstWatchSpend??=s.time;
      if(canPay(s,studies.forestry.cost))research??=s.time;
      if(canPay(s,heroes.vale.cost))hero??=s.time;
      const soldiers=Object.values(r.people).filter(p=>p.role==='Soldier');
      maxSoldiers=Math.max(maxSoldiers,soldiers.length);
      if(soldiers.some(p=>p.careerSince))firstMove??=s.time;
    }
    rows.push({seed,preset,build,gate,raid,firstWatchSpend,fort,rank:r.watch,completed,
      soldiers:Object.values(r.people).filter(p=>p.role==='Soldier').length,maxSoldiers,
      switchAt:firstMove,transferred:Object.values(r.people).filter(p=>p.role==='Soldier'&&p.careerSince).length,
      civilianChange:Object.values(r.people).filter(p=>p.sector!=='watch').length-initial,research,hero});
  }
} finally {Math.random=realRandom;}
console.table(rows);
