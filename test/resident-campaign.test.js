import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,sectors} from '../src/settlement/definitions.js';
import {decodeRealm,hire,newRealm,townLife} from '../src/settlement/realm.js';
import {setupResidentTown} from '../src/settlement/resident-town.js';
import {configureExpeditions} from '../src/settlement/realm.js';
import {createResident,residentLook,residentLookDefaults,residentName} from '../src/settlement/resident-profile.js';
import {residentJobs,residentJobTarget,residentLead,residentWork,residentSkill,residentWage,startResidentJob,finishResidentStep} from '../src/settlement/resident-jobs.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {receive,goods} from '../src/settlement/budget.js';

function handoffAt(state,nav,id){
  const district=residentJobs[id].district,b=sectors[district]?.badge??[-38,0];
  return {id:residentLead(state,district),name:'Lead',...nav.project({x:b[0],z:b[1]})};
}
const seeded=()=>.4;
test('creator saves an individual look and rejects invalid names or out-of-scope perks',()=>{
  const s=newRealm(seeded);
  assert.equal(createResident(s,'<name>',residentLookDefaults),false);
  assert.equal(createResident(s,'Jun',{...residentLookDefaults,handheld:'copper-waylamp'}),false);
  assert.equal(createResident(s,'小星',{...residentLookDefaults,outfit:'twilight'}),true);
  const restored=decodeRealm(JSON.stringify(s));
  assert.equal(residentName(restored),'小星');
  assert.equal(residentLook(restored).outfit,'twilight');
  assert.equal(restored.realm.residentCreated,true);
  assert.equal(restored.gold,s.gold);
});
test('every district has optional work; only the personal purse is paid, once per completed task',()=>{
  assert.deepEqual(new Set(Object.values(residentJobs).map(x=>x.district)),new Set([...Object.keys(sectors),'watch']));
  const s=newRealm(seeded),game=townLife(s,seeded),townBalances=[s.gold,s.lumber,s.stone];
  assert.equal(startResidentJob(s,'mine','mira'),false);
  let total=0;
  for(const [id,job] of Object.entries(residentJobs)){
    if(id==='classwork'||job.level||job.solo)continue;
    const nav=heroGround(s);
    assert.ok(startResidentJob(s,id,residentLead(s,job.district)),id);
    assert.equal(startResidentJob(s,id,residentLead(s,job.district)),false);
    for(const [index] of job.steps.entries()){
      const lead=handoffAt(s,nav,id),target=residentJobTarget(s,nav,lead);
      assert.equal(target.index,index);
      assert.equal(finishResidentStep(s,target,{x:80,z:50},nav,lead),null);
      if(target.handoff)assert.equal(finishResidentStep(s,target,target.stand,nav),null);
      const got=finishResidentStep(s,target,target.stand,nav,lead);assert.ok(got,id);
      assert.equal(finishResidentStep(s,target,target.stand,nav,lead),null);
      if(index===job.steps.length-1)assert.equal(got.wage,job.wage);
      else assert.equal(got.wage,0);
    }
    total+=job.wage;
  }
  assert.equal(residentWork(s).gold,total);
  assert.deepEqual([s.gold,s.lumber,s.stone],townBalances);
  startResidentJob(s,'mine',residentLead(s,'industry'));
  const t=residentJobTarget(s,heroGround(s));
  finishResidentStep(s,t,t.stand,heroGround(s));
  const loaded=decodeRealm(JSON.stringify(s));
  assert.equal(residentWork(loaded).gold,total);
  assert.deepEqual(residentWork(loaded).job,{id:'mine',index:1});
  assert.ok(game.village.people.length);
});
test('resident town builds with no treasury or allocation and heroes arrive without spending',()=>{
  const s=newRealm(seeded);configureExpeditions(s,false);
  s.gold=s.lumber=s.stone=0;
  const auto=setupResidentTown(s),game=townLife(s,seeded);
  for(const b of Object.values(s.realm.budgets))b.weight=0;
  assert.equal(auto(),false);
  assert.equal(hire(newRealm(seeded),'vale'),false,'legacy path still checks funds');
  assert.deepEqual(receive(s,'trade',goods(0,800,0)).gross,goods());
  const oldBudget=JSON.stringify(s.realm.budgets);
  for(let i=0;i<3300;i++){game.step(.2);auto();}
  assert.ok(s.realm.people.vale);
  assert.ok(s.realm.known.length>0);
  assert.ok(s.buildings.some(p=>p.id.startsWith('building-'))||s.jobs.some(j=>buildings[j.pose.kind]));
  assert.deepEqual([s.gold,s.lumber,s.stone],[0,0,0]);
  assert.equal(JSON.stringify(s.realm.budgets),oldBudget);
});

test('a special landmark needs high maturity and can’t be earned twice',async()=>{
  const {readFileSync}=await import('node:fs');
  const {residentLandmarkCandidate}=await import('../src/settlement/realm.js');
  const s=decodeRealm(readFileSync(new URL('./fixtures/castle-medieval-town.json',import.meta.url),'utf8'));
  s.realm.clock.active=16*3600;
  for(const district of Object.values(s.districts))district.level=1;
  assert.equal(residentLandmarkCandidate(s),null,'hours alone are not enough');
  for(const district of Object.values(s.districts))district.level=5;
  s.realm.clock.active=16*3600-1;
  assert.equal(residentLandmarkCandidate(s),null,'town levels alone are not enough');
  s.realm.clock.active++;
  const landmark=residentLandmarkCandidate(s);
  assert.ok(landmark);
  s.jobs.push({pose:{kind:landmark}});
  assert.equal(residentLandmarkCandidate(s),null,'first milestone pays for no duplicates');
});

