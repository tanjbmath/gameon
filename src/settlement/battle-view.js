import {isResidentTown} from './budget.js';
import {residentLead} from './resident-jobs.js';
import {watchPostPose} from './resident-posts.js';
import {keeperLightingPose} from './lantern-favor.js';
import {gearItems,starterWeapons} from './hero-gear.js';
import {fitHeroGear} from './hero-gear-view.js';
import * as THREE from 'three';
import {assetObject} from '../view/models.js';
import {battleEra,creatures,raidStyles} from './raid-catalog.js';
import {heroes,status,expeditionsEnabled,clashAt,outcomeAt,homeAt} from './realm.js';

const mix=THREE.MathUtils.lerp;
const clamp=n=>THREE.MathUtils.clamp(n,0,1);
const up=new THREE.Vector3(0,1,0);
const bones=['sentry','warden'];
const cycle=2.1;
const midpoint=-43.9;
const lane=(index,total)=>((index%4)-(Math.min(4,total-index+index%4)-1)*.5)*1.83;
const bell=(x,width)=>Math.max(0,1-Math.abs(x)/width);
const scratch=new THREE.Vector3();
const forward=new THREE.Vector3(0,0,1);

// Clip time and hit effects share the simulation clock, including after a reload.
function animateRig(body,asset,assets,model) {
  const mixer=new THREE.AnimationMixer(body);
  const clips=[...asset.animations,...assets.workAnimations.animations,...assets.keeper.animations];
  const actions=new Map();
  const action=name=>{
    if(!actions.has(name)) {
      const clip=clips.find(c=>c.name===name)??clips.find(c=>c.name==='Idle');
      const a=mixer.clipAction(clip).play();
      a.paused=true;
      actions.set(name,a);
    }
    return actions.get(name);
  };
  const swing=model==='keeper'?'Spellcast_Shoot':model==='warden'?'1H_Melee_Attack_Slice_Horizontal':'1H_Melee_Attack_Slice_Diagonal';
  return (motion,clock,strike,hit,ranged,weaponClass)=>{
    for(const a of actions.values())a.weight=0;
    const base=action(motion);
    base.time=clock%base.getClip().duration;
    base.weight=1;
    if(strike>=0&&strike<1) {
      const clip=weaponClass==='staff'?'Spellcast_Shoot':
        weaponClass==='polearm'?'2H_Melee_Attack_Chop':
        weaponClass==='sword'?'1H_Melee_Attack_Slice_Diagonal':ranged?'Spellcast_Shoot':swing;
      const a=action(clip);
      a.time=strike*a.getClip().duration;
      a.weight=clamp(Math.min(strike,1-strike)*7);
      base.weight-=a.weight;
    } else if(hit>=0&&hit<.52) {
      const a=action('Hit_A');
      a.time=hit/.52*a.getClip().duration;
      a.weight=clamp(Math.min(hit,.52-hit)*10);
      base.weight-=a.weight;
    }
    mixer.update(0);
  };
}

function animateCreature(body,model) {
  const joints=[];
  body.traverse(n=>{
    if(/^(Foot|Arm|Wing|Rotor|Tail)[LR]$/.test(n.name))joints.push([n,n.name.slice(0,-1),n.name.endsWith('L')?-1:1]);
  });
  const hover=creatures[model].hover;
  return (motion,clock,strike,hit)=>{
    const walk=motion!=='Idle';
    const beat=clock*(walk?9:4);
    const attack=bell(strike-.36,.32);
    const flinch=bell(hit-.13,.16);
    body.position.y+=hover?hover+.12*Math.sin(beat):Math.abs(Math.sin(beat))*(walk ? .094:.035);
    body.rotation.x=.36*attack-.31*flinch+.045*Math.cos(beat);
    body.rotation.z=.055*Math.sin(beat);
    for(const [n,type,d] of joints) {
      if(type==='Wing')n.rotation.z=d*(.23+Math.sin(clock*(model==='voltwasp'?31:6))*.52);
      if(type==='Rotor')n.rotation.y=d*clock*15;
      if(type==='Arm')n.rotation.x=-attack*1.5+d*.34*Math.sin(beat);
      if(type==='Foot')n.rotation.x=d*Math.sin(beat)*(walk ? .62:.1);
      if(type==='Tail')n.rotation.x=.6*Math.cos(beat+d)+attack;
    }
  };
}

