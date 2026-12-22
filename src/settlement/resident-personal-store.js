import {sheepMilestone,woolUnlocked} from './resident-wool.js';
import {riverFishPicture} from './river-fish-icons.js';
import {buyCloth,clothPrice,craftingBag} from './resident-crafting.js';
import {buyRiverRod,riverFishBook,riverRod,riverRods} from './resident-fishing.js';
import {avatarDefaults,avatarGoods,restoreAvatar} from './avatar-profile.js';
import {buyHomeImprovement,homeCatalog,homeImprovementLevel,homeImprovements,personalLand,purchaseHomeDecoration} from './resident-home.js';
import {jobsInDistrict,residentDistrictName,residentSkill,residentSkills,residentShopRank,residentWork} from './resident-jobs.js';
import {residentLook,residentName} from './resident-profile.js';

const gearPrices=Object.freeze({
  'orchard-hat':[85,5], 'mushroom-bonnet':[125,7], 'duck-cap':[140,9], 'field-apron':[100,5], 'lodge-pack':[125,7],
  'moonpoint-hat': [56,3], 'glacier-cap':[40,1], 'teacup-topper':[75,5], 'storm-tunic':[54,5],
  'parcel-post-jacket':[74,5], 'moonwatch-poncho':[90,9], 'parade-waistcoat':[110,9],
  'heather-trousers':[40,1], 'puddle-waders':[46,3], 'patch-pocket-shorts':[58,3], 'trail-guard-trousers':[74,9],
  'festival-cape':[78,7], 'harvest-cape':[62,7], 'starfall-cape':[100,9], 'petal-mantle':[58,7],
  'trail-mug':[28,1], 'story-journal':[42,1], 'copper-waylamp':[72,7], 'oak-leaf':[24,1], moon:[38,3], sunburst:[58,5],
});
export const residentGearCatalog=Object.freeze(Object.fromEntries(Object.entries(gearPrices).map(([id,[price,requires]])=>
  [id,Object.freeze({price,requires})])));
