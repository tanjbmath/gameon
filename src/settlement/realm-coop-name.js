const key='gameon:coop-nickname';
export const nicknameLimit=20;

// Display names, never account names or part of the settlement save.
// Strip controls and markup, keep international letters and accents.
export function nickname(value){
  if(typeof value!=='string')return '';
  const clean=value.slice(0,160).normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N} ._'’\-]/gu,'').trim().replace(/ +/g,' ');
  return /[\p{L}\p{N}]/u.test(clean)?Array.from(clean).slice(0,nicknameLimit).join('').trim():'';
}

export function readVisitName(storage){
  try{return nickname((storage??window.localStorage).getItem(key));}catch{return '';}
}

export function saveVisitName(value,storage){
  const name=nickname(value);
  try{
    const device=storage??window.localStorage;
    if(name)device.setItem(key,name);
    else device.removeItem(key);
  }catch{/* Current visit can still use the name. */}
  return name;
}