// A small shared set of geometries serves all combatants. Effects are attached
// to the scene so they can travel between actors without inheriting rig scale.
function effectPool(scene) {
  const shapes={
    streak:new THREE.CylinderGeometry(.65,1,1,6),
    star:new THREE.OctahedronGeometry(1),
    puff:new THREE.IcosahedronGeometry(1),
    arc:new THREE.RingGeometry(.83,1,20,1,-1.05,2.1),
    circle:new THREE.RingGeometry(.84,1,16).rotateX(-Math.PI/2),
  };
  const materials=new Map(),slots=[];
  let used=0;
  function mark(type,hex) {
    if(!materials.has(hex))materials.set(hex,new THREE.MeshBasicMaterial({color:hex,side:THREE.DoubleSide}));
    const mat=materials.get(hex);
    if(used===slots.length) {
      const obj=new THREE.Mesh(shapes[type],mat);
      scene.add(obj);
      slots.push(obj);
    }
    const obj=slots[used++];
    obj.visible=true;
    obj.geometry=shapes[type];
    obj.material=mat;
    obj.rotation.set(0,0,0);
    return obj;
  }
  function line(from,to,r,color) {
    const obj=mark('streak',color);
    obj.position.lerpVectors(from,to,.5);
    obj.scale.set(r,from.distanceTo(to),r);
    obj.quaternion.setFromUnitVectors(up,scratch.subVectors(to,from).normalize());
  }
  function flare(point,size,color) {
    for(let i=0;i<3;i++){
      const obj=mark('star',i===1?0xfff9d9:color);
      obj.position.copy(point);
      obj.scale.set(size*.22,size,size*.25);
      obj.rotation.z=i*Math.PI/3;
    }
  }
  const start=new THREE.Vector3(),end=new THREE.Vector3();
  function play(kind,color,time,from,to,sign) {
    if(time<0||time>1.24)return;
    const count=kind==='burst'?3:1;
    for(let i=0;i<count;i++){
      const t=time-.36-i*.14;
      const impact=kind==='slash' ? .025:kind==='beam' ? .03:kind==='burst' ? .17:.36;
      if(t<-.08||t>impact+.32)continue;
      if(kind==='slash') {
        const arc=mark('arc',color);
        arc.position.lerpVectors(from,to,.09);
        arc.position.z+=.18;
        arc.rotation.set(-.64,sign<0?Math.PI:0,.48-t*2.2);
        arc.scale.setScalar(.88*bell(t-.11,.21));
      } else if(t>=0) {
        flare(from,.31*bell(t-.052,.12),color);
        if(kind==='beam'&&t<.34) {
          const width=.092*bell(t-.17,.23);
          line(from,to,width,color);
          line(from,to,width*.56,0xf0ffff);
        } else if(kind!=='beam'&&t<impact) {
          const f=t/impact;
          start.lerpVectors(from,to,Math.max(0,f-.28));
          end.lerpVectors(from,to,f);
          if(kind==='ember'||kind==='spell') {
            start.y+=.46*Math.sin(Math.PI*Math.max(0,f-.28));
            end.y+=.46*Math.sin(Math.PI*f);
            flare(end,.24,color);
          }
          line(start,end,.052,color);
        }
        if(kind==='ember'&&t<.53) {
          const smoke=mark('puff',0xe9d7b6);
          smoke.position.copy(from);
          smoke.position.y+=t*.94;
          smoke.position.x+=sign*t*.6;
          smoke.scale.setScalar(.16*bell(t-.21,.32));
        }
      }
      const d=t-impact;
      if(d>=0&&d<.26) {
        const contact=end.copy(to);
        contact.x-=sign*.35;
        contact.z+=.2;
        flare(contact,.57*bell(d-.07,.2),color);
        for(let j=0;j<4;j++) {
          const obj=mark('star',color);
          obj.position.copy(contact);
          obj.position.x+=Math.cos(j*1.56+.4)*d*2.9;
          obj.position.y+=Math.sin(j*1.56+.4)*d*2.6+.08;
          obj.scale.setScalar(.087*(1-d/.26));
        }
      }
    }
  }
  return {play,reset(){for(let i=0;i<used;i++)slots[i].visible=false;used=0;}};
}

