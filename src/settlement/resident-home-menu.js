import {homeHasSurfaceItems,homeFlowerBeds,homeCatalog,homeDecor,personalLand,removeHomeDecoration} from './resident-home.js';
import {residentWork} from './resident-jobs.js';
export function mountResidentHomeMenu({dialog,state,changed,openStore,aimPlacement}){
  const wallet=dialog.querySelector('#home-wallet'),list=dialog.querySelector('#home-catalog'),notice=dialog.querySelector('#home-notice');
  let side='garden',location='garden';
  function render(){
    const home=personalLand(state);
    if(!home)return;
    const owned=Array.isArray(home.owned)?home.owned:[];
    const planted=homeDecor(state,side==='zodiac'?'garden':side);
    const placed=new Map(planted.map(d=>[d.id,d]));
    const gold=residentWork(state).gold;
    wallet.textContent=gold.toLocaleString('en')+' personal gold';
    list.replaceChildren();
    const choices=Object.entries(homeCatalog).filter(([id,item])=>owned.includes(id)&&(side==='zodiac'?item.flower:item.side===side&&!item.flower));

    if(!choices.length)list.textContent='No decorations owned here yet.';
    for(const [id,item] of choices){
      const row=document.createElement('article'),name=document.createElement('strong'),detail=document.createElement('small'),action=document.createElement('button');
      const old=placed.get(id);
      name.textContent=item.name;
      detail.textContent=old?(old.point?'Placed':homeFlowerBeds[old.slot]??'Placed'):'Owned';
      action.type='button';action.textContent=old?'Move':'Aim & place';
      action.setAttribute('aria-label',(old?'Move ':'Aim to place ')+item.name);
      if(item.side!==location){
        action.disabled=true;action.textContent=item.side==='interior'?'Go inside':'Go to garden';
        action.setAttribute('aria-label',action.textContent+' to place '+item.name);
      }
      const supportsItems=homeHasSurfaceItems(state,id);
      if(supportsItems){action.disabled=true;action.textContent='Clear top first';action.setAttribute('aria-label','Clear items from '+item.name+' first');}
      action.onclick=()=>{dialog.close();aimPlacement(id,item.side);};
      if(old){
        const remove=document.createElement('button');
        remove.type='button';remove.disabled=supportsItems;remove.textContent='Store';remove.setAttribute('aria-label','Put away '+item.name);
        remove.onclick=()=>{
          if(removeHomeDecoration(state,id)){notice.textContent=item.name+' put away.';changed();render();}
        };
        row.append(name,detail,action,remove);list.append(row);continue;
      }
      row.append(name,detail,action);list.append(row);
    }
    for(const tab of dialog.querySelectorAll('[data-home-side]'))tab.setAttribute('aria-pressed',String(tab.dataset.homeSide===side));
  }
  dialog.querySelector('#home-close').onclick=()=>dialog.close();
  dialog.querySelector('#home-shop').onclick=()=>{dialog.close();openStore(side);};
  for(const tab of dialog.querySelectorAll('[data-home-side]'))tab.onclick=()=>{side=tab.dataset.homeSide;notice.textContent='';render();};
  return {open(area){
    if(!personalLand(state))return;
    side=location=area;notice.textContent='';render();if(!dialog.open)dialog.showModal();
  }};
}
