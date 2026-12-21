import {homeCatalog,homeDecor,placeHomeDecoration,personalLand,removeHomeDecoration} from './resident-home.js';
import {residentWork} from './resident-jobs.js';
export function mountResidentHomeMenu({dialog,state,changed,openStore}){
  const wallet=dialog.querySelector('#home-wallet'),list=dialog.querySelector('#home-catalog'),notice=dialog.querySelector('#home-notice');
  let side='garden';
  function render(){
    const home=personalLand(state);
    if(!home)return;
    const owned=Array.isArray(home.owned)?home.owned:[];
    const placed=new Set(homeDecor(state,side).map(d=>d.id));
    const gold=residentWork(state).gold;
    wallet.textContent=gold.toLocaleString('en')+' personal gold';
    list.replaceChildren();
    const choices=Object.entries(homeCatalog).filter(([id,item])=>item.side===side&&owned.includes(id));
    if(!choices.length)list.textContent='No decorations owned here yet.';
    for(const [id,item] of choices){
      const row=document.createElement('article'),name=document.createElement('strong'),detail=document.createElement('small'),action=document.createElement('button');
      name.textContent=item.name;detail.textContent=placed.has(id)?'Placed':'Owned';
      action.type='button';action.textContent=placed.has(id)?'Put away':'Place';
      action.setAttribute('aria-label',action.textContent+' '+item.name);
      action.onclick=()=>{
        const result=placed.has(id)?removeHomeDecoration(state,id):placeHomeDecoration(state,id);
        if(result){notice.textContent=placed.has(id)?item.name+' put away.':item.name+' placed.';changed();}
        else notice.textContent='That decoration can’t be placed.';
        render();
      };
      row.append(name,detail,action);list.append(row);
    }
    for(const tab of dialog.querySelectorAll('[data-home-side]'))tab.setAttribute('aria-pressed',String(tab.dataset.homeSide===side));
  }
  dialog.querySelector('#home-close').onclick=()=>dialog.close();
  dialog.querySelector('#home-shop').onclick=()=>{dialog.close();openStore(side);};
  for(const tab of dialog.querySelectorAll('[data-home-side]'))tab.onclick=()=>{side=tab.dataset.homeSide;notice.textContent='';render();};
  return {open(area){
    if(!personalLand(state))return;
    side=area;notice.textContent='';render();if(!dialog.open)dialog.showModal();
  }};
}
