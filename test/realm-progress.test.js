import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,decodeRealm,townLife,projectCost,studies,research,researchLock,resumeTown,
  hire,depart,collectExpedition,descend,planSite} from '../src/settlement/realm.js';
import {townGoal,eraHint,projectStatus} from '../src/settlement/realm-progress.js';
import {specialty,townProduction} from '../src/settlement/realm-economy.js';
import {floorCount,stepDungeon} from '../src/settlement/dungeon.js';
import {rollGear,equipGear} from '../src/settlement/hero-gear.js';
import {goods} from '../src/settlement/budget.js';
import {chapters,chapterHint} from '../src/settlement/realm-idle.js';
import {sectors} from '../src/settlement/definitions.js';
import {forestProgress} from '../src/settlement/progression.js';
import {developmentOptions} from '../src/settlement/simulation.js';

const rng=()=>.42;
function guest(){
  const s=newRealm(rng),game=townLife(s,rng),r=s.realm;
  for(const key of ['nextVisitor','nextGathering','nextGate','nextRaid','nextBuild','nextArrival'])r[key]=1e6;
  return {s,r,game};
}
const reload=s=>decodeRealm(JSON.stringify(s));
const school=s=>s.buildings.find(b=>b.kind==='school');

function finishForestGoals(s){
  for(const [id,d] of Object.entries(s.districts)){
    d.level=6;
    s.discoveries.push(...sectors[id].developments,sectors[id].mature);
  }
  assert.ok(forestProgress(s).ready);
}

test('the chapter trail follows finished buildings, time, funding and the actual path through town',()=>{
  const {s,r}=guest();
  assert.match(townGoal(s).hint,/0\/4/);
  finishForestGoals(s);
  assert.equal(chapters.medieval,25920);
  assert.equal(chapters.industrial,51840);
  r.clock.active=chapters.medieval-1;
  assert.match(townGoal(s).hint,/of 7.2h active/);
  assert.match(eraHint(s,'education'),/Medieval from 7.2h/);
  assert.match(chapterHint(s),/Medieval 7.1\/7.2h/);
  assert.notEqual(planSite(s,'education',rng).pose.era,'medieval');
  r.clock.active++;
  r.budgets.education.weight=0;
  assert.match(townGoal(s).hint,/Fund Owlcrest/);
  r.budgets.education.weight=10;
  const site=planSite(s,'education',rng);
  assert.equal(site.pose.id,school(s).id);
  assert.equal(site.pose.era,'medieval');
  s.jobs.push(site);
  assert.equal(townGoal(s).era,'forest');
  assert.match(eraHint(s,'residential'),/after Owlcrest/);
  assert.match(researchLock(s,'guilds'),/Medieval/);
  s.jobs=[];
  Object.assign(school(s),site.pose);
  assert.equal(townGoal(s).era,'medieval');
  assert.equal(researchLock(s,'guilds'),'');
  assert.match(eraHint(s,'residential'),/Medieval rebuild/);
  assert.match(eraHint(s,'healthcare'),/Hearthside \+ Sunmeadow/);
  assert.match(eraHint(s,'entertainment'),/Sunmeadow or Coppercross/);
});

test('old Medieval projects stay eligible after reload without advancing the Industrial clock',()=>{
  const {s,r}=guest();
  finishForestGoals(s);
  r.clock.active=6*3600;
  const oldSchool={...school(s),era:'medieval',level:2};
  s.jobs.push({id:'project-1',pose:oldSchool,upgrade:true,elapsed:89,duration:90});
  const resumed=reload(s);
  assert.equal(resumed.realm.clock.active,6*3600);
  assert.match(townGoal(resumed).hint,/rebuilding/);
  assert.match(eraHint(resumed,'residential'),/after Owlcrest/);
  assert.ok(researchLock(resumed,'guilds'));
  townLife(resumed,rng).step(1);
  const finished=reload(resumed);
  assert.equal(finished.realm.clock.active,6*3600+1);
  assert.equal(townGoal(finished).era,'medieval');
  assert.equal(researchLock(finished,'guilds'),'');
  const legacy=structuredClone(finished);
  delete legacy.realm.clock;
  assert.equal(reload(legacy).realm.clock.active,6*3600);
  assert.match(chapterHint(finished),/Industrial 6\/14.4h/);
  assert.equal(planSite(finished,'residential',rng).pose.era,'medieval');
  finished.realm.clock.active=chapters.industrial-1;
  assert.notEqual(planSite(finished,'education',rng)?.pose.era,'industrial');
  finished.realm.clock.active++;
  assert.equal(planSite(finished,'education',rng).pose.era,'industrial');
});

test('funding, crew limits and paused districts have distinct explanations',()=>{
  const {s,r,game}=guest();
  const b=r.budgets.education;
  b.stock=goods(100,2.1,100);
  assert.equal(projectStatus(s,game,'education'),'Needs 2 gold');
  b.stock.gold=9;
  assert.match(projectStatus(s,game,'education'),/Funded/);
  const builders=game.village.people.filter(p=>p.role==='builder');
  for(const p of builders)p.away=true;
  assert.match(projectStatus(s,game,'education'),/away/);
  assert.match(projectStatus(s,game,'watch'),/Needs/);
  builders[0].away=false;
  s.jobs.push({pose:{sector:'industry'}});
  assert.match(projectStatus(s,game,'education'),/free crew/);
  b.weight=0;
  assert.match(projectStatus(s,game,'education'),/paused/);
});

