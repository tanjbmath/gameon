import * as T from 'three';
import {buildStage} from './dungeon-stage.js';
import './dungeon-view.css';

const names={cave:'Crystal Cave',beach:'Pearl Coast',forest:'Fern Hollow'};
const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],
  KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]};
const clamp=(v,b)=>Math.min(b,Math.max(-b,v));
const paints={'crosscut':'#ffd366','step-cut':'#fff2a5','sun-arc':'#ffad47','star-bolt':'#a396ff',orbit:'#9fe8ff','thorn-ring':'#65ffab','guard-break':'#efa8ff',sweep:'#ffc278','tidal-thrust':'#3de3ee',slash:'#ffce54',bolt:'#b1efff',nova:'#ff8424',vine:'#47ff90',tide:'#36ddff',slam:'#ff5467'};

// Fast 2D overlay: bursts and badges share one canvas, no extra WebGL pass.
function strike(c,e,project,scale) {
  const {x,y}=project(e.x,e.z,.68),a=project(e.fromX,e.fromZ,.8);
  const p=Math.min(1,e.age/e.duration),color=paints[e.kind];
  c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(y-a.y,x-a.x));
  c.scale(scale,scale);c.globalAlpha=Math.min(1,3*(1-p));
  const length=Math.hypot(a.x-x,a.y-y)/scale;
  c.strokeStyle=c.fillStyle=color;c.lineCap='round';
  c.shadowBlur=8;c.shadowColor=color;
  const k=e.kind;
  const crescent=(x,y,r,start,end,thickness)=>{
    r=Math.max(.05,r);
    c.beginPath();c.arc(x,y,r,start,end);c.arc(x,y,r*(1-thickness),end,start,true);
    c.closePath();c.fill();c.strokeStyle='#fff6d7';c.lineWidth=.025;c.stroke();
  };
  const line=(x1,y1,x2,y2,width)=>{
    c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  };
  if(k==='crosscut') {
    crescent(length*.43,0,length*.6, -.95+p,.38+p,.23);
    crescent(length*.43,0,length*.59,-.5-p,.83-p,.18);
  } else if(k==='step-cut') {
    for(let i=-1;i<=1;i++)line(length*.14+i*.21,-.44+i*.24,length*(.39+p*.67),i*.23,.08);
    crescent(length*.72,0,.69,-1.3+p*2,.31+p*2,.24);
  } else if(k==='sun-arc'||k==='sweep') {
    const r=k==='sweep'?Math.max(1,length*.76):Math.max(.83,length*.61);
    for(let i=0;i<2;i++)crescent(length*.4,i*.22,r-i*.17,p*4.2-2,p*4.2+1.3,.15);
  } else if(k==='guard-break') {
    const fall=-1.7*(1-p);
    line(length-.26,fall-.38,length+.15,fall+.34,.19);
    for(let i=-1;i<=1;i++)line(length,0,length+.79,i*.52,.08);
  } else if(k==='tidal-thrust'||k==='star-bolt') {
    const head=length*Math.min(1.15,.15+p*1.9),wide=k==='tidal-thrust';
    line(Math.max(0,head-(wide?1.45:.85)),0,head,0,wide?.22:.11);
    for(const side of [-1,1])line(Math.max(0,head-.78),side*.28,head,0,.06);
    c.save();c.translate(head,0);c.rotate(p*6);c.fillRect(-.15,-.15,.3,.3);c.restore();
  } else if(k==='orbit'||k==='thorn-ring') {
    const r=.16+p*(k==='orbit'?1.28:1.7);
    for(let i=0;i<6;i++){
      const turn=i*Math.PI/3+p*3;
      crescent(length,0,r,turn,turn+.42,.2);
      c.save();c.translate(length+r*Math.cos(turn),r*Math.sin(turn));c.rotate(turn);
      c.fillRect(-.07,-.12,.24,.14);c.restore();
    }
  } else if(e.kind==='slash') {
    const angle=(p-.5)*2.2;
    c.beginPath();c.arc(0,0,length,angle-1.24,angle+.52);
    c.arc(0,0,length*.85,angle+.52,angle-1.24,true);c.closePath();c.fill();
    c.strokeStyle='#fff6ce';c.lineWidth=.044;c.stroke();
  } else if(e.kind==='nova'||e.kind==='slam') {
    c.lineWidth=.13*(1-p)+.03;c.beginPath();
    c.arc(length,0,.12+p*(e.kind==='slam'?.62:1.6),0,Math.PI*2);c.stroke();
  } else if(e.kind==='vine') {
    for(const side of [-1,1]) {
      c.lineWidth=.075;c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(length/3,side*.9,length*.7,-side*.9,length,0);c.stroke();
      c.beginPath();c.arc(length*(1-p),side*.26*Math.sin(6*(1-p)),.11,0,Math.PI*2);c.fill();
    }
  } else {
    const head=(.34+p)*(length+(e.kind==='tide'?1.4:0));
    for(const side of e.kind==='tide'?[-1,0,1]:[0]) {
      c.lineWidth=.095;c.beginPath();c.moveTo(Math.max(0,head-1.3),0);c.lineTo(head,side*.22);c.stroke();
    }
  }
  c.translate(length,0);c.fillStyle='#fff9cf';
  for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.fillRect(.12+p*.57,-.047,.19,.085)}
  c.restore();
}

