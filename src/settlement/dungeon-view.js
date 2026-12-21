import * as T from 'three';
import {buildStage} from './dungeon-stage.js';
import {attackPose} from './dungeon-motion.js';
import {addPose,drawDelivery,drawTrail,drawContact,drawCharge,drawFinisher,isClash,metalMoves} from './dungeon-contact.js';
import {drawHazards,drawDungeonMap} from './dungeon-hazards-view.js';
import {chargeSeconds,chargeHits,nearest,floorCount} from './dungeon.js';
import './dungeon-view.css';

const names={cave:'Crystal Cave',beach:'Pearl Coast',forest:'Fern Hollow'};
const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],
  KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]};
const clamp=(v,b)=>Math.min(b,Math.max(-b,v));
function overlay(c,d,stage,camera,w,h,reduced,trail) {
  const v=new T.Vector3(),scale=w/(2*camera.right);
  const project=(x,z,y=0)=>{
    v.set(x,y,z).project(camera);return {x:w*(v.x+1)/2,y:h*(1-v.y)/2};
  };
  c.clearRect(0,0,w,h);
  if(d.phase==='fight'){
    if(d.format===2)drawHazards(c,d,project,scale,reduced);
    const hero=d.party[0], actor=stage.actors.get(hero.id);
    if(hero.charge>0 && actor){
      const socket=actor.body.getObjectByName('handslotr');
      const weapon=socket?.children.find(n=>n.userData.chargePoint);
      if(weapon){
        const at=weapon.localToWorld(new T.Vector3(...weapon.userData.chargePoint));
        drawCharge(c,project(at.x,at.z,at.y),scale,1-hero.charge/chargeSeconds,hero.style,reduced);
      }
    }
    if(!reduced)for(const ally of d.party){
      const pose=attackPose(ally);
      if(!ally.hp||!pose||(!ally.windup&&!ally.charge))continue;
      const target=ally.charge?nearest(ally,d.enemies):d.enemies.find(u=>u.id===ally.windup.targetId);
      if(!target?.hp)continue;
      const socket=stage.actors.get(ally.id).body.getObjectByName('handslotr');
      const weapon=socket?.children.find(n=>n.userData.chargePoint);
      const at=weapon?weapon.localToWorld(new T.Vector3(...weapon.userData.chargePoint)):
        socket?.getWorldPosition(new T.Vector3());
      if(!at)continue;
      const enemy=stage.actors.get(target.id);
      const height=enemy.body.position.y+Math.min(enemy.height*.53,1.15);
      drawDelivery(c,pose.move,project(at.x,at.z,at.y),project(target.x,target.z,height),
        scale,(pose.prepare-.34)/.66);
    }
    const pose=attackPose(hero);
    if(!reduced&&hero.hp>0&&pose&&metalMoves.has(pose.move)&&actor) {
      const socket=actor.body.getObjectByName('handslotr');
      const weapon=socket?.children.find(n=>n.userData.strikeEdge);
      if(weapon){
        const [base,tip]=weapon.userData.strikeEdge.map(point=>weapon.localToWorld(new T.Vector3(...point)));
        addPose(trail,d.time,pose.move,base,tip);
      }
    }
    if(!reduced)drawTrail(c,trail,project,d.time);
    const candidates=[...d.party,...d.enemies];
    for(const e of d.effects) {
      if(e.kind.endsWith('-impact') || drawFinisher(c,e,project,scale,reduced))continue;
      const target=e.targetId?d.enemies.find(p=>p.id===e.targetId):candidates.find(p=>Math.abs(p.x-e.x)<.34&&Math.abs(p.z-e.z)<.34&&(e.enemy?d.party.includes(p):!!p.kind));
      const hit=target&&{r:target.r,height:stage.actors.get(target.id)?.height??1.2};
      drawContact(c,e,project,scale,{target:hit,clash:metalMoves.has(e.kind)&&d.effects.some(other=>isClash(e,other)),reduced});
    }
  }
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
      if(d.format===2)continue;
      const ang=Math.atan2(y-h*.5,x-w*.5);
      const r=Math.min((w*.5-16)/Math.abs(Math.cos(ang)),(h*.5-76)/Math.abs(Math.sin(ang)));
      c.save();c.translate(w*.5+r*Math.cos(ang),h*.5+r*Math.sin(ang));c.rotate(ang);
      c.beginPath();c.moveTo(7,0);c.lineTo(-4,-6);c.lineTo(-4,6);c.closePath();
      c.strokeStyle='#57253a';c.lineWidth=3;c.stroke();c.fillStyle='#ff9366';c.fill();c.restore();continue;
    }
    if(d.phase!=='fight')continue;
    if(!enemy&&!unit.hero&&unit.hp===unit.maxHp)continue;
    const top=unit.boss?Math.max(94,y-9):y-(unit.hero?17:9);
    c.beginPath();c.roundRect(x-width/2,top,width,7,4);c.fillStyle='#262237';c.fill();
    c.beginPath();c.roundRect(x-width/2+1.5,top+1.5,(width-3)*unit.hp/unit.maxHp,4,2);
    c.fillStyle=unit.hit>0?'#ffffff':enemy?'#ff7066':unit.hero?'#8aff71':'#6eeeff';c.fill();
    if(unit.hero&&d.format===2){
      const charged=unit.chargeHits===chargeHits,step=45/chargeHits;
      c.fillStyle='#262237';
      c.beginPath();c.roundRect(x-24,top+6,48,6,3);c.fill();
      for(let i=0;i<chargeHits;i++){
        c.fillStyle=charged?'#fff1a1':i<unit.chargeHits?'#ffc356':'#625771';
        c.fillRect(x-22+i*step,top+7.5,step-1.2,3);
      }
    }
    if(unit.boss) {
      c.font='600 15px Fredoka, sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#351f39';
      c.strokeText(unit.name,x,top-5);c.fillStyle='#fff1b3';c.fillText(unit.name,x,top-5);
    }
  }
  if(d.format===2&&d.phase==='fight')drawDungeonMap(c,d,w,h);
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
  const trail=[],keys=new Set(),events=new AbortController(),listeners={signal:events.signal};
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
      'End this trip?<p>Your team goes home without the treasure.</p>'+button('pause','Keep exploring')+button('retreat','End trip'):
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
    const id=[d.theme,d.seed,d.floor,d.format].join('/');
    if(id!==room){
      stage?.dispose();stage=buildStage(d,assets);room=id;phase=null;cx=undefined;trail.length=0;
      $('.raid-top span').textContent=names[d.theme];
      $('.raid-top b').textContent='Floor '+d.floor+' / '+floorCount(d);
    }
    if(w!==root.clientWidth||h!==root.clientHeight) {
      w=root.clientWidth;h=root.clientHeight;
      const ratio=Math.min(devicePixelRatio,2);
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      c.setTransform(ratio,0,0,ratio,0,0);
      camera.right=Math.max(d.format===2?6.65:5.15,(d.format===2?8.1:7.9)*w/h);camera.left=-camera.right;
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
    const x=clamp(focus.x,Math.max(0,d.map.width/2+1-camera.right)),z=clamp(focus.z-.95,Math.max(0,d.map.depth/2+4-camera.top*1.25));
    const k=cx===undefined||reduced?1:1-Math.exp(-dt*12);
    cx=T.MathUtils.lerp(cx??x,x,k);cz=T.MathUtils.lerp(cz??z,z,k);
    camera.position.set(cx,24,cz+18);camera.lookAt(cx,0,cz);
    stage.tick(d,dt,reduced);
    renderer.render(stage.scene,camera);overlay(c,d,stage,camera,w,h,reduced,trail);
  }
  return {render,input,get paused(){return paused},destroy(){
    events.abort();stage?.dispose();root.remove();
  }};
}
