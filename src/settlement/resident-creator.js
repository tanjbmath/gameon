import {createResident,residentCreatorFields,residentLook,residentLooks,residentName,residentOptionName} from './resident-profile.js';
import {avatarGoods,restoreAvatar} from './avatar-profile.js';

export function mountResidentCreator({dialog,state,preview,done}){
  const form=dialog.querySelector('form'), portrait=dialog.querySelector('canvas'), name=form.elements.namedItem('resident-name');
  const fields=dialog.querySelector('#resident-creator-fields'),error=dialog.querySelector('#resident-name-error');
  let draft=null,initial=false;
  function draw(){
    for(const input of fields.querySelectorAll('select'))input.value=draft[input.name];
    preview(portrait,draft);
  }
  function open(first=false){
    if(dialog.open)return;
    initial=first;
    name.value=initial&&!state.avatar?.name?'':residentName(state);error.hidden=true;
    draft={...residentLook(state)};
    fields.replaceChildren();
    const owned=restoreAvatar(state.avatar).owned;
    for(const [slot,caption] of Object.entries(residentCreatorFields)){
      const row=document.createElement('label'),select=document.createElement('select');
      row.append(caption);select.name=slot;select.setAttribute('aria-label',caption);
      for(const id of new Set([...residentLooks[slot],...owned.filter(x=>avatarGoods[x]?.slot===slot),draft[slot]]))
        select.add(new Option(residentOptionName(id),id));
      select.onchange=()=>{draft[slot]=select.value;draw();};
      row.append(select);fields.append(row);
    }
    dialog.querySelector('#resident-dismiss').hidden=first;
    dialog.querySelector('[type=submit]').textContent=first?'Start exploring':'Save character';
    dialog.showModal();draw();
  }
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(!createResident(state,name.value,draft)){error.hidden=false;name.focus();return;}
    dialog.close();done(initial);
  });
  dialog.addEventListener('cancel',e=>{if(initial)e.preventDefault();});
  dialog.querySelector('#resident-dismiss').onclick=()=>dialog.close();
  dialog.querySelector('#resident-shuffle').onclick=()=>{
    for(const [slot,list] of Object.entries(residentLooks))draft[slot]=list[Math.floor(Math.random()*list.length)];
    draw();
  };
  return {open};
}