function overlay(c,d,stage,camera,w,h,reduced) {
  const v=new T.Vector3(),scale=w/(2*camera.right);
  const project=(x,z,y=0)=>{
    v.set(x,y,z).project(camera);return {x:w*(v.x+1)/2,y:h*(1-v.y)/2};
  };
  c.clearRect(0,0,w,h);
  if(!reduced&&d.phase==='fight')for(const e of d.effects)strike(c,e,project,scale);
  for(const unit of [...d.party,...d.enemies]) {
    if(unit.hp<=0)continue;
    const actor=stage.actors.get(unit.id),enemy=!!unit.kind;
    const {x,y}=project(unit.x,unit.z,actor.body.position.y+actor.height);
    if(unit.hero) {
      const foot=project(unit.x,unit.z);
      c.save();c.translate(foot.x,foot.y);c.scale(scale,scale*.8);
      c.lineWidth=.043;c.strokeStyle='#ffdf7f';c.beginPath();c.arc(0,0,.73,.08,Math.PI-.08);c.stroke();
      c.restore();
    }
    const width=unit.boss?76:unit.hero?48:enemy?27:23;
    if(enemy&&(x<9||x>w-9||y<64||y>h-14)) {
      const ang=Math.atan2(y-h*.5,x-w*.5);
      const r=Math.min((w*.5-16)/Math.abs(Math.cos(ang)),(h*.5-76)/Math.abs(Math.sin(ang)));
      c.save();c.translate(w*.5+r*Math.cos(ang),h*.5+r*Math.sin(ang));c.rotate(ang);
      c.beginPath();c.moveTo(7,0);c.lineTo(-4,-6);c.lineTo(-4,6);c.closePath();
      c.strokeStyle='#57253a';c.lineWidth=3;c.stroke();c.fillStyle='#ff9366';c.fill();c.restore();continue;
    }
    if(d.phase!=='fight')continue;
    if(!enemy&&!unit.hero&&unit.hp===unit.maxHp)continue;
    const top=y-(unit.hero?17:9);
    c.beginPath();c.roundRect(x-width/2,top,width,7,4);c.fillStyle='#262237';c.fill();
    c.beginPath();c.roundRect(x-width/2+1.5,top+1.5,(width-3)*unit.hp/unit.maxHp,4,2);
    c.fillStyle=unit.hit>0?'#ffffff':enemy?'#ff7066':unit.hero?'#8aff71':'#6eeeff';c.fill();
    if(unit.boss) {
      c.font='600 15px Fredoka, sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#351f39';
      c.strokeText(unit.name,x,top-5);c.fillStyle='#fff1b3';c.fillText(unit.name,x,top-5);
    }
  }
}