test('each era study needs a finished Owlcrest site, charges once and survives a reload',()=>{
  for(const [id,study] of Object.entries(studies).filter(([,v])=>v.era)){
    const {s,r}=guest();
    Object.assign(s,goods(50000,50000,50000));
    r.clock.active=chapters.space;
    s.districts.education.level=50;
    assert.equal(research(s,id),false);
    assert.equal(s.gold,50000);
    school(s).era=study.era;
    assert.ok(research(s,id));
    assert.equal(research(s,id),false);
    assert.equal(s.gold,50000-study.cost.gold);
    const resumed=reload(s),game=townLife(resumed,rng);
    assert.equal(resumed.realm.study.left,study.duration);
    resumed.realm.study.left=.01;
    game.step(.1);
    assert.ok(resumed.realm.known.includes(id));
    assert.equal(research(resumed,id),false);
  }
});

test('guild XP, rebuilding speed, material savings and district practice affect only their own work',()=>{
  const {s,r,game}=guest();
  const p=r.people.moss;
  p.practice={[p.sector]:224};
  r.known.push('guilds');
  r.nextIncome=0;
  game.step(1);
  assert.equal(p.xp,2);
  assert.equal(specialty(p).title,'Skilled');
  const q=reload(s).realm.people.moss;
  const home=q.sector;
  q.sector='education';
  assert.equal(specialty(q).gain,0);
  q.sector=home;
  assert.equal(specialty(q).gain,.05);
  const lumber=()=>townProduction(s,{multiplier:1,morale:100},id=>id==='moss').production.lumber;
  const skilled=lumber();
  delete p.practice;
  assert.ok(skilled>lumber());
  p.practice={[home]:1350};
  assert.ok(lumber()>skilled);
  resumeTown(s,1000);
  const before=structuredClone(p);
  resumeTown(s,3601000);
  assert.deepEqual(p,before);
  const job={pose:school(s),cozyRate:true,upgrade:true};
  const rate=game.constructionRate(job),cost=projectCost(s,'education');
  r.known.push('cranes','synthesis');
  assert.equal(game.constructionRate(job),rate*1.25);
  assert.equal(game.constructionRate({...job,upgrade:false}),rate);
  assert.deepEqual(projectCost(s,'education'),goods(cost.lumber*.8,cost.gold,cost.stone*.8));
  p.practice[home]=1351;
  assert.throws(()=>reload(s),/experience/);
});

test('a full district stops repeating cosmetic demolition and yields the opening to another funded district',()=>{
  const {s,r,game}=guest();
  finishForestGoals(s);
  for(let i=0;i<6;i++){
    const pose=developmentOptions(s,'industry')[0];
    if(!pose)break;
    s.buildings.push({...pose,finish:1});
    if(pose.reserve)s.reserveTiers.industry=pose.reserve;
    s.nextId++;
  }
  assert.equal(planSite(s,'industry',rng),null);
  const b=r.budgets.industry;
  b.stock=goods(50,50,50);
  r.budgets.education.stock=goods(50,50,50);
  r.nextBuild=0;
  game.step(.1);
  assert.ok(game.noSite.has('industry'));
  assert.equal(s.jobs[0].pose.sector,'education');
  assert.deepEqual(b.stock,goods(50,50,50));
});

test('first chest gear equips once per slot and respects later player choices',()=>{
  const {s,r}=guest();
  Object.assign(s,goods(5000,5000,5000));
  hire(s,'vale');
  const p=r.people.vale;
  function complete(index,theme,item){
    let seed=0;
    while(rollGear(seed,theme)!==item)seed++;
    r.gate={index,until:100};
    assert.ok(depart(s,['vale'],()=>seed/2**32));
    const run=r.trip.dungeon;
    for(let i=1;i<=floorCount(run);i++){
      for(const foe of run.enemies)foe.hp=0;
      stepDungeon(run,.01);
      if(i<floorCount(run))assert.ok(descend(s));
    }
    assert.ok(collectExpedition(s,rng));
    assert.equal(collectExpedition(s,rng),false);
  }
  complete(0,'cave','ember');
  assert.equal(p.gear.weapon,'ember');
  assert.ok(equipGear(p,'ember'));
  complete(1,'forest','briar');
  assert.equal(p.gear.weapon,null);
  complete(2,'beach','reef');
  assert.equal(p.gear.armor,'reef');
  assert.equal(reload(s).realm.people.vale.expeditions,3);
});

test('rescue teams shorten recovery without changing the raid result',()=>{
  function raid(known){
    const {s,r}=guest();
    r.known=known;
    r.raid={start:0,ids:['watch-0','watch-1'],count:2,era:'forest',foes:['mossback','redcap'],resolved:false};
    s.time=21;
    townLife(s,()=>.2).step(1);
    assert.equal(r.report.title,'Westwatch held');
    assert.equal(r.fallen.length,0);
    return r.people['watch-0'].rest-s.time;
  }
  assert.equal(raid([]),60);
  assert.equal(raid(['rescue']),30);
  assert.equal(raid(['care','rescue']),15);
});

test('a single payout groups simultaneous promotions into one journal entry',()=>{
  const {r,game}=guest();
  for(const p of Object.values(r.people))if(p.sector!=='watch')p.practice={[p.sector]:224};
  r.nextIncome=0;
  game.step(1);
  assert.equal(r.log.filter(e=>e.title==='Career milestone').length,1);
  assert.ok(r.log.some(e=>e.title==='A new summer'));
});
