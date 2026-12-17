import test from 'node:test';
import assert from 'node:assert/strict';
import {goods} from '../src/settlement/budget.js';
import {newRealm,townLife,decodeRealm,hire,depart,status,collectExpedition,retireExpedition,descend} from '../src/settlement/realm.js';
import {stepDungeon,floorCount} from '../src/settlement/dungeon.js';

const rng=()=>.39;
function scene(){
  const s=newRealm(rng),g=townLife(s,rng);
  Object.assign(s,goods(15000,15000,15000));
  for(const key of ['nextBuild','nextArrival','nextGathering','nextRaid','nextVisitor','nextIncome'])s.realm[key]=10000;
  return {s,g,r:s.realm};
}
test('a fresh town is never offered a portal before recruiting a hero',()=>{
  const {s,g,r}=scene();
  r.nextGate=0;
  for(let i=0;i<45;i++)g.step(1);
  assert.equal(r.gate,null);
  assert.ok(hire(s,'vale'));
  for(let i=0;i<45;i++)g.step(1);
  assert.ok(r.gate);
});

test('party requires a single recruited hero and saves a fresh cave, forest or beach checkpoint',()=>{
  for(const [index,theme] of ['cave','forest','beach'].entries()){
    const {s,r}=scene();
    assert.ok(hire(s,'vale'));assert.ok(hire(s,'rune'));
    r.gate={index,until:100};
    assert.equal(depart(s,['moss','fenn'],rng),false);
    assert.equal(depart(s,['vale','rune','moss'],rng),false);
    assert.equal(depart(s,['vale','moss','fenn','poppy'],rng),false);
    assert.ok(depart(s,['moss','vale','fenn'],rng));
    assert.equal(r.trip.dungeon.theme,theme);
    assert.equal(r.trip.dungeon.party[0].id,'vale');
    assert.equal(status(s,'fenn'),'Exploring');
    const snap=decodeRealm(JSON.stringify(s));
    assert.equal(snap.realm.trip.dungeon.theme,theme);
    assert.equal(collectExpedition(s,rng),false);
    assert.ok(retireExpedition(s,rng));
    assert.equal(status(s,'fenn'),'');
    assert.equal(r.trip,null);
  }
});

test('a full interactive expedition survives reload and only credits its last chest once',()=>{
  let {s,g,r}=scene();
  assert.ok(hire(s,'vale'));
  r.people.vale.level=10;
  r.gate={index:0,until:100};
  assert.ok(depart(s,['vale','moss','watch-0'],rng));
  const total=floorCount(s.realm.trip.dungeon);
  assert.ok(total>=4&&total<=7);
  for(let floor=1;floor<=total;floor++){
    let run=s.realm.trip.dungeon;
    const start=run.party[0].z;
    stepDungeon(run,.25,{x:0,z:-1});
    assert.ok(run.party[0].z<start);
    g.village.snapshot();
    s=decodeRealm(JSON.stringify(s));
    g=townLife(s,rng);
    run=s.realm.trip.dungeon;
    for(let i=0;i<1800&&run.phase==='fight';i++){
      const hero=run.party[0];
      const enemy=run.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-hero.x,a.z-hero.z)-Math.hypot(b.x-hero.x,b.z-hero.z))[0];
      if(!enemy){stepDungeon(run,.05);continue;}
      const dx=enemy.x-hero.x,dz=enemy.z-hero.z,dist=Math.hypot(dx,dz);
      stepDungeon(run,.05,{x:dist>3.5?dx/dist:0,z:dist>3.5?dz/dist:0});
    }
    assert.equal(run.phase,floor<total?'exit':'chest');
    if(floor<total){assert.equal(collectExpedition(s,rng),false);assert.ok(descend(s));}
  }
  const before=s.stone;
  assert.ok(collectExpedition(s,rng));
  assert.ok(s.stone>before);
  assert.equal(s.realm.trip,null);
  const after=decodeRealm(JSON.stringify(s));
  assert.equal(collectExpedition(after,rng),false);
  assert.equal(after.stone,s.stone);
  assert.equal(after.realm.log.filter(x=>x.title.startsWith('Back from')).length,1);
});
