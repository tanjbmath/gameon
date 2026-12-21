import {avatarDefaults,avatarGoods,restoreAvatar} from './avatar-profile.js';
import {homeCatalog,personalLand,purchaseHomeDecoration} from './resident-home.js';
import {jobsInDistrict,residentDistrictName,residentSkill,residentSkills,residentWork} from './resident-jobs.js';
import {residentLook,residentName} from './resident-profile.js';

export const residentGearCatalog=Object.freeze({
  'moonpoint-hat':32,'glacier-cap':24,'teacup-topper':44,'storm-tunic':34,
  'parcel-post-jacket':42,'moonwatch-poncho':52,'parade-waistcoat':65,
  'heather-trousers':24,'puddle-waders':28,'patch-pocket-shorts':36,'trail-guard-trousers':44,
  'festival-cape':46,'harvest-cape':38,'starfall-cape':58,'petal-mantle':35,
  'trail-mug':16,'story-journal':25,'copper-waylamp':42,'oak-leaf':14,moon:22,sunburst:36,
});
const slots={headwear:'Hat',outfit:'Top',bottom:'Trousers',accessory:'Cape or pack',handheld:'Carry',emblem:'Badge'};
export function buyResidentGear(state,id){
  if(!Object.hasOwn(residentGearCatalog,id)||!state.realm.residentCreated)return null;
  const avatar=restoreAvatar(state.avatar),purse=residentWork(state),price=residentGearCatalog[id];
  if(avatar.owned.includes(id))return {paid:0};
  if(purse.gold<price)return null;
  purse.gold-=price;avatar.owned.push(id);state.avatar=avatar;
  return {paid:price};
}
export function equipResidentGear(state,id){
  if(!Object.hasOwn(avatarGoods,id)||!state.realm.residentCreated)return false;
  const avatar=restoreAvatar(state.avatar);
  if(!avatar.owned.includes(id))return false;
  avatar.equipped[avatarGoods[id].slot]=id;state.avatar=avatar;return true;
}
const element=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
export function mountResidentPersonalUI({store,player,state,preview,changed,customize}){
  let category='equipment';
  const catalog=store.querySelector('.personal-catalog'),notice=store.querySelector('[role=status]');
  const wallet=store.querySelector('.personal-wallet'),tabs=store.querySelectorAll('[data-store-section]');
  const portrait=player.querySelector('canvas'),fields=player.querySelector('.equipment-fields');
  const skills=player.querySelector('.player-skills');
  function drawPlayer(){
    player.querySelector('.player-title').textContent=residentName(state);
    player.querySelector('.personal-wallet').textContent=residentWork(state).gold.toLocaleString()+' personal gold';
    const avatar=restoreAvatar(state.avatar);
    fields.replaceChildren();
    for(const slot of Object.keys(avatarDefaults)){
      const row=element('label',slots[slot]),sel=element('select');
      sel.setAttribute('aria-label',slots[slot]);
      for(const id of avatar.owned.filter(id=>avatarGoods[id].slot===slot))sel.add(new Option(avatarGoods[id].name,id));
      sel.value=avatar.equipped[slot];
      sel.addEventListener('change',()=>{
        if(equipResidentGear(state,sel.value)){changed(true);preview(portrait,residentLook(state));}
      });
      row.append(sel);fields.append(row);
    }
    skills.replaceChildren();
    for(const district of Object.keys(residentSkills)){
      if(!jobsInDistrict(district).length)continue;
      const skill=residentSkill(state,district),item=element('li');
      item.append(element('strong',skill.name+' · Lv '+skill.level),element('small',residentDistrictName(district)+' · '+(skill.toNext?skill.toNext+' jobs to next level':'Max level')));
      skills.append(item);
    }
    preview(portrait,residentLook(state));
  }
  function drawStore(restoreKey=''){
    const purse=residentWork(state).gold,avatar=restoreAvatar(state.avatar);
    wallet.textContent=purse.toLocaleString()+' personal gold';
    catalog.replaceChildren();
    const home=personalLand(state);
    const gear=category==='equipment';
    const entries=gear?Object.entries(residentGearCatalog).map(([id,price])=>[id,{...avatarGoods[id],price}]):
      Object.entries(homeCatalog).filter(([,item])=>category==='zodiac'?item.flower:item.side===category&&!item.flower);
    if(!gear&&!home)catalog.append(element('p','Your cottage needs an available plot before you can buy decorations.'));
    for(const [id,item] of entries){
      const row=element('article'),name=element('strong',item.name);
      const owned=(gear?avatar.owned:home?.owned??[]).includes(id);
      const price=element('small',owned?'Owned':item.price+' gold'),action=element('button','Buy');
      if(item.effect)name.title=item.effect;
      if(item.flower){const label=element('small',item.sign+' · '+item.collection);name.append(document.createElement('br'),label);}
      action.dataset.storeGood=id;
      action.setAttribute('aria-label','Buy '+item.name);action.disabled=owned||(!gear&&!home)||purse<item.price;
      action.onclick=()=>{
        const result=gear?buyResidentGear(state,id):purchaseHomeDecoration(state,id);
        if(result?.paid){
          notice.textContent=item.name+' bought. '+(gear?'Equip it under Player.':'Place it using Decorate at home.');
          changed(false);
        }else notice.textContent='No purchase made.';
        drawStore(id);
      };
      row.append(name,price,action);catalog.append(row);
    }
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.storeSection===category));
    if(restoreKey)tabs.forEach(tab=>{if(tab.dataset.storeSection===category)tab.focus({preventScroll:true});});
  }
  function openStore(section='equipment'){
    category=['equipment','garden','interior','zodiac'].includes(section)?section:'equipment';
    notice.textContent='';drawStore();if(!store.open)store.showModal();
  }
  for(const tab of tabs)tab.onclick=()=>openStore(tab.dataset.storeSection);
  store.querySelector('[data-close]').onclick=()=>store.close();
  player.querySelector('[data-close]').onclick=()=>player.close();
  player.querySelector('[data-customize]').onclick=()=>{player.close();customize();};
  player.querySelector('[data-shop]').onclick=()=>{player.close();openStore();};
  return {openStore,openPlayer(){if(!player.open){player.showModal();drawPlayer();}}};
}