test('one district skill levels from jobs and raises only its future wages',()=>{
  const s=newRealm(seeded);townLife(s,seeded);
  const nav=heroGround(s),lead=residentLead(s,'education');
  assert.equal(residentSkill(s,'education').name,'Knowledge');
  for(let i=0;i<10;i++){
    assert.equal(residentSkill(s,'education').level,1);
    assert.equal(residentSkill(s,'education').toNext,10-i);
    assert.ok(startResidentJob(s,'books',lead));
    for(let j=0;j<residentJobs.books.steps.length;j++){
      const recipient=handoffAt(s,nav,'books'),target=residentJobTarget(s,nav,recipient);
      const v=finishResidentStep(s,target,target.stand,nav,recipient);
      if(i===9&&target.handoff){assert.equal(v.wage,9);assert.equal(v.levelUp.name,'Knowledge');}
      else assert.ok(!v.levelUp);
    }
  }
  assert.equal(residentSkill(s,'education').level,2);
  assert.ok(residentWage(s,'books')>9);
  assert.equal(residentSkill(s,'industry').level,1);
  assert.equal(residentWage(s,'mine'),10);
});

test('a returning woodcutter still has the raw logs and earns only at the lead, never at the saw',()=>{
  let s=newRealm(seeded);townLife(s,seeded);
  // This format predates processing and must not reset earlier earnings.
  s.realm.residentWork={gold:47,skills:{industry:4},job:{id:'chop',index:2}};
  s=decodeRealm(JSON.stringify(s));
  let nav=heroGround(s);
  let target=residentJobTarget(s,nav);
  assert.equal(target.label,'Chop wood');
  assert.equal(finishResidentStep(s,target,target.stand,nav).wage,0);
  target=residentJobTarget(s,nav);
  assert.equal(target.label,'Saw logs into planks');
  assert.equal(target.carry,'wood');
  assert.equal(finishResidentStep(s,target,target.stand,nav).wage,0);
  s=decodeRealm(JSON.stringify(s));nav=heroGround(s);
  const actor=handoffAt(s,nav,'chop');
  target=residentJobTarget(s,nav,actor);
  assert.ok(target.handoff);
  assert.equal(target.carry,'woodPlankStack');
  assert.equal(residentWork(s).gold,47);
  assert.equal(residentWork(s).skills.industry,4);
  assert.equal(finishResidentStep(s,target,target.stand,nav,{...actor,id:'another-resident'}),null);
  assert.equal(finishResidentStep(s,target,target.stand,nav,actor).wage,8);
  assert.equal(residentWork(s).gold,55);
  assert.equal(residentWork(s).skills.industry,5);
  assert.equal(finishResidentStep(s,target,target.stand,nav,actor),null);
  residentWork(s).job={id:'chop',index:999};
  assert.equal(residentWork(s).gold,55);
  assert.equal(residentWork(s).skills.industry,5);
  assert.equal(residentWork(s).job,null);
});

test('mastery commissions unlock by district and still pay once at hand-in',()=>{
  const s=newRealm(seeded);townLife(s,seeded);
  const id='joineryOrder',lead=residentLead(s,'industry'),nav=heroGround(s);
  assert.equal(startResidentJob(s,id,lead),false);
  residentWork(s).skills.industry=20;
  const wage=residentWage(s,id);
  assert.equal(startResidentJob(s,'porchRepair',residentLead(s,'residential')),false);
  assert.equal(startResidentJob(s,id,lead),true);
  const recipient=handoffAt(s,nav,id);
  for(const [i,step] of residentJobs[id].steps.entries()){
    const t=residentJobTarget(s,nav,recipient);
    assert.equal(t.index,i);
    assert.equal(finishResidentStep(s,t,t.stand,nav,recipient).wage,step.handoff?wage:0);
    assert.equal(finishResidentStep(s,t,t.stand,nav,recipient),null);
  }
  assert.equal(residentWork(s).skills.industry,21);
});

test('every district advances through Lv 5, 7 and 9 commissions with longer workflows',()=>{
 const s=newRealm(seeded);townLife(s,seeded);
 const districts=Object.keys(s.districts).concat('watch');
 for(const district of districts){
  const jobs=Object.entries(residentJobs).filter(([,j])=>j.district===district&&j.level);
  assert.deepEqual(jobs.map(([,j])=>j.level),[3,5,7,9],district);
  assert.deepEqual(jobs.map(([,j])=>j.steps.length),[4,5,6,7],district);
  for(const [id,j] of jobs){
   residentWork(s).skills[district]=(j.level-1)*10-1;
   assert.equal(startResidentJob(s,id,residentLead(s,district)),false);
   residentWork(s).skills[district]++;
   assert.ok(startResidentJob(s,id,residentLead(s,district)));
   const loaded=decodeRealm(JSON.stringify(s));
   assert.equal(residentWork(loaded).job.id,id);
   residentWork(s).job=null;
  }
 }
});
