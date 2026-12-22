import {westwatchBuildings} from './westwatch-layout.js';
import {createLanternFavorView} from './lantern-view.js';
import {createCastleView} from './medieval-castle-view.js';
import {rebuildStructure} from './construction-view.js';
import {createOpeningView} from './opening-view.js';
import {createVisitorView} from './visitor-view.js';
import * as THREE from 'three';
import {assetObject,prepareAsset} from '../view/models.js';
import {gates,expeditionsEnabled} from './realm.js';
import {createBattleView} from './battle-view.js';

const files=import.meta.glob([
  '../assets/forest/{warden,sentry,cache}.glb',
  '../assets/westwatch/*.glb',
  '../assets/upgrades/lanternPost.gltf',
  '../assets/visitors/*.glb',
  '../assets/medieval/{Stable,SmallSquareTower,PointyTower}.glb',
  '../assets/lantern-hollow/*.glb',
  '../assets/professions/*.glb',
],{eager:true,query:'?url',import:'default'});
export function frontier(s,onReady) {
  const r=s.realm;
  let battle,lanterns,lighting=null;
  // Reuse each resident's own rig and clothing for both sides of the journey.
  function traveller(id) {
    const trip=r.trip,index=trip?.ids.indexOf(id)??-1;
    if(index<0)return null;
    const gate=gates[trip.index];
    const leaving=s.time-trip.start<5;
    if(trip.dungeon&&!leaving)return null;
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
  async function create({scene,assets,loader,walkingHeight,renderer}) {
    await Promise.all(Object.entries(files).map(async ([path,url])=>{
      const name=path.split('/').pop().replace(/\.(?:glb|gltf)$/,'');
      const prefix=path.includes('professions')?'hat-':path.includes('visitors')?'visitor-':'';
      assets[prefix+name]=prepareAsset(await loader.loadAsync(url));
    }));
    function place(name,size,x,z) {
      const obj=assetObject(assets[name],size);
      obj.position.set(x,walkingHeight(x,z),z);
      scene.add(obj);
      return obj;
    }
    const [base,...upgrades]=westwatchBuildings;
    place(base.name,base.size,base.x,base.z);
    place('trail-marker',2,-34,-1.65);
    const watch=upgrades.map(b=>place(b.name,b.size,b.x,b.z));
    // The first two fortifications use the actual upcoming building sites.
    const works=watch.map((object,i)=>{
      const structure=rebuildStructure(upgrades[i].w,upgrades[i].d,'forest');
      structure.root.position.copy(object.position);
      structure.root.visible=false;
      scene.add(structure.root);
      return structure;
    });
    const activeExpeditions=expeditionsEnabled(s);
    const trophies=activeExpeditions?['sky-prism','glowcap-lantern','star-vault'].map((name,i)=>place(name,1.4,-40.6+i*1.6,-1.8)):[];
    const portal=activeExpeditions?place('moon-gate',5,0,0):null;
    const glowcaps=activeExpeditions?place('glowcaps',1.6,0,0):null;
    const aura=activeExpeditions?new THREE.Mesh(new THREE.RingGeometry(2.15,2.32,32).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({color:'#70ffdf',transparent:true,depthWrite:false})):null;
    if(aura)scene.add(aura);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    lanterns=createLanternFavorView(scene,walkingHeight,assets.lanternPost);
    battle=createBattleView(scene,assets,walkingHeight,traveller,reduced);
    const visitor=createVisitorView(scene,assets,walkingHeight,reduced);
    const opening=createOpeningView(scene,walkingHeight);
    const castle=createCastleView(scene,assets,walkingHeight);
    onReady?.({assets,renderer});
    return ()=>{
      const t=s.time;
      watch.forEach((obj,i)=>{
        obj.visible=r.watch>=i+2;
        const active=r.watch===i+1&&r.training;
        works[i].root.visible=!!active;
        if(active)works[i].frame.visible=active.left/active.duration<.65;
      });
      trophies.forEach((obj,i)=>{obj.visible=!!r.relics[gates[i].relic];});
      const gate=portal&&gates[(r.gate??r.trip)?.index];
      if(portal)portal.visible=glowcaps.visible=aura.visible=!!gate;
      if(gate) {
        const {x,z}=gate;
        portal.position.set(x,walkingHeight(x,z),z);
        glowcaps.position.set(x-2,walkingHeight(x-2,z+1),z+1);
        aura.position.copy(portal.position);
        aura.position.y+=.08;
        aura.material.opacity=.58+.35*Math.sin(t*3);
      }
      castle(s);
      visitor(s);
      opening(s);
      const age=lighting?(performance.now()-lighting.start)/1000:null;
      if(age>=3.5||r.raid&&!r.raid.resolved)lighting=null;
      battle(s,lighting&&!reduced.matches?{...lighting,age}:null);
      lanterns.draw(s,reduced.matches,lighting?age:null);
    };
  }
  return {create,clear,lanternAnchor:()=>lanterns?.pickupAnchor,lightLantern:keeper=>{lighting={id:keeper.id,x:keeper.x,z:keeper.z,start:performance.now()};},watchResidents:()=>battle?.residents()??[],battleFocus:id=>battle?.focus(id),fromBattleEyes:(id,draw)=>battle?battle.fromEyes(id,draw):draw(),traveller:id=>r.people[id]?.sector==='watch'?null:traveller(id)};
}
