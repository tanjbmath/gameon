import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {assetObject} from '../view/models.js';
import {cottageRoom as room} from './cottage-visit.js';

export function makeCottageScene(assets){
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#4a342b');
  scene.add(new THREE.HemisphereLight('#fff0d9','#92786c',2));
  const sun=new THREE.DirectionalLight('#ffdfad',2.2);
  sun.position.set(-3,5,1);scene.add(sun);
  const fire=new THREE.PointLight('#ff9c42',4.6,5,2);
  fire.position.set(-.55,.78,-2.37);scene.add(fire);

  const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.86,...extra});
  const hues=['#a96f43','#b37b4d','#9c6038','#b57a47','#a16740'].map(c=>mat(c));
  const oak=mat('#855236'),walnut=mat('#583827'),trim=mat('#67432d'),honey=mat('#ba824e');
  const ivory=mat('#e8d1ac'),plaster=mat('#ead8b7'),seam=mat('#96674c');
  const moss=mat('#477560'),sage=mat('#76a187'),rust=mat('#963f35'),gold=mat('#d2a362',{metalness:.25,roughness:.48});
  const dark=mat('#312529'),stone=['#a98468','#b48b69','#8b6956','#c89e7b'].map(c=>mat(c));
  const window=mat('#a4c9bd',{emissive:'#9bd8bd',emissiveIntensity:.38,roughness:.66});
  const architecture=[];
  const box=(w,h,d,x,y,z,p,parent=scene,bevel=0)=>{
    const g=bevel?new RoundedBoxGeometry(w,h,d,2,bevel):new THREE.BoxGeometry(w,h,d);
    const mesh=new THREE.Mesh(g,p);
    mesh.position.set(x,y,z);parent.add(mesh);architecture.push(mesh);return mesh;
  };
  const model=(key,max,x,y,z,angle=0)=>{
    if(!assets[key])return;
    const o=assetObject(assets[key],max);
    o.position.set(x,y,z);o.rotation.y=angle;scene.add(o);return o;
  };

  // Narrow individually toned boards, staggered joints, and timber trim.
  box(room.width,.13,room.depth,0,-.085,0,walnut);
  for(let i=0;i<14;i++){
    const x=(i-6.5)*room.width/14;
    const split=-.95+(i%4)*.59;
    const spanA=split+3.1,spanB=3.1-split;
    box(.378,.018,spanA-.013,x,-.009,(split-3.1)/2,hues[(i*7)%5]);
    box(.378,.018,spanB-.013,x,-.009,(split+3.1)/2,hues[(i*3+1)%5]);
  }
  box(5.62,3.12,.16,0,1.52,-3.18,plaster);
  box(5.62,3.12,.16,0,1.52,3.18,plaster);
  box(.16,3.12,6.22,-2.78,1.52,0,plaster);
  box(.16,3.12,6.22,2.78,1.52,0,plaster);
  box(5.65,.16,6.45,0,3.12,0,hues[2]);
  for(const z of [-2.55,-1.3,0,1.3,2.55]){
    box(5.45,.22,.19,0,2.97,z,trim);
  }
  for(const x of [-2.64,2.64])for(const z of [-3.02,3.02]){
    box(.17,3.0,.17,x,1.5,z,walnut);
  }
  for(const z of [-3.095,3.095]){
    box(5.4,.15,.07,0,.09,z,walnut);
    box(5.4,.14,.075,0,.90,z,oak);
  }
  for(const x of [-2.689,2.689]){
    box(.075,.15,6.2,x,.09,0,walnut);
    box(.075,.14,6.2,x,.90,0,oak);
  }

  // Painted, quilted bed and a handwoven runner leave the centre clear.
  const bed=room.furniture.bed;
  for(const x of [-.44,.44])for(const z of [-.83,.83])box(.13,.32,.13,bed.x+x,.16,bed.z+z,walnut,scene,.02);
  box(1.10,.24,1.98,bed.x,.36,bed.z,oak,scene,.045);
  box(1.05,.16,1.86,bed.x,.53,bed.z,ivory,scene,.065);
  box(1.09,.095,1.40,bed.x,.625,bed.z+.19,moss,scene,.040);
  for(let i=0;i<4;i++)box(1.09,.009,.052,bed.x,.675,bed.z-.30+i*.32,sage);
  box(.69,.17,.36,bed.x,.66,bed.z-.64,ivory,scene,.075);
  box(1.12,.54,.13,bed.x,.51,bed.z-.99,walnut,scene,.045);
  box(1.24,.016,2.44,-.17,.018,.52,rust,scene,.015);
  box(1.10,.017,2.27,-.17,.023,.52,ivory);
  box(.98,.018,2.13,-.17,.026,.52,rust);
  for(const z of [-.28,.52,1.32]){
    const stitch=box(.46,.016,.46,-.17,.035,z,gold);stitch.rotation.y=Math.PI*.25;
    const centre=box(.29,.016,.29,-.17,.045,z,moss);centre.rotation.y=Math.PI*.25;
  }

  // Shared town props sit on a purpose-built trestle table and shelves.
  const table=room.furniture.table;
  for(const x of [-.43,.43])for(const z of [-.66,.66])box(.12,.69,.12,table.x+x,.345,table.z+z,walnut,scene,.025);
  box(.97,.085,.10,table.x,.25,table.z,trim);
  box(table.w,.12,table.d,table.x,.735,table.z,honey,scene,.045);
  box(.25,.012,1.37,table.x,.803,table.z,moss);
  model('openJournal',.51,table.x-.20,.816,table.z-.25,.25);
  model('mug',.20,table.x+.31,.811,table.z+.34,-.44);
  const bench=room.furniture.bench;
  box(.34,.092,1.22,bench.x,.43,bench.z,oak,scene,.025);
  for(const z of [-.49,.49])box(.23,.38,.12,bench.x,.19,bench.z+z,trim);
  const desk=room.furniture.desk;
  box(.78,.13,1.08,desk.x,.68,desk.z,honey,scene,.035);
  box(.57,.59,.91,desk.x+.05,.32,desk.z,oak,scene,.045);
  model('flowers',.42,desk.x,.76,desk.z-.14,1.2);
  const cupboard=room.furniture.cupboard;
  box(.66,1.35,1.05,cupboard.x,.685,cupboard.z,oak,scene,.045);
  box(.035,.91,.91,cupboard.x+.335,.72,cupboard.z,trim);
  for(const z of [-.23,.23]){
    box(.043,.83,.41,cupboard.x+.365,.72,cupboard.z+z,honey,scene,.012);
    box(.037,.09,.08,cupboard.x+.401,.76,cupboard.z+z*.35,gold,scene,.014);
  }

  // Masonry hearth and warm lamp, with no real-time shadows.
  box(1.89,.19,.78,-.55,.095,-2.71,stone[1],scene,.035);
  box(1.56,1.49,.35,-.55,.75,-2.99,seam);
  box(.88,.75,.032,-.55,.562,-2.799,dark);
  for(let row=0;row<5;row++){
    for(let j=0;j<5;j++){
      if(row<3&&j>0&&j<4)continue;
      box(.29,.23,.18,-1.16+j*.305,.29+row*.247,-2.74,stone[(row*3+j)%4],scene,.02);
    }
  }
  box(1.76,.13,.42,-.55,1.56,-2.76,oak,scene,.027);
  model('wood',.39,-.53,.19,-2.666,.6);
  const amber=mat('#ffd868',{emissive:'#ff8b27',emissiveIntensity:.64});
  const ember=mat('#f88231',{emissive:'#e76215',emissiveIntensity:.63});
  for(const [i,x] of [-.71,-.52,-.36].entries()){
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.105+i*.008,.24+i*.033,5),i===1?amber:ember);
    flame.position.set(x,.385,-2.59);flame.rotation.z=(i-1)*.21;scene.add(flame);
  }

  // Green hammered panes on the right and a bookcase on the back wall.
  for(const z of [-.81,1.08]){
    box(.10,1.03,.96,2.685,1.97,z,oak,scene,.027);
    box(.025,.81,.75,2.623,1.97,z,window);
    box(.069,.86,.052,2.603,1.97,z,walnut);
    box(.065,.055,.82,2.60,1.97,z,walnut);
    box(.24,.095,1.09,2.59,1.46,z,honey,scene,.028);
  }
  box(1.18,.72,.23,1.53,1.75,-3.00,oak,scene,.035);
  box(1.06,.12,.28,1.53,1.47,-2.94,honey);
  for(let i=0;i<6;i++){
    const book=box(.095,.29+(i%3)*.047,.155,1.11+i*.14,1.69+(i%3)*.022,-2.82,[moss,rust,ivory,honey][i%4],scene,.012);
    book.rotation.z=(i===5?-.16:0);
  }

  // Exit is aligned with the interior stool-free aisle.
  box(1.08,2.21,.13,0,1.12,3.04,trim,scene,.06);
  for(let i=0;i<5;i++)box(.169,2.04,.036,(i-2)*.182,1.04,2.965,hues[i],scene,.012);
  for(const y of [.45,1.72])box(.90,.12,.052,0,y,2.93,walnut);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.075,10,7),gold);
  knob.position.set(-.34,1.08,2.902);scene.add(knob);

  // Batch joinery and masonry by material even where trim is rotated.
  // This leaves room props and the animated resident independent.
  const batches=new Map();
  for(const mesh of architecture){
    mesh.updateMatrix();
    const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrix);
    const list=batches.get(mesh.material)??[];
    list.push(geometry);batches.set(mesh.material,list);
    mesh.geometry.dispose();
    mesh.removeFromParent();
  }
  for(const [paint,parts] of batches){
    scene.add(new THREE.Mesh(mergeGeometries(parts),paint));
    for(const part of parts)part.dispose();
  }

  const source=assets.keeper,mira=assetObject(source,1.66*Math.max(source.size.x,source.size.y,source.size.z)/source.size.y);
  mira.position.set(room.mira.x,0,room.mira.z);
  mira.traverse(node=>{
    if(/Spellbook|Staff|Wand|Mage_Hat/i.test(node.name))node.visible=false;
    if(node.isMesh){node.castShadow=false;node.receiveShadow=false;node.frustumCulled=false;}
  });
  scene.add(mira);
  const mixer=new THREE.AnimationMixer(mira);
  const idle=[...source.animations,...assets.workAnimations.animations].find(a=>a.name==='Idle');
  if(idle)mixer.clipAction(idle).play();
  return {scene,step(eye,dt,reduced){
    mira.rotation.y=Math.atan2(eye.x-room.mira.x,eye.z-room.mira.z);
    if(!reduced)mixer.update(Math.min(dt||0,.05));
  }};
}
