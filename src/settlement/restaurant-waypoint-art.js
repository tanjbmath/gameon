import * as THREE from 'three';

// One very small, real world-space mesh. Its beveled faces respond to the
// town's sunlight, fog, camera and toon shading, rather than resembling HUD.
export function createWaiterWaypointArt(scene,ground){
  const shape=new THREE.Shape();
  shape.moveTo(0,0);shape.lineTo(-.43,.50);shape.lineTo(-.19,.50);
  shape.lineTo(-.19,1);shape.lineTo(.19,1);shape.lineTo(.19,.50);shape.lineTo(.43,.50);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:2,steps:1,curveSegments:1});
  geometry.translate(0,.045,-.09);
  const front=new THREE.MeshStandardMaterial({color:'#59dc3f',emissive:'#176d23',emissiveIntensity:.36,roughness:.56,metalness:.03});
  const sides=new THREE.MeshStandardMaterial({color:'#239937',emissive:'#0d4917',emissiveIntensity:.18,roughness:.68});
  const arrow=new THREE.Mesh(geometry,[front,sides]);arrow.name='Task waypoint green 3D arrow';arrow.visible=false;
  // A subtle ghost of the same geometry is only drawn where structures
  // occlude the arrow. Keeps the child from losing it behind a roof.
  const hiddenMaterial=new THREE.MeshBasicMaterial({color:'#5cfa46',opacity:.82,transparent:true,depthWrite:false,depthFunc:THREE.GreaterDepth});
  const ghost=new THREE.Mesh(geometry,hiddenMaterial);ghost.name='Occluded task waypoint hint';ghost.visible=false;ghost.renderOrder=20;
  scene.add(arrow,ghost);
  let last='';
  function set(target,eye,parent=scene,groundAt=ground){
    const visible=!!target&&!!eye;
    arrow.visible=ghost.visible=visible;
    if(!visible){const changed=last!=='';last='';return changed;}
    const distance=Math.hypot(target.x-eye.x,target.z-eye.z);
    const scale=THREE.MathUtils.clamp(distance*.125,.27,1.3);
    const yaw=Math.atan2(eye.x-target.x,eye.z-target.z)+.42;
    const y=groundAt(target.x,target.z)+target.lift;
    const moved=arrow.parent!==parent;if(moved)parent.add(arrow,ghost);
    const stamp=[target.x,target.z,y,scale,yaw].map(n=>Math.round(n*1000)).join(',');
    if(stamp===last&&!moved)return false;last=stamp;
    arrow.position.set(target.x,y,target.z);arrow.scale.setScalar(scale);arrow.rotation.y=yaw;
    ghost.position.copy(arrow.position);ghost.scale.copy(arrow.scale);ghost.rotation.copy(arrow.rotation);
    return true;
  }
  return {set,arrow,ghost};
}
