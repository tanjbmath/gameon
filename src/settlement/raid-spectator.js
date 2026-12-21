export function availableForStreetView(state,id,busy){
  return !!state.realm.people[id]&&(!busy||!!state.realm.raid?.ids.includes(id));
}

// The actor supplies its eye position after battle animation. Follow position
// only; once aligned on entry, look remains under the player's control.
export function firstPersonRaidCamera(){
  let positioned=false;
  return (eye,actor,seconds,reduced)=>{
    if(!actor)return 0;
    const gap=Math.hypot(actor.x-eye.x,actor.z-eye.z);
    if(!positioned){
      positioned=true;
      Object.assign(eye,{x:actor.x,z:actor.z,eyeY:actor.y,yaw:actor.yaw,pitch:-.12});
      return .001; // mark the new view dirty without a large walking swing
    }
    const dy=actor.y-eye.eyeY;
    if(gap<.002&&Math.abs(dy)<.002)return 0;
    const dt=Math.min(Math.max(seconds,0),.08);
    const follow=reduced||gap>8?1:1-Math.exp(-dt*16);
    eye.x+=(actor.x-eye.x)*follow;
    eye.z+=(actor.z-eye.z)*follow;
    eye.eyeY+=dy*(reduced?1:1-Math.exp(-dt*7));
    return Math.max(gap*follow,Math.abs(dy)>.002&&dt ? .001 : 0);
  };
}

// Use the real raid strike clock for the viewmodel without driving any hit.
export function raidHandPose(phase,kind,reduced){
  if(reduced||!(phase>=0&&phase<1.10))return 0;
  const motion=Math.sin(Math.PI*phase/1.10);
  return -(kind==='sword'?1:kind==='polearm' ? .62 : .46)*motion*motion;
}
