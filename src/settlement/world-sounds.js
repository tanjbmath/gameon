import {createGeneratedSoundBank} from './generated-world-sounds.js';
import { duckQuack } from './duck-quack.js';
import {landmarkSoundNames,landmarkSoundSamples} from './landmark-sounds.js';

// Deterministic one-shots. No loops or network fetches.
const sounds=Object.freeze({
  chop:[.24,225,510,16,.44,.52],
  mine:[.28,1360,2245,13,.38,.48],
  hammer:[.17,248,690,22,.38,.56],
  till:[.22,96,240,18,.78,.28],
  water:[.41,0,0,6.2,.74,.24],
  saw:[.20,0,0,11,.62,.36],
  paving:[.19,145,365,20,.56,.34],
  crate:[.21,118,242,19,.48,.22],
  wagon:[.36,454,878,9,.19,.42],
  train:[.38,370,494,8,.10,.30],
  duck:null, // Embedded recorded one-shot; see duck-quack.js.
  gift:[.42,784,1319,8,.18,.50],
  kite:[.38,0,0,6,.98,.26],
  pollinator:[.38,132,262,9,.18,.24],
  prism:[.41,740,1245,9,.13,.44],
  splash:[.39,0,0,6.8,.90,.38],
  bobber:[.31,295,540,9.5,.10,.22],
  catch:[.42,587,880,6.8,.22,.32],
  step:[.12,86,185,34,.78,.28],
  shear:[.22,0,0,14,.94,.62],
  door:[.25,142,320,14,.46,.34],
});
// Original restaurant foley: all short, lazy-generated one-shots. Separate
// seed bank keeps every existing cue waveform byte-for-byte unchanged.
const restaurantLengths=Object.freeze({
  foodFlour:.31,foodPour:.35,foodEggCrack:.26,foodCarrot:.19,
  foodSizzle:.43,foodReady:.43,foodPlate:.23,cropPlant:.24,
  cropHarvest:.32,eggCollect:.21,millGrind:.40,foodWaterFill:.41,
});
export const restaurantSoundNames=Object.freeze(Object.keys(restaurantLengths));
export const soundNames=Object.freeze([...Object.keys(sounds),...landmarkSoundNames,...restaurantSoundNames]);

