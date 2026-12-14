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

function cart(root){
  const body=bake(root,p=>{
    p.box(wood,0,.42,0,1.15,.30,1.55);
    p.box(woodDeep,0,.30,0,1.02,.10,1.42);
    for(const side of [-1,1])p.box(woodDeep,side*.60,.52,0,.08,.24,1.5);
    p.box(cloth,0,.62,-.35,.92,.24,.62);
    p.box(cream,0,.75,-.35,.70,.06,.44);
    p.cup(brass,.34,.70,.32,.10,.10,.22);
    for(const [x,z] of [[-.3,.42],[.05,.5]])p.ball(leaf,x,.72,z,.16,.13,.16);
  });
  const wheels=[];
  for(const side of [-1,1]){
    const wheel=bake(root,p=>{
      p.hoop(woodDeep,0,0,0,.30,.045);
      for(let i=0;i<4;i++)p.box(wood,0,0,0,.06,.56,.06).rotation.z=i*Math.PI/4;
      p.cup(brass,0,0,0,.07,.07,.09);
    });
    wheel.position.set(side*.66,.30,.18);
    wheel.rotation.y=Math.PI/2;
    wheels.push(wheel);
  }
  const handle=bake(root,p=>p.box(wood,0,0,0,.07,.07,1.0));
  handle.position.set(0,.62,-1.05);
  handle.rotation.x=.42;
  return (age,steady)=>{
    const t=steady?0:age;
    wheels.forEach(wheel=>{wheel.rotation.z=-t*.55;});
    body.position.y=.02*Math.sin(t*2.4);
    handle.rotation.x=.42+(steady?0:.04*Math.sin(t*2.2));
  };
}

function letter(root){
  const sheet=bake(root,p=>{
    p.box(cream,0,.02,0,.42,.02,.30);
    p.box(cloth,0,.033,0,.15,.012,.15).rotation.y=Math.PI/4;
    p.box(cloth,0,.035,0,.15,.012,.15).rotation.y=-Math.PI/4;
  });
  const glow=bake(root,p=>p.hoop(cream,0,.006,0,.34,.012));
  return (age,steady)=>{
    const t=steady?0:age;
    sheet.rotation.y=.10*Math.sin(t*.9);
    glow.scale.setScalar(1+.10*Math.sin(t*2.1));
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

// The dog is drawn larger than a real dog so the silhouette still says animal
// from the game camera: four legs under a barrel body, a head joined by a neck,
// pricked ears and a tail rooted in the body rather than floating near it.
function dog(root){
  const body=bake(root,p=>{
    p.ball(fur,0,.50,0,.40,.28,.62);
    p.ball(fur,0,.58,.30,.30,.24,.30);
    p.ball(fur,.30,.62,.42,.24,.22,.26);
    p.ball(fur,.46,.52,.60,.16,.13,.16);
    p.ball(furDeep,.48,.62,.60,.06,.06,.06);
    for(const side of [-1,1])p.ball(furDeep,.28+side*.10,.80,.36,.07,.11,.06);
    p.cup(furDeep,-.30,.56,-.40,.055,.09,.30).rotation.x=-.7;
    for(const side of [-1,1]){
      for(const z of [-.22,.26]){
        p.box(furDeep,side*.22,.20,z,.13,.40,.13);
        p.box(furDeep,side*.22,.03,z,.16,.06,.20);
      }
    }
  });
  return (age,steady)=>{
    const t=steady?0:age;
    body.position.y=.04*Math.abs(Math.sin(t*2.4));
    body.rotation.z=.02*Math.sin(t*1.9);
    body.rotation.y=.05*Math.sin(t*.8);
  };
}

// The two travellers stand still and are easy to walk past, so they get the same
// findability the letter has: a soft ring on the ground and a small marker that
// bobs above them.
function marker(root){
  const ring=bake(root,p=>{
    for(const [r,o] of [[1.0,.30],[.72,.22]])p.hoop(cream,0,.02,0,r,.02);
  });
  const pin=bake(root,p=>{
    p.ball(cream,0,0,0,.16,.20,.16);
    p.face ? null : null;
  });
  pin.position.set(0,2.0,0);
  return (age,steady)=>{
    const t=steady?0:age;
    ring.scale.setScalar(1+.04*Math.sin(t*1.6));
    pin.position.y=2.0+(steady?0:.12*Math.sin(t*1.9));
    pin.rotation.y=steady?0:t*.9;
  };
}

// Travellers keep their packs and gain the marker; the letter already reads.
function travellers(root){
  const packsUpdate=packs(root);
  const markerUpdate=marker(root);
  return (age,steady)=>{packsUpdate(age,steady);markerUpdate(age,steady);};
}

const builders={pedlar:cart,letter,travellers,dog};

// The dog is modelled at true size and drawn larger, because at true size its
// silhouette stops reading as an animal from the game's camera.
const visitSizes={dog:1.6};

export function createVisitVisual(scene,kind){
  const root=new THREE.Group();
  root.name='Alderbrook visit: '+kind;
  root.visible=false;
  root.scale.setScalar(visitSizes[kind]??1);
  scene.add(root);
  const update=(builders[kind]??cart)(root);
  return {
    visible(value){root.visible=value;},
    draw(x,y,z,facing,reduced=false,age=0){
      root.visible=true;
      root.position.set(x,y,z);
      root.rotation.y=facing;
      update(age,reduced);
    },
    dispose(){
      const geom=new Set(),mat=new Set();
      root.removeFromParent();
      root.traverse(node=>{if(node.geometry)geom.add(node.geometry);if(node.material)mat.add(node.material);});
      geom.forEach(g=>g.dispose());mat.forEach(m=>m.dispose());
    },
  };
}