// Uses the existing canvas, preloaded artwork and the simulation's single clock.
// No combat mutations, timers, network reads or private reward state live here.
export function mountDungeon({assets,renderer,onExit,onNext,onLoot,onRetreat}) {
  const root=document.createElement('div');
  root.className='expedition-play';root.setAttribute('role','dialog');root.setAttribute('aria-label','Dungeon');
  root.innerHTML=`<canvas aria-hidden="true"></canvas>
    <div class="raid-top"><button class="plate" data-do="pause" aria-label="Pause dungeon"><i class="raid-pause"></i></button>
      <div class="plate"><span></span><b></b></div>
      <div class="plate" data-foes></div></div>
    <div class="raid-stick"><i></i></div>
    <div class="raid-prompt" aria-live="polite"></div>
    <div class="raid-curtain" hidden><div class="plate"></div></div>`;
  document.body.append(root);
  const $=s=>root.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d');
  const stick=$('.raid-stick'),knob=$('.raid-stick i'),prompt=$('.raid-prompt'),menu=$('.raid-curtain');
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const keys=new Set(),events=new AbortController(),listeners={signal:events.signal};
  let pointer=null,dx=0,dz=0,stage,room,phase,paused=false,w,h,cx,cz;
  const reset=()=>{
    pointer=null;keys.clear();dx=dz=0;
    stick.removeAttribute('style');knob.removeAttribute('style');stick.classList.remove('dragging');
  };
  const button=(name,text)=>'<button data-do="'+name+'">'+text+'</button>';
  function pause(mode) {
    paused=!!mode;menu.hidden=!paused;reset();
    if(!paused){$('[data-do="pause"]').focus();return}
    $('.raid-curtain .plate').innerHTML=mode==='confirm'?
      'End this trip?<p>Your party returns without the chest.</p>'+button('pause','Keep exploring')+button('retreat','End trip'):
      'Dungeon paused'+button('resume','Continue')+button('town','Save & visit town')+button('confirm','End trip');
    $('.raid-curtain button').focus();
  }
  root.addEventListener('click',e=>{
    const action=e.target.closest('button')?.dataset.do;
    const actions={pause:()=>pause('menu'),resume:()=>pause(false),town:onExit,confirm:()=>pause('confirm'),
      retreat:onRetreat,next:onNext,loot:onLoot};
    if(action&&Object.hasOwn(actions,action))actions[action]();
  });
  root.addEventListener('pointerdown',e=>{
    if(paused||pointer||e.button!==0||e.target.closest('button')||phase!=='fight')return;
    pointer={id:e.pointerId,x:e.clientX,z:e.clientY};root.setPointerCapture(e.pointerId);
    stick.classList.add('dragging');stick.style.left=pointer.x+'px';stick.style.top=pointer.z+'px';
  });
  root.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer?.id)return;
    const x=e.clientX-pointer.x,z=e.clientY-pointer.z,length=Math.hypot(x,z);
    dx=length>4?x/Math.max(36,length):0;dz=length>4?z/Math.max(36,length):0;
    knob.style.transform='translate('+dx*36+'px,'+dz*36+'px)';
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    root.addEventListener(event,e=>{if(e.pointerId===pointer?.id)reset()});
  window.addEventListener('blur',reset,listeners);
  window.addEventListener('keydown',e=>{
    if(e.code==='Escape'&&!e.repeat){e.stopImmediatePropagation();pause(!paused);return}
    if(!Object.hasOwn(directions,e.code))return;
    e.preventDefault();e.stopImmediatePropagation();if(!paused)keys.add(e.code);
  },{capture:true,...listeners});
  window.addEventListener('keyup',e=>keys.delete(e.code),listeners);
  function input(){
    let x=dx,z=dz;
    for(const key of keys){x+=directions[key][0];z+=directions[key][1]}
    const m=Math.max(1,Math.hypot(x,z));
    return {x:x/m,z:z/m};
  }
  function render(d,dt=.016){
    const id=[d.theme,d.seed,d.floor].join('/');
    if(id!==room){
      stage?.dispose();stage=buildStage(d,assets);room=id;phase=null;cx=undefined;
      $('.raid-top span').textContent=names[d.theme];
      $('.raid-top b').textContent='Floor '+d.floor+' / 3';
    }
    if(w!==root.clientWidth||h!==root.clientHeight) {
      w=root.clientWidth;h=root.clientHeight;
      const ratio=Math.min(devicePixelRatio,2);
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      c.setTransform(ratio,0,0,ratio,0,0);
      camera.right=Math.max(5.15,7.9*w/h);camera.left=-camera.right;
      camera.top=camera.right*h/w;camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
    } else if(paused&&phase===d.phase)return;
    if(phase!==d.phase) {
      phase=d.phase;reset();
      stick.hidden=phase!=='fight';prompt.hidden=phase==='fight'||phase==='looted';
      prompt.innerHTML={fight:'',exit:button('next','Next floor  ›'),
        chest:button('loot','Open treasure chest'),defeat:'Party exhausted'+button('retreat','Return to town'),looted:''}[phase];
    }
    const count=d.enemies.filter(u=>u.hp>0).length,tag=count+' left';
    if($('[data-foes]').textContent!==tag)$('[data-foes]').textContent=tag;
    const focus=phase==='exit'?d.map.exit:phase==='chest'?d.map.chest:d.party[0];
    const x=clamp(focus.x,Math.max(0,9-camera.right)),z=clamp(focus.z-.95,Math.max(0,14-camera.top*1.25));
    const k=cx===undefined||reduced?1:1-Math.exp(-dt*12);
    cx=T.MathUtils.lerp(cx??x,x,k);cz=T.MathUtils.lerp(cz??z,z,k);
    camera.position.set(cx,24,cz+18);camera.lookAt(cx,0,cz);
    stage.tick(d,dt);
    renderer.render(stage.scene,camera);overlay(c,d,stage,camera,w,h,reduced);
  }
  return {render,input,get paused(){return paused},destroy(){
    events.abort();stage?.dispose();root.remove();
  }};
}
