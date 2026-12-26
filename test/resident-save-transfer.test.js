import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,decodeRealm} from '../src/settlement/realm.js';
import {createResident,residentLookDefaults} from '../src/settlement/resident-profile.js';
import {residentWork} from '../src/settlement/resident-jobs.js';
import {claimVisitWork,visitWorkKey} from '../src/settlement/resident-visit-work.js';
import {settlementStorage} from '../src/settlement/persistence.js';
import {encodeResidentSave,parseResidentSave,replaceResidentSave,readResidentSaveBackup,residentSaveBackupKey,residentSaveMaxBytes} from '../src/settlement/resident-save-transfer.js';

const townKey='gameon:alderbrook:1';
const clean=o=>JSON.parse(JSON.stringify(o));
function town(name,gold=0){
  const s=newRealm(()=>.5);
  assert.equal(createResident(s,name,residentLookDefaults),true);
  residentWork(s).gold=gold;
  return s;
}
function device(entries={}){
  const map=new Map(Object.entries(entries));
  return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,String(value))};
}
function bindGlobals(t,d,locks){
  const storageDescriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const navigatorDescriptor=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:d});
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks}});
  t.after(()=>{
    if(storageDescriptor)Object.defineProperty(globalThis,'localStorage',storageDescriptor);
    else delete globalThis.localStorage;
    if(navigatorDescriptor)Object.defineProperty(globalThis,'navigator',navigatorDescriptor);
    else delete globalThis.navigator;
  });
}
const openStorage=(warn=()=>{})=>settlementStorage(warn,{key:townKey,decode:decodeRealm,create:newRealm});
function ledger(gold=0,industry=0,perch=0,logs=0,wool=0){
  return {gold,districts:{industry},fish:{perch},materials:{logs,wool}};
}

test('versioned file preserves the exact resident town and all ordinary progression',()=>{
  const state=town('Maple',420);
  const work=residentWork(state);
  work.skills.industry=16;
  state.realm.clock={active:4321,stamp:1700000000000,used:1234};
  state.realm.residentHome={x:8.4,z:24.8,owned:['garden-bench'],placed:{seat:'garden-bench'},improvements:{cottage:1,garden:2}};
  state.realm.forage={bag:{logs:10,stone:7},patches:{}};
  state.realm.craftMaterials={planks:2,bricks:3,cloth:4,wool:5};
  state.realm.riverPerch=9;
  const text=encodeResidentSave(state,device());
  const file=JSON.parse(text);
  assert.equal(file.format,'gameon-alderbrook-local-save');
  assert.equal(file.version,1);
  assert.deepEqual(file.state,clean(state));
  assert.deepEqual(parseResidentSave(text),clean(state));
});

test('wrong game, malformed file, unsupported version, unsafe keys, invalid state, invalid resident data and oversized files are rejected',()=>{
  const file=JSON.parse(encodeResidentSave(town('Clover'),device()));
  for(const bad of [
    'not JSON',JSON.stringify(file.state),JSON.stringify({...file,format:'another-game'}),
    JSON.stringify({...file,version:99}),JSON.stringify({...file,state:null}),
    JSON.stringify({...file,state:{...file.state,buildings:[]}}),
    JSON.stringify({...file,state:{...file.state,realm:{...file.state.realm,residentWork:{gold:-9,skills:{},job:null}}}}),
    JSON.stringify({...file,state:{...file.state,realm:{...file.state.realm,residentHome:[]}}}),
    JSON.stringify({...file,state:{...file.state,extension:JSON.parse('{"nested":{"__proto__":{"polluted":true}}}')}}),
    JSON.stringify({...file,visitLedger:{...file.visitLedger,gold:-10}}),
    'x'.repeat(residentSaveMaxBytes+1),
  ])assert.throws(()=>parseResidentSave(bad),Error);
  assert.equal(Object.prototype.polluted,undefined);
  assert.throws(()=>parseResidentSave(JSON.stringify(file).replace('"time":0','"time":1e999')));
});

