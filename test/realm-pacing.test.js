import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,townLife,decodeRealm,hire,research,canPay,heroes,studies,projectCost} from '../src/settlement/realm.js';
import {pace} from '../src/settlement/realm-pacing.js';
import {goods} from '../src/settlement/budget.js';
import {developmentOptions} from '../src/settlement/simulation.js';

const rng=()=>.4;
const soldiers=s=>Object.values(s.realm.people).filter(p=>p.role==='Soldier').length;
function weights(s,watch,other) {
  for(const [id,b] of Object.entries(s.realm.budgets))b.weight=id==='watch'?watch:other;
}
function quiet(s){
  for(const key of ['nextVisitor','nextGathering','nextGate','nextRaid','nextBuild','nextArrival','nextIncome'])s.realm[key]=1e6;
  s.incidents={nextAt:1e6,active:null};
}
test('new village has a quiet opening, hefty contracts and no paid speed rules',()=>{
  const s=newRealm(rng),g=townLife(s,rng);
  assert.ok(s.realm.nextGate>=7*60 && s.realm.nextRaid>=11*60);
  assert.ok(s.realm.nextBuild>=100);
  assert.ok(s.realm.nextIncome>=8);
  assert.equal(hire(s,'vale'),false);
  assert.equal(research(s,'forestry'),false);
  assert.ok(Object.values(heroes).every(h=>h.cost.gold>=400));
  assert.ok(Object.values(studies).every(h=>h.cost.gold>=240));
  for(let i=0;i<95;i++)g.step(1);
  assert.equal(s.jobs.length,0);
  assert.equal(s.realm.training,null);
  assert.equal(s.realm.gate,null);
  assert.equal(s.realm.raid,null);
});
test('existing fortification, budgets, levels and encounters survive new pacing',()=>{
  const s=newRealm(rng),r=s.realm;
  delete r.pacing;
  r.nextBuild=r.nextArrival=r.nextGate=r.nextRaid=r.nextIncome=0;
  r.training={duration:23,left:11};
  r.gate={index:0,until:40};
  r.people['watch-0'].level=8;
  r.budgets.watch.stock=goods(9,4,4);
  const a=decodeRealm(JSON.stringify(s));
  assert.equal(a.realm.nextGate,pace.gateQuiet);
  assert.equal(a.realm.gate,null); // An old unstaffed portal does not survive the hero gate.
  assert.equal(a.realm.nextRaid,pace.raidQuiet);
  assert.equal(a.realm.training.left,11);
  assert.equal(a.realm.people['watch-0'].level,8);
  assert.deepEqual(a.realm.budgets.watch.stock,goods(9,4,4));
  a.time=2;
  assert.equal(decodeRealm(JSON.stringify(a)).realm.nextRaid,pace.raidQuiet);
});
test('Westwatch priority draws an existing resident and makes their former district slower',()=>{
  function fixture(watch){
    const s=newRealm(rng);quiet(s);weights(s,watch,watch?5:10);
    const g=townLife(s,()=>.02);
    const worker=g.village.people.find(p=>p.id==='poppy');
    s.time=pace.careerStay;
    Object.assign(worker,{phase:'idle',elapsed:0,duration:500,careSlot:null});
    s.realm.people.poppy.level=7;s.realm.people.poppy.xp=19;
    s.realm.nextArrival=0;
    const pose=developmentOptions(s,'agriculture')[0];
    s.jobs.push({id:'cozy-test-build',pose,cozyRate:true,upgrade:false,elapsed:0,duration:95});
    g.step(.2);
    const start=s.jobs[0].elapsed;g.step(.2);
    return {s,g,worker,rate:(s.jobs[0].elapsed-start)/.2};
  }
  const high=fixture(100),low=fixture(0);
  assert.equal(soldiers(high.s),3);assert.equal(soldiers(low.s),2);
  assert.equal(high.s.realm.people.poppy.sector,'watch');
  assert.equal(high.s.realm.people.poppy.level,7);
  assert.equal(high.s.realm.people.poppy.xp,19);
  assert.equal(high.worker.away,true);
  assert.ok(high.rate<low.rate);
  high.g.village.snapshot();
  const resumed=decodeRealm(JSON.stringify(high.s)),g=townLife(resumed,()=>.01);
  assert.equal(resumed.realm.people.poppy.sector,'watch');
  assert.equal(g.village.people.find(p=>p.id==='poppy').mustered,true);
  weights(resumed,0,10);resumed.time+=pace.careerStay+1;resumed.realm.nextArrival=0;
  g.step(.2);
  assert.equal(resumed.realm.people.poppy.sector,'agriculture');
  assert.equal(resumed.realm.people.poppy.level,7);
  assert.equal(resumed.realm.people.poppy.xp,19);
  assert.equal(soldiers(resumed),2);
});
test('a civilian can choose a funded civilian vacancy, and saves keep the same person',()=>{
  const s=newRealm(rng);quiet(s);weights(s,0,0);
  s.realm.budgets.education.weight=100;
  const options=developmentOptions(s,'education'),pose=options.find(p=>['readingRoom','studyTower','school','owlArchive','mapmakersTower'].includes(p.kind));
  assert.ok(pose);
  s.buildings.push(pose);s.nextId++;
  const g=townLife(s,()=>.01);
  s.time=pace.careerStay;s.realm.nextArrival=0;
  s.realm.people.poppy.level=4;s.realm.people.poppy.xp=7;
  g.step(.2);
  assert.equal(s.realm.people.poppy.sector,'education');
  assert.equal(s.realm.people.poppy.careerSite,pose.id);
  const current=g.village.people.find(p=>p.id==='poppy');
  assert.equal(current.role,'staff');
  assert.equal(current.recruitSite,pose.id);
  g.village.snapshot();
  const resumed=decodeRealm(JSON.stringify(s)),fresh=townLife(resumed,rng);
  assert.equal(resumed.realm.people.poppy.level,4);
  assert.equal(fresh.village.people.find(p=>p.id==='poppy').recruitSite,pose.id);
});
test('an open dungeon keeps a raid from piling onto the same moment',()=>{
  const s=newRealm(rng);quiet(s);
  Object.assign(s,goods(10000,10000,10000));hire(s,'vale');
  s.realm.gate={index:0,until:5};s.realm.nextRaid=0;
  const g=townLife(s,rng);g.step(1);
  assert.equal(s.realm.raid,null);
  for(let i=0;i<6;i++)g.step(1);
  assert.ok(s.realm.raid);
  assert.ok(s.realm.nextGate>=pace.gateQuiet);
});
