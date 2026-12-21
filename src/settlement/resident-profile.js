import {avatarDefaults,avatarGoods,normalizeAvatarName,readAvatarLook,restoreAvatar} from './avatar-profile.js';
export const residentId='resident';
export const residentSpawn=Object.freeze({x:3.8,z:-.48,yaw:1.45,pitch:-.08});
export const residentLookDefaults=Object.freeze({...avatarDefaults,headwear:'canvas-cap',accessory:'no-cape'});
export const residentLooks=Object.freeze({
  headwear:['canvas-cap','orchard-hat','ember-brim','mushroom-bonnet','duck-cap'],
  outfit:['trail-blue','orchard-green','sunfire','twilight','honey-tunic','field-apron'],
  bottom:['field-trousers','river-trousers','moss-trousers','cranberry-trousers'],
  accessory:['no-cape','envoy-satchel','wayfinder-cape','lodge-pack'],
});
const key='gameon:resident-appearance-v1';
export function residentLook(state){
  return state.realm.residentCreated||state.avatar?.introSeen
    ?restoreAvatar(state.avatar).equipped:residentLookDefaults;
}
export function residentName(state){return normalizeAvatarName(state.avatar?.name)||'Robin';}
export function createResident(state,rawName,look){
  const name=normalizeAvatarName(rawName);
  const valid=readAvatarLook(look);
  if(name===null||!valid)return false;
  const old=restoreAvatar(state.avatar);
  if(!Object.entries(valid).every(([slot,id])=>old.owned.includes(id)||residentLooks[slot]?.includes(id)))return false;
  state.avatar={...old,name:name||'Robin',introSeen:true,owned:[...new Set([...old.owned,...Object.values(valid)])],equipped:valid};
  state.realm.residentCreated=true;
  return true;
}
export function rememberResidentAppearance(look,storage){
  try{(storage??localStorage).setItem(key,JSON.stringify(readAvatarLook(look)??residentLookDefaults));}catch{}
}
export function readResidentAppearance(storage){
  try{return readAvatarLook(JSON.parse((storage??localStorage).getItem(key)))??residentLookDefaults;}catch{return residentLookDefaults;}
}

export const residentCreatorFields=Object.freeze({headwear:'Hat',outfit:'Top',bottom:'Trousers',accessory:'Pack or cape'});
export const residentOptionName=id=>avatarGoods[id]?.name??id;