const slots={headwear:'Hat',outfit:'Top',bottom:'Trousers',accessory:'Cape or pack',handheld:'Carry',emblem:'Badge'};
export function buyResidentGear(state,id){
  if(!Object.hasOwn(residentGearCatalog,id)||!state.realm.residentCreated)return null;
  const avatar=restoreAvatar(state.avatar),purse=residentWork(state),{price,requires}=residentGearCatalog[id];
  if(avatar.owned.includes(id))return {paid:0};
  if(purse.gold<price||residentShopRank(state)<requires)return null;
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
  const fishPanel=element('section'),fishHead=element('div'),fishTitle=element('h3','Fish collection'),
    fishProgress=element('strong'),rodLine=element('p'),fishList=element('ul');
  fishPanel.className='fish-collection';
  fishTitle.id='fish-collection-title';
  fishPanel.setAttribute('aria-labelledby',fishTitle.id);
  fishHead.className='fish-collection-heading';fishProgress.className='fish-collection-progress';
  rodLine.className='fish-rod';fishList.className='fish-species';
  fishHead.append(fishTitle,fishProgress);fishPanel.append(fishHead,rodLine,fishList);skills.after(fishPanel);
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
    const bag=craftingBag(state);
    player.querySelector('.personal-wallet').textContent+=' · '+bag.logs+' logs · '+bag.stone+' stone · '+bag.planks+' planks · '+bag.bricks+' bricks · '+bag.cloth+' cloth · '+bag.wool+' wool';
    skills.replaceChildren();
    for(const district of Object.keys(residentSkills)){
      if(!jobsInDistrict(district).length)continue;
      const skill=residentSkill(state,district),item=element('li');
      item.append(element('strong',skill.name+' · Lv '+skill.level),element('small',residentDistrictName(district)+' · '+(skill.toNext?skill.toNext+' jobs to next level':'Max level')));
      skills.append(item);
    }
    const book=riverFishBook(state);
    fishProgress.textContent=book.filter(f=>f.count).length+' / '+book.length+' found';
    rodLine.textContent='Your rod: '+riverRods[riverRod(state)].name;
    fishList.replaceChildren();
    for(const fish of book){
      const row=element('li'),badge=element('span',fish.count?fish.count+' caught':'Not caught');
      badge.className=fish.count?'fish-catch found':'fish-catch';
      const season=fish.season?fish.season[0].toUpperCase()+fish.season.slice(1):'Any season';
      row.append(riverFishPicture(fish.id),element('strong',fish.name),badge,element('small',season+(fish.rod?' · '+riverRods[fish.rod].name:'')));
      fishList.append(row);
    }
    preview(portrait,residentLook(state));
  }
  function drawStore(restoreKey=''){
    const purse=residentWork(state).gold,avatar=restoreAvatar(state.avatar);
    wallet.textContent=purse.toLocaleString()+' personal gold';
    catalog.replaceChildren();
    if(category==='materials'){
      const row=element('article'),name=element('strong','Sewing cloth'),info=element('small',!woolUnlocked(state)?sheepMilestone:clothPrice+' gold each · You have '+craftingBag(state).cloth);
      row.append(name,info);
      for(const [qty,label] of [[1,'Buy 1 · 2 gold'],[5,'Buy 5 · 10 gold']]){
        const action=element('button',label);action.type='button';action.disabled=!woolUnlocked(state)||purse<qty*clothPrice;
        action.onclick=()=>{
          const result=buyCloth(state,qty);
          if(result){notice.textContent='Added '+qty+' cloth. Take it to your crafting bench.';changed(false);drawStore();}
        };
        row.append(action);
      }
      catalog.append(row);
      for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.storeSection===category));
      return;
    }
    const home=personalLand(state),rank=residentShopRank(state);
    const gear=category==='equipment';
    const entries=gear?Object.entries(residentGearCatalog).map(([id,offer])=>[id,{...avatarGoods[id],...offer}]):
      Object.entries(homeCatalog).filter(([,item])=>category==='zodiac'?item.flower:item.side===category&&!item.flower&&!item.storyReward&&!item.crafted);
    const rankHint=element('p','Lowest district skill: Level '+rank+'. Unlock tiers require every skill at Lv 3, 5, 7, or 9.');
    rankHint.className='personal-rank';catalog.append(rankHint);
    if(!gear&&!home)catalog.append(element('p','Your cottage needs an available plot before you can buy decorations.'));
    if(category==='fishing'){
      const level=riverRod(state),rod=riverRods[level+1],row=element('article');
      row.append(element('strong','Current: '+riverRods[level].name));
      if(rod){
        const action=element('button','Upgrade rod');action.disabled=purse<rod.price;
        action.onclick=()=>{const bought=buyRiverRod(state);if(bought){notice.textContent=bought.name+' equipped. Check Player for your fish collection.';changed(false);drawStore();}};
        row.append(element('small',rod.name+' · '+rod.price+' gold · Faster bites and more catches'),action);
      }else row.append(element('small','Top rod equipped'));
      catalog.append(row);
    }
    if(category==='upgrades'){
      for(const [track,offers] of Object.entries(homeImprovements)){
        const level=homeImprovementLevel(state,track),item=offers[level],row=element('article');
        const name=element('strong',item?.name??(track==='cottage'?'Cottage complete':'Garden complete'));
        const details=element('small',item?'Level '+(level+1)+' of '+offers.length+' · '+item.price+' gold · All skills Lv '+item.requires:'All upgrades owned');
        const buy=element('button','Upgrade');buy.disabled=!item||!home||purse<item.price||rank<item.requires;
        buy.onclick=()=>{const result=buyHomeImprovement(state,track);if(result){notice.textContent=result.name+' is ready at home.';changed(false);drawStore();}};
        row.append(name,details,buy);catalog.append(row);
      }
    }
    for(const [id,item] of entries){
      const row=element('article'),name=element('strong',item.name);
      const owned=(gear?avatar.owned:home?.owned??[]).includes(id);
      const locked=!owned&&rank<(item.requires??1);
      const price=element('small',owned?'Owned':item.price+' gold'),action=element('button',locked?'Locked':'Buy');
      if(locked){
        const reason=element('small','All skills Lv '+item.requires);
        reason.className='personal-lock';name.append(document.createElement('br'),reason);
        row.classList.add('shop-locked');
      }
      if(item.effect)name.title=item.effect;
      if(item.flower){const label=element('small',item.sign+' · '+item.collection);name.append(document.createElement('br'),label);}
      action.dataset.storeGood=id;
      action.setAttribute('aria-label',locked?item.name+' locked: all skills Level '+item.requires:'Buy '+item.name);action.disabled=owned||locked||(!gear&&!home)||purse<item.price;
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
    category=['equipment','garden','interior','zodiac','upgrades','fishing','materials'].includes(section)?section:'equipment';
    notice.textContent='';drawStore();if(!store.open)store.showModal();
  }
  for(const tab of tabs)tab.onclick=()=>openStore(tab.dataset.storeSection);
  store.querySelector('[data-close]').onclick=()=>store.close();
  player.querySelector('[data-close]').onclick=()=>player.close();
  player.querySelector('[data-customize]').onclick=()=>{player.close();customize();};
  player.querySelector('[data-shop]').onclick=()=>{player.close();openStore();};
  return {openStore,openPlayer(){if(!player.open){player.showModal();drawPlayer();}}};
}
