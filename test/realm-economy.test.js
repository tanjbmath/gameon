import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,townLife,economy,research,decodeRealm} from '../src/settlement/realm.js';
import {townProduction,onMoraleBreak} from '../src/settlement/realm-economy.js';
import {developmentOptions} from '../src/settlement/simulation.js';

const rng=()=>.41;
const init=()=>{const s=newRealm(rng);const game=townLife(s,rng);return {s,game};};
const produce=s=>townProduction(s,economy(s)).production;
const crowd=(s,n)=>{for(let i=0;i<n;i++)s.realm.people['guest-'+i]={name:'Guest '+i,role:'Gardener',sector:'environment',level:1,xp:0,rest:0};};

test('upgrading industry raises timber and quarry output; upgrading commerce raises gold instead',()=>{
  const {s}=init();
  const base=produce(s);
  s.districts.industry.level=4;
  const industry=produce(s);
  assert.ok(industry.lumber>base.lumber&&industry.stone>base.stone);
  assert.equal(industry.gold,base.gold);
  s.districts.commerce.level=4;
  const commerce=produce(s);
  assert.ok(commerce.gold>industry.gold);
  assert.equal(commerce.lumber,industry.lumber);
  assert.equal(commerce.stone,industry.stone);
});

test('housing, care and food each set a real population limit without ejecting residents',()=>{
  const {s}=init();
  const before=economy(s);assert.equal(before.people,18);assert.equal(before.capacity,19);
  s.districts.residential.level=2;s.districts.agriculture.level=2;
  assert.equal(economy(s).blocked,'Healthcare');
  assert.equal(economy(s).capacity,20);
  s.districts.healthcare.level=2;
  assert.equal(economy(s).capacity,22);
  s.districts.agriculture.level=1;
  assert.equal(economy(s).blocked,'Food');
  crowd(s,5);
  assert.equal(economy(s).people,23);
  assert.equal(Object.keys(decodeRealm(JSON.stringify(s)).realm.people).length,23);
});

test('crowding makes only some workers take breaks; entertainment recovers all three outputs',()=>{
  const {s,game}=init();
  crowd(s,10);
  const low=economy(s),base=produce(s);
  assert.ok(low.morale<68);
  const onBreak=Object.entries(s.realm.people).filter(([id,p])=>onMoraleBreak(id,p,low,s.time));
  assert.ok(onBreak.length>0 && onBreak.length<low.people);
  assert.ok(onBreak.every(([,p])=>!['Builder','Healer','Soldier'].includes(p.role)));
  let visibleBreak=false;
  for(let i=0;i<60&&!visibleBreak;i++){
    game.step(1);
    visibleBreak=game.village.people.some(p=>/break|napping/i.test(game.village.details(p).activity));
  }
  assert.ok(visibleBreak);
  s.districts.entertainment.level=7;
  const improved=economy(s),boosted=produce(s);
  assert.ok(improved.morale>=90);
  for(const k of ['lumber','gold','stone'])assert.ok(boosted[k]>base[k]);
  assert.deepEqual(economy(decodeRealm(JSON.stringify(s))),improved);
});

test('Knowledge gates later studies without payment and preserves earlier studies on reload',()=>{
  const {s,game}=init();
  s.lumber=s.gold=s.stone=10000;
  assert.equal(research(s,'cropRotation'),false);
  assert.equal(s.gold,10000);
  s.districts.education.level=3;
  assert.ok(research(s,'cropRotation'));
  assert.equal(research(s,'toolmaking'),false);
  const checkpoint=decodeRealm(JSON.stringify(s));
  assert.equal(checkpoint.realm.study.id,'cropRotation');
  for(let i=0;i<120;i++)game.step(1);
  assert.ok(s.realm.known.includes('cropRotation'));
  assert.ok(economy(s).food>=21);
});

test('a funded vacancy waits for housing, food and care before adding a villager',()=>{
  const {s,game}=init();
  const r=s.realm;
  crowd(s,1);
  for(const key of ['nextBuild','nextRaid','nextGate','nextVisitor','nextGathering','nextIncome'])r[key]=1000;
  for(const [key,b] of Object.entries(r.budgets))b.weight=key==='education'?100:0;
  const site=developmentOptions(s,'education').find(p=>p.kind==='readingRoom');
  assert.ok(site);
  s.buildings.push(site);s.nextId++;
  r.nextArrival=0;game.step(.2);
  assert.equal(economy(s).people,19);
  assert.equal(s.recruits.education,undefined);
  s.districts.residential.level++;
  r.nextArrival=0;game.step(.2);
  assert.equal(s.recruits.education,undefined);
  s.districts.agriculture.level++;
  s.districts.healthcare.level++;
  r.nextArrival=0;game.step(.2);
  assert.equal(s.recruits.education,site.id);
  assert.equal(economy(s).people,20);
});
