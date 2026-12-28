import {battleEra} from './raid-catalog.js';
import {residentWork} from './resident-jobs.js';

const eras=['forest','medieval','industrial','modern','space'];
// Luxury long-term rewards, funded only with earned personal gold. The
// vehicles use the same walkable world; no new town economy or paid currency.
export const mountCatalog=Object.freeze({
  trailPony:Object.freeze({name:'Chestnut trail pony',era:'forest',price:1800,speed:1.35,icon:'🐴',description:'A gentle pony for wandering the woodland.'}),
  medievalHorse:Object.freeze({name:'Royal riding horse',era:'medieval',price:5000,speed:1.55,icon:'🐎',description:'A handsome saddled horse for longer journeys.'}),
  bicycle:Object.freeze({name:'Copper touring bicycle',era:'industrial',price:12000,speed:1.75,icon:'🚲',description:'A hand-built bicycle with a leather saddle.'}),
  scooter:Object.freeze({name:'Mint motor scooter',era:'modern',price:25000,speed:1.95,icon:'🛵',description:'A cheerful motor scooter for city streets.'}),
  hoverboard:Object.freeze({name:'Starlight hoverboard',era:'space',price:50000,speed:2.15,icon:'✨',description:'A glowing personal hoverboard for the future.'}),
});
export const isResidentMount=id=>typeof id==='string'&&Object.hasOwn(mountCatalog,id);
export function validResidentMounts(raw){
  return raw===undefined||!!raw&&typeof raw==='object'&&!Array.isArray(raw)&&Array.isArray(raw.owned)&&raw.owned.length<=Object.keys(mountCatalog).length&&new Set(raw.owned).size===raw.owned.length&&raw.owned.every(isResidentMount)&&(raw.selected===null||raw.owned.includes(raw.selected));
}
export function ownedResidentMounts(state){const m=state?.realm?.residentMounts;return validResidentMounts(m)&&m?[...m.owned]:[];}
export function selectedResidentMount(state){const m=state?.realm?.residentMounts;return validResidentMounts(m)&&m?m.selected:null;}
export function residentMountUnlocked(state,id){
  return isResidentMount(id)&&(ownedResidentMounts(state).includes(id)||eras.indexOf(battleEra(state))>=eras.indexOf(mountCatalog[id].era));
}
export function buyResidentMount(state,id){
  if(!state?.realm?.residentCreated||!residentMountUnlocked(state,id))return null;
  const raw=state.realm.residentMounts;if(!validResidentMounts(raw))return null;
  const owned=ownedResidentMounts(state),offer=mountCatalog[id],wallet=residentWork(state);
  if(owned.includes(id)){state.realm.residentMounts={owned,selected:id};return {paid:0,name:offer.name};}
  if(wallet.gold<offer.price)return null;
  wallet.gold-=offer.price;owned.push(id);state.realm.residentMounts={owned,selected:id};
  return {paid:offer.price,name:offer.name};
}
export function equipResidentMount(state,id){
  if(!state?.realm?.residentCreated||!ownedResidentMounts(state).includes(id))return false;
  state.realm.residentMounts={owned:ownedResidentMounts(state),selected:id};return true;
}
export function mountSpeed(id){return isResidentMount(id)?mountCatalog[id].speed:1;}
// Guest reads their own local selection only. Never change the host's state.
export function readVisitMount(storage=globalThis.localStorage){
  try{return selectedResidentMount(JSON.parse(storage.getItem('gameon:alderbrook:1')));}catch{return null;}
}
