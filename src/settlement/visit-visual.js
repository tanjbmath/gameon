import * as THREE from 'three';
import {pedlarUnpack} from './visit-arrivals.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The props the four visits bring: a handcart, a sealed letter, two travel packs
// and a small dog. The people themselves are drawn with the town's own rigged
// citizens, so nothing here stands in for a finished character model.
const wood='#9a6a46', woodDeep='#7a5134', cloth='#b7472f', cream='#fff1cd',
  brass='#c99a4e', ink='#3a4550', leaf='#6c9a5f', fur='#a97c4f', furDeep='#7d5836';
const tau=Math.PI*2;

function author(group){
  const materials=new Map();
  const put=(geo,color,x,y,z)=>{
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.85,side:THREE.DoubleSide}));
    const mesh=new THREE.Mesh(geo,materials.get(color));
    mesh.position.set(x,y,z);group.add(mesh);
    return mesh;
  };
  const box=(c,x,y,z,w,h,d)=>put(new THREE.BoxGeometry(w,h,d),c,x,y,z);
  const cup=(c,x,y,z,a,b,h,n=9)=>put(new THREE.CylinderGeometry(a,b,h,n),c,x,y,z);
  const ball=(c,x,y,z,sx,sy,sz)=>{const m=put(new THREE.SphereGeometry(1,9,6),c,x,y,z);m.scale.set(sx,sy,sz);return m;};
  const hoop=(c,x,y,z,r,h=.03)=>{const m=put(new THREE.TorusGeometry(r,h,6,16),c,x,y,z);m.rotation.x=Math.PI/2;return m;};
  return {box,cup,ball,hoop};
}

function bake(parent,build,pack=false){
  const source=new THREE.Group();
  build(author(source));
  if(pack){
    source.updateMatrixWorld(true);
    const meshes=[...source.children],geometries=meshes.map(m=>{
      const g=m.geometry.applyMatrix4(m.matrixWorld), colors=new Float32Array(g.attributes.position.count*3);
      for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i);
      g.setAttribute('color',new THREE.BufferAttribute(colors,3));
      return g;
    });
    source.clear();
    source.add(new THREE.Mesh(mergeGeometries(geometries),
      new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide})));
    geometries.forEach(g=>g.dispose());
    new Set(meshes.map(m=>m.material)).forEach(m=>m.dispose());
  }
  source.traverse(node=>{if(node.isMesh)node.castShadow=false;});
  parent.add(source);
  return source;
}

// The cart used to read as a shed: a closed box with a roof-like cloth cap and
// two big cross-spoked wheels, which is a granary on legs, not a barrow. It is
// now an open two-wheeled handcart with small solid wheels, low sides and the
// load showing above the rim, and two long shafts pointing where the pedlar
// stands, so the person is the first thing you see and the cart is what he pulls.
function cart(root){
  const part=build=>bake(root,build,true);
  part(p=>{
    p.box(wood,0,.30,0,.94,.24,1.30);
    p.box(woodDeep,0,.19,0,.84,.09,1.18);
    for(const side of [-1,1])p.box(woodDeep,side*.49,.36,0,.05,.20,1.28);
    p.box(woodDeep,0,.36,.66,.94,.20,.05);
    // The load sits proud of the rim so the body cannot read as a closed shed.
    p.cup(brass,.22,.44,-.32,.11,.11,.30);
    p.box(cream,.22,.44,-.10,.34,.20,.30);
    p.box(leaf,.13,.46,-.45,.27,.18,.21);
    p.box(cloth,.15,.42,.48,.26,.16,.22);
    p.ball(leaf,.28,.53,.36,.09,.09,.11);
  });
  for(const side of [-1,1]){
    const wheel=part(p=>{
      p.cup(woodDeep,0,0,0,.20,.20,.05,14).rotateX(Math.PI/2);
      p.hoop(brass,0,0,0,.20,.022);
      p.cup(brass,0,0,0,.045,.045,.07).rotateX(Math.PI/2);
    });
    wheel.position.set(side*.48,.20,-.10);
  }
  for(const side of [-1,1]){
    const shaft=part(p=>p.box(wood,0,0,0,.05,.05,.86));
    shaft.position.set(side*.34,.34,.92);
    shaft.rotation.x=-.10;
  }
  // What looks like a canvas lid on arrival flips out as a small display shelf.
  const flap=part(p=>{
    p.box(woodDeep,.22,0,0,.47,.061,.70);
    p.box(cloth,.22,.036,0,.42,.022,.62);
    p.box('#f2c682',.39,.049,0,.029,.011,.60);
    p.box('#f2c682',.07,.049,0,.029,.011,.60);
    for(const z of [-.24,.24]){
      p.box(brass,.025,.039,z,.10,.019,.07);
      p.ball(brass,.435,.032,z,.029,.032,.029);
    }
  });
  flap.position.set(-.48,.495,0);
  const wares=[
    part(p=>{
      p.cup('#549482',0,.084,0,.094,.075,.167);
      p.cup(cream,0,.143,0,.080,.094,.065);
      p.cup(woodDeep,0,.187,0,.058,.057,.030);
      p.box(brass,0,.116,.082,.074,.065,.030);
    }),
    part(p=>{
      p.box('#749cbc',0,.052,0,.20,.104,.24);
      p.box(cream,0,.106,0,.055,.017,.25);
      p.box('#d67f49',.003,.113,0,.192,.020,.22);
    }),
    part(p=>{
      p.cup(woodDeep,0,.046,0,.090,.077,.092,12);
      for(const [x,z] of [[0,.038],[-.043,-.020],[.046,-.021]])
        p.ball('#d69b55',x,.112,z,.043,.047,.043);
      p.ball(leaf,.00,.157,.037,.031,.016,.020);
    }),
  ];
  return (age,steady)=>{
    const {open,goods}=pedlarUnpack(age,steady);
    flap.rotation.z=Math.PI*open;
    wares.forEach((item,i)=>item.position.set(...goods[i]));
  };
}

