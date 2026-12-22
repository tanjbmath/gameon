import {craftAtHome,craftRecipes,craftStatus,craftingBag,materials} from './resident-crafting.js';

export function mountCraftPanel({dialog,state,allowed,preview,gesture,changed,reduced=()=>false}){
  const form=dialog.querySelector('form'),select=form.elements.recipe,primary=form.querySelector('[data-craft-action]');
  const tally=dialog.querySelector('.craft-bag'),details=dialog.querySelector('.craft-details'),notice=dialog.querySelector('.craft-notice');
  let phase='choose',timer=0,lock=0,loadedAt=0;
  for(const [id,recipe] of Object.entries(craftRecipes))select.append(new Option(recipe.name,id));
  function present(){
    const x=craftStatus(state,select.value);
    if(!x)return;
    const {recipe,bag,owned,missing}=x;
    tally.replaceChildren(...Object.entries(bag).map(([key,qty])=>{
      const tag=document.createElement('span');tag.textContent=materials[key]+' '+qty;return tag;
    }));
    const cost=Object.entries(recipe.ingredients).map(([key,qty])=>qty+' '+materials[key].toLowerCase()).join(' + ');
    details.textContent=cost+' → '+(recipe.output.count?recipe.output.count+' ': '')+recipe.name.toLowerCase();
    notice.textContent=phase==='working'?'Working…':phase==='done'?'Made '+recipe.name.toLowerCase()+'! '+recipe.description:
      phase==='loaded'?'Materials are on the bench. Ready to craft?':owned?'You already made this. Find it under Decorate.':
      missing.length?'Need '+missing.map(([key,qty])=>qty+' more '+materials[key].toLowerCase()).join(' and ')+'.':recipe.description;
    primary.textContent=phase==='working'?'Working…':phase==='done'?'Choose another recipe':phase==='loaded'?'Craft':'Put materials on bench';
    primary.disabled=phase==='working'||(phase!=='done'&&!x.canCraft);
    select.disabled=phase==='working';
  }
  function reset(){clearTimeout(timer);lock++;phase='choose';preview(null);}
  select.onchange=()=>{reset();present();};
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',reset);
  form.onsubmit=event=>{
    event.preventDefault();
    const id=select.value;
    if(!dialog.open||!allowed()||phase==='working')return;
    if(phase==='done'){reset();present();select.focus();return;}
    const x=craftStatus(state,id);
    if(!x?.canCraft){reset();present();return;}
    if(phase==='choose'){
      phase='loaded';loadedAt=performance.now();preview({id,phase});present();return;
    }
    if(performance.now()-loadedAt<225)return;
    phase='working';const at=performance.now();preview({id,phase,at});gesture(x.recipe);present();
    const nonce=++lock;
    timer=setTimeout(()=>{
      if(nonce!==lock||!dialog.open||!allowed())return;
      const result=craftAtHome(state,id);
      phase=result?'done':'choose';preview(result?{id,phase}:null);present();
      if(result)changed(result);
    },reduced()?120:680);
  };
  return {open(){if(!dialog.open&&allowed()){reset();present();dialog.showModal();}},close(){if(dialog.open)dialog.close();}};
}
