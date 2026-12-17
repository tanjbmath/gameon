import {gearItems,equipGear} from './hero-gear.js';
import {heroes,status} from './realm.js';

export function heroGearMarkup(id,p,locked=false) {
  if(!Object.hasOwn(heroes,id))return '';
  const items=p.gear?.bag??[];
  if(!items.length)return '<small>Pack empty · Find gear in boss chests.</small>';
  return `<section class="hero-pack" aria-label="${heroes[id].name}’s gear">
    <strong>Pack · ${items.length}/${Object.keys(gearItems).length}</strong>
    ${locked?'<small>Change gear when back on duty.</small>':''}
    ${items.map(key=>{
      const item=gearItems[key],wearing=p.gear[item.slot]===key;
      return `<button data-act="gear" data-id="${id}" data-item="${key}" aria-pressed="${wearing}" ${locked?'disabled':''}>
        <i style="--gem:${item.color}"></i><span>${item.name}
        <small>${item.slot==='weapon'?'+2 power · '+item.note:'+2 guard'}</small></span>
        <b>${wearing?'Remove':'Equip'}</b></button>`;
    }).join('')}</section>`;
}
export function handleGearAction(s,button) {
  const {id,item}=button.dataset;
  return Object.hasOwn(heroes,id)&&!!s.realm.people[id]&&!status(s,id)&&equipGear(s.realm.people[id],item);
}
