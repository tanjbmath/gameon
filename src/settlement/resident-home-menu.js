import {homeCatalog,homeDecor,homeOrder,personalLand,removeHomeDecoration} from './resident-home.js';
import {residentWork} from './resident-jobs.js';
export function mountResidentHomeMenu({dialog,state,changed}){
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
    for(const [id,item] of Object.entries(homeCatalog)){
      if(item.side!==side)continue;
      const row=document.createElement('article'),name=document.createElement('strong'),detail=document.createElement('small'),action=document.createElement('button');
      name.textContent=item.name;detail.textContent=placed.has(id)?'Placed':owned.includes(id)?'Owned':item.price+' gold';
      action.type='button';action.textContent=placed.has(id)?'Put away':owned.includes(id)?'Place':'Buy & place';
      action.setAttribute('aria-label',action.textContent+' '+item.name);
      action.disabled=!owned.includes(id)&&gold<item.price;
      action.onclick=()=>{
        const result=placed.has(id)?removeHomeDecoration(state,id):homeOrder(state,id);
        if(result){notice.textContent=placed.has(id)?item.name+' put away.':item.name+' placed.';changed();}
        else notice.textContent='Not enough personal gold.';
        render();
      };
      row.append(name,detail,action);list.append(row);
    }
    for(const tab of dialog.querySelectorAll('[data-home-side]'))tab.setAttribute('aria-pressed',String(tab.dataset.homeSide===side));
  }
  dialog.querySelector('#home-close').onclick=()=>dialog.close();
  for(const tab of dialog.querySelectorAll('[data-home-side]'))tab.onclick=()=>{side=tab.dataset.homeSide;notice.textContent='';render();};
  return {open(area){
    if(!personalLand(state))return;
    side=area;notice.textContent='';render();if(!dialog.open)dialog.showModal();
  }};
}
