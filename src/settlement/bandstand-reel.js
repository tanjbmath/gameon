import {showDuration} from './town-shows.js';

export const bandstandId='bandstand-reel';
const beat=.54;
const entry=[1.4,6.25], dance=[10.35,14.75];
const lastBeat=22.15;
const clamp=t=>Math.max(0,Math.min(t,1));
const ease=(age,a,b)=>{const u=clamp((age-a)/(b-a));return u*u*(3-2*u);};
const voices=[
  {x:-.55,z:.09,y:.69},
  {x:.55,z:.12,y:.73},
];

export function reelBeat(index,age,still=false){
  const v=voices[index], start=entry[index];
  const active=age>=start&&age<lastBeat&&!still;
  const rhythm=(age-start)/beat, step=Math.max(0,Math.floor(rhythm)), phase=rhythm-step;
  const lift=active?.32*Math.pow(Math.sin(Math.PI*phase),.8):.22;
  const bell=still?2:[1,3,0,2,4,2,0,3][step%8];
  return {active,accent:active?(1-ease(phase,0,.38)):0,
    x:v.x+(index?(bell-2)*.145:0),y:v.y+lift,z:v.z};
}

// Cast poses are presentation-only; no simulation citizen leaves a task.
export function bandstandPose(i,age,still=false){
  if(i<2){
    const sign=i?1:-1, start=i?4.75:.25;
    const arrived=still?1:ease(age,start,start+1.25);
    const exit=still?0:ease(age,24.65+i*.45,26.6+i*.65);
    return {
      x:sign*(.58+.63*(1-arrived+exit)),z:-.39-.14*(1-arrived+exit),
      facing:(1-arrived)*-sign*1.37+exit*sign*1.37, bob:0, lean:0,
      action:still?'idle':arrived<1||exit>0?'walk':age>=22.4&&age<23.8?'cheer':'idle',
      time:still?.45:age+i*.4,
      visible:still||age>=start&&age<27.2,
      mallet:still||arrived===1&&exit===0&&age<22.4?reelBeat(i,age,still):null,
    };
  }
  const j=i-2,sign=j?1:-1,start=j?7.6:4.3, turn=dance[j];
  const enter=still?1:ease(age,start,start+1.8),leave=still?0:ease(age,24.2+j*.45,27.05+j*.35);
  const energy=still?0:ease(age,turn,turn+.6)*(1-ease(age,lastBeat-.5,lastBeat+.3));
  const p=still?0:(age-turn)*Math.PI/(beat*2);
  const comeIn=ease(age,turn,turn+1.1);
  return {
    x:sign*(1.13+(1-enter+leave)*.36)-sign*.26*comeIn*energy+.19*Math.sin(p)*energy,
    z:1.13-(1-enter+leave)*.21+.11*Math.cos(p)*energy,
    bob:.082*Math.abs(Math.sin(p))*energy,lean:.12*Math.sin(p)*energy,
    facing:Math.atan2(-sign*1.03,-1.13)+sign*.96*energy+.59*Math.sin(p*.5)*energy,
    action:still?'idle':enter<1||leave>0?'walk':age>lastBeat&&age<24.05?'cheer':energy>.15?'walk':'idle',
    time:still?.45:energy>.15?(age-turn)*.94:age+j*.31,
    visible:still||age>=start&&age<Math.min(showDuration,27.35+j*.35),
  };
}

export function dressBandstand({stage,set,track,wheelShow,floor}){
  const gold='#e7b95c', cream='#fff1c8', teal='#457871', copper='#ab5943', bark='#593c40', claret='#8b484f';
  // The old painted wheel becomes the set's backdrop rather than the whole show.
  wheelShow(true);
  stage(p=>{
    for(let i=0;i<7;i++)p.box(i%2?'#bd8058':'#a76a52',(i-3)*.25,.024,.43,.244,.05,.27);
    for(const x of [-.85,.85])p.ball(gold,x,.09,.55,.048);
    const x=-.55,z=.09;
    p.cup(claret,x,.248,z,.265,.218,.48,12);
    p.cup(bark,x,.056,z,.254,.263,.092,12);
    p.cup(gold,x,.477,z,.287,.272,.059,12);
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9,b=a+.15;
      const at=(r,h,q)=>[x+r*Math.cos(q),h,z+r*Math.sin(q)];
      p.beam(cream,at(.254,.454,a),at(.225,.104,b),.014);
      p.ball(gold,...at(.266,.385,a),.023);
    }
    for(const u of [.27,.83])for(const d of [-.14,.34]){
      p.beam(bark,[u,.01,d],[u+(u<.55?.035:-.035),.45,d+.02],.039);
    }
    p.box(teal,.55,.448,.10,.79,.105,.50);
    p.box(bark,.55,.39,.355,.73,.086,.032);
    for(const u of [.24,.86])p.ball(gold,u,.453,.362,.026);
  });
  const drum=set(-.55,.489,.09,p=>p.cup(cream,0,.016,0,.254,.263,.032,14));
  drum.name='reel-drum-skin';
  track(drum,(m,t,age,still)=>{m.position.y=floor+.489-.021*reelBeat(0,age,still).accent;});
  const tones=['#e5ad59','#da8660','#89bd95','#8bb6bb','#c496ad'];
  for(let i=0;i<5;i++){
    const key=set(.55+(i-2)*.145,.506,.114,p=>{
      p.box(tones[i],0,.025,0,.118,.049,.37-i*.034);
      for(const z of [-1,1])p.ball(cream,0,.051,z*(.125-i*.012),.016,.009,.016);
    });
    key.name='reel-tone-bar';
    track(key,(m,t,age,still)=>{
      const note=reelBeat(1,age,still);
      m.position.y=floor+.506-(Math.abs(note.x-(.55+(i-2)*.145))<.01?.024*note.accent:0);
    });
  }
  for(let i=0;i<2;i++){
    const color=i?'#e2ba65':'#78b9a7';
    const note=set(0,0,0,p=>{
      p.ball(bark,0,0,.003,.085,.059,.034);
      p.beam(bark,[.061,.014,.004],[.061,.208,.004],.025);
      p.ball(color,0,0,.030,.067,.045,.018);
      p.beam(color,[.061,.017,.034],[.061,.201,.034],.015);
      p.face(color,[.062,.207,.035],[.141,.143,.035],[.062,.160,.035]);
    });
    track(note,(m,t,age,still)=>{
      const base=(age-entry[i])/(beat*3);
      const u=base-Math.floor(base);
      m.visible=!still&&base>=0&&age<lastBeat&&u<.59;
      if(!m.visible)return;
      const rise=u/.59, direction=i?1:-1;
      m.position.set(voices[i].x+direction*rise*.24,1.27+rise*.61,.20-.17*rise);
      m.rotation.y=.11+direction*.15;m.rotation.z=direction*rise*.15;
      m.scale.setScalar(.82*Math.sin(Math.PI*rise));
    });
  }

}
