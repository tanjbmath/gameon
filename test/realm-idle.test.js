import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,townLife,decodeRealm,resumeTown,planSite} from '../src/settlement/realm.js';
import {chapters,newClock,checkpoint} from '../src/settlement/realm-idle.js';
import {snapshot} from '../preview/modern/fixture.js';
import {resources} from '../src/settlement/budget.js';

const start=new Date(2026,0,1,0).getTime(),hour=3600000;
const rng=()=>.41;
const load=s=>decodeRealm(JSON.stringify(s));
test('idle credit is shared across sessions, resets at local midnight and cannot replay',()=>{
  const c=newClock();
  assert.equal(checkpoint(c,start,true),0);
  assert.equal(checkpoint(c,start+5*hour,true),5*3600);
  checkpoint(c,start+10*hour);
  assert.equal(checkpoint(c,start+16*hour,true),3*3600);
  assert.equal(checkpoint(c,start+7*hour,true),0);
  assert.equal(checkpoint(c,start+16*hour,true),0);
  assert.equal(checkpoint(c,start+25*hour,true),3600);
  assert.equal(checkpoint(c,start+48*hour,true),7*3600);
  assert.equal(c.used,0);
  assert.equal(checkpoint(c,start+96*hour,true),16*3600);
});
test('away work is 15% including district allocations without learning, world events or construction',()=>{
  const s=newRealm(rng),game=townLife(s,rng);
  for(let i=0;i<8;i++)game.step(1);
  const r=s.realm,payday=r.payday;
  const before=structuredClone(s),production=resumeTown(s,start);
  assert.equal(production,null);
  const receipt=resumeTown(s,start+80000);
  for(const k of resources){
    for(const part of ['gross','spent','kept'])
      assert.ok(Math.abs(receipt[part][k]-payday[part][k]*1.5)<1e-8);
    const stocks=state=>state[k]+Object.values(state.realm.budgets).reduce((sum,b)=>sum+b.stock[k],0);
    assert.ok(Math.abs(stocks(s)-stocks(before)-receipt.gross[k])<1e-8);
  }
  assert.deepEqual(r.people,before.realm.people);
  assert.deepEqual(s.jobs,before.jobs);
  assert.equal(r.nextRaid,before.realm.nextRaid);
  assert.equal(s.time,before.time);
  assert.equal(r.clock.active,8);
  assert.equal(resumeTown(load(s),start+80000),null);
});
test('legacy towns keep time without retroactive windfall; corrupt clock is rejected',()=>{
  const s=newRealm(rng);
  delete s.realm.clock;
  s.time=655;
  const upgraded=load(s);
  assert.equal(upgraded.realm.clock.active,655);
  assert.equal(resumeTown(upgraded,start),null);
  upgraded.realm.clock.used=-1;
  assert.throws(()=>load(upgraded),/clock/);
});
test('boosted simulation does not multiply chapter time',()=>{
  const s=newRealm(rng),g=townLife(s,rng);
  for(let i=0;i<40;i++)g.step(1,.25);
  assert.equal(s.realm.clock.active,10);
  assert.equal(s.time,40);
});
test('four foreground hours per day plus capped idle: even a fully ready Modern town cannot start Space before 56 hours',()=>{
  const s=snapshot('modern');
  s.realm=newRealm(rng).realm;
  const c=s.realm.clock;
  checkpoint(c,start);
  for(let day=0;day<14;day++){
    c.active+=4*3600-1;
    checkpoint(c,start+(24*day+4)*hour);
    assert.notEqual(planSite(s,'education',rng)?.pose.era,'space');
    c.active++;
    assert.equal(checkpoint(c,start+(24*day+24)*hour,true),8*3600);
  }
  assert.equal(c.active,chapters.space);
  assert.equal(c.active,56*3600);
  assert.equal(planSite(s,'education',rng).pose.era,'space');
});
