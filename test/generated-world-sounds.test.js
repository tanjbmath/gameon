import test from 'node:test';
import assert from 'node:assert/strict';
import {createGeneratedSoundBank,generatedWorldSounds} from '../src/settlement/generated-world-sounds.js';
import {soundNames} from '../src/settlement/world-sounds.js';
test('generated manifest maps only existing actual game cue IDs',()=>{
  for(const [id,data] of Object.entries(generatedWorldSounds)){
    assert.ok(soundNames.includes(id),id);
    assert.ok(Buffer.from(data,'base64').length>100,id);
  }
});
test('generated bank progressively decodes, retains results, rejects corrupt clips and never queues event replay',async()=>{
  let active=0,peak=0,calls=0;
  const ctx={decodeAudioData:async data=>{
    active++;peak=Math.max(active,peak);calls++;
    await new Promise(r=>setTimeout(r,1));active--;
    if(new Uint8Array(data)[0]===0)throw Error('bad');
    return {duration:.3,kind:new Uint8Array(data)[0]};
  }};
  const bank=createGeneratedSoundBank({chop:'AQ==',mine:'Ag==',water:'AA==',door:'BA=='},2);
  await bank.preload(ctx);
  assert.equal(peak,2);
  assert.equal(bank.get('chop').kind,1);
  assert.equal(bank.get('water'),undefined);
  assert.equal(bank.get('door').kind,4);
  await bank.preload(ctx);assert.equal(calls,4);
});
test('context replacement discards stale asynchronous audio decodes',async()=>{
  let finish;
  const old={decodeAudioData:()=>new Promise(r=>{finish=r;})};
  const next={decodeAudioData:async()=>({duration:.2,tag:'current'})};
  const b=createGeneratedSoundBank({step:'AQ=='});
  const p=b.preload(old);await Promise.resolve();
  await b.preload(next);
  finish({duration:.2,tag:'old'});await p;
  assert.equal(b.get('step').tag,'current');
});

test('mixer uses the decoded generated clip for existing action events, never auto-replays late effects',async()=>{
  const {createWorldSounds}=await import('../src/settlement/world-sounds.js');
  let now=0,starts=0,selected;
  const node=()=>({connect:()=>node()});
  const ctx={state:'running',get currentTime(){return now},destination:{},
    decodeAudioData:async()=>({duration:.4,generated:true}),
    createBuffer:(_,len)=>({fallback:true,getChannelData:()=>new Float32Array(len)}),
    createBufferSource:()=>({...node(),start(){starts++;selected=this.buffer;},stop(){this.onended?.();}}),
    createGain:()=>({...node(),gain:{}})};
  let active=true;
  const mix=createWorldSounds(()=>ctx,()=>active);
  await mix.prepare();
  assert.equal(starts,0,'preload must not create or play a source');
  assert.equal(mix.play('chop'),true);
  assert.ok(selected.generated,'uses generated recording rather than fallback synthesis');
  mix.stop();now+=.5;active=false;
  assert.equal(mix.play('chop'),false);
  assert.equal(starts,1);
});
