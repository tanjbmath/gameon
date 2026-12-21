import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignExpeditions} from '../src/settlement/campaign-features.js';
import {newRealm,decodeRealm,townLife,hire,depart,status,stats,configureExpeditions,
  showTownJournalEntry,descend,collectExpedition,retireExpedition} from '../src/settlement/realm.js';
import {awardGear,equipGear} from '../src/settlement/hero-gear.js';
import {handleGearAction} from '../src/settlement/hero-gear-ui.js';

const rng=()=>.5;
function town() {
  const s=newRealm(rng);
  s.gold=s.lumber=s.stone=2000;
  const game=townLife(s,rng);
  assert.ok(hire(s,'vale'));
  return {s,game};
}

test('the default campaign never spawns gates, but town income and Westwatch still run',()=>{
  assert.equal(campaignExpeditions,false);
  const {s,game}=town();
  configureExpeditions(s,campaignExpeditions);
  s.realm.nextGate=0;
  s.realm.nextVisitor=1e5;
  s.realm.nextRaid=0;
  s.realm.gate={index:0,until:110};
  assert.equal(depart(s,['vale'],rng),false);
  configureExpeditions(s,campaignExpeditions);
  for(let i=0;i<10;i++)game.step(.1);
  assert.ok(s.realm.raid.ids.includes('vale'));
  for(let i=0;i<1200;i++)game.step(.1);
  assert.equal(s.realm.gate,null);
  assert.ok(s.realm.payday);
  assert.ok(!s.realm.log.some(x=>x.title==='Dungeon discovered'));
});

test('old runs and gear park losslessly and can be reopened later; no expedition reward or effect while paused',()=>{
  const {s}=town(),hero=s.realm.people.vale,base=stats(s,'vale');
  for(const id of ['ember','dusk'])assert.ok(awardGear(hero,id)&&equipGear(hero,id));
  assert.equal(stats(s,'vale').power,base.power+2);
  s.realm.relics['Sky prism']=1;
  s.realm.gate={index:0,until:110};
  assert.ok(depart(s,['vale'],rng));
  const oldTrip=structuredClone(s.realm.trip);
  const oldGear=structuredClone(hero.gear);
  configureExpeditions(s,campaignExpeditions);
  assert.equal(s.realm.trip,null);
  assert.equal(status(s,'vale'),'');
  assert.deepEqual(stats(s,'vale'),base);
  assert.equal(descend(s),false);
  assert.equal(collectExpedition(s,rng),false);
  assert.equal(retireExpedition(s,rng),false);
  assert.equal(handleGearAction(s,{dataset:{id:'vale',item:'ember'}}),false);
  assert.equal(showTownJournalEntry(s,s.realm.log[0]),false);
  assert.equal(showTownJournalEntry(s,{title:'Westwatch held'}),true);

  const resumed=configureExpeditions(decodeRealm(JSON.stringify(s)),campaignExpeditions);
  assert.deepEqual(resumed.realm.suspendedExpedition.trip,oldTrip);
  assert.deepEqual(resumed.realm.people.vale.gear,oldGear);
  assert.equal(resumed.realm.relics['Sky prism'],1);
  resumed.time+=60;
  resumed.realm.people.vale.rest=resumed.time+2;
  configureExpeditions(resumed,true);
  assert.equal(resumed.realm.trip,null,'do not pull heroes out of a town assignment');
  resumed.time+=5;
  configureExpeditions(resumed,true);
  assert.deepEqual(resumed.realm.trip.dungeon,oldTrip.dungeon);
  assert.equal(resumed.realm.trip.start,oldTrip.start+65);
  assert.equal(status(resumed,'vale'),'Exploring');
});

test('an old timed party does not pay out just by loading with expeditions off',()=>{
  const {s}=town();
  s.time=30;
  s.realm.trip={index:0,ids:['vale'],start:10,end:20};
  const ttl=s.gold;
  const reloaded=configureExpeditions(decodeRealm(JSON.stringify(s)),campaignExpeditions);
  reloaded.realm.nextIncome=1e5;
  const game=townLife(reloaded,rng);
  game.step(.1);
  assert.equal(reloaded.gold,ttl);
  assert.equal(reloaded.realm.windfall,undefined);
  assert.equal(reloaded.realm.suspendedExpedition.trip.end,20);
});
