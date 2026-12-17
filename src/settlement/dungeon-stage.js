import {attackPose,clipPhase} from './dungeon-motion.js';
import {stance} from './dungeon-expanse.js';
import {chargeSeconds} from './dungeon.js';
import * as T from 'three';
import {randomSource} from './landscape.js';
import {assetObject} from '../view/models.js';
import {fitHeroGear} from './hero-gear-view.js';

// One hand-painted-texture pass per room (never per frame). Coordinates and
// the obstacle centres come from the simulation, not a second collision map.
function paintFloor(map,theme,random,props) {
  const cave=theme==='cave', beach=theme==='beach';
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d'), w=map.width/2,h=map.depth/2;
  const sw=Math.max(32,map.width+12),sh=Math.max(32,map.depth+12);
  c.translate(512,512);c.scale(1024/sw,1024/sh);
  function pool(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  c.fillStyle=beach?'#2188ab':cave?'#1b233c':'#385839';
  c.fillRect(-sw/2,-sh/2,sw,sh);
  function edge(pad) {
    c.beginPath();
    for(let i=0;i<240;i++) {
      const a=i*Math.PI/120, x=Math.cos(a), z=Math.sin(a);
      const k=1/Math.max(Math.abs(x),Math.abs(z)), ripple=.09*Math.sin(29*a)+.13*Math.cos(11*a);
      c.lineTo(x*k*(w+pad+ripple),z*k*(h+pad+ripple));
    }
    c.closePath();
  }
  const bands=beach?['#28a9bb','#5edbce','#c2f8e4','#fffbce','#efd18e']:
    cave?['#17243d','#242750','#343960','#474b75','#494b71']:['#417244','#539449','#7cb454','#8fc659','#abca64'];
  bands.forEach((color,i)=>{edge([3.1,1.6,.75,.46,.2][i]);c.fillStyle=color;c.fill()});
  c.save();c.clip();
  for(let i=0;i<(map.entry?220:115);i++){
    pool((random()-.5)*(map.entry?map.width:20),(random()-.5)*(map.entry?map.depth:23),1+random()*4,
      random()<.4?(cave?'#94c4ff45':'#ffedab52'):beach?'#cc82372a':cave?'#22234c3d':'#15783e48');
  }
  if(!beach) {
    // Rounded paving laid in staggered, broken rows down the old path.
    for(let i=-Math.ceil(h)-1;i<=h+1;i++) for(let j=-Math.ceil(w)-1;j<=w+1;j++) {
      const x=j+(i%2)*.5;
      if(!cave && Math.abs(x-1.8*Math.sin(i*.54))>random()*2+1) continue;
      if(random()<.19)continue;
      c.beginPath(); c.roundRect(x,i,.91+random()*.08,.92,.12+random()*.16);
      c.fillStyle=cave?'#2f345535':'#a27f3838';c.fill();
      c.translate(0,-.06);c.fillStyle=cave?(random()<.5?'#9093bf55':'#a69de848'):'#ffe2918a';c.fill();c.translate(0,.06);
    }
  }
  c.restore();
  for(let i=0;i<(map.entry?3600:1700);i++) {
    const x=(random()-.5)*(sw-2),z=(random()-.5)*(sh-2);
    const sea=beach&&(Math.abs(x)>w+1||Math.abs(z)>h+1);
    c.fillStyle=sea?'#c2fff780':random()<.6?'#fffcca67':'#2c284529';
    c.beginPath();c.ellipse(x,z,(sea?.22:.025)+random()*.07,.022+random()*.028,sea?0:random(),0,Math.PI*2);c.fill();
  }
  for(const p of props) {
    pool(p.x+.13*p.size,p.z+.1*p.size,p.size*.59,'#15123298');
    if(['glowcaps','sky-prism','flame'].includes(p.name))
      pool(p.x,p.z,2*p.size,p.name==='flame'?'#ffab4488':'#50fcffa0');
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

function placeScenery(d,scene,assets,owned) {
  const {map,theme}=d,cave=theme==='cave',beach=theme==='beach';
  const random=randomSource(d.floor*553+theme.length+(map.entry?d.seed:0));
  const props=[];
  function add(name,x,z,size,rotation=random()*Math.PI*2,tint='#ffffff') {
    if(assets[name]) props.push({name,x,z,size,rotation,tint});
  }
  const w=map.width/2,h=map.depth/2;
  const edging=map.entry?104:72;
  for(let i=0;i<edging;i++) {
    const a=Math.PI*2*i/edging,x=Math.cos(a),z=Math.sin(a),k=1/Math.max(Math.abs(x),Math.abs(z));
    const u=k*x*(w+1+random()),v=k*z*(h+1+random());
    if(beach) {
      if(i%6===1){add('rock',u,v,1.5);add('lily',u+.6,v+.4,.65)}
    } else {
      const short=v>h||Math.abs(u)<1.7;
      add(cave?(i%2?'rock':'rockTall'):(i%2?'pineHorizon':'treeSmallHorizon'),u,v,
        (short?1.4:3.6)+random()*(short?1:2.4),a,cave?'#a8a7ec':'#ffffff');
    }
    const px=k*x*w,pz=k*z*h;
    if(i%4===0) add(cave?'glowcaps':beach?'rock':'bush',px,pz,.58+random()*.42);
    if(i%3===0)add(cave?'rock':'flowers',px+.34,pz+.35,.45);
  }
  for(const {x,z,r} of map.obstacles) {
    add(cave||beach?'rock':'pineHorizon',x,z,r*(cave?1.9:beach?1.8:2.82),random()*6.28,cave?'#b4ade9':'#ffffff');
    add(cave?'sky-prism':beach?'glowcaps':'bush',x-.8*r,z+.59*r,r*1.22);
    add(cave?'glowcaps':beach?'lily':'flowers',x+.69*r,z+.71*r,r*1.1);
  }
  if(cave) {
    for(const {x,z,r} of map.obstacles) {
      add('rockTall',x+.31*r,z-.19*r,r*1.72,1.55,'#9c86ce');
      add('glowcap-lantern',x-.35*r,z+.82*r,r*.8);
      add('rock',x-.83*r,z+.22*r,r*.76,.21,'#68cdc6');
    }
    for(const sign of [-1,1]) {
      add('glowcaps',sign*3.8,map.exit.z-1,1.4);
      add('sky-prism',sign*4.55,map.exit.z-1.3,2.3);
      add('flame',sign*3.22,map.exit.z-1,1.45);
    }
  }
  for(const sign of [-1,1]) {
    add('flame',sign*(w-.26),.8,1.45);
    add('trail-marker',map.exit.x+sign*1.85,map.exit.z,1.6,-sign*.45);
  }
  const texture=paintFloor(map,theme,random,props);
  const ground=new T.Mesh(new T.PlaneGeometry(Math.max(32,map.width+12),Math.max(32,map.depth+12)).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  scene.add(ground); owned.push(texture,ground.geometry,ground.material);
  // Batch every repeated prop by underlying mesh. Geometry and materials
  // belong to the village and must not be disposed when leaving the dungeon.
  const pose=new T.Object3D(), matrix=new T.Matrix4(),color=new T.Color();
  for(const name of new Set(props.map(p=>p.name))) {
    const list=props.filter(p=>p.name===name), {scene:source,bounds,center,size}=assets[name];
    const base=new T.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z);
    source.traverse(m=>{
      if(!m.isMesh)return;
      const batch=new T.InstancedMesh(m.geometry,m.material,list.length);
      list.forEach((p,i)=>{
        pose.position.set(p.x,0,p.z);pose.rotation.y=p.rotation;
        pose.scale.setScalar(p.size/Math.max(...size));pose.updateMatrix();
        matrix.copy(pose.matrix).multiply(base).multiply(m.matrixWorld);
        batch.setMatrixAt(i,matrix);batch.setColorAt(i,color.set(p.tint));
      });
      scene.add(batch);owned.push(batch);
    });
  }
}

const monsters={
  cave:['jelly','boiler','voltwasp','novaray'],
  beach:['novaray','cogcrab','jelly','cogcrab'],
  forest:['redcap','mossback','voltwasp','mossback'],
};
// Shared KayKit bind rig: each relic chooses a different body motion as well as its VFX.
export const relicMotion=Object.freeze({
  nova:'2H_Melee_Attack_Chop', vine:'Spellcast_Shoot', tide:'1H_Melee_Attack_Chop',
});
const moveMotion=Object.freeze({
  sunfall:'1H_Melee_Attack_Chop',starburst:'Spellcast_Shoot','thunder-ring':'2H_Melee_Attack_Chop',
  crosscut:'1H_Melee_Attack_Slice_Diagonal','step-cut':'1H_Melee_Attack_Chop','sun-arc':'1H_Melee_Attack_Slice_Diagonal',
  'star-bolt':'Spellcast_Shoot',orbit:'Spellcast_Shoot','thorn-ring':'Spellcast_Shoot',
  'guard-break':'2H_Melee_Attack_Chop',sweep:'1H_Melee_Attack_Slice_Diagonal','tidal-thrust':'1H_Melee_Attack_Chop',
});
function fighter(u,d,seat,assets,owned) {
  const ally=seat>=0,leader=seat===0;
  const special={charger:'boiler',spitter:'voltwasp',hexer:'jelly'};
  const themedSpecial={cave:special,forest:{...special,charger:'mossback',hexer:'redcap'},beach:{...special,charger:'cogcrab',spitter:'novaray'}};
  const name=ally?(leader?({orla:'guardian',rune:'keeper'}[u.id]??'hero'):'guardian'):
    themedSpecial[d.theme][u.kind]??monsters[d.theme][u.boss?3:u.kind==='brute'?1:u.kind==='swarm'?2:0];
  const asset=assets[name];
  const height=leader?2.24:ally?1.43:u.boss?2.95:u.kind==='swarm'?.88:u.kind==='brute'?1.6:u.kind==='charger'?1.78:u.kind==='hexer'?1.43:u.kind==='spitter'?1.25:1.16;
  const body=assetObject(asset,ally?height*Math.max(...asset.size)/asset.size.y:height);
  let mixer,clips;
  const joints=[];
  if(ally) {
    body.children[0].position.x=body.children[0].position.z=0;body.scale.x*=-1;
    if(leader) fitHeroGear(body,u,u.id);
    else {
      for(const part of ['Knight_Helmet','Knight_Cape','Badge_Shield','1H_Sword']) {
        const obj=body.getObjectByName(part);if(obj)obj.visible=false;
      }
      const hat=assets[seat===1?'forestWatch':'industrialWatch'].scene.getObjectByName('Headwear');
      body.getObjectByName('head')?.add(hat.clone(true));
    }
    mixer=new T.AnimationMixer(body);
    const library=new Map();
    for(const source of [assets.workAnimations,assets.keeper,assets.hero,asset]){
      for(const clip of source?.animations??[])library.set(clip.name,clip);
    }
    clips={};
    for(const name of new Set(['Idle','Running_A','Hit_A',...Object.values(moveMotion)])){
      const clip=library.get(name);
      if(!clip)continue;
      const action=mixer.clipAction(clip).play();
      action.paused=true;
      clips[name]=action;
    }
  }
  body.traverse(n=>{
    if(n.isSkinnedMesh)owned.push(n.skeleton);
    if(/^(Arm|Foot|Wing|Rotor|Tail)[LR]$/.test(n.name))joints.push(n);
  });
  const shadow=new T.Mesh(new T.CircleGeometry(height*.33,22).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x1d1223,transparent:true,opacity:.36,depthWrite:false}));
  owned.push(shadow.geometry,shadow.material);
  const hover=['jelly','novaray','voltwasp'].includes(name);
  const restScale=body.scale.clone();
  let px=u.x,pz=u.z;
  function tick(u,t,dt,reduced) {
    const running=Math.hypot(u.x-px,u.z-pz)>.0001;
    px=u.x;pz=u.z;
    shadow.position.set(px,.012,pz);
    body.position.set(px,0,pz);
    body.rotation.set(0,u.facing,0,'YXZ');
    const out=!u.hp && !reduced ? Math.max(0,1-u.hit/.16) : 0;
    body.scale.copy(restScale).multiplyScalar(1-out*out);
    shadow.scale.setScalar(1-out);
    body.position.y=out*.45;
    if(ally) {
      const pose=attackPose(u),move=pose?.move;
      const base=(running?clips.Running_A:null)??clips.Idle;
      for(const clip of Object.values(clips))clip.weight=0;
      base.weight=1;
      base.time=t%base.getClip().duration;
      const action=pose?(leader?(clips[moveMotion[move]]??clips[relicMotion[u.gear?.attack]]??
        clips['1H_Melee_Attack_Slice_Diagonal']):clips.Spellcast_Shoot):u.hit>0?clips.Hit_A:null;
      if(action){
        const phase=pose?clipPhase(pose,action.getClip().name):Math.max(0,1-u.hit/.16);
        action.time=phase*action.getClip().duration;
        action.weight=Math.min(1,phase*7,(1-phase)*5);
        base.weight=1-action.weight;
      }
      // Sampling the simulation clock avoids a restarted swing after a save
      // or a missed frame, even when the actor starts moving during a cast.
      mixer.update(0);
      if(!leader||reduced)return;
      const accent=pose?Math.sin(Math.PI*.5*pose.prepare)*(1-pose.follow)**2:0;
      if(leader&&u.charge>0){
        const windup=Math.min(1,(1-u.charge/chargeSeconds)*3)*(1-accent);
        body.rotation.x-=windup*.19;
        body.rotation.z+=windup*(u.style==='staff'?.13:-.21);
      }
      if(move){
        const lunge=({'step-cut':.49,'tidal-thrust':.37,'crosscut':.14,sunfall:.52,starburst:.13,'thunder-ring':.28})[move]??0;
        body.position.x+=accent*lunge*Math.sin(u.facing);
        body.position.z+=accent*lunge*Math.cos(u.facing);
        body.position.y+=accent*(move==='guard-break'?.29:move==='orbit'?.17:move==='sunfall'?.45:move==='thunder-ring'?.33:move==='starburst'?.22:0);
        if(move==='sun-arc'||move==='sweep'||move==='thorn-ring'){
          const turn=pose.prepare<1?-Math.sin(pose.prepare*Math.PI):Math.sin(pose.follow*Math.PI);
          body.rotation.y+=(move==='thorn-ring'?.43:.72)*turn;
        }
        body.rotation.x+=accent*(({'guard-break':-.62,'tidal-thrust':.34,'step-cut':.24,'star-bolt':-.23,'thorn-ring':.17,sunfall:.53,starburst:-.22,'thunder-ring':.6})[move]??0);
        body.rotation.z+=accent*(({'crosscut':-.32,'orbit':.28,'sweep':.22})[move]??0);
      }
    } else {
      if(reduced){body.position.y=hover?.27:0;return;}
      const beat=7*t+px*.4;
      const tension=u.tell?1-u.tell.left/stance[u.tell.kind].windup:0;
      const snap=u.dash?1:(u.attack/.29)**2;
      const flinch=u.hit/.16;
      const lean=u.tell?.kind==='rush'?.42:u.tell?.kind==='quake'?.54:.28;
      body.position.y+=hover?.27+.095*Math.sin(beat):running?Math.abs(Math.sin(beat))*.075:0;
      body.rotation.x=.43*snap-lean*tension-.32*flinch+.034*Math.cos(beat);
      body.rotation.z=.045*Math.sin(beat)+out*.65;
      body.translateZ((u.dash?0:.22*snap)-.23*tension-.24*flinch);
      body.position.y=Math.max(0,body.position.y);
      for(const n of joints) {
        const sign=n.name.endsWith('L')?-1:1;
        if(n.name.startsWith('Wing'))n.rotation.z=sign*(.18+.42*Math.sin(beat*4));
        else if(n.name.startsWith('Arm'))n.rotation.x=sign*.18*Math.sin(beat)-1.46*tension+.45*snap;
        else n.rotation.x=sign*Math.sin(beat)*(running?.42:.08);
      }
    }
  }
  return {body,shadow,tick,height};
}

export function buildStage(d,assets) {
  const scene=new T.Scene(),owned=[],actors=new Map();
  scene.background=new T.Color({beach:'#2188ab',forest:'#385839',cave:'#1b233c'}[d.theme]);
  scene.add(new T.HemisphereLight(d.theme==='cave'?0xeeeaff:0xfff5e3,0xd8bea9,1.8));
  const sun=new T.DirectionalLight(0xfff1d5,2.1);sun.position.set(-7,10,6);scene.add(sun);
  placeScenery(d,scene,assets,owned);
  const gate=assetObject(assets['moon-gate'],2.85),chest=new T.Group();
  gate.position.set(d.map.exit.x,0,d.map.exit.z);chest.position.set(d.map.chest.x,0,d.map.chest.z);
  const stone=new T.CylinderGeometry(1.42,1.62,.25,8);
  const floorRing=new T.RingGeometry(1.65,1.72,30).rotateX(-Math.PI/2);
  const baseColor=new T.MeshStandardMaterial({color:'#52637d',roughness:.84});
  const warmLight=new T.MeshBasicMaterial({color:'#ffd781',transparent:true,opacity:.88,depthWrite:false});
  const plinth=new T.Mesh(stone,baseColor),ring=new T.Mesh(floorRing,warmLight);
  plinth.position.y=.125;ring.position.y=.025;chest.add(plinth,ring);
  owned.push(stone,floorRing,baseColor,warmLight);
  const cache=assetObject(assets.cache,2.2);cache.position.y=.25;chest.add(cache);
  scene.add(gate,chest);
  function tick(d,dt,reduced) {
    gate.visible=d.phase==='exit';chest.visible=d.phase==='chest';
    for(const [i,u] of [...d.party,...d.enemies].entries()) {
      const visible=u.hp>0||(!reduced&&u.hit>0&&d.phase==='fight');
      if(!actors.has(u.id)&&visible) {
        const a=fighter(u,d,i<d.party.length?i:-1,assets,owned);
        actors.set(u.id,a);scene.add(a.body,a.shadow);
      }
      const a=actors.get(u.id);
      if(!a)continue;
      a.body.visible=a.shadow.visible=visible;
      if(visible)a.tick(u,d.time,dt,reduced);
    }
  }
  return {scene,tick,actors,dispose(){
    for(const resource of new Set(owned))resource.dispose();
    scene.clear();
  }};
}
