import * as THREE from 'three';

// A crossing is spectacle: something passes overhead and is gone. Both kinds are
// built from primitives the way the Modern town events are, so they cost no asset
// load and stay inside the same draw and triangle budget.
const cloth='#b7472f', clothDeep='#8c3223', trim='#f2cb6f', cream='#fff1cd',
  teal='#2f6f74', glass='#bfe9f6', shell='#e8a63c', trimDark='#8a5a1c', tyre='#333a41', glow='#7fd6c8';
const tau=Math.PI*2, {smoothstep}=THREE.MathUtils;

function author(group){
  const materials=new Map();
  const put=(geo,color,x,y,z)=>{
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.82,side:THREE.DoubleSide}));
    const mesh=new THREE.Mesh(geo,materials.get(color));
    mesh.position.set(x,y,z);group.add(mesh);
    return mesh;
  };
  const box=(c,x,y,z,w,h,d)=>put(new THREE.BoxGeometry(w,h,d),c,x,y,z);
  const tube=(c,x,y,z,a,b,h,n=8)=>put(new THREE.CylinderGeometry(a,b,h,n),c,x,y,z);
  const ball=(c,x,y,z,sx,sy,sz)=>{
    const m=put(new THREE.SphereGeometry(1,9,6),c,x,y,z);m.scale.set(sx,sy,sz);return m;
  };
  const hoop=(c,x,y,z,r,h=.035,horizontal=true)=>{
    const m=put(new THREE.TorusGeometry(r,h,6,16),c,x,y,z);
    if(horizontal)m.rotation.x=Math.PI/2;
    return m;
  };
  const face=(c,...pts)=>{
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));
    geo.computeVertexNormals();
    put(geo,c,0,0,0);
  };
  return {box,tube,ball,hoop,face};
}

function bake(parent,build){
  const source=new THREE.Group();build(author(source));
  source.traverse(node=>{if(node.isMesh)node.castShadow=false;});
  parent.add(source);
  return source;
}

// A woven rug, rolled at the leading edge, with two crew sitting cross-legged and
// tassels that trail. It ripples along its length as it flies.
function carpet(root){
  const rug=bake(root,p=>{
    p.box(cloth,0,0,0,1.5,.045,2.6);
    p.box(clothDeep,0,.024,0,1.1,.012,2.3);
    p.box(trim,0,.026,1.18,.42,.014,.2);
    p.box(trim,0,.026,-1.18,.42,.014,.2);
    for(const side of [-1,1])for(const z of [-.7,.2])
      p.box(trim,side*.72,.02,z,.06,.01,.34);
    p.tube(clothDeep,0,.06,1.32,.075,.075,1.4).rotation.z=Math.PI/2;
    for(const [x,z] of [[-.24,.24],[.26,.28]]){
      p.ball(cream,x,.16,z,.15,.13,.15);
      p.ball(clothDeep,x,.29,z,.12,.10,.12);
    }
  });
  const tassels=[];
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const tassel=bake(root,p=>p.box(trim,0,0,0,.035,.30,.035));
    tassel.position.set(side*.76,-.16,-.95+i*.62);
    tassels.push(tassel);
  }
  return (age,steady)=>{
    const t=steady?0:age;
    rug.rotation.z=.05*Math.sin(t*1.6);
    rug.rotation.x=.03*Math.sin(t*1.1+.7);
    rug.position.y=.02*Math.sin(t*2.2);
    tassels.forEach((tassel,i)=>{
      tassel.rotation.x=(steady?0:.42*Math.sin(t*3.1+i*.8));
      tassel.position.y=-.16+(steady?0:.06*Math.cos(t*2.6+i));
    });
  };
}

