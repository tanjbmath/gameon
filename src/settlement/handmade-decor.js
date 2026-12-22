import * as THREE from 'three';
import {prepareAsset} from '../view/models.js';

// Four small original props sharing the game’s timber-and-stone palette.
export function handmadeDecorAssets(){
  const raw={oak:'#865234',warm:'#bc8654',rim:'#674331',brass:'#d5a458',stone:'#b9b0a1',trim:'#9e9d90',soil:'#664a34',leaf:'#789e56',berry:'#e6af75'};
  const mats=new Map(Object.entries(raw).map(([k,color])=>[k,new THREE.MeshLambertMaterial({color})]));
  const unit=new THREE.BoxGeometry(1,1,1);
  const create=()=>new THREE.Group();
  function put(g,k,x,y,z,w,h,d){
    const m=new THREE.Mesh(unit,mats.get(k));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;
  }
  const table=create();
  for(const x of [-.57,.57])for(const z of [-.32,.32])put(table,'oak',x,.34,z,.13,.68,.13);
  put(table,'rim',0,.64,0,1.23,.13,.64);put(table,'warm',0,.75,0,1.49,.125,.87);
  for(const x of [-.45,-.16,.16,.45])put(table,'oak',x,.808,0,.012,.003,.84);
  const shelf=create();
  for(const x of [-.53,.53])put(shelf,'oak',x,.72,0,.13,1.44,.42);
  put(shelf,'rim',0,.73,-.207,.96,1.10,.048);
  for(const y of [.13,.56,1,1.43])put(shelf,'warm',0,y,0,1.20,.087,.48);
  for(const [i,color] of ['leaf','rim','berry','trim','oak'].entries())
    put(shelf,color,-.35+i*.13,.74,-.06,.10,.26,.22).rotation.z=.07*(i-2);
  const planter=create();
  put(planter,'stone',0,.19,0,.84,.37,.79);put(planter,'soil',0,.37,0,.72,.06,.68);
  for(const x of [-.40,.40])put(planter,'trim',x,.42,0,.10,.14,.86);
  for(const z of [-.38,.38])put(planter,'stone',0,.42,z,.75,.14,.10);
  for(const [i,x] of [-.24,0,.25].entries()){
    put(planter,'leaf',x,.56,.04,.06,.31,.058).rotation.z=.16*(i-1);
    put(planter,'leaf',x-.055,.55,.09,.17,.041,.10).rotation.z=.43;
    put(planter,'berry',x,.72-i*.022,.039,.12,.11,.13);
  }
  const chest=create();
  put(chest,'oak',0,.25,0,1.18,.50,.67);
  put(chest,'warm',0,.55,-.015,1.24,.15,.71);
  for(const x of [-.43,.43]){
    put(chest,'rim',x,.571,-.01,.10,.16,.73);
    put(chest,'rim',x,.272,.339,.10,.47,.030);
    put(chest,'brass',x,.14,.358,.054,.055,.025);
  }
  put(chest,'brass',0,.465,.359,.21,.19,.037);
  put(chest,'rim',0,.46,.384,.046,.065,.021);
  return Object.fromEntries(Object.entries({craftTable:table,craftShelf:shelf,craftPlanter:planter,craftChest:chest}).map(([k,scene])=>[k,prepareAsset({scene})]));
}
