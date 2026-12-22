import * as THREE from 'three';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';
import {residentJobs} from './resident-jobs.js';
import {assetObject} from '../view/models.js';

const recipes=Object.freeze({
  mine:[['strike','stone'],['strike','stone'],['strike','stone'],['set','crate','crate']],
  chop:[['strike','wood'],['strike','wood'],['strike','wood'],['saw','planks','woodPlankStack']],
  sweep:[['sweep','leaves'],['sweep','leaves'],['gather','leaves','berryBasket']],
  harvest:[['gather','barley','sack'],['set','barley','sack'],['signal','post','openJournal']],
  decorate:[['gather','bunting','green'],['hoist','bunting','green'],['signal','post','openJournal']],
  books:[['gather','books','openJournal'],['set','books','openJournal'],['set','books','openJournal']],
  stock:[['gather','crate','crate'],['set','crate','crate'],['signal','post','openJournal']],
  weeding:[['gather','leaves'],['gather','leaves'],['gather','leaves'],['write','post','openJournal']],
  water:[['fill','water','bucket'],['pour','water','bucket'],['signal','post','openJournal']],
  care:[['gather','supplies','crate'],['set','supplies','crate'],['set','supplies','crate']],
  patrol:[['signal','post'],['signal','bridge'],['signal','post','openJournal']],
});
const palettes={
  chips:['#aba99c','#71776e','#d2c7ac'],
  stone:['#aba99c','#71776e','#d2c7ac'],wood:['#bc8751','#915b37','#e6bb7a'],
  leaves:['#b87829','#dfbb52','#88733b'],barley:['#d2a044','#f6cd6e','#ae7a3a'],
  water:['#58b8d2','#93e2eb','#568fc3'],post:['#f1c773','#f9e5a4','#ef9260'],
  bridge:['#f1c773','#f9e5a4','#ef9260'],bunting:['#dc5e5e','#78ba78','#edbb64'],
  books:['#8f5c67','#477a72','#d9bc78'],crate:['#995f35','#c79258','#e7bc74'],
  planks:['#bc8751','#915b37','#e6bb7a'],
  supplies:['#eee5d4','#94ba9a','#94b5c8']
};
const hardware={mine:'pickaxe',chop:'tool',sweep:'shovel',fill:'bucket',pour:'bucket'};
export function residentJobCue(id,index){
  const handin=residentJobs[id]?.steps[index];
  if(handin?.handoff)return handoffCue(handin.carry);
  if(residentJobs[id]?.level&&handin){
    const tool=handin.tool;
    const motion=({handSaw:'saw',mallet:'strike',shovel:'dig',bucket:'pour',flagRed:'hoist',flagGreen:'hoist',openJournal:'write',berryBasket:'gather'})[tool]??'set';
    const visual=({handSaw:'planks',mallet:'wood',shovel:'leaves',bucket:'water',flagRed:'bunting',flagGreen:'bunting',openJournal:'post',berryBasket:'barley'})[tool]??'crate';
    return {motion,visual,tool,sound:motion==='strike'?'chop':motion==='pour'?'water':'crate',stage:index+1,complete:index===residentJobs[id].steps.length-2};
  }
  if(!Object.hasOwn(recipes,id))return null;
  const plan=recipes[id],step=plan[index];
  if(!step)return null;
  const [motion,visual,prop]=step;
  const tool=motion==='saw'?'handSaw':(motion==='strike'||motion==='sweep'?hardware[id]:null)??hardware[motion]??prop??null;
  const sound=({stone:'mine',wood:'chop',planks:'chop',water:'water',leaves:'till',post:'gift',bridge:'gift',bunting:'kite'})[visual]??'crate';
  return {motion,visual,tool,prop,sound,stage:index+1,complete:visual==='stone'?index===2:index===plan.length-1};
}
export {residentJobCarry} from './resident-jobs.js';
export function forageGesture(result){
  if(result.kind==='collect')return {motion:'gather',visual:result.item==='logs'?'wood':'chips',sound:'crate',stage:1,complete:true};
  if(result.kind==='pull')return {motion:'gather',visual:'leaves',sound:'till',stage:1,complete:true};
  return {motion:'strike',visual:result.type==='tree'?'wood':'chips',tool:result.type==='tree'?'tool':'pickaxe',
    sound:result.type==='tree'?'chop':'mine',stage:result.hit,complete:result.complete};
}
export const handoffCue=tool=>({motion:'signal',visual:'post',tool,prop:tool,sound:'gift',stage:1,complete:true});
export function chippedRockShape(bounds,stage){
  const {min,max}=bounds,wx=max.x-min.x,wy=max.y-min.y,wz=max.z-min.z;
  const a=[[-.02,0,.22],[.23,0,.04],[.62,0,0],[.93,0,.24],[.96,0,.71],[.62,0,.99],[.2,0,.94],[0,0,.71],
    [0,.55,.21],[.13,.77,.76],[.21,.97,.36],[.48,1,.61],[.68,.89,.19],
    [.92,.72,.30],[.99,.43,.65],[.82,.64,.86],[.61,.34,1]];
  const cut=[1,.84,.69,.49][Math.max(0,Math.min(3,stage))];
  return a.map(([x,y,z])=>new THREE.Vector3(min.x+Math.min(x,cut+.1*(y-.4)+.095*(z-.4))*wx,min.y+y*wy,min.z+z*wz));
}