function restaurantSoundSamples(kind,rate){
  const duration=restaurantLengths[kind],samples=new Float32Array(Math.round(duration*rate));
  let seed=0xa41de52b+restaurantSoundNames.indexOf(kind)*1723,lo=0,mid=0,superLow=0;
  const attack=(q,d)=>Math.max(0,Math.min(1,q/d));
  const hit=(t,start,decay,rise=.002)=>{
    const q=t-start;return q<0?0:attack(q,rise)*Math.exp(-q*decay);
  };
  const bump=(t,start,dur)=>t>start&&t<start+dur?Math.sin(Math.PI*(t-start)/dur)**2:0;
  const bell=(t,start,hz,decay,amplitude)=>t<start?0:
    Math.sin(2*Math.PI*hz*(t-start))*hit(t,start,decay,.003)*amplitude;
  for(let i=0;i<samples.length;i++){
    const t=i/rate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const white=seed/2147483648-1;
    lo+=(white-lo)*Math.min(.8,3000/rate);
    mid+=(lo-mid)*Math.min(.62,1250/rate);
    superLow+=(mid-superLow)*Math.min(.5,440/rate);
    const high=white-lo,rustle=lo-mid,scrape=mid-superLow;
    let v=0;
    switch(kind){
      case 'foodFlour':
        // Soft powder falling in two puffs, with a quiet bag shake.
        v=(rustle*.72+scrape*.56+high*.07)*(bump(t,0,.27)*.83+bump(t,.12,.17)*.42)
          +scrape*hit(t,.014,36,.015)*.42;
        break;
      case 'foodPour':
        // Fluid rush + rounded droplets landing in the pan.
        v=(rustle*.56+scrape*.7)*bump(t,0,.32)*(.74+.26*Math.sin(t*93))
          +bell(t,.037,535,36,.14)+bell(t,.121,711,38,.11)+bell(t,.238,421,26,.10);
        break;
      case 'foodEggCrack':
        // A nutshell snap split into two small taps, then the yolk slip.
        v=(high*.57+rustle*.44)*hit(t,.004,103)
          +(high*.30+lo*.20)*hit(t,.056,84)
          +bell(t,.006,810,90,.15)+bell(t,.057,570,75,.11)
          +bell(t,.101,166,26,.29)+bell(t,.115,284,32,.16)
          +(scrape*.43+rustle*.20)*bump(t,.093,.13);
        break;
      case 'foodCarrot':
        // Firm, soft vegetable knock against the pan and a little bounce.
        v=bell(t,.009,145,36,.37)+bell(t,.012,410,48,.18)
          +bell(t,.079,226,45,.20)+rustle*hit(t,.008,64)*.38;
        break;
      case 'foodSizzle':
        // One airy, finite stir/simmer with sparse tiny bubbly pops.
        v=(rustle*.73+high*.22+scrape*.25)*bump(t,0,.41)*(.66+.34*Math.sin(t*94+Math.sin(t*30))**2)
          +(high*.31+rustle*.18)*(hit(t,.062,185)+hit(t,.144,160)+hit(t,.271,185)+hit(t,.337,165))
          +bell(t,.036,440,22,.10)+bell(t,.29,337,30,.08);
        break;
      case 'foodReady':
        // Short single, warm utensil bell with inharmonic resonances.
        v=bell(t,.004,960,10.7,.40)+bell(t,.004,1424,17,.12)
          +bell(t,.004,2138,23,.075)+rustle*hit(t,.004,64)*.11;
        break;
      case 'foodPlate':
        // Ceramic ring and a muted wooden-counter contact.
        v=bell(t,.003,1320,23,.24)+bell(t,.003,1877,31,.12)
          +bell(t,.003,238,35,.29)+rustle*hit(t,.004,72)*.18;
        break;
      case 'cropPlant':
        // Finger/shovel soil movement and a muted seed tap.
        v=bell(t,.015,109,30,.29)+bell(t,.107,167,44,.15)
          +(scrape*.61+rustle*.43)*bump(t,0,.21);
        break;
      case 'cropHarvest':
        // Roots lifting from earth, leaves brushing together at release.
        v=(rustle*.79+scrape*.48+high*.17)*(bump(t,.004,.20)+.64*bump(t,.125,.17))
          +bell(t,.055,118,34,.24)+bell(t,.159,192,41,.11);
        break;
      case 'eggCollect':
        // A quiet straw nest shuffle and light hollow egg tap.
        v=(rustle*.60+high*.16)*bump(t,0,.19)
          +bell(t,.047,620,47,.20)+bell(t,.089,374,44,.13);
        break;
      case 'millGrind':
        // Rounded stone rasp, two crank strokes, faint wooden tick.
        v=(scrape*.89+rustle*.51)*(.78*bump(t,0,.23)+.84*bump(t,.17,.22))
          +bell(t,.03,159,32,.15)+bell(t,.22,144,31,.15)
          +rustle*hit(t,.195,47)*.18;
        break;
      case 'foodWaterFill':
        // Jug filling: lower hollow stream, three short rising bubbles.
        v=(scrape*.77+rustle*.49)*bump(t,0,.39)*(.75+.25*Math.sin(t*73))
          +bell(t,.037,255,25,.20)+bell(t,.138,336,27,.14)+bell(t,.268,420,29,.11);
        break;
    }
    // No clicks from either edge; maintain a gentle margin below clipping.
    const fade=attack(t,.003)*attack(duration-t,.024);
    samples[i]=Math.max(-.75,Math.min(.75,v*fade));
  }
  return samples;
}
export function soundSamples(kind,rate=22050){
  if(Object.hasOwn(restaurantLengths,kind))return restaurantSoundSamples(kind,rate);
  if(!Object.hasOwn(sounds,kind))return landmarkSoundSamples(kind,rate);
  if(kind==='duck')return duckQuack(rate);
  const [length,body,accent,decay,grit,damping]=sounds[kind];
  const samples=new Float32Array(Math.round(length*rate));
  const seed=0x5c011+soundNames.indexOf(kind)*433;
  let rng=seed, low=0, slow=0, mid=0, phaseA=0, phaseB=0;
  const clampSample=v=>Math.max(-.95,Math.min(.95,v));
  const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/2147483648-1;};
  const addDroplets=(events)=>{
    for(const [start,dur,f0,f1,amp] of events){
      const i0=Math.round(start*rate), n=Math.round(dur*rate);
      let ph=0;
      for(let k=0;k<n && i0+k<samples.length;k++){
        const u=k/n, freq=f0+(f1-f0)*u;
        ph+=2*Math.PI*freq/rate;
        samples[i0+k]=clampSample(samples[i0+k]+Math.sin(ph)*amp*Math.sin(Math.PI*Math.pow(u,.45))*Math.exp(-u*2.2));
      }
    }
  };
  const addGrains=(events)=>{
    let grng=(seed^0x9e3779b)>>>0;
    for(const [start,dur,amp,bright] of events){
      const i0=Math.round(start*rate), n=Math.round(dur*rate);
      let gl=0;
      for(let k=0;k<n && i0+k<samples.length;k++){
        grng=(Math.imul(grng,1664525)+1013904223)>>>0;
        const w=grng/2147483648-1;
        gl+=(w-gl)*bright;
        const u=k/n;
        const env=Math.min(1,u/.08)*Math.exp(-u*4.6);
        samples[i0+k]=clampSample(samples[i0+k]+(bright>.5?w-gl:gl)*amp*env);
      }
    }
  };
  for(let i=0;i<samples.length;i++){
    const t=i/rate;
    const raw=rand();
    low+=(raw-low)*damping;
    mid+=(low-mid)*.24;
    slow+=(mid-slow)*.095;
    const high=raw-low;
    const air=kind==='water'?(low-slow)*(.68+.32*Math.sin(t*86+Math.sin(t*29))):
      kind==='saw'?(low-mid)*(.68+.32*Math.sin(t*135*2*Math.PI)):
      kind==='splash'?(low-slow)*(.66+.34*Math.sin(t*58+Math.sin(t*21))):
      kind==='shear'?high*(.55+.45*Math.sin(t*115)):
      low;
    const edge=2*Math.PI*t;
    let tone=body?(Math.sin(body*edge)*.67+Math.sin(accent*edge)*.30*Math.exp(-t*18)):0;
    let shape=1;
    const rise=Math.min(1,t/(kind==='water'?.030:kind==='saw'?.016:.002));
    const tail=Math.min(1,(length-t)/.028);

    if(kind==='chop'){
      // Heavy axe bite + hollow pitch-dropping trunk thud + crisp bark crack + wood body tail.
      const fDrop=body*(.42+.58*Math.exp(-t*38));
      phaseA+=2*Math.PI*fDrop/rate;
      phaseB+=2*Math.PI*(accent*(.84+.16*Math.exp(-t*22)))/rate;
      const thud=.82*Math.sin(phaseA)*Math.exp(-t*19);
      const hollow=.30*Math.sin(phaseB)*Math.exp(-t*48);
      const bite=t<.016?high*Math.exp(-t*115)*.92:0;
      const bodyAir=(low-slow)*Math.exp(-t*26)*.45;
      samples[i]=clampSample((thud+hollow+bite+bodyAir)*rise*tail);
      continue;
    }else if(kind==='mine'){
      // Hard steel-on-granite strike + detuned forged pickaxe ring + deep rock impact.
      const ring=.44*Math.sin(body*edge)*Math.exp(-t*12.5)
        +.30*Math.sin(accent*edge)*Math.exp(-t*19)
        +.19*Math.sin(3190*edge)*Math.exp(-t*30)
        +.11*Math.sin(4120*edge)*Math.exp(-t*44);
      const strike=t<.012?high*Math.exp(-t*140)*.82:0;
      phaseA+=2*Math.PI*(155*Math.exp(-t*28)+88)/rate;
      const stoneThud=.28*Math.sin(phaseA)*Math.exp(-t*28);
      const dust=(low-mid)*Math.exp(-t*17)*.34;
      samples[i]=clampSample((ring+strike+stoneThud+dust)*rise*tail);
      continue;
    }else if(kind==='hammer'){
      // Punchy mallet knock + hollow wooden plank + tiny nail ping.
      phaseA+=2*Math.PI*(body*(.62+.38*Math.exp(-t*36)))/rate;
      const knock=.76*Math.sin(phaseA)*Math.exp(-t*26);
      const plank=.28*Math.sin(accent*edge)*Math.exp(-t*42);
      const nail=.14*Math.sin(1680*edge)*Math.exp(-t*34);
      const snap=t<.012?high*Math.exp(-t*150)*.62:0;
      samples[i]=clampSample((knock+plank+nail+snap)*rise*tail);
      continue;
    }else if(kind==='till'){
      // Shovel soil entry thud + gritty granular earth scrape.
      phaseA+=2*Math.PI*(118*Math.exp(-t*18)+64)/rate;
      const thump=.48*Math.sin(phaseA)*Math.exp(-t*22);
      const scrape=(mid-slow+high*.35)*Math.min(1,t/.022)*Math.exp(-t*13)*.82;
      samples[i]=clampSample((thump+scrape)*rise*tail);
      continue;
    }else if(kind==='water'){
      // Natural pouring liquid rush with gentle oscillating stream flow.
      const pour=(air*.85+(low-mid)*.45)*Math.min(1,t/.032)*Math.exp(-t*5.4);
      samples[i]=clampSample(pour*rise*tail);
      continue;
    }else if(kind==='saw'){
      // Authentic rhythmic push-stroke teeth rasp + resonant wooden board hum.
      const stroke=Math.sin(Math.PI*Math.min(1,t/length));
      const teeth=.62+.38*Math.sin(t*2*Math.PI*48);
      const rasp=((low-mid)*.82+high*.30)*teeth;
      const board=.16*Math.sin(285*edge+Math.sin(t*2*Math.PI*48)*.4);
      samples[i]=clampSample((rasp+board)*stroke*.88*rise*tail);
      continue;
    }else if(kind==='paving'){
      // Heavy stone slab set down + mortar/gravel settle.
      phaseA+=2*Math.PI*(165*Math.exp(-t*24)+78)/rate;
      const clunk=.78*Math.sin(phaseA)*Math.exp(-t*22);
      const gravel=(low-mid+high*.28)*Math.exp(-t*19)*.56;
      samples[i]=clampSample((clunk+gravel)*rise*tail);
      continue;
    }else if(kind==='crate'){
      // Hollow wooden box thump + subtle bounce.
      const q=t-.068;
      phaseA+=2*Math.PI*(body*(.80+.20*Math.exp(-t*22)))/rate;
      const hit1=(.66*Math.sin(phaseA)+.24*Math.sin(accent*edge))*Math.exp(-t*24);
      const hit2=q>0?(.28*Math.sin(body*.94*2*Math.PI*q)+.12*Math.sin(accent*1.08*2*Math.PI*q))*Math.exp(-q*30)*Math.min(1,q/.003):0;
      const dust=(low-slow)*.28*Math.exp(-t*20);
      samples[i]=clampSample((hit1+hit2+dust)*rise*tail);
      continue;
    }else if(kind==='splash'){
      // Authentic upward-swooping cavity plop + frothy splash spray.
      const plopFreq=t<.045?130+180*(t/.045):310*Math.exp(-(t-.045)*14)+95;
      phaseA+=2*Math.PI*plopFreq/rate;
      const plop=.46*Math.sin(phaseA)*Math.exp(-t*14);
      const spray=(air*.86+high*.24)*Math.min(1,t/.012)*Math.exp(-t*6.8);
      samples[i]=clampSample((plop+spray)*rise*tail);
      continue;
    }else if(kind==='bobber'){
      // Realistic double wet hollow bubble bloop.
      const q=t-.118;
      phaseA+=2*Math.PI*(body*(1+.92*Math.min(1,t/.07)))/rate;
      const b1=.60*Math.sin(phaseA)*Math.exp(-t*24)*Math.min(1,t/.005);
      let b2=0;
      if(q>0){
        phaseB+=2*Math.PI*(accent*(1+.74*Math.min(1,q/.065)))/rate;
        b2=.64*Math.sin(phaseB)*Math.exp(-q*20)*Math.min(1,q/.005);
      }
      const ripple=(low-slow)*.20*Math.exp(-t*11);
      samples[i]=clampSample((b1+b2+ripple)*rise*tail);
      continue;
    }else if(kind==='catch'){
      // Brisk wet splash + warm marimba-like ascending fifth.
      const q=t-.105;
      const n1=(.40*Math.sin(body*edge)+.14*Math.sin(body*2*edge)*Math.exp(-t*18))*Math.exp(-12*t);
      const n2=q>0?(.48*Math.sin(accent*2*Math.PI*q)+.16*Math.sin(accent*4*Math.PI*q)*Math.exp(-q*16))*Math.min(1,q/.006)*Math.exp(-9.5*q):0;
      const wash=(low-slow)*.46*Math.exp(-t*9.5);
      samples[i]=clampSample((n1+n2+wash)*rise*tail);
      continue;
    }else if(kind==='step'){
      // Soft heel-toe grass/dirt footstep.
      const q=t-.028;
      phaseA+=2*Math.PI*(95*Math.exp(-t*32)+56)/rate;
      const heel=.48*Math.sin(phaseA)*Math.exp(-t*42);
      const brush=q>0?(mid-slow+high*.30)*Math.exp(-q*38)*.72:0;
      samples[i]=clampSample((heel+brush)*rise*tail);
      continue;
    }else if(kind==='shear'){
      // Crisp double steel shear snick + soft wool rustle.
      const snip1=Math.exp(-((t-.034)**2)/.00028);
      const snip2=Math.exp(-((t-.122)**2)/.00034);
      const metal=(high*.9+Math.sin(3420*edge)*.12*snip1+Math.sin(3180*edge)*.10*snip2);
      samples[i]=clampSample(metal*(.10+snip1*.85+snip2*.76)*rise*tail);
      continue;
    }else if(kind==='door'){
      // Brass latch click + low hollow timber door thud + subtle hinge creak.
      const latch=t<.024?high*Math.exp(-t*130)*.72:0;
      const knock=t>.062?(.54*Math.sin(body*2*Math.PI*(t-.062))+.18*Math.sin(accent*2*Math.PI*(t-.062)))*Math.exp(-(t-.062)*26):0;
      const creak=t>.09&&t<.19?Math.sin(2*Math.PI*(390+50*Math.sin(t*52))*(t-.09))*.07*Math.sin(Math.PI*(t-.09)/.10):0;
      samples[i]=clampSample((latch+knock+creak+(low-slow)*.26)*rise*tail);
      continue;
    }else if(kind==='gift'||kind==='prism'){
      const hop=kind==='gift'?.092:.13, q=t-hop;
      tone=.38*Math.sin(body*edge)*Math.exp(-14*t)+(q>0?
        .54*Math.min(1,q/.008)*Math.sin(accent*2*Math.PI*q)*Math.exp(-12*q):0);
    }else if(kind==='train'){
      shape=Math.min(1,t/.045)*(.72+.28*Math.sin(t*22));
    }else if(kind==='kite'){
      shape=Math.min(1,t/.09)*(.64+.36*Math.sin(t*49)**2);
    }else if(kind==='pollinator'){
      shape=Math.min(1,t/.08)*(.53+.47*Math.sin(t*43)**2);
    }
    samples[i]=clampSample((air*grit+tone*(1-grit))*shape*rise*tail*Math.exp(-decay*t));
  }

  // Secondary micro-textures give impacts organic physical realism.
  if(kind==='chop'){
    addGrains([[.014,.024,.36,.72],[.039,.028,.24,.64],[.078,.020,.14,.58]]);
  }else if(kind==='mine'){
    // Scattered falling stone pebbles after pickaxe strike.
    addGrains([[.042,.016,.28,.80],[.089,.014,.22,.84],[.136,.018,.16,.76],[.184,.014,.11,.82]]);
  }else if(kind==='till'){
    addGrains([[.052,.030,.18,.42],[.106,.024,.13,.38]]);
  }else if(kind==='water'){
    addDroplets([
      [.045,.020,560,1040,.13],[.095,.018,740,1260,.11],[.152,.024,520,980,.12],
      [.212,.019,820,1380,.09],[.274,.022,600,1120,.08],
    ]);
  }else if(kind==='splash'){
    addDroplets([
      [.085,.022,640,1280,.12],[.148,.018,780,1460,.10],[.215,.024,540,1040,.08],[.285,.016,860,1520,.06],
    ]);
  }else if(kind==='paving'){
    addGrains([[.058,.026,.22,.62],[.104,.022,.14,.58]]);
  }
  return samples;
}

