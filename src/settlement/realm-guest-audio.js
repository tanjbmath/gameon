import {createWorldSounds} from './world-sounds.js';
import {createOceanAmbience,createRiverAmbience} from './river-ambience.js';

// A visit listens locally to the replicated scenery. No sound packets, host
// audio context, cloud reads or game-state mutations are needed.
export const guestSoundKey='gameon:alderbrook:sound';
export function createGuestAudio({allowed=()=>true,outdoors=()=>true,getStorage=()=>globalThis.localStorage,
  makeContext=()=>globalThis.AudioContext?new globalThis.AudioContext():null}={}){
  let context=null,muted=false,distance=0,lastStep=-Infinity;
  try{muted=getStorage()?.getItem(guestSoundKey)==='off';}catch{/* preference is optional */}
  const enabled=()=>!muted&&allowed(),outside=()=>enabled()&&outdoors();
  const world=createWorldSounds(()=>context,enabled);
  const river=createRiverAmbience(()=>context,outside),ocean=createOceanAmbience(()=>context,outside);
  // Audio failures must not interrupt the guest rendering/interaction loop.
  const safely=(fn,fallback)=>{try{return fn();}catch{return fallback;}};
  function stopBeds(){safely(river.stop);safely(ocean.stop);}
  function stop(){safely(world.stop);stopBeds();distance=0;lastStep=-Infinity;}
  function applyMuted(value,persist=false){
    muted=Boolean(value);
    if(persist)safely(()=>getStorage()?.setItem(guestSoundKey,muted?'off':'on'));
    if(muted)stop();
    return muted;
  }
  function unlock(){
    if(muted)return Promise.resolve(false);
    try{
      if(!context||context.state==='closed')context=makeContext();
      if(!context)return Promise.resolve(false);
      if(context.state!=='running')return Promise.resolve(context.resume()).then(()=>{if(context?.state==='running')void world.prepare();return context?.state==='running';},()=>false);
      void world.prepare();
      return Promise.resolve(true);
    }catch{return Promise.resolve(false);}
  }
  const play=(kind,options)=>safely(()=>world.play(kind,options),false);
  const scenePlay=(kind,options)=>outside()?play(kind,options):false;
  const sceneTrack=(tag,mix)=>safely(()=>world.track(tag,outside()?mix:null));
  function update(listener,{distance:travel=0,grounded=true,seated=false,climbing=false,resting=false,now=0}={}){
    if(!enabled()){stop();return;}
    if(outside()){
      safely(()=>river.update(listener,{pov:true}));
      safely(()=>ocean.update(listener,{pov:true}));
    }else stopBeds();
    if(Number.isFinite(travel)&&travel>.002&&grounded&&!seated&&!climbing&&!resting){
      distance+=travel;
      if(distance>=1.35&&now-lastStep>=330){distance=0;lastStep=now;play('step',{volume:.22});}
    }else distance=0;
  }
  return {isMuted:()=>muted,setMuted:applyMuted,unlock,play,scenePlay,sceneTrack,update,stop,stopBeds};
}