export function makeResidentJobArt(scene,assets,ground,ore){
  const parent=new THREE.Group();scene.add(parent);
  const materials=new Map(),small=new THREE.DodecahedronGeometry(1,0),block=new THREE.BoxGeometry(1,1,1);
  const banner=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.5,.32,0),new THREE.Vector3(0,-.48,0),new THREE.Vector3(.5,.32,0)]);
  banner.computeVertexNormals();
  const ring=new THREE.TorusGeometry(.32,.016,5,20).rotateX(Math.PI/2);
  let live=[],proxy,resetAt=0,lastMine=0,extent=null;
  const material=(color)=>{if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.89,flatShading:true,side:THREE.DoubleSide}));return materials.get(color);};
  const mesh=(geometry,color)=>new THREE.Mesh(geometry,material(color));
  function clear(item){item.obj.removeFromParent();}
  function piece(obj,p,v,size,life,age,mode,offset=0){
    obj.scale.multiplyScalar(size);obj.castShadow=size>.19;parent.add(obj);
    obj.position.set(p.x,p.y,p.z);
    live.push({obj,p,v,life,age,mode,offset});
  }
  function showCut(stage){
    if(stage===lastMine)return;
    lastMine=stage;
    if(proxy){proxy.removeFromParent();proxy.geometry.dispose();proxy=null;}
    ore.visible=stage===0;
    if(stage){
      ore.updateWorldMatrix(true,true);extent??=new THREE.Box3().setFromObject(ore);
      const geometry=new ConvexGeometry(chippedRockShape(extent,stage));
      const pos=geometry.getAttribute('position'),normal=geometry.getAttribute('normal'),tints=[];
      const light=new THREE.Color('#9f9c86'),base=new THREE.Color('#747667');
      for(let i=0;i<pos.count;i++){
        const color=normal.getX(i)>.88?light:base;tints.push(color.r,color.g,color.b);
      }
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
      proxy=new THREE.Mesh(geometry,cutMaterial);proxy.castShadow=true;proxy.receiveShadow=true;parent.add(proxy);
    }
  }
  const cutMaterial=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.98});
  function played(cue,target,eye,now,reduced){
    const {motion,visual,stage,complete,prop}=cue;
    let {x,z}=target;let dx=eye.x-x,dz=eye.z-z;
    const d=Math.hypot(dx,dz);dx=d>.05?dx/d:-Math.sin(eye.yaw);dz=d>.05?dz/d:-Math.cos(eye.yaw);
    if(d<.45){x=eye.x-dx*.9;z=eye.z-dz*.9;}
    if(visual==='stone'){
      showCut(stage);resetAt=now+(complete?5300:90000);
      x=extent.min.x+(extent.max.x-extent.min.x)*[0,.84,.69,.49][stage]+.14;
      z=(extent.min.z+extent.max.z)*.5;
    }
    const p={x,z,y:ground(x,z)+(({stone:.89,wood:.75,bunting:1.37,planks:.78,water:.72,books:.48,supplies:.43})[visual]??.1)};
    const color=palettes[visual],scatter=motion==='strike'||motion==='sweep'||motion==='saw'||motion==='dig';
    const count=reduced?0:visual==='stone'&&complete?8:scatter?6:motion==='pour'||motion==='fill'?9:motion==='gather'?3:0;
    for(let i=0;i<count;i++){
      const theta=i*2.399+stage,spread=(i%3+1)*.13,big=visual==='stone'&&complete&&i===0;
      const obj=mesh(visual==='wood'||visual==='barley'?block:small,color[i%color.length]);
      if(visual==='wood'||visual==='barley')obj.scale.set(.47,1.65,.36);
      const water=visual==='water';
      const start={...p,x:p.x+Math.cos(theta)*.11,z:p.z+Math.sin(theta)*.11};
      const drift=motion==='sweep'?.75:motion==='gather'?.3:.6;
      const lift=water?(motion==='fill'?.55:.18):scatter?.55+i*.055:.52;
      piece(obj,start,{x:dx*drift+Math.cos(theta)*spread,y:lift,z:dz*drift+Math.sin(theta)*spread},
        big?.24:water?.048:visual==='leaves'?.081:.058+(i%3)*.023,big?4.2:water?.92:1.75,0,'scatter',theta);
    }
    if(motion==='saw'){
      const pile=assets.woodPlankStack?assetObject(assets.woodPlankStack,.65):mesh(block,palettes.planks[0]);
      piece(pile,{x,z,y:ground(x,z)+.61},{x:0,y:0,z:0},1,3.5,0,'still');
    }
    if(motion==='hoist'){
      for(let i=0;i<5;i++){
        const side=(i-2)*.23, obj=mesh(banner,color[i%3]);obj.rotation.y=Math.atan2(dx,dz);
        piece(obj,{x:x+dz*side+dx*.45,y:ground(x,z)+1.75-Math.sin(i*Math.PI/4)*.13,z:z-dx*side+dz*.45},
          {x:0,y:0,z:0},.24,8,0,reduced?'still':'hoist',i*.15);
      }
    }else if(motion==='signal'||motion==='write'){
      const obj=mesh(ring,color[0]);const pos={x,z,y:ground(x,z)+.045};
      piece(obj,pos,{x:0,y:0,z:0},1,1.6,0,reduced?'still':'signal');
      const marker=mesh(small,color[1]);piece(marker,{x,y:p.y+1.03,z},{x:0,y:0,z:0},.09,2.4,0,reduced?'still':'signal');
    }else if(motion==='set'||motion==='gather'){
      const isSet=motion==='set';
      for(let i=0;i<(isSet&&visual==='books'?3:1);i++){
        const canAsset=assets[prop]&&i===0;
        const obj=canAsset?assetObject(assets[prop],visual==='books'?.48:.55):mesh(block,color[i%3]);
        if(!canAsset)obj.scale.set(.39,.085,.28);
        const p0={x:x+dx*.35,y:ground(x,z)+.045+i*.08,z:z+dz*.35};
        piece(obj,p0,{x:dx*.18,y:0,z:dz*.18},1,isSet?7:.62,0,reduced?'still':isSet?'set':'lift',i*.2);
      }
    }else if(motion==='pour'){
      const obj=mesh(ring,color[1]);piece(obj,{x,y:ground(x,z)+.029,z},{x:0,y:0,z:0},.74,1.9,0,reduced?'still':'signal');
    }
    while(live.length>45)clear(live.shift());
  }
  function update(dt,now,reduced){
    if(resetAt&&now>=resetAt){resetAt=0;showCut(0);}
    live=live.filter(e=>{
      e.age+=dt;
      const {obj,p,v,age:a,life,mode,offset:o}=e;
      if(a>=life){clear(e);return false;}
      if(!reduced&&mode==='scatter'){
        const f=Math.min(a,.65);
        obj.position.set(p.x+v.x*f,Math.max(ground(p.x+v.x*f,p.z+v.z*f)+.055,p.y+f*v.y-3.9*f*f),p.z+v.z*f);
        if(a<.65)obj.rotation.set(f*4+o,f*3+o,f*2);
      }else if(!reduced&&mode==='hoist'){
        obj.position.y=p.y-.58*Math.max(0,1-a*2.1);
        obj.rotation.z=.16*Math.sin(a*8+o);
      }else if(!reduced&&mode==='signal'){
        obj.position.y=p.y+.17*Math.sin(Math.min(1,a)*Math.PI);
        obj.rotation.y=a*1.9;
      }else if(!reduced&&mode==='set')obj.position.y=p.y+.48*Math.pow(Math.max(0,1-a*3),2);
      else if(!reduced&&mode==='lift')obj.position.set(p.x+v.x*a*2,p.y+.64*a/.62,p.z+v.z*a*2);
      return true;
    });
  }
  return {played,update,resetMine:()=>{resetAt=0;showCut(0);}};
}
