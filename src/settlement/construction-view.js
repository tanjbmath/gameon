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
