// Select from visible, in-range candidates; proximity alone cannot target
// somebody standing behind the hero. The centre-weighted cone is forgiving
// enough for two-thumb play, while preferring what is under the focus ring.
export function pickPOVTarget(eye,candidates,project){
  let picked=null,best=Infinity;
  for(const candidate of candidates){
    if(!candidate)continue;
    const {point,lift}=candidate;
    const dx=point.x-eye.x,dz=point.z-eye.z;
    const ahead=dx*Math.sin(eye.yaw)+dz*Math.cos(eye.yaw);
    if(ahead<=.08)continue;
    const at=project(point.x,point.z,lift);
    if(!at?.visible)continue;
    const angle=Math.hypot(at.nx,at.ny);
    if(angle>.74)continue;
    const score=angle+Math.hypot(dx,dz)*.035;
    if(score<best){best=score;picked={...candidate,at};}
  }
  return picked;
}

const preferenceKey='gameon:pov-controls:1';
export function povControlPreferences(value){
  const raw=value?.sensitivity;
  const current=Number.isFinite(raw)?Math.round(raw/5)*5:100;
  return {sensitivity:Math.min(160,Math.max(55,current)),portrait:value?.portrait===true};
}
export function loadPOVControls(){
  try{return povControlPreferences(JSON.parse(localStorage.getItem(preferenceKey)));}
  catch{return povControlPreferences();}
}
export function storePOVControls(value){
  try{localStorage.setItem(preferenceKey,JSON.stringify(povControlPreferences(value)));}
  catch{/* Preference still works for the current session. */}
}
export function touchLookDelta(dx,dy,width,height){
  // On touch the swipe measured in fractions of either axis should turn the
  // same amount in portrait and landscape. Preserve desktop mouse deltas.
  return [dx*620/Math.max(1,width),dy*440/Math.max(1,height)];
}

export function povRaidCue(status,returnedUntil,now){
  if(status==='Defending')return 'Your hero is defending. You can still look around.';
  if(status==='Returning')return 'Your hero is heading back.';
  if(status==='Recovering')return 'Your hero is catching their breath.';
  if(status)return 'You can still look around.';
  return now<returnedUntil?'You’re back in control.':'';
}
