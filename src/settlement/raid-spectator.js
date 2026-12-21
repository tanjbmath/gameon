const staging={x:-40.3,z:0};
const offsets=[[3.75,3.65],[3.2,2.9],[2.7,4.4],[1.5,3.25],[2.9,-3.4],[-.7,4.3]];

export function availableForStreetView(state,id,busy){
  return !!state.realm.people[id]&&(!busy||!!state.realm.raid?.ids.includes(id));
}

export function spectatorCamera(nav){
  let positioned=false;
  return (eye,actor,seconds,reduced)=>{
    if(!actor&&positioned)return false;
    const focus=actor??staging;
    const candidates=offsets.map(([x,z])=>({x:focus.x+x,z:focus.z+z})).filter(p=>nav.clear(p));
    // A camera on a clear tile is not useful if there is a wall between it and the fight.
    const dest=candidates.find(p=>nav.lineClear(p,focus))??candidates[0];
    if(!dest)return false;
    if(!positioned){
      positioned=true;
      eye.x=dest.x;eye.z=dest.z;
      eye.yaw=Math.atan2(focus.x-.85-eye.x,focus.z-eye.z);
      eye.pitch=-.115;
      return true;
    }
    const gap=Math.hypot(dest.x-eye.x,dest.z-eye.z);
    if(gap<.008)return false;
    const blend=reduced||gap>8||!nav.lineClear(eye,dest)?1:
      1-Math.exp(-Math.min(Math.max(seconds,0),.08)*7);
    if(!blend)return false;
    eye.x+=(dest.x-eye.x)*blend;
    eye.z+=(dest.z-eye.z)*blend;
    return true;
  };
}
