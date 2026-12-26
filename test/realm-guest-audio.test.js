import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuestAudio,guestSoundKey} from '../src/settlement/realm-guest-audio.js';
import {riverAt,riverHalfWidth,shoreline} from '../src/settlement/definitions.js';

function audioDevice(){
  const sources=[],panners=[],gains=[],oscillators=[];
  const param=value=>({value,setTargetAtTime(v){this.value=v;}});
  const node=(extra={})=>({connect(next){return next;},disconnect(){},...extra});
  const makeSource=extra=>node({start(){this.started=true;},stop(){this.stopped=true;this.onended?.();},...extra});
  const context={state:'suspended',sampleRate:8000,currentTime:0,destination:{},
    async resume(){this.state='running';},
    createBuffer(channels,length){const arrays=Array.from({length:channels},()=>new Float32Array(length));return {getChannelData:i=>arrays[i]};},
    createBufferSource(){const source=makeSource({playbackRate:param(1)});sources.push(source);return source;},
    createGain(){const gain=node({gain:param(0)});gains.push(gain);return gain;},
    createStereoPanner(){const panner=node({pan:param(0)});panners.push(panner);return panner;},
    createBiquadFilter(){return node({frequency:param(0),Q:param(0)});},
    createOscillator(){const oscillator=makeSource({frequency:param(0)});oscillators.push(oscillator);return oscillator;},
  };
  return {context,sources,panners,gains,oscillators};
}
const riverEye={x:riverAt(10)+riverHalfWidth(10)+2,z:10,yaw:0};

test('guest audio is unlocked by gesture, respects the shared local preference, and stops on mute',async()=>{
  const device=audioDevice(),storage=new Map([[guestSoundKey,'off']]);let made=0;
  const audio=createGuestAudio({getStorage:()=>({getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}),makeContext:()=>{made++;return device.context;}});
  assert.equal(audio.isMuted(),true);
  audio.update(riverEye);assert.equal(audio.scenePlay('chop'),false);assert.equal(await audio.unlock(),false);assert.equal(made,0);
  audio.setMuted(false,true);assert.equal(storage.get(guestSoundKey),'on');
  audio.update(riverEye);assert.equal(made,0,'rendering must not allocate an AudioContext');
  assert.equal(await audio.unlock(),true);assert.equal(made,1);
  audio.update(riverEye);assert.equal(device.sources.filter(x=>x.loop).length,1);
  assert.equal(audio.scenePlay('chop'),true);
  audio.setMuted(true,true);assert.equal(storage.get(guestSoundKey),'off');
  assert.ok(device.sources.every(x=>x.stopped));assert.ok(device.oscillators.every(x=>x.stopped));
  assert.equal(audio.scenePlay('chop'),false);audio.update(riverEye);assert.equal(made,1);
});

test('guest positional beds listen to the guest yaw, stop indoors, and resume outside',async()=>{
  const device=audioDevice();let outdoors=true,allowed=true;
  const audio=createGuestAudio({getStorage:()=>null,makeContext:()=>device.context,outdoors:()=>outdoors,allowed:()=>allowed});await audio.unlock();
  audio.update(riverEye);assert.ok(device.panners[0].pan.value<0);
  audio.update({...riverEye,yaw:Math.PI});assert.ok(device.panners[0].pan.value>0);
  const river=device.sources[0];assert.equal(river.loop,true);
  outdoors=false;audio.update(riverEye);assert.equal(river.stopped,true);
  assert.equal(audio.scenePlay('chop'),false,'outdoor activity is inaudible inside');
  assert.equal(audio.play('door'),true,'approved local door action still plays in a room');
  outdoors=true;audio.update({x:-9,z:shoreline(-9)-1,yaw:-Math.PI/2});
  assert.ok(device.sources.some(x=>x.loop&&!x.stopped));
  allowed=false;audio.update(riverEye);assert.ok(device.sources.every(x=>x.stopped));
  assert.equal(audio.play('door'),false,'paused/hidden/modal state must suppress even local effects');
  allowed=true;audio.update(riverEye);audio.stop();assert.ok(device.sources.every(x=>x.stopped));
});

test('guest footsteps require grounded movement and cadence, with no audio for climbing, seats or airborne movement',async()=>{
  const device=audioDevice(),audio=createGuestAudio({getStorage:()=>null,makeContext:()=>device.context,outdoors:()=>false});await audio.unlock();
  audio.update({}, {distance:2,climbing:true,now:1000});
  audio.update({}, {distance:2,seated:true,now:1300});
  audio.update({}, {distance:2,resting:true,now:1600});
  audio.update({}, {distance:2,grounded:false,now:1900});
  assert.equal(device.sources.length,0);
  audio.update({}, {distance:1,now:2200});audio.update({}, {distance:.4,now:2234});
  assert.equal(device.sources.length,1);device.context.currentTime=.1;
  audio.update({}, {distance:1.4,now:2400});assert.equal(device.sources.length,1);
  device.context.currentTime=.5;audio.update({}, {distance:.1,now:2600});assert.equal(device.sources.length,2);
  audio.stop();assert.ok(device.sources.every(x=>x.stopped));
});

test('unavailable Web Audio or local storage does not disrupt a visit',async()=>{
  const audio=createGuestAudio({getStorage:()=>{throw Error('blocked storage');},makeContext:()=>{throw Error('unavailable audio');}});
  assert.equal(await audio.unlock(),false);
  assert.doesNotThrow(()=>audio.update(riverEye,{distance:2}));
  assert.equal(audio.play('mine'),false);
  assert.doesNotThrow(()=>audio.setMuted(true,true));
  assert.doesNotThrow(audio.stop);
});
