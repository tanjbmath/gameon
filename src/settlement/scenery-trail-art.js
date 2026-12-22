import * as THREE from 'three';
import {mountainSteppingStones} from './scenery-collision.js';

export function mountMountainTrail(scene){
  const n=mountainSteppingStones.length;if(!n)return;
  const rock=new THREE.CylinderGeometry(.56,.63,1,8,1),stone=new THREE.MeshLambertMaterial({color:'#a8a99a'});
  const batch=new THREE.InstancedMesh(rock,stone,n),temp=new THREE.Object3D(),tint=new THREE.Color();
  batch.name='North Lookout stone steps';batch.castShadow=true;batch.receiveShadow=true;
  for(let i=0;i<n;i++){
    const b=mountainSteppingStones[i],h=b.h;
    temp.position.set(b.x,b.y-h/2,b.z);temp.rotation.y=b.angle+Math.PI*.125;temp.scale.set(b.w,h,b.d);temp.updateMatrix();
    batch.setMatrixAt(i,temp.matrix);batch.setColorAt(i,tint.set(i%3===1?'#c3b38b':i%3===2?'#c8c9ae':'#a6b29b'));
  }
  scene.add(batch);
}