function envelope(p){
  p.box(cream,0,.03,0,.92,.05,.66);
  p.box('#efe3c4',0,.056,0,.84,.008,.58);
  p.box(cloth,0,.075,0,.26,.014,.26).rotation.y=Math.PI/4;
  p.box(cloth,0,.078,0,.26,.014,.26).rotation.y=-Math.PI/4;
  p.ball(brass,0,.084,0,.055,.02,.055);
}
function letter(root){
  const sheet=bake(root,envelope);
  return (age,steady,waiting)=>{
    sheet.visible=!!waiting;
    sheet.rotation.y=steady?0:.10*Math.sin(age*.9);
  };
}

export function carriedVisitLetter(hand,rigScale){
  const held=bake(hand,envelope);
  held.scale.setScalar(.55/rigScale);
  held.position.set(0,-.06/rigScale,.035/rigScale);
  held.rotation.x=Math.PI*.46;
  return held;
}

function packs(root){
  const one=bake(root,p=>{
    p.box(cloth,0,.26,0,.44,.42,.34);
    p.box(woodDeep,0,.44,0,.46,.08,.36);
    p.cup(wood,0,.52,.06,.05,.05,.22);
  });
  one.position.set(-.52,0,0);
  const two=bake(root,p=>{
    p.box(leaf,0,.22,0,.40,.34,.32);
    for(let i=0;i<4;i++)p.ball(cream,-.12+i*.08,.40,.02,.055,.09,.055);
  });
  two.position.set(.52,0,0);
  return (age,steady)=>{
    const t=steady?0:age;
    one.position.y=.01*Math.sin(t*1.7);
    two.position.y=.01*Math.sin(t*1.7+1.1);
  };
}

// One attention treatment for every visit, so a child learns one language rather
// than three: a soft ring on the ground and a marker bobbing above the visitor.
// It used to be on the letter and the travellers only, which made the two most
// characterful visitors the two easiest to walk past.
function marker(root){
  const ring=bake(root,p=>{
    for(const [r] of [[1.05],[.78]])p.hoop(cream,0,.02,0,r,.02);
  });
  const pin=bake(root,p=>{
    p.ball(cream,0,0,0,.17,.21,.17);
    p.ball(cloth,0,-.10,0,.10,.10,.10);
  });
  pin.position.set(0,2.05,0);
  return (age,steady)=>{
    const t=steady?0:age;
    ring.scale.setScalar(1+.04*Math.sin(t*1.6));
    pin.position.y=2.05+(steady?0:.13*Math.sin(t*1.9));
    pin.rotation.y=steady?0:t*.9;
  };
}

// The dog is not built here. The game already ships a low-poly village dog that
// roams Hearthside, so the visit draws that model instead: it matches the ducks
// and the other animals by construction rather than by imitation.
// Keep actors in the same local frame as the props. The market cart owns the
// center; travellers stand in front of their packs, not inside them.
const visitorOffsets = {
  pedlar:[[-.99,-.10]],
  travellers:[[-.58,.55],[.58,.55]],
};
export function visitGuestPosition(visit,index,facing){
  const [right,forward]=visitorOffsets[visit.kind][index];
  const sin=Math.sin(facing),cos=Math.cos(facing);
  return {x:visit.x+cos*right+sin*forward,z:visit.z-sin*right+cos*forward};
}

const builders={pedlar:cart,letter,travellers:packs,dog:()=>()=>{}};

export function createVisitVisual(scene,kind){
  const root=new THREE.Group();
  root.name='Alderbrook visit: '+kind;
  root.visible=false;
  scene.add(root);
  const prop=new THREE.Group();
  root.add(prop);
  const update=(builders[kind]??cart)(prop);
  const attention=marker(root);
  return {
    visible(value){root.visible=value;},
    draw(x,y,z,facing,reduced=false,age=0,waiting=true){
      root.visible=true;
      root.position.set(x,y,z);
      root.rotation.y=facing;
      update(age,reduced,waiting);
      attention(age,reduced);
    },
    dispose(){
      const geom=new Set(),mat=new Set();
      root.removeFromParent();
      root.traverse(node=>{if(node.geometry)geom.add(node.geometry);if(node.material)mat.add(node.material);});
      geom.forEach(g=>g.dispose());mat.forEach(m=>m.dispose());
    },
  };
}
