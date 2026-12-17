import * as THREE from 'three';

// Cut away complete courses from the roof down, then reveal the new
// structure from the ground up. Never edit a shared building material.
export function constructionSlice(mesh) {
  mesh.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(mesh);
  if(bounds.isEmpty())return ()=>mesh.position.y;
  const plane=new THREE.Plane(new THREE.Vector3(0,-1,0));
  const shared=new Map();
  function local(material) {
    if(!shared.has(material))shared.set(material,material.clone());
    return shared.get(material);
  }
  mesh.traverse(node=>{
    if(!node.isMesh)return;
    if(!node.userData.ownsMaterial)node.material=Array.isArray(node.material)?node.material.map(local):local(node.material);
    node.userData.ownsMaterial=true;
    for(const material of [node.material].flat()){
      material.clippingPlanes=[plane];
      material.clipShadows=true;
      material.side=THREE.DoubleSide;
      material.needsUpdate=true;
    }
  });
  return fraction=>{
    const floor=bounds.min.y,roof=bounds.max.y;
    plane.constant=THREE.MathUtils.lerp(floor,roof,fraction);
    return plane.constant;
  };
}

// Site-sized footing courses and braced corner frames. Unlike the old
// stockpile props, these trace the shape of the future building at town zoom.
export function rebuildStructure(width, depth, era) {
  const root=new THREE.Group(), frame=new THREE.Group();
  root.name='Rebuild footings';frame.name='Upright rebuild frame';root.add(frame);
  const w=width*.36,d=depth*.34,gap=Math.min(.64,w*.38);
  const stone=era==='space'||era==='modern'?'#bccbd3':'#b2ad91';
  const beam=era==='space'?'#6398ac':era==='modern'?'#bd8547':'#9e5934';
  const matrix=new THREE.Matrix4(), q=new THREE.Quaternion();
  const pos=new THREE.Vector3(), scale=new THREE.Vector3();
  const color=new THREE.Color();
  function batch(parent,rows,name) {
    const geometry=new THREE.BoxGeometry(), material=new THREE.MeshStandardMaterial({roughness:.88});
    const mesh=new THREE.InstancedMesh(geometry,material,rows.length);
    rows.forEach(([x,y,z,w,h,d,tint,tilt=0],i)=>{
      pos.set(x,y,z);scale.set(w,h,d);q.setFromAxisAngle(new THREE.Vector3(0,0,1),tilt);
      mesh.setMatrixAt(i,matrix.compose(pos,q,scale));
      mesh.setColorAt(i,color.set(tint));
    });
    mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData.ownsGeometry=mesh.userData.ownsMaterial=true;parent.add(mesh);
    return mesh;
  }
  const feet=[],wood=[];
  function course(x0,z0,x1,z1) {
    const length=Math.hypot(x1-x0,z1-z0),count=Math.max(1,Math.ceil(length/.63));
    for(let i=0;i<count;i++) {
      const t=(i+.5)/count,x=THREE.MathUtils.lerp(x0,x1,t),z=THREE.MathUtils.lerp(z0,z1,t);
      const alongX=z0===z1;
      feet.push([x,.14,z,alongX?length/count-.024:.33,.28,alongX?.33:length/count-.024,
        color.set(stone).multiplyScalar(i%3===1?.83:1).getHex()]);
    }
  }
  course(-w,-d,w,-d);
  for(const side of [-1,1]){
    course(side*w,-d,side*w,d);
    course(side*gap,d,side*w,d);
    for(const end of [-1,1]) {
      feet.push([side*w,.165,end*d,.44,.33,.44,stone]);
      wood.push([side*w,.94,end*d,.19,1.29,.21,beam]);
      wood.push([side*w,1.54,end*d,.26,.13,.27,'#d19660']);
    }
    wood.push([side*w,1.47,0,.18,.18,2*d,beam]);
  }
  wood.push([0,1.47,-d,2*w,.18,.18,beam],[0,1.47,d,2*w,.18,.18,beam]);
  for(const side of [-1,1])for(const z of [-d,d]){
    wood.push([side*(w-.23),1.22,z,.11,.65,.15,beam,-side*.78]);
  }
  batch(root,feet,'Stone perimeter courses');
  batch(frame,wood,'Braced posts and headers');
  frame.visible=false;
  return {root,frame};
}