// A child's hover car: a long low body with a real cabin, a windscreen and side
// windows you can see through, and three lit thrusters under it. The first
// version was an amber pod with a flat dark strip underneath and no glazing,
// which read as a blimp rather than something flying under its own power.
function car(root){
  const shellGroup=bake(root,p=>{
    // Longer than it is tall, and rounded at the nose.
    p.box(shell,0,.30,0,1.02,.40,2.10);
    p.box(shell,0,.30,.98,.86,.34,.42);
    p.box(trimDark,0,.09,0,1.06,.10,2.06);
    // Cabin: a roof, a dark frame, and glazing that is darker than the body.
    p.box(shell,0,.66,-.16,.82,.34,.98);
    p.box(cream,0,.84,-.16,.78,.07,.94);
    p.box(trimDark,0,.66,-.66,.84,.34,.07);
    for(const side of [-1,1]){
      p.box(trimDark,side*.415,.66,-.16,.07,.34,.98);
      p.box(glass,side*.425,.68,-.16,.03,.24,.80);
    }
    // A raked windscreen at the front of the cabin and a rear window.
    p.face(glass,[-.36,.52,-.66],[.36,.52,-.66],[.30,.80,-.62]);
    p.face(glass,[-.36,.52,-.66],[.30,.80,-.62],[-.30,.80,-.62]);
    p.box(glass,0,.68,.33,.62,.22,.04);
    // Lamps at the nose, fins at the tail.
    for(const side of [-1,1]){
      p.ball(cream,side*.30,.30,1.12,.12,.09,.09);
      p.face(shell,[side*.51,.34,-.72],[side*.72,.34,-1.02],[side*.51,.16,-.96]);
    }
  });
  // Three thrusters under the body, glowing, so it clearly lifts itself.
  const thrusters=[];
  for(const [x,z] of [[-.30,.62],[.30,.62],[0,-.58]]){
    const jet=bake(root,p=>{
      p.tube(trimDark,0,0,0,.16,.19,.10,12);
      p.hoop(glow,0,-.05,0,.15,.028);
      p.ball(cream,0,-.09,0,.12,.05,.12);
    });
    jet.position.set(x,.06,z);
    thrusters.push(jet);
  }
  const skids=bake(root,p=>{
    for(const side of [-1,1])p.box(trimDark,side*.36,.10,0,.10,.08,1.5);
  });
  return (age,steady)=>{
    const t=steady?0:age;
    shellGroup.position.y=.03*Math.sin(t*1.9);
    shellGroup.rotation.z=.035*Math.sin(t*1.3);
    skids.position.y=.02*Math.sin(t*1.9);
    thrusters.forEach((jet,index)=>{
      const pulse=steady?1:.86+.18*Math.sin(t*6.5+index*2.1);
      jet.scale.set(pulse,pulse,1);
    });
  };
}

const sizes={carpet:2.6,car:2.1};

export function createCrossingVisual(scene,kind){
  const root=new THREE.Group();
  root.name='Alderbrook crossing: '+kind;
  root.visible=false;
  root.scale.setScalar(sizes[kind]??1);
  scene.add(root);
  // A soft shadow on the ground beneath it, in the scene rather than under the
  // flying root, because that is what makes the height legible from above.
  const shadow=new THREE.Group();
  const shadowMaterial=opacity=>new THREE.MeshBasicMaterial({color:'#1b2418',transparent:true,opacity,depthWrite:false});
  for(const [radius,opacity] of [[1.55,.16],[1.15,.14],[.75,.12]]){
    const disc=new THREE.Mesh(new THREE.CircleGeometry(radius,18),shadowMaterial(opacity));
    disc.rotation.x=-Math.PI/2;
    shadow.add(disc);
  }
  shadow.name='Alderbrook crossing shadow: '+kind;
  shadow.visible=false;
  scene.add(shadow);
  const update=(kind==='car'?car:carpet)(root);
  return {
    visible(value){root.visible=value;shadow.visible=value;},
    draw(x,y,z,facing,reduced=false,age=0,groundY=y-7){
      root.visible=true;
      root.position.set(x,y,z);
      root.rotation.y=facing;
      update(age,reduced);
      shadow.visible=true;
      shadow.position.set(x,groundY+.03,z);
      shadow.rotation.y=facing;
      const sway=reduced?0:.06*Math.sin(age*1.7);
      shadow.scale.setScalar(1+sway);
    },
    dispose(){
      const geom=new Set(),mat=new Set();
      for(const group of [root,shadow]){
        group.removeFromParent();
        group.traverse(node=>{if(node.geometry)geom.add(node.geometry);if(node.material)mat.add(node.material);});
      }
      geom.forEach(g=>g.dispose());mat.forEach(m=>m.dispose());
    },
  };
}