test('source guest earnings travel once and destination guest ledger is rebased, not merged',async t=>{
  const source=town('Maple',200);
  source.realm.residentWork.skills.industry=10;
  source.realm.residentWork.visitTallied=ledger(100,2,1,3,4);
  source.realm.riverPerch=3;
  source.realm.forage={bag:{logs:5,stone:1},patches:{}};
  source.realm.craftMaterials={wool:8};
  const sourceDevice=device({[visitWorkKey]:JSON.stringify(ledger(130,5,4,7,6))});
  const file=encodeResidentSave(source,sourceDevice);
  const imported=parseResidentSave(file);
  assert.equal(source.realm.residentWork.gold,200,'export should not mutate source');
  assert.equal(imported.realm.residentWork.gold,230);
  assert.equal(imported.realm.residentWork.skills.industry,13);
  assert.equal(imported.realm.riverPerch,6);
  assert.equal(imported.realm.forage.bag.logs,9);
  assert.equal(imported.realm.craftMaterials.wool,10);

  const destination=town('Birch',777);
  destination.realm.residentWork.visitTallied=ledger(800,5,1,7,3);
  const prior=JSON.stringify(destination);
  const destinationLedger=JSON.stringify(ledger(900,6,3,8,5));
  const d=device({[townKey]:prior,[visitWorkKey]:destinationLedger});
  const order=[],locks={request:(key,action)=>{order.push(key);return Promise.resolve().then(action);}};
  bindGlobals(t,d,locks);
  const storage=openStorage();
  let downloaded;
  await replaceResidentSave(storage,imported,text=>{downloaded=text;});
  assert.deepEqual(order,[visitWorkKey,townKey]);
  assert.equal(d.getItem(visitWorkKey),destinationLedger,'the destination ledger is untouched');
  assert.equal(readResidentSaveBackup(d),downloaded);
  assert.deepEqual(JSON.parse(downloaded).state,JSON.parse(prior),'backup preserves original saved data');
  assert.equal(parseResidentSave(downloaded).realm.residentWork.gold,877,'backup also preserves unclaimed destination guest rewards');

  const restored=decodeRealm(d.getItem(townKey));
  assert.equal(restored.avatar.name,'Maple');
  assert.equal(restored.realm.residentWork.gold,230);
  assert.equal(restored.realm.residentWork.visitTallied.gold,900);
  assert.equal(claimVisitWork(restored,d),0,'existing destination rewards are not added to imported town');
  d.setItem(visitWorkKey,JSON.stringify(ledger(912,7,3,8,5)));
  assert.equal(claimVisitWork(restored,d),12);
  assert.equal(restored.realm.residentWork.gold,242);
  assert.equal(restored.realm.residentWork.skills.industry,14);
  assert.equal(claimVisitWork(restored,d),0,'new guest earnings pay only once');
});

test('replacement prevents queued and competing autosaves from overwriting imported bytes',async t=>{
  const d=device({[townKey]:JSON.stringify(town('Old town',10))});
  bindGlobals(t,d);
  const warnings=[];
  const current=openStorage(),other=openStorage(message=>warnings.push(message));
  const incoming=parseResidentSave(encodeResidentSave(town('New town',99),d));
  await replaceResidentSave(current,incoming);
  const imported=d.getItem(townKey);
  await current.transact(()=>assert.fail('old same-tab save must stop after replacement'));
  await other.transact(()=>{other.state.gold=999;});
  assert.equal(d.getItem(townKey),imported);
  assert.match(warnings[0],/Another tab/);
});

test('a different tab change aborts before writing a replacement or backup',async t=>{
  const d=device({[townKey]:JSON.stringify(town('Original',15))});
  bindGlobals(t,d);
  const storage=openStorage();
  const competing=JSON.stringify(town('Other tab',23));
  d.setItem(townKey,competing);
  await assert.rejects(replaceResidentSave(storage,parseResidentSave(encodeResidentSave(town('Incoming'),d))),/Another tab/);
  assert.equal(d.getItem(townKey),competing);
  assert.equal(readResidentSaveBackup(d),null);
});

test('failed backup blocks replacement, failed download keeps original and recovery, new device has no previous save to replace',async t=>{
  const original=JSON.stringify(town('Original'));
  const d=device({[townKey]:original});
  bindGlobals(t,d);
  const storage=openStorage();
  const incoming=parseResidentSave(encodeResidentSave(town('Incoming'),d));
  const setItem=d.setItem;
  d.setItem=(k,value)=>{if(k===residentSaveBackupKey)throw Error('quota');setItem(k,value);};
  await assert.rejects(replaceResidentSave(storage,incoming,()=>assert.fail('backup failed')),/back up/);
  assert.equal(d.getItem(townKey),original);
  d.setItem=setItem;
  await assert.rejects(replaceResidentSave(storage,incoming,()=>{throw Error('download blocked');}),/download blocked/);
  assert.equal(d.getItem(townKey),original);
  assert.deepEqual(JSON.parse(readResidentSaveBackup(d)).state,JSON.parse(original));
  const fresh=device();
  // Simulate a first-ever browser visit before the first autosave.
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:fresh});
  const freshStorage=openStorage();
  await replaceResidentSave(freshStorage,incoming,()=>assert.fail('no old save to back up'));
  assert.equal(decodeRealm(fresh.getItem(townKey)).avatar.name,'Incoming');
});

test('an unreadable co-op ledger aborts transfer rather than risking double payout',async t=>{
  const original=JSON.stringify(town('Original',20));
  const d=device({[townKey]:original,[visitWorkKey]:'not-json'});
  bindGlobals(t,d);
  const storage=openStorage();
  assert.throws(()=>encodeResidentSave(storage.state,d),/reward records/);
  const incoming=parseResidentSave(encodeResidentSave(town('Incoming'),device()));
  await assert.rejects(replaceResidentSave(storage,incoming),/reward records/);
  assert.equal(d.getItem(townKey),original);
  assert.equal(readResidentSaveBackup(d),null);
});

test('an inter-tab write during backup preparation is caught before the replacement',async t=>{
  const original=JSON.stringify(town('Original'));
  const d=device({[townKey]:original});
  bindGlobals(t,d);
  const storage=openStorage(),competing=JSON.stringify(town('Other tab'));
  const incoming=parseResidentSave(encodeResidentSave(town('Incoming'),device()));
  await assert.rejects(replaceResidentSave(storage,incoming,()=>d.setItem(townKey,competing)),/Another tab/);
  assert.equal(d.getItem(townKey),competing);
  assert.deepEqual(JSON.parse(readResidentSaveBackup()).state,JSON.parse(original));
});