export function createBattleView(scene,assets,walkingHeight,traveller,reduced) {
  const actors=new Map(),effects=effectPool(scene),residents=[];
  const fabrics=Object.fromEntries(Object.entries(raidStyles).map(([era,style])=>
    [era,new THREE.MeshStandardMaterial({color:style.suit,roughness:.82})]));
  function spawn(key,model,height) {
    const asset=assets[model];
    const body=assetObject(asset,height*Math.max(...asset.size)/asset.size.y);
    // Center animated rigs on their feet. Asset bounds include off-center props.
    if(asset.animations.length) {
      body.children[0].position.x=body.children[0].position.z=0;
      if(!creatures[model])body.scale.x*=-1;
    }
    const props=[];
    let hand;
    body.traverse(n=>{
      if(/^handslot[._]?r$/i.test(n.name))hand=n;
      if(!n.isMesh)return;
      if(/^(Knife|1H_Sword|Badge_Shield|2H_Staff)/.test(n.name)){
        n.visible=false;
        if(!n.name.endsWith('Offhand')){
          if(n.name==='1H_Sword')n.scale.multiplyScalar(1.23);
          props.push(n);
        }
      }
    });
    const animate=creatures[model]&&!bones.includes(model)?animateCreature(body,model):animateRig(body,asset,assets,model);
    scene.add(body);
    const actor={key,model,height,body,hand,props,animate,point:new THREE.Vector3(),center:new THREE.Vector3(),head:body.getObjectByName('head'),pov:{}};
    actors.set(key,actor);
    return actor;
  }
  function dressSoldier(actor,era) {
    if(actor.era===era)return;
    actor.era=era;
    const {body}=actor;
    const suit=assets[era+'Watch'].scene;
    for(const [part,bone] of [
      ['Headwear','head'],['Uniform','chest'],['SleeveL','upperarml'],['SleeveR','upperarmr'],
      ['BootL','lowerlegl'],['BootR','lowerlegr'],
    ]) {
      const socket=body.getObjectByName(bone)??body.getObjectByName(bone.slice(0,-1)+'.'+bone.at(-1));
      socket.getObjectByName(part)?.removeFromParent();
      const mesh=suit.getObjectByName(part).clone(true);
      mesh.traverse(o=>{if(o.isMesh)o.castShadow=true;});
      socket.add(mesh);
    }
    for(const name of ['Knight_Helmet','Knight_Cape'])body.getObjectByName(name).visible=era==='medieval';
    body.traverse(n=>{
      if(!n.isMesh||!/^Knight_(Body|Leg|Arm)/.test(n.name))return;
      n.userData.originalArmor??=n.material;
      n.material=era==='medieval'?n.userData.originalArmor:fabrics[era];
    });
  }
  function remove(actor) {
    actors.delete(actor.key);
    scene.remove(actor.body);
    actor.body.traverse(n=>{if(n.isSkinnedMesh)n.skeleton.dispose();});
  }
  function equip(actor,style,active) {
    const custom=style.equipment!=='sword'&&actor.model!=='keeper';
    const name=active&&custom&&style.equipment;
    if(actor.prop&&actor.prop.name!==name) {
      actor.prop.removeFromParent();
      actor.prop=null;
    }
    if(name&&!actor.prop&&actor.hand){
      actor.prop=assetObject(assets[name],name==='oakBough'?2.07:1.12);
      actor.prop.name=name;
      // Keep the authored grip at the hand instead of centering this accessory.
      actor.prop.children[0].position.set(0,0,0);
      actor.hand.add(actor.prop);
    }
    for(const n of actor.props)n.visible=!!active&&!name&&(n.name!=='Badge_Shield'||style===raidStyles.medieval);
  }

  function draw(s,lighting){
    effects.reset();residents.length=0;
    const t=s.time,r=s.realm,a=r.raid,age=a?t-a.start:0;
    const era=a?.era??battleEra(s);
    const style=raidStyles[era];
    const combat=a&&age>=clashAt&&!a.resolved&&a.ids.length>0;
    const progress=a?.resolved?1-clamp((age-outcomeAt)/(homeAt-outcomeAt)):clamp(age/clashAt);
    const active=new Set(),lines=[[],[]];
    const still=reduced?.matches;
    const watchLead=isResidentTown(s)?residentLead(s,'watch'):null;
    function enlist(key,i,enemy=false) {
      const hero=heroes[key],travel=!enemy&&traveller(key);
      const model=enemy?a.foes[i]:hero?.model??'guardian';
      const height=enemy?creatures[model].height:hero?2:1.62;
      if(actors.has(key)&&actors.get(key).model!==model)remove(actors.get(key));
      const actor=actors.get(key)??spawn(key,model,height);
      if(!enemy&&!hero) dressSoldier(actor,era);
      active.add(key);
      const {body}=actor;
      const index=enemy?i:a?.ids.indexOf(key)??-1;
      const fighting=index!==-1;
      const sign=enemy?1:-1;
      const rank=Math.floor(index/4);
      const x=enemy?-55:-36-i%4*1.5;
      const patrol=Math.sin(t*.63+i);
      const z=enemy?lane(i,a.count):1.1+Math.floor(i/4)*1.6+patrol*.74;
      const close=style.effect==='slash';
      const reserve=close&&rank>0&&!hero;
      // Heroes always carry their personal weapon, even without rare gear.
      // At range the weapon projects a spell across the battle line.
      const activeGear=hero&&expeditionsEnabled(s)?r.people[key].gear:null;
      const weapon=hero?(gearItems[activeGear?.weapon]??starterWeapons[key]):null;
      const kind=hero?(close&&!rank&&weapon.weaponClass!=='staff'?'slash':'spell'):
        enemy?(close?'slash':'spell'):style.effect;
      if(hero)fitHeroGear(body,{gear:activeGear},key);
      else if(!enemy)equip(actor,style,fighting||!travel);
      const post=key===watchLead?watchPostPose(t):null;
      let motion='Walking_A';
      if(travel) {
        body.position.set(travel.x,0,travel.z);
        body.rotation.y=travel.facing;
      } else if(fighting) {
        const count=enemy?a.count:a.ids.length;
        const side=lane(index,count);
        const front=midpoint-sign*(style.reach*.5+rank*1.53);
        body.position.set(mix(x,front,progress),0,mix(z,side,progress));
        body.rotation.y=sign*(a.resolved?-1:1)*Math.PI/2;
        motion=age>=clashAt&&!a.resolved?'Idle':enemy?'Walking_A':'Running_A';
      } else {
        body.position.set(post?.x??x,0,post?.z??z);
        body.rotation.y=post?.face??(Math.cos(t*.63+i)>0?0:Math.PI);
        if(post&&!post.moving)motion='Idle';
        if(!post&&r.training&&patrol>.72)motion='Cheer';
        const light=lighting?.id===key&&keeperLightingPose(lighting,post??{x,z},lighting.age);
        if(light){body.position.set(light.x,0,light.z);body.rotation.y=light.face;motion=light.motion;}
      }
      Object.assign(actor,{weapon,gearWeapon:activeGear?.weapon,motion,sign,kind,i,rank,enemy,target:null,hit:-1,strike:-1});
      if(combat&&fighting&&!reserve)lines[Number(enemy)].push(actor);
      if(combat&&reserve&&!enemy)actor.motion='Cheer';
    }
    let i=0;
    for(const [id,p] of Object.entries(r.people)) {
      if(p.sector!=='watch')continue;
      if(traveller(id)||a?.ids.includes(id)||!['Exploring','Recovering'].includes(status(s,id)))enlist(id,i++);
    }
    if(a)for(let j=0;j<a.count;j++)enlist('spirit'+j,j,true);
    for(const [side,line] of lines.entries()) {
      const others=lines[1-side];
      if(!others.length)continue;
      for(const [n,actor] of line.entries()) {
        // A melee swing must meet the front row, even in a crowded wave.
        const target=actor.kind==='slash'
          ? others.slice(0,4).reduce((best,o)=>Math.abs(o.body.position.z-actor.body.position.z)<
            Math.abs(best.body.position.z-actor.body.position.z)?o:best)
          : others[Math.floor((n+.5)*others.length/line.length)];
        const phase=(age-clashAt+cycle-(side?1:0)-(n%4)*.14)%cycle;
        const {kind}=actor;
        actor.target=target;
        actor.strike=phase;
        const contact=kind==='slash' ? .385:kind==='beam' ? .39:kind==='burst' ? .53:.72;
        const since=phase-contact;
        if(since>=0&&since<.52)target.hit=since;
      }
    }
    for(const actor of actors.values()){
      if(!active.has(actor.key)){remove(actor);continue;}
      const {body,motion,i,sign,target,kind,enemy,prop,hit,strike}=actor;
      const ranged=prop&&prop.name!=='oakBough';
      const recoil=still?0:bell(strike-.44,.15);
      if(target) {
        const dx=target.body.position.x-body.position.x,dz=target.body.position.z-body.position.z;
        body.rotation.y=Math.atan2(dx,dz);
        if(!still) {
          const step=kind==='slash'?bell(strike-.37,.31):0;
          const approach=step*clamp((Math.hypot(dx,dz)-1.18)*.62);
          body.position.x+=sign*(approach-.21*bell(hit-.093,.17)-(ranged ? .15 : 0)*recoil);
          body.position.z+=clamp(Math.abs(dz))*.35*Math.sign(dz)*step;
        }
      }
      body.position.y=walkingHeight(body.position.x,body.position.z);
      actor.animate(motion,still?0:motion==='Use_Item'&&lighting?lighting.age-1:t+i*.29,still?-1:strike,still?-1:hit,!!ranged);
      if(actor.weapon){
        // Sample the defender rig rather than a spectator offset. Keep the
        // vertical anchor bounded to the face even on an exaggerated swing.
        const low=body.position.y+actor.height*.64,high=body.position.y+actor.height*.86;
        const headY=actor.head?actor.head.getWorldPosition(scratch).y:body.position.y+actor.height*.76;
        Object.assign(actor.pov,{x:body.position.x,z:body.position.z,y:THREE.MathUtils.clamp(headY+.11,low,high),
          yaw:body.rotation.y,strike,weapon:actor.gearWeapon,weaponClass:actor.weapon.weaponClass});
      }
      actor.center.copy(body.position);
      actor.center.y+=actor.height*.58;
      actor.point.copy(actor.center);
      const held=actor.weapon&&actor.hand?.getObjectByName('Regalia');
      if(held){
        held.localToWorld(actor.point.fromArray(held.userData.chargePoint));
      } else if(ranged) {
        // Aim the stylized effect along the actor's facing, even on a mirrored rig.
        scratch.set(Math.sin(body.rotation.y),.18+.25*recoil,Math.cos(body.rotation.y));
        actor.hand.getWorldPosition(actor.point);
        scratch.add(actor.point);
        actor.hand.worldToLocal(scratch);
        prop.quaternion.setFromUnitVectors(forward,scratch.normalize());
        actor.point.set(0,0,.59);
        prop.localToWorld(actor.point);
      } else {
        actor.point.x+=sign*.37;
      }
      actor.color=actor.weapon?Number.parseInt(actor.weapon.color.slice(1),16):enemy?0xff668f:kind==='spell'?0xc792ff:style?.color;
    }
    for(const actor of actors.values()){
      if(!actor.enemy&&!heroes[actor.key]&&r.people[actor.key]&&!a?.ids.includes(actor.key)&&!status(s,actor.key)) {
        const {x,z}=actor.body.position;
        residents.push({id:actor.key,x,z,phase:r.training?'drill':'watch',watch:true});
      }
    }
    if(!still)for(const actor of actors.values()){
      if(!actor.target)continue;
      effects.play(actor.kind,actor.color,actor.strike,actor.point,actor.target.center,actor.sign);
    }
  }
  draw.residents=()=>residents;
  draw.focus=id=>actors.get(id)?.pov??null;
  draw.fromEyes=(id,render)=>{
    const body=actors.get(id)?.body;
    if(!body)return render();
    const shown=body.visible;
    body.visible=false;
    try{return render();}finally{body.visible=shown;}
  };
  return draw;
}
