import {residentJobs,residentSkills,residentWork} from './resident-jobs.js';
export const visitWorkKey='gameon:resident-visit-work:v1';
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
function cleanLedger(raw){
  return {
    gold:count(raw?.gold),
    districts:Object.fromEntries(Object.keys(residentSkills).map(d=>[d,count(raw?.districts?.[d])])),
  };
}
export function recordVisitJob(id,storage=localStorage,locks=globalThis.navigator?.locks){
  if(!Object.hasOwn(residentJobs,id)||residentJobs[id].solo||residentJobs[id].level)return Promise.resolve(null);
  const {district,wage}=residentJobs[id];
  const add=()=>{
    try{
      const out=cleanLedger(JSON.parse(storage.getItem(visitWorkKey)));
      out.gold=Math.min(Number.MAX_SAFE_INTEGER,out.gold+wage);
      out.districts[district]=Math.min(Number.MAX_SAFE_INTEGER,out.districts[district]+1);
      storage.setItem(visitWorkKey,JSON.stringify(out));return {wage};
    }catch{return {error:'Your device couldn’t save the wages.'};}
  };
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
    if(added||Object.keys(residentSkills).some(d=>remote.districts[d]>previous.districts[d])){
      personal.visitTallied={gold:Math.max(remote.gold,previous.gold),
        districts:Object.fromEntries(Object.keys(residentSkills).map(d=>[d,Math.max(previous.districts[d],remote.districts[d])]))};
    }
    return added;
  }catch{return 0;}
}
