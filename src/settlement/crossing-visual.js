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

// The Space crossing is a spaceship, and it is not hand-built. Two rounds of
// authored geometry read as an amber wedge with a slab on top at the game's own
// camera, so this one is a CC0 Quaternius ship (credited in
// assets/upgrades/ATTRIBUTION.md). The model loads asynchronously: until it
// arrives the crossing is only its ground shadow, which is honest rather than a
// stand-in shape that has to be judged and replaced again.
export const shipLength=5.4;
// The lift that centres a loaded model on its crossing root. The box arrives in
// world space and already carries the root's height, so the root comes out
// before the sign flips; doing it the other way round cancels the clearance.
export const shipLift=(worldCentreY,rootY)=>-(worldCentreY-rootY);
function ship(root,assets){
  let model=null,baseY=0;
  return (age,steady)=>{
    if(!model&&assets){
      assets.want('spaceship');
      if(assets.has('spaceship')){
        model=assets.make('spaceship',shipLength,root);
        // assetObject stands a model on its own base; something in flight should
        // ride about its middle, so lift it by half its height. The box is
        // measured in world space and already carries this crossing root's own
        // height, so take that out before using the value as a local offset.
        // The matrices are forced fresh first. On the frame a crossing first
        // appears the root has only just been added to the scene, so its world
        // matrix is still identity and a box measured now would be read as if the
        // root sat at the origin. That puts the lift out by the whole clearance,
        // and because it is stored once it stays out. This does not change the
        // arithmetic; it removes the dependence on mount order.
        model.position.y=0;
        root.updateWorldMatrix(true,true);
        const box=new THREE.Box3().setFromObject(model);
        baseY=shipLift(box.getCenter(new THREE.Vector3()).y,root.position.y);
        model.position.y=baseY;
        // The soft disc is the shadow this whole set uses, so the ship casts no
        // second one, and the clone's buffers belong to the cached library asset.
        model.userData.sharedAsset=true;
        model.traverse(node=>{if(node.isMesh)node.castShadow=false;});
      }
    }
    if(!model)return;
    const t=steady?0:age;
    model.position.y=baseY+.06*Math.sin(t*1.9);
    model.rotation.z=.05*Math.sin(t*1.3);
    model.rotation.x=.02*Math.sin(t*1.1+.7);
  };
}

const sizes={carpet:2.6,ship:1};
// The ship is longer than the rug, so the soft shadow under it spreads to match.
const shadowScale={carpet:1,ship:1.25};

export function createCrossingVisual(scene,kind,assets){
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
  const update=(kind==='ship'?ship:carpet)(root,assets);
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
      shadow.scale.setScalar((shadowScale[kind]??1)*(1+sway));
    },
    dispose(){
      // The ship is a clone of a cached library model: its geometry and materials
      // belong to the cache, so drop it without disposing them.
      const shared=[];
      root.traverse(node=>{if(node.userData?.sharedAsset)shared.push(node);});
      shared.forEach(node=>node.removeFromParent());
      const geom=new Set(),mat=new Set();
      for(const group of [root,shadow]){
        group.removeFromParent();
        group.traverse(node=>{if(node.geometry)geom.add(node.geometry);if(node.material)mat.add(node.material);});
      }
      geom.forEach(g=>g.dispose());mat.forEach(m=>m.dispose());
    },
  };
}
