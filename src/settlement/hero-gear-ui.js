import {gearItems,equipGear,starterWeapons} from './hero-gear.js';
import {heroes,status,expeditionsEnabled} from './realm.js';

export function heroGearMarkup(id,p,locked=false) {
  if(!Object.hasOwn(heroes,id))return '';
  const items=p.gear?.bag??[];
  const current=gearItems[p.gear?.weapon]??starterWeapons[id];
  const weaponLine=`<small>Chests recovered · ${p.expeditions??0}</small><small>Wielding ${current.name} · ${current.weaponClass}</small>`;
  if(!items.length)return weaponLine+'<small>Find more gear in boss chests.</small>';
  return `<section class="hero-pack" aria-label="${heroes[id].name}’s gear">
    <strong>Pack · ${items.length}/${Object.keys(gearItems).length}</strong>
    ${weaponLine}
    ${locked?'<small>Change gear when back on duty.</small>':''}
    ${items.map(key=>{
      const item=gearItems[key],wearing=p.gear[item.slot]===key;
      return `<button data-act="gear" data-id="${id}" data-item="${key}" aria-pressed="${wearing}" ${locked?'disabled':''}>
        <i style="--gem:${item.color}"></i><span>${item.name}
        <small>${item.slot==='weapon'?item.weaponClass+' · +2 power · '+item.note:'+2 guard'}</small></span>
        <b>${wearing?'Remove':'Equip'}</b></button>`;
    }).join('')}</section>`;
}
export function handleGearAction(s,button) {
  const {id,item}=button.dataset;
  return expeditionsEnabled(s)&&Object.hasOwn(heroes,id)&&!!s.realm.people[id]&&!status(s,id)&&equipGear(s.realm.people[id],item);
}
