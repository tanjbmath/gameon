import {readAvatarLook} from './avatar-profile.js';
import {nickname} from './realm-coop-name.js';
import {loadPeer} from './visit-network.js';
import {inviteCode} from './visit-protocol.js';
import {decodeWalkPacket,encodeWalkPacket,normalizeCode,roomLabel,roomPeerId} from './realm-coop-protocol.js';

export function createRealmCoop(hooks,options={}){
  const getPeer=options.loadPeer??loadPeer,now=options.now??(()=>performance.now());
  const random=options.random??(()=>crypto.getRandomValues(new Uint8Array(10)));
  let instance=null,link=null,role=null,stage='idle',code='',serial=0;
  let alarm=null,loop=null,lastReceive=0,lastPose=0,lastPulse=0,lastScene=0,lastSceneKey='',staleSince=0;
  const status=()=>({role,stage,code});
  const statusChanged=()=>hooks.status?.(status());
  function deadline(ms,message,reset=false){
    clearTimeout(alarm);
    alarm=setTimeout(()=>reset?resetHost(message):stop(message),ms);
  }
  function release(){clearTimeout(alarm);alarm=null;}
  function stop(message=''){
    const previous=role,c=link,p=instance;
    serial++;link=instance=role=null;stage='idle';code='';lastSceneKey='';staleSince=0;
    release();clearInterval(loop);loop=null;
    c?.close();p?.destroy();statusChanged();if(previous)hooks.ended?.(previous,message);
  }
  function resetHost(message=''){
    if(role!=='host')return stop(message);
    const c=link;
    link=null;stage='hosting';lastPose=0;lastScene=0;lastSceneKey='';staleSince=0;release();c?.close();statusChanged();
    hooks.ended?.('host',message);
  }
  function post(type,body){
    if(!link?.open)return false;
    try{link.send(encodeWalkPacket(type,body));return true;}catch{return false;}
  }
  function tick(){
    if(stage!=='connected')return;
    const time=now();
    if(time-lastReceive>30000){
      // A slow mobile GPU or a background tab may deliver queued messages
      // after its first timer fires. Confirm silence across another interval.
      if(!staleSince)staleSince=time;
      else if(time-staleSince>10000)return role==='host'?resetHost('Guest disconnected.'):stop('Your host disconnected.');
    }else staleSince=0;
    if((link?.dataChannel?.bufferedAmount??0)>48_000)return;
    if(time-lastPulse>=3000&&post('ping'))lastPulse=time;
    hooks.tick?.(time);
    if(role==='host'&&time-lastScene>=1250){
      const frame=hooks.scene?.();
      if(!frame)return resetHost('Could not share this town.');
      const key=JSON.stringify(frame);
      if(key!==lastSceneKey&&!post('scene',{frame}))return resetHost('Could not share this town.');
      lastSceneKey=key;
      lastScene=time;
    }
  }
  function attach(c,hosting){
    link=c;
    const current=()=>link===c&&!!role;
    c.on('open',()=>{
      if(!current())return;
      stage=hosting?'handshake':'waiting';
      deadline(hosting?14000:60000,hosting?'The visitor did not finish connecting.':'The host did not answer in time.',hosting);
      if(!hosting){
        const name=nickname(hooks.guestName?.());
        const look=readAvatarLook(hooks.guestLook?.());
        post('hello',{...(name?{name}:{}),...(look?{look}:{})});
      }
      statusChanged();
    });
    c.on('data',raw=>{
      if(!current())return;
      const message=decodeWalkPacket(raw);
      if(!message)return hosting?resetHost('Incompatible visit.'):stop('Incompatible town.');
      const {type,payload}=message,time=now();
      if(type==='declined'&&!hosting&&stage==='waiting')return stop('The host declined the visit.');
      if(type==='hello'&&hosting&&stage==='handshake'){
        hooks.requested?.(nickname(payload.name),readAvatarLook(payload.look));
        stage='approval';deadline(55000,'The visit request expired.',true);statusChanged();return;
      }
      if(type==='accepted'&&!hosting&&stage==='waiting'){
        release();lastReceive=time;stage='connected';statusChanged();hooks.joined?.(payload);return;
      }
      if(stage!=='connected')return;
      if(type==='bye')return hosting?resetHost('Your guest left.'):stop('The host ended the visit.');
      if(type==='ping'){lastReceive=time;return;}
      if(type==='pose'&&time-lastPose>=45){
        lastPose=lastReceive=time;hooks.pose?.(payload,time);return;
      }
      if(type==='restaurant'&&hosting){lastReceive=time;hooks.restaurant?.(payload,time);return;}
      if(type==='restaurant-result'&&!hosting){lastReceive=time;hooks.restaurantResult?.(payload);return;}
      if(type==='door'&&hosting){lastReceive=time;hooks.door?.(payload,time);return;}
      if(!hosting&&type==='scene'){lastReceive=time;hooks.frame?.(payload.frame);}
      if(!hosting&&type==='adjust'){lastReceive=time;hooks.adjust?.(payload);}
    });
    c.on('close',()=>{if(current())hosting?resetHost('Your guest left.'):stop('The visit ended.');});
    c.on('error',()=>{if(current())hosting?resetHost('The guest could not connect.'):stop('The connection was interrupted.');});
  }
  async function begin(next,requested){
    if(stage!=='idle')return;
    role=next;stage='connecting';code=next==='host'?inviteCode(random()):normalizeCode(requested);
    if(!code)return stop('Enter the 10-character room code.');
    const id=++serial;statusChanged();deadline(25000,'Could not connect. Check the room code and try again.');
    try{
      const Peer=await getPeer();
      if(id!==serial)return;
      const p=instance=next==='host'?new Peer(roomPeerId(code),{secure:true}):new Peer({secure:true});
      const current=()=>instance===p&&serial===id;
      p.on('open',()=>{
        if(!current())return;
        if(role==='host'){release();stage='hosting';statusChanged();return;}
        const c=p.connect(roomPeerId(code),{label:roomLabel,reliable:true});
        if(c)attach(c,false);else stop('Could not open the visit.');
      });
      p.on('connection',c=>{
        if(!current()||role!=='host'||stage!=='hosting'||c.label!==roomLabel){c.close();return;}
        stage='connecting-guest';statusChanged();attach(c,true);
        deadline(18000,'The guest could not connect.',true);
      });
      p.on('error',()=>{if(current())stop('Could not connect. Check the room code and network.');});
      p.on('disconnected',()=>{
        if(current()&&stage!=='connected')stop('The invitation service is unavailable.');
      });
      loop=setInterval(tick,90);
    }catch{if(id===serial)stop('Co-op is unavailable on this connection.');}
  }
  function approve(yes){
    if(role!=='host'||stage!=='approval')return false;
    if(!yes){
      const previous=link;
      stage='declining';statusChanged();release();
      post('declined');
      setTimeout(()=>{if(link===previous&&stage==='declining')resetHost('Request declined.');},180);
      return true;
    }
    const payload=hooks.admit?.();
    if(!payload||!post('accepted',payload)){resetHost('Could not start the visit.');return false;}
    release();lastReceive=now();lastPose=lastPulse=0;lastScene=-Infinity;stage='connected';statusChanged();tick();
    return true;
  }
  return {status,host:()=>begin('host'),join:code=>begin('guest',code),approve,
    pose:body=>stage==='connected'&&(!link?.dataChannel||link.dataChannel.bufferedAmount<32000)&&post('pose',body),
    restaurant:body=>role==='guest'&&stage==='connected'&&post('restaurant',body),
    restaurantResult:body=>role==='host'&&stage==='connected'&&post('restaurant-result',body),
    door:body=>role==='guest'&&stage==='connected'&&post('door',body),
    adjust:body=>role==='host'&&stage==='connected'&&post('adjust',body),
    stop:message=>{if(stage==='connected')post('bye');stop(message);}
  };
}
