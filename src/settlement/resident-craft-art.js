import {avatarGoods} from './avatar-profile.js';
import * as THREE from 'three';
import {assetObject} from '../view/models.js';
import {homeCraftBench} from './resident-home.js';
import {craftRecipes} from './resident-crafting.js';

export function createCraftBenchArt(scene,state,assets,ground){
  const root=new THREE.Group(),preview=new THREE.Group();root.visible=false;scene.add(root);root.add(preview);
  const unit=new THREE.BoxGeometry(1,1,1);
  const material=color=>new THREE.MeshLambertMaterial({color});
  const fabric=material('#b7a182');
  const oak=material('#af7342'),edge=material('#73452e'),pin=material('#dac18c'),clay=material('#a5573e');
  function box(parent,mat,x,y,z,w,h,d){
    const ob=new THREE.Mesh(unit,mat);ob.scale.set(w,h,d);ob.position.set(x,y,z);ob.castShadow=true;ob.receiveShadow=true;parent.add(ob);return ob;
  }
  for(const x of [-.52,.52])for(const z of [-.22,.22])box(root,edge,x,.35,z,.13,.72,.13);
  box(root,edge,0,.28,0,1.13,.10,.49);
  for(let i=0;i<4;i++)box(root,oak,0,.76,-.245+i*.165,1.38,.13,.158);
  box(root,edge,0,.69,.304,1.26,.16,.064);
  box(root,pin,0,.69,.345,.31,.098,.025);
  for(const x of [-.56,.56])box(root,pin,x,.827,.20,.052,.012,.043);
  function model(name,qty,side=0,color='#b7a182'){
    if(name==='cloth'||name==='wool'){
      fabric.color.set(color);
      for(let i=0;i<Math.min(qty,3);i++)box(preview,fabric,side-.032*i,.859+i*.062,.018*i,.38,name==='wool'?.11:.06,.28);
      return;
    }
    if(name==='bricks'){
      for(let n=0;n<Math.min(3,qty);n++)box(preview,clay,side+(n%2)*.15,.885+Math.floor(n/2)*.105,.01,.15,.105,.13);
      return;
    }
    if(!assets[name])return;
    const obj=assetObject(assets[name],name==='bench'?.49:name==='waystone'?.32:name==='wood'?.43:.30);
    obj.position.set(side,.826,.02);obj.rotation.y=.24;preview.add(obj);
  }
  const samples={logs:'wood',stone:'flint',planks:'woodPlankStack',bricks:'bricks',cloth:'cloth',wool:'wool'};
  let style='',work=null;
  return {set(next){work=next;},
    sync(now,reduced){
      const point=homeCraftBench(state);root.visible=Boolean(point);if(!point)return;
      root.position.set(point.x,ground(point.x,point.z),point.z);
      const key=work?.id+':'+work?.phase;
      if(style!==key){
        style=key;preview.clear();
        const rec=work&&craftRecipes[work.id];
        if(rec){
          if(work.phase==='done')model(rec.asset,rec.output.count??(rec.output.gear?2:1),0,rec.output.gear?avatarGoods[rec.output.gear].color:undefined);
          else if(work.phase==='loaded'||work.phase==='working'){
            const entries=Object.entries(rec.ingredients);
            entries.forEach(([key,qty],i)=>model(samples[key],qty,entries.length>1?(i===0?-.22:.13):0));
          }
        }
      }
      preview.position.y=!reduced&&work?.phase==='working'?Math.abs(Math.sin((now-work.at)/42))*.035:0;
    }};
}
