import * as THREE from 'three';
import {bakeModernArt} from './modern-art/batch.js';

// Weave the patterns and the edge into a single small static mesh. The curved
// ends and trailing fringe read as cloth from the high town camera.
function carpet(root, assets){
  const rug=new THREE.Group();
  root.add(rug);
  const source=new THREE.Group();
  const colors={edge:'#df9953',field:'#326c77',border:'#b45e5b',rule:'#f7dda0',petal:'#d8e6c3',rose:'#df887c'};
  const material=new Map(Object.entries(colors).map(([key,color])=>[
    key,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.99}),
  ]));
  const lift=z=>.17*Math.pow(Math.abs(z)/1.31,7);
  function patch(color, points, height=0) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(([x,z])=>[x,lift(z)+height,z]),3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(points.flat(),2));
    geometry.setIndex(points.slice(2).flatMap((_,i)=>[0,i+1,i+2]));
    geometry.computeVertexNormals();
    source.add(new THREE.Mesh(geometry,material.get(color)));
  }
  // Segment the cloth length so long seams follow the raised ends too.
  for(let i=0;i<16;i++){
    const starts=-1.31+i*(2.62/16),ends=starts+2.62/16;
    for(const [width,color,height] of [[.77,'edge',0],[.725,'border',.005],[.61,'rule',.01],[.57,'field',.015]]){
      const start=width<.72?Math.max(starts,-1.155):starts;
      const end=width<.72?Math.min(ends,1.155):ends;
      if(end>start)patch(color,[[-width,start],[-width,end],[width,end],[width,start]],height);
    }
  }
  const diamond=(color,x,z,rx,rz,height)=>patch(color,[[x-rx,z],[x,z+rz],[x+rx,z],[x,z-rz]],height);
  for(const z of [-.76,0,.76]){
    diamond('rule',0,z,.43,.29,.023);
    diamond('field',0,z,.365,.24,.029);
    diamond('rose',0,z,.24,.16,.038);
    diamond('petal',0,z,.10,.065,.044);
    for(const x of [-.495,.495])diamond('petal',x,z,.04,.058,.035);
  }
  for(const z of [-1.20,1.20])for(const x of [-.52,-.26,0,.26,.52]){
    diamond('rule',x,z,.064,.031,.022);
  }
  bakeModernArt(source,rug);
  rug.traverse(node=>{if(node.isMesh)node.castShadow=node.receiveShadow=false;});
  const fringe=new THREE.InstancedMesh(new THREE.CylinderGeometry(.015,.029,.26,5),
    new THREE.MeshStandardMaterial({color:'#f4ca78',roughness:.99}),18);
  rug.add(fringe);
  const tassel=new THREE.Object3D();
  // Animation uses the same seated KayKit pose the village uses at its picnics.
  // The crossing group owns rider transforms, but not cached character buffers.
  const riders=assets?.rider?[
    assets.rider(rug,0,-.29,.39),assets.rider(rug,1,.29,-.09),
  ]:[];
  return (age,steady)=>{
    const t=steady?0:age;
    rug.rotation.z=steady?0:.105*Math.sin(t*1.6);
    rug.rotation.x=steady?.10:.10+.08*Math.sin(t*1.1+.7);
    rug.position.y=steady?0:.025*Math.sin(t*2.2);
    for(let i=0;i<18;i++){
      const end=i<9?-1:1;
      tassel.position.set(((i%9)-4)*.163,.12,end*1.37);
      tassel.rotation.set(end*(1.07+(steady?0:.22*Math.sin(t*3.6+i*.52))),0,.11*Math.sin(i*2));
      tassel.updateMatrix();
      fringe.setMatrixAt(i,tassel.matrix);
    }
    fringe.instanceMatrix.needsUpdate=true;
    for(const pose of riders)pose(t,steady);
  };
}

// The bright orange-and-white Space crossing reuses the CC0 Quaternius model.
// Only its shadow appears while the asset is loading.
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
      shared.forEach(node=>{
        node.userData.disposeActor?.();
        node.removeFromParent();
      });
      const geom=new Set(),mat=new Set();
      for(const group of [root,shadow]){
        group.removeFromParent();
        group.traverse(node=>{if(node.geometry)geom.add(node.geometry);if(node.material)mat.add(node.material);});
      }
      geom.forEach(g=>g.dispose());mat.forEach(m=>m.dispose());
    },
  };
}
