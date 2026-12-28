import {validResidentMounts} from './resident-mounts.js';
import {validResidentHouses} from './resident-home.js';
import {validFoodSave} from './resident-restaurant.js';
import {decodeRealm} from './realm.js';
import {residentJobs,residentSkills,residentWork} from './resident-jobs.js';
import {riverSpecies} from './resident-fishing.js';
import {claimVisitWork,visitWorkKey} from './resident-visit-work.js';

export const residentSaveMaxBytes=8*1024*1024;
export const residentSaveBackupKey='gameon:alderbrook:local-transfer-backup:v1';
const format='gameon-alderbrook-local-save';
const version=1;
const forbiddenKeys=new Set(['__proto__','constructor','prototype']);
const counterGroups={districts:Object.keys(residentSkills),fish:Object.keys(riverSpecies),materials:['logs','stone','wool']};
const nonnegative=n=>Number.isSafeInteger(n)&&n>=0;
const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const own=(o,k)=>Object.hasOwn(o,k);

function assertSize(text){
  if(typeof text!=='string'||!text.length||text.length>residentSaveMaxBytes||new TextEncoder().encode(text).byteLength>residentSaveMaxBytes)
    throw Error('Choose a GameOn save file smaller than 8 MB.');
}

// JSON.parse does not mutate a prototype, but a subsequently consumed save may
// pass data to plain-object dictionaries. Reject unsafe keys and pathological
// nesting before running the ordinary, authoritative town decoder.
function checkTree(root){
  const stack=[[root,0]];
  let seen=0;
  while(stack.length){
    const [value,depth]=stack.pop();
    if(++seen>500000||depth>80)throw Error('This save is too complex to open safely.');
    if(typeof value==='number'&&!Number.isFinite(value))throw Error('This save contains an invalid number.');
    if(value&&typeof value==='object'){
      const keys=Array.isArray(value)?null:Object.keys(value);
      if((keys?.length??value.length)+stack.length+seen>500000)
        throw Error('This save is too complex to open safely.');
      for(const [key,child] of Object.entries(value)){
        if(forbiddenKeys.has(key))throw Error('This save contains an unsafe data field.');
        stack.push([child,depth+1]);
      }
    }
  }
}

function counterSnapshot(raw){
  const number=n=>nonnegative(n)?n:0;
  return {gold:number(raw?.gold),...Object.fromEntries(Object.entries(counterGroups).map(([group,keys])=>
    [group,Object.fromEntries(keys.map(k=>[k,number(raw?.[group]?.[k])]))]))};
}
function validTallies(raw,{exact=false}={}){
  if(!record(raw)||!(!exact||Object.keys(raw).length===4)||!(raw.gold===undefined&&!exact||nonnegative(raw.gold)))return false;
  return Object.entries(counterGroups).every(([group,keys])=>{
    const values=raw[group];
    if(values===undefined&&!exact)return true;
    if(!record(values)||exact&&Object.keys(values).length!==keys.length)return false;
    return Object.entries(values).every(([key,n])=>keys.includes(key)&&nonnegative(n));
  });
}
function readLedger(deviceStorage){
  if(!deviceStorage)return counterSnapshot(null);
  try{
    const raw=JSON.parse(deviceStorage.getItem(visitWorkKey));
    if(raw!==null&&!validTallies(raw))throw Error('Invalid local visit ledger');
    return counterSnapshot(raw);
  }catch{
    // Treating an unreadable ledger as zero on import could pay historic
    // guest earnings twice if the device becomes readable again.
    throw Error('Could not read this device’s co-op reward records. Your save is unchanged.');
  }
}

