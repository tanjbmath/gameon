import * as THREE from 'three';
import {assetObject,prepareAsset} from '../view/models.js';
import {heroes,gates,clashAt,outcomeAt,homeAt,status} from './realm.js';

const files=import.meta.glob([
  '../assets/forest/{warden,sentry}.glb',
  '../assets/medieval/{Stable,SmallSquareTower,PointyTower}.glb',
  '../assets/lantern-hollow/*.glb',
  '../assets/professions/*.glb',
],{eager:true,query:'?url',import:'default'});
const mix=THREE.MathUtils.lerp;
const progress=t=>Math.max(0,Math.min(1,t));

export function frontier(s) {
  const r=s.realm;
  // Reuse each resident's own rig and clothing for both sides of the journey.
  function traveller(id) {
    const trip=r.trip,index=trip?.ids.indexOf(id)??-1;
    if(index<0)return null;
    const gate=gates[trip.index];
    const leaving=s.time-trip.start<5;
    const time=leaving?s.time-trip.start:trip.end-s.time;
    if(time>5)return null;
    const lane=index-(trip.ids.length-1)/2;
    return {x:gate.x+lane*.91,z:gate.z+4.5-time*.9,facing:leaving?Math.PI:0,
      phase:'walk',motion:'walk',tool:leaving?null:'sack',carry:!leaving};
  }
  // At the usual camera pitch the canopy can hide walkers several tiles behind it.
  const clear=({x,z,size})=>(Math.abs(x+39)<8 && Math.abs(z)<7) ||
    gates.some(g=>Math.hypot(g.x-x,g.z-z)<6.4 ||
      (size>3 && z>g.z && z<g.z+12 && Math.abs(g.x-x)<4.8));
  async function create({scene,assets,loader,walkingHeight}) {
    await Promise.all(Object.entries(files).map(async ([path,url])=>{
      const name=path.split('/').pop().slice(0,-4);
      assets[(path.includes('professions')?'hat-':'')+name]=prepareAsset(await loader.loadAsync(url));
    }));
    function place(name,size,x,z) {
      const obj=assetObject(assets[name],size);
      obj.position.set(x,walkingHeight(x,z),z);
      scene.add(obj);
      return obj;
    }
    place('SmallSquareTower',5,-39,-3.9);
    place('trail-marker',2,-34,-1.65);
    const watch=[place('Stable',4.3,-34.6,-4.4),place('PointyTower',5.8,-43.6,-4.3)];
    const trophies=['sky-prism','glowcap-lantern','star-vault'].map((name,i)=>place(name,1.4,-40.6+i*1.6,-1.8));
    const portal=place('moon-gate',5,0,0);
    const glowcaps=place('glowcaps',1.6,0,0);
    const aura=new THREE.Mesh(new THREE.RingGeometry(2.15,2.32,32).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({color:'#70ffdf',transparent:true,depthWrite:false}));
    scene.add(aura);
    const actors=new Map();
    function spawn(key,model,height) {
      const asset=assets[model];
      const body=place(model,height*Math.max(...asset.size)/asset.size.y,0,0);
      body.traverse(node=>{
        if(!node.isMesh)return;
        if(/^(Knife|1H_Sword|Badge_Shield|2H_Staff)/.test(node.name)) node.visible=false;
      });
      const mixer=new THREE.AnimationMixer(body);
      const clips=[...asset.animations,...assets.workAnimations.animations];
      let current;
      function play(name) {
        const clip=clips.find(c=>c.name===name)??clips.find(c=>c.name==='Idle');
        const action=mixer.clipAction(clip);
        if(action===current)return;
        current?.fadeOut(.12);
        current=action.reset().fadeIn(.12).play();
      }
      const actor={body,mixer,play};
      actors.set(key,actor);
      return actor;
    }
    const sparks=Array.from({length:7},()=>{
      const flash=new THREE.Mesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial({color:'#ffe061'}));
      scene.add(flash);
      return flash;
    });
    return dt=>{
      const t=s.time,a=r.raid,age=a?t-a.start:0;
      const clash=a&&age>=clashAt&&!a.resolved;
      const distance=a?.resolved?1-progress((age-outcomeAt)/(homeAt-outcomeAt)):progress(age/clashAt);
      watch.forEach((obj,i)=>{obj.visible=r.watch>=i+2;});
      trophies.forEach((obj,i)=>{obj.visible=!!r.relics[gates[i].relic];});
      const gate=gates[(r.gate??r.trip)?.index];
      portal.visible=glowcaps.visible=aura.visible=!!gate;
      if(gate) {
        const {x,z}=gate;
        portal.position.set(x,walkingHeight(x,z),z);
        glowcaps.position.set(x-2,walkingHeight(x-2,z+1),z+1);
        aura.position.copy(portal.position);
        aura.position.y+=.08;
        aura.material.opacity=.58+.35*Math.sin(t*3);
      }
      const active=new Set();
      function draw(key,i,enemy=false,travel=null) {
        active.add(key);
        const hero=heroes[key];
        const actor=actors.get(key)??spawn(key,enemy?(i%2?'sentry':'warden'):hero?.model??'guardian',enemy?1.95:hero?2:1.56);
        if(travel) {
          actor.body.position.set(travel.x,walkingHeight(travel.x,travel.z),travel.z);
          actor.body.rotation.y=travel.facing;
          actor.play('Walking_A');
          actor.mixer.update(dt);
          return;
        }
        const fighting=enemy||a?.ids.includes(key);
        const move=fighting?distance:0;
        const lane=(i%4-1.5)*1.25;
        const phase=t*4+i*1.8+(enemy?Math.PI:0);
        const lunge=clash&&fighting?Math.max(0,Math.sin(phase))*.55:0;
        const patrol=Math.sin(t*.6+i);
        const x=enemy?mix(-55,-44.75-Math.floor(i/4)*1.3+lunge,move)
          :mix(-36-(i%4)*1.4,-43+Math.floor(i/4)*1.2-lunge,move);
        const z=mix(enemy?lane:1.1+Math.floor(i/4)*1.6+patrol*.74,lane,move);
        actor.body.position.set(x,walkingHeight(x,z),z);
        actor.body.rotation.y=fighting?(enemy?1:-1)*(a.resolved?-1:1)*Math.PI/2:Math.cos(t*.6+i)>0?0:Math.PI;
        const action=clash&&fighting?(Math.sin(phase)<-.65?'Hit_A':'1H_Melee_Attack_Slice_Diagonal'):
          fighting?(enemy?'Walking_A':'Running_A'):r.training&&patrol>.72?'Cheer':'Walking_A';
        actor.play(action);
        actor.mixer.update(dt);
      }
      let i=0;
      for(const [id,p] of Object.entries(r.people)) {
        if(p.sector!=='watch')continue;
        const travel=traveller(id);
        if(travel)draw(id,0,false,travel);
        else if(!['Exploring','Recovering'].includes(status(s,id)))draw(id,i++);
      }
      sparks.forEach((spark,j)=>{
        const show=a&&j<a.count;
        if(show)draw('spirit'+j,j,true);
        spark.visible=!!(show&&clash&&a.ids.length);
        if(spark.visible) {
          const pulse=Math.max(0,Math.sin(t*4+j*1.8))**5;
          spark.position.set(-43.85,1.05+pulse*.35,(j%4-1.5)*1.25);
          spark.scale.set(.34*pulse,.72*pulse,.34*pulse);
          spark.rotation.z=t*3;
        }
      });
      for(const [key,actor] of actors)if(!active.has(key)) {
        scene.remove(actor.body);
        actor.mixer.stopAllAction();
        actors.delete(key);
      }
    };
  }
  return {create,clear,traveller};
}
