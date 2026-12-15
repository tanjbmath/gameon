import * as THREE from 'three';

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

function bake(parent,build){
  const source=new THREE.Group();
  build(author(source));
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
  bake(root,p=>{
    p.box(wood,0,.30,0,.94,.24,1.30);
    p.box(woodDeep,0,.19,0,.84,.09,1.18);
    for(const side of [-1,1])p.box(woodDeep,side*.49,.36,0,.05,.20,1.28);
    p.box(woodDeep,0,.36,.66,.94,.20,.05);
    // The load sits proud of the rim so the body cannot read as a closed shed.
    p.cup(brass,-.20,.44,.28,.11,.11,.30);
    p.box(cream,.22,.44,-.10,.34,.20,.30);
    p.box(leaf,-.24,.46,-.32,.30,.18,.26);
    p.box(cloth,.02,.42,.50,.30,.16,.22);
    p.ball(leaf,.16,.53,.34,.13,.10,.13);
  });
  for(const side of [-1,1]){
    const wheel=bake(root,p=>{
      p.cup(woodDeep,0,0,0,.20,.20,.05,14).rotateX(Math.PI/2);
      p.hoop(brass,0,0,0,.20,.022);
      p.cup(brass,0,0,0,.045,.045,.07).rotateX(Math.PI/2);
    });
    wheel.position.set(side*.48,.20,-.10);
  }
  for(const side of [-1,1]){
    const shaft=bake(root,p=>p.box(wood,0,0,0,.05,.05,.86));
    shaft.position.set(side*.34,.34,.92);
    shaft.rotation.x=-.10;
  }
  // This cart is parked. It should not roll or jostle while customers browse.
  return ()=>{};
}

// The envelope used to be about twenty pixels at game zoom, so only its ring was
// findable. It is now nearly twice the size with a bigger seal, so the letter
// itself reads, not just the marker above it.
function letter(root){
  const sheet=bake(root,p=>{
    p.box(cream,0,.03,0,.92,.05,.66);
    p.box('#efe3c4',0,.056,0,.84,.008,.58);
    p.box(cloth,0,.075,0,.26,.014,.26).rotation.y=Math.PI/4;
    p.box(cloth,0,.078,0,.26,.014,.26).rotation.y=-Math.PI/4;
    p.ball(brass,0,.084,0,.055,.02,.055);
  });
  return (age,steady)=>{
    const t=steady?0:age;
    sheet.rotation.y=.10*Math.sin(t*.9);
  };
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
    draw(x,y,z,facing,reduced=false,age=0){
      root.visible=true;
      root.position.set(x,y,z);
      root.rotation.y=facing;
      update(age,reduced);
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