function validateResident(state){
  if(!record(state)||!record(state.realm))throw Error('This is not a GameOn resident town save.');
  checkTree(state);
  // Keep the raw state unchanged, rather than returning defaults/migrations
  // produced by the decoder. The normal game applies those on next load.
  try{decodeRealm(JSON.stringify(state));}
  catch{throw Error('This GameOn town save is damaged or incompatible. Nothing was changed.');}

  // Resident-only progress is lazily restored by several gameplay modules.
  // Reject malformed container/count fields rather than letting them reset.
  const r=state.realm,w=r.residentWork;
  if(r.residentFood!==undefined&&!validFoodSave(r.residentFood))throw Error('Invalid resident food inventory.');
  if(!validResidentMounts(r.residentMounts))throw Error('Invalid resident mount collection.');
  const validCounts=o=>record(o)&&Object.values(o).every(nonnegative);
  if(r.residentCreated!==undefined&&typeof r.residentCreated!=='boolean')throw Error('Invalid resident character data.');
  if(w!==undefined&&(!record(w)||!nonnegative(w.gold)||!validCounts(w.skills)
      || w.job!==null&&(!record(w.job)||!own(residentJobs,w.job.id)||!nonnegative(w.job.index)||w.job.index>=residentJobs[w.job.id].steps.length)
      || w.visitTallied!==undefined&&!validTallies(w.visitTallied)))throw Error('Invalid resident work data.');
  for(const key of ['residentHome','residentChapters','craftMaterials','forage','riverFish']){
    if(r[key]!==undefined&&r[key]!==null&&!record(r[key]))throw Error('Invalid resident progress data.');
  }
  const h=r.residentHome;
  if(h&&(!Number.isFinite(h.x)||!Number.isFinite(h.z)||!Array.isArray(h.owned)||!h.owned.every(k=>typeof k==='string')
      ||!record(h.placed)||h.free!==undefined&&!record(h.free)||!validResidentHouses(h)))throw Error('Invalid resident home data.');
  if(r.craftMaterials!=null&&!validCounts(r.craftMaterials)||r.riverFish!=null&&!validCounts(r.riverFish)
    ||r.forage?.bag!=null&&!validCounts(r.forage.bag)||r.forage?.patches!=null&&!record(r.forage.patches))
    throw Error('Invalid resident collection data.');
  for(const key of ['riverPerch','riverRod']){
    if(r[key]!==undefined&&!nonnegative(r[key]))throw Error('Invalid resident fishing data.');
  }
  return state;
}

function makeEnvelope(state,ledger){
  validateResident(state);
  const text=JSON.stringify({format,version,state,visitLedger:ledger});
  assertSize(text);
  return text;
}

export function encodeResidentSave(state,deviceStorage=globalThis.localStorage){
  // Persisted game objects can contain optional undefined properties. The
  // browser's existing JSON save protocol intentionally omits those fields.
  const snapshot=JSON.parse(JSON.stringify(state));
  return makeEnvelope(snapshot,readLedger(deviceStorage));
}

export function parseResidentSave(text){
  assertSize(text);
  let envelope;
  try{envelope=JSON.parse(text.replace(/^\uFEFF/,''));}
  catch{throw Error('This is not a readable GameOn save file.');}
  checkTree(envelope);
  if(!record(envelope)||envelope.format!==format||envelope.version!==version||Object.keys(envelope).length!==4
    ||!own(envelope,'state')||!own(envelope,'visitLedger'))throw Error('Choose a GameOn resident save exported from this game.');
  if(!validTallies(envelope.visitLedger,{exact:true}))throw Error('This save contains invalid co-op reward data.');
  const state=validateResident(envelope.state);
  // Include rewards earned as a guest after the source town last saved. Use
  // the source counter snapshot, never the receiving device's ledger.
  claimVisitWork(state,{getItem:key=>key===visitWorkKey?JSON.stringify(envelope.visitLedger):null});
  return validateResident(state);
}

export function readResidentSaveBackup(deviceStorage=globalThis.localStorage){
  try{return deviceStorage.getItem(residentSaveBackupKey);}catch{return null;}
}

export function replaceResidentSave(storage,importedState,beforeReplace,deviceStorage=globalThis.localStorage,locks=globalThis.navigator?.locks){
  // Snapshot and check the caller-owned object now; nobody may change this
  // validated state while the save's multi-tab locks are being acquired.
  const state=validateResident(JSON.parse(JSON.stringify(importedState)));
  const replace=()=>storage.replaceEncoded(previous=>{
    const ledger=readLedger(deviceStorage);
    // The source rewards have already been applied by parseResidentSave.
    // Each device keeps its own cumulative visit counter. Rebase the imported
    // tally onto the destination counters (not the personal purse/skills), so
    // neither historic local visits nor future visits are double-paid/lost.
    residentWork(state).visitTallied=ledger;
    validateResident(state);
    const replacement=JSON.stringify(state);
    if(previous!==null){
      const backup=makeEnvelope(JSON.parse(previous),ledger);
      // Do not overwrite the town if we could not first preserve the rollback
      // copy. This also covers browsers that suppress automatic downloads.
      try{deviceStorage.setItem(residentSaveBackupKey,backup);}
      catch{throw Error('Not enough local space to back up your current town. Your save is unchanged.');}
      if(deviceStorage.getItem(residentSaveBackupKey)!==backup)
        throw Error('The recovery backup could not be confirmed. Your save is unchanged.');
      beforeReplace?.(backup);
    }
    return replacement;
  });
  // Guest activity mutates visitWorkKey under its own lock. Hold it while the
  // resident save's lock serializes backup/replacement against auto-saving.
  return locks?.request?locks.request(visitWorkKey,replace):Promise.resolve().then(replace);
}
