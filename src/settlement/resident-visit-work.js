import {riverSpecies} from './resident-fishing.js';
import {residentJobs,residentSkills,residentWork,residentJobUnlocked,residentWage} from './resident-jobs.js';
export const visitWorkKey='gameon:resident-visit-work:v1';
const materialAmounts=Object.freeze({logs:2,stone:1,wool:1});
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
function cleanLedger(raw){
  return {
    gold:count(raw?.gold),
    districts:Object.fromEntries(Object.keys(residentSkills).map(d=>[d,count(raw?.districts?.[d])])),
    fish:Object.fromEntries(Object.keys(riverSpecies).map(id=>[id,count(raw?.fish?.[id])])),
    materials:Object.fromEntries(Object.keys(materialAmounts).map(id=>[id,count(raw?.materials?.[id])])),
    cooldowns:Object.fromEntries(Object.entries(raw?.cooldowns??{}).filter(([k,v])=>typeof k==='string'&&k.length<=100&&Number.isFinite(v)&&v>Date.now()).slice(0,500)),
  };
}
export function readVisitProfile(storage=localStorage){
  try{
    const saved=JSON.parse(storage.getItem('gameon:alderbrook:1'))?.realm??{},work=saved.residentWork??{},current=cleanLedger(JSON.parse(storage.getItem(visitWorkKey))),prev=cleanLedger(work.visitTallied);
    return {work:{gold:Math.min(Number.MAX_SAFE_INTEGER,count(work.gold)+Math.max(0,current.gold-prev.gold)),job:null,skills:Object.fromEntries(Object.keys(residentSkills).map(d=>[d,Math.min(90,count(work.skills?.[d])+Math.max(0,current.districts[d]-prev.districts[d]))]))},rod:Number.isInteger(saved.riverRod)&&saved.riverRod>=0&&saved.riverRod<=2?saved.riverRod:0};
  }catch{return {work:{gold:0,job:null,skills:{}},rod:0};}
}
export function recordVisitJob(id,storage=localStorage,locks=globalThis.navigator?.locks){
  if(!Object.hasOwn(residentJobs,id)||!storage?.getItem||!storage?.setItem)return Promise.resolve(null);
  const {district}=residentJobs[id];
  const add=()=>{
    try{
      const personal={realm:{residentWork:readVisitProfile(storage).work}};
      if(!residentJobUnlocked(personal,id))return null;const wage=residentWage(personal,id);
      const out=cleanLedger(JSON.parse(storage.getItem(visitWorkKey)));
      out.gold=Math.min(Number.MAX_SAFE_INTEGER,out.gold+wage);
      out.districts[district]=Math.min(Number.MAX_SAFE_INTEGER,out.districts[district]+1);
      storage.setItem(visitWorkKey,JSON.stringify(out));return {wage};
    }catch{return {error:'Your device couldn’t save the wages.'};}
  };
  return locks?.request?locks.request(visitWorkKey,add):Promise.resolve(add());
}
// The authoritative host issues a unique receipt only on a completed delivery.
export function recordVisitWaiter(receipt,storage=localStorage,locks=globalThis.navigator?.locks){
  if(typeof receipt!=='string'||!/^[a-f0-9-]{36}:[1-9][0-9]{0,15}$/.test(receipt))return Promise.resolve(null);
  const add=()=>{try{const out=cleanLedger(JSON.parse(storage.getItem(visitWorkKey))),key='waiter:'+receipt;
    if(Object.hasOwn(out.cooldowns,key)||Object.keys(out.cooldowns).length>=500)return null;
    out.cooldowns[key]=Date.now()+86400000;out.gold=Math.min(Number.MAX_SAFE_INTEGER,out.gold+4);
    storage.setItem(visitWorkKey,JSON.stringify(out));return {wage:4};
  }catch{return null;}};
  return locks?.request?locks.request(visitWorkKey,add):Promise.resolve(add());
}
export function recordVisitFish(id,storage=localStorage,locks=globalThis.navigator?.locks){
  if(!Object.hasOwn(riverSpecies,id)||!storage?.getItem||!storage?.setItem)return Promise.resolve(null);
  const add=()=>{try{if(readVisitProfile(storage).rod<riverSpecies[id].rod)return null;const out=cleanLedger(JSON.parse(storage.getItem(visitWorkKey)));out.fish[id]=Math.min(Number.MAX_SAFE_INTEGER,out.fish[id]+1);storage.setItem(visitWorkKey,JSON.stringify(out));return {name:riverSpecies[id].name};}catch{return null;}};
  return locks?.request?locks.request(visitWorkKey,add):Promise.resolve(add());
}
export function recordVisitMaterial(id,storage=localStorage,locks=globalThis.navigator?.locks,source=null){
  if(!Object.hasOwn(materialAmounts,id)||!storage?.getItem||!storage?.setItem)return Promise.resolve(null);
  const amount=materialAmounts[id],add=()=>{try{const out=cleanLedger(JSON.parse(storage.getItem(visitWorkKey)));
      if(source!=null){if(typeof source!=='string'||source.length>100||Object.hasOwn(out.cooldowns,source)||Object.keys(out.cooldowns).length>=500)return null;out.cooldowns[source]=Date.now()+150000;}
      out.materials[id]=Math.min(Number.MAX_SAFE_INTEGER,out.materials[id]+amount);storage.setItem(visitWorkKey,JSON.stringify(out));return {id,amount};}catch{return null;}};
  return locks?.request?locks.request(visitWorkKey,add):Promise.resolve(add());
}
export function claimVisitWork(state,storage=localStorage){
  try{
    const remote=cleanLedger(JSON.parse(storage.getItem(visitWorkKey)));
    const personal=residentWork(state),previous=cleanLedger(personal.visitTallied);
    const added=Math.max(0,remote.gold-previous.gold);
    personal.gold=Math.min(Number.MAX_SAFE_INTEGER,personal.gold+added);
    for(const d of Object.keys(residentSkills)){
      const gain=Math.max(0,remote.districts[d]-previous.districts[d]);
      if(gain)personal.skills[d]=Math.min(90,count(personal.skills[d])+gain);
    }
    let fishChanged=false;
    for(const id of Object.keys(riverSpecies)){
      const gain=Math.max(0,remote.fish[id]-previous.fish[id]);if(!gain)continue;fishChanged=true;
      if(id==='perch')state.realm.riverPerch=Math.min(Number.MAX_SAFE_INTEGER,count(state.realm.riverPerch)+gain);
      else {state.realm.riverFish??={};state.realm.riverFish[id]=Math.min(Number.MAX_SAFE_INTEGER,count(state.realm.riverFish[id])+gain);}
    }
    let materialChanged=false;
    for(const id of Object.keys(materialAmounts)){
      const gain=Math.max(0,remote.materials[id]-previous.materials[id]);if(!gain)continue;materialChanged=true;
      if(id==='wool'){state.realm.craftMaterials??={};state.realm.craftMaterials.wool=Math.min(Number.MAX_SAFE_INTEGER,count(state.realm.craftMaterials.wool)+gain);}
      else {state.realm.forage??={patches:{},bag:{}};state.realm.forage.bag??={};state.realm.forage.bag[id]=Math.min(Number.MAX_SAFE_INTEGER,count(state.realm.forage.bag[id])+gain);}
    }
    if(materialChanged||fishChanged||added||Object.keys(residentSkills).some(d=>remote.districts[d]>previous.districts[d])){
      personal.visitTallied={gold:Math.max(remote.gold,previous.gold),
        districts:Object.fromEntries(Object.keys(residentSkills).map(d=>[d,Math.max(remote.districts[d],previous.districts[d])])),
        fish:Object.fromEntries(Object.keys(riverSpecies).map(id=>[id,Math.max(remote.fish[id],previous.fish[id])])),
        materials:Object.fromEntries(Object.keys(materialAmounts).map(id=>[id,Math.max(remote.materials[id],previous.materials[id])]))};
    }
    return added||(fishChanged||materialChanged?1:0);
  }catch{return 0;}
}