export function screenSound(x,y,span){
  if(![x,y,span].every(Number.isFinite)||Math.abs(x)>1||Math.abs(y)>1)return null;
  return {volume:(1-.52*Math.max(Math.abs(x),Math.abs(y)))*
    Math.max(.25,Math.min(1,(68-span)/32)),pan:x*.72};
}

// A moment can sound once, inside a limited window. If the camera or
// mixer refuses it, retry while the moment is still playing nearby.
export function createMomentCue(){
  let played=null;
  return (id,age,window,play)=>{
    if(id==null||id===played||!Number.isFinite(age)||age<0||age>=window)return false;
    if(!play())return false;
    played=id;
    return true;
  };
}

export function createWorldSounds(getContext,enabled){
  const buffers=new Map(), voices=new Set(), recent=new Map(), scoped=new Map();
  let context,last=-Infinity,variation=0;
  const generated=createGeneratedSoundBank();
  function prepare(){
    if(!enabled())return Promise.resolve();
    const ctx=getContext();
    if(!ctx||ctx.state!=='running')return Promise.resolve();
    return generated.preload(ctx);
  }
  function play(kind,{volume=1,pan=0,tag,rate}={}){
    if(!enabled()||!soundNames.includes(kind)||!Number.isFinite(volume)||volume<=0)return false;
    const next=getContext();
    if(!next||next.state!=='running')return false;
    if(context!==next){stop();buffers.clear();recent.clear();last=-Infinity;context=next;generated.reset(next);void prepare();}
    const now=context.currentTime;
    if(tag!=null&&scoped.has(tag))return false;
    if(voices.size>=3||now-last<.095||now-(recent.get(kind)??-Infinity)<(kind==='saw'?.31:.24))return false;
    if(!buffers.has(kind)){
      const sampleRate=22050,samples=soundSamples(kind,sampleRate);
      const buffer=context.createBuffer(1,samples.length,sampleRate);
      buffer.getChannelData(0).set(samples);
      buffers.set(kind,buffer);
    }
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=generated.get(kind)??buffers.get(kind);
    if(source.playbackRate){
      const subtle=['chop','mine','hammer','till','step','saw','paving','crate'].includes(kind);
      const stepJitter=subtle?1+((variation++%5)-2)*.03:1;
      source.playbackRate.value=Number.isFinite(rate)?Math.max(.5,Math.min(2,rate)):stepJitter;
    }
    gain.gain.value=.30*Math.min(1,volume);
    source.connect(gain);
    let panner;
    if(typeof context.createStereoPanner==='function'){
      panner=context.createStereoPanner();
      panner.pan.value=Number.isFinite(pan)?Math.max(-1,Math.min(1,pan)):0;
      gain.connect(panner).connect(context.destination);
    }else gain.connect(context.destination);
    source.onended=()=>{
      voices.delete(source);
      if(scoped.get(tag)?.source===source)scoped.delete(tag);
    };
    if(tag!=null)scoped.set(tag,{source,gain,panner});
    voices.add(source);last=now;recent.set(kind,now);source.start();
    return true;
  }
  function track(tag,mix){
    const entry=scoped.get(tag);
    if(!entry)return;
    const {source,gain,panner}=entry;
    const now=context.currentTime;
    if(!mix||!enabled()){
      scoped.delete(tag);voices.delete(source);
      if(typeof gain.gain.setTargetAtTime==='function'){
        gain.gain.setTargetAtTime(0,now,.018);
        source.stop(now+.07);
      }else source.stop();
      return;
    }
    const tune=(param,value)=>{
      if(!param)return;
      if(typeof param.setTargetAtTime==='function')param.setTargetAtTime(value,now,.055);
      else param.value=value;
    };
    tune(gain.gain,.30*Math.min(1,mix.volume));
    tune(panner?.pan,mix.pan);
  }
  function stop(){
    for(const voice of voices)voice.stop();
    voices.clear();scoped.clear();
  }
  return {play,stop,track,prepare};
}
