import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,decodeRealm,townLife,depart,hire,research,share,planSite,status,heroes,studies} from '../src/settlement/realm.js';
import {developmentOptions,storageBlockReason} from '../src/settlement/simulation.js';

function tick(game,seconds) {
  for(let n=0;n<seconds*5;n++) game.step(.2);
}
function focus(s,id) {
  for(const [key,b] of Object.entries(s.realm.budgets)) b.weight=key===id?100:0;
}
test('a district can receive the whole budget and build with no lesson or manual placement',()=>{
  const s=newRealm(),g=townLife(s,()=>.3);
  focus(s,'industry');
  assert.equal(share(s,'industry'),1);
  const initial=s.buildings.length;
  tick(g,102);
  assert.equal(s.jobs[0].pose.sector,'industry');
  assert.equal(s.realm.budgets.residential.stock.lumber,0);
  focus(s,null);
  const stock=s.realm.budgets.industry.stock.lumber;
  tick(g,160);
  assert.equal(s.realm.budgets.industry.stock.lumber,stock);
  assert.equal(s.buildings.length,initial+1);
  assert.equal(s.lessons.length,0);
  assert.equal(s.jobs.length,0);
  g.village.snapshot();
  assert.equal(decodeRealm(JSON.stringify(s)).buildings.length,initial+1);
});
test('hero contracts and timed studies charge once and persist independently',()=>{
  const s=newRealm();
  for(const key of ['lumber','gold','stone'])
    s[key]=heroes.vale.cost[key]+studies.forestry.cost[key];
  const gold=s.gold;
  assert.ok(hire(s,'vale'));
  assert.ok(!hire(s,'vale'));
  assert.ok(research(s,'forestry'));
  assert.ok(!research(s,'forestry'));
  assert.ok(!research(s,'markets'));
  assert.equal(s.gold,gold-heroes.vale.cost.gold-studies.forestry.cost.gold);
  s.stone=0;
  assert.ok(!hire(s,'orla'));
  const t=decodeRealm(JSON.stringify(s));
  const g=townLife(t,()=>.2);
  tick(g,40);
  assert.deepEqual(t.realm.known,[]);
  tick(g,6);
  assert.deepEqual(t.realm.known,['forestry']);
  assert.ok(!research(t,'forestry'));
  assert.equal(t.realm.people.vale.role,'Trail scout');
});
test('a party stops working, is excluded from defense and returns with loot exactly once across reloads',()=>{
  const s=newRealm(),r=s.realm,g=townLife(s,()=>.1);
  r.nextRaid=3;
  tick(g,1);
  r.gate={index:0,until:80};
  assert.ok(!depart(s,['moss','moss']));
  assert.ok(!depart(s,['unknown']));
  assert.ok(!depart(s,['moss','watch-0']));
  r.gate=null;
  r.trip={index:0,ids:['moss','watch-0'],start:s.time,end:s.time+50};
  const worker=g.village.people.find(p=>p.id==='moss');
  const pos=[worker.x,worker.z];
  tick(g,4);
  assert.deepEqual([worker.x,worker.z],pos);
  assert.equal(worker.away,true);
  assert.deepEqual(r.raid.ids,['watch-1']);
  assert.ok(!r.people.moss.xp || r.people.moss.xp<=1);
  g.village.snapshot();
  const t=decodeRealm(JSON.stringify(s));
  const game=townLife(t,()=>.11);
  tick(game,45);
  const before=t.stone;
  tick(game,2);
  assert.ok(t.stone>=before+30);
  assert.equal(t.realm.trip,null);
  assert.equal(status(t,'moss'),'');
  assert.ok(Object.keys(t.realm.relics).length);
  const u=decodeRealm(JSON.stringify(t));
  tick(townLife(u),3);
  assert.equal(u.realm.log.filter(e=>e.title.startsWith('Back from')).length,1);
});
test('automatic defense reports casualties by name and replaces fallen soldiers with new residents',()=>{
  const s=newRealm(),r=s.realm,g=townLife(s,()=>0);
  r.nextRaid=0;
  r.nextArrival=40;
  tick(g,25);
  assert.match(r.report.text,/Finch, Dell/);
  assert.equal(r.fallen.length,2);
  assert.equal(r.people['watch-0'],undefined);
  const t=decodeRealm(JSON.stringify(s));
  tick(townLife(t,()=>.5),18);
  assert.equal(t.realm.people['watch-2'].role,'Soldier');
  assert.equal(t.realm.fallen.length,2);
});
test('a full district selects a safe replacement and preserves starters and staffed worksites',()=>{
  const s=newRealm();
  for(let i=0;i<5;i++) {
    const p=developmentOptions(s,'industry')[0];
    s.buildings.push(p);
    if(p.reserve)s.reserveTiers.industry=p.reserve;
    s.nextId++;
    if(i===0)s.recruits.industry=p.id;
  }
  const candidate=planSite(s,'industry');
  assert.ok(candidate.demolish);
  assert.equal(storageBlockReason(s,candidate.demolish.id),'');
  assert.notEqual(candidate.pose.id,candidate.demolish.id);
  assert.equal(candidate.pose.level,candidate.demolish.level+1);
  assert.notEqual(candidate.demolish.id,s.recruits.industry);
});
test('unreadable realm data cannot silently replace a town',()=>{
  const s=newRealm();
  s.realm.budgets.watch.stock.gold=-5;
  assert.throws(()=>decodeRealm(JSON.stringify(s)));
});
test('a builder leaving an active site frees that job and returns to a valid work phase',()=>{
  const s=newRealm(),g=townLife(s,()=>.25);
  focus(s,'industry');
  s.realm.nextBuild=0;
  s.realm.budgets.industry.stock={lumber:20,gold:20,stone:20};
  tick(g,1);
  const builder=g.village.people.find(p=>p.id==='ash');
  const job=s.jobs[0];
  assert.ok(job);
  builder.projectId=job.id;
  builder.phase='prepare';
  s.realm.trip={index:0,ids:['ash'],start:s.time,end:s.time+50};
  focus(s,null);
  tick(g,1);
  assert.equal(builder.projectId,null);
  assert.equal(builder.phase,'idle');
  tick(g,2);
  assert.ok(g.village.people.some(p=>p.id!=='ash'&&p.projectId===job.id));
  tick(g,150);
  assert.equal(builder.away,false);
  assert.ok(s.buildings.some(b=>b.id===job.pose.id));
});
test('watch funding trains soldiers, active residents level up, and the injured recover',()=>{
  const s=newRealm(),g=townLife(s,()=>.19);
  focus(s,'watch');
  s.realm.nextRaid=35;
  s.realm.people.moss.xp=59;
  tick(g,62);
  assert.equal(s.realm.watch,1);
  assert.ok(s.realm.people.moss.level>1);
  assert.match(s.realm.report.text,/Hurt and resting/);
  assert.equal(status(s,'watch-0'),'Recovering');
  const t=decodeRealm(JSON.stringify(s));
  tick(townLife(t,()=>.2),180);
  assert.ok(t.realm.watch>1);
  assert.equal(status(t,'watch-0'),'');
  assert.equal(t.realm.fallen.length,0);
});
