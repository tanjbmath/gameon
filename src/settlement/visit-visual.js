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

function dog(root){
  const body=bake(root,p=>{
    p.ball(fur,0,.42,0,.34,.26,.52);
    p.ball(fur,.26,.50,.10,.20,.19,.20);
    p.ball(furDeep,.40,.46,.20,.11,.09,.12);
    for(const side of [-1,1]){
      p.ball(furDeep,side*.14,.26,-.16,.09,.15,.09);
      p.ball(furDeep,side*.14,.26,.20,.09,.15,.09);
    }
    p.ball(furDeep,.18,.62,.02,.07,.09,.07);
    p.ball(furDeep,-.30,.46,-.10,.09,.11,.13);
  });
  const tail=bake(root,p=>p.ball(fur,-.34,.52,-.16,.07,.20,.07));
  tail.position.set(-.34,.52,-.16);
  return (age,steady)=>{
    const t=steady?0:age;
    body.position.y=.03*Math.abs(Math.sin(t*2.6));
    body.rotation.z=.02*Math.sin(t*1.9);
    tail.rotation.z=steady?-.5:.5*Math.sin(t*5.2);
  };
}

const builders={pedlar:cart,letter,packs,travellers:packs,dog};

export function createVisitVisual(scene,kind){
  const root=new THREE.Group();
  root.name='Alderbrook visit: '+kind;
  root.visible=false;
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
