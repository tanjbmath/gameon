import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareAsset} from '../src/view/models.js';
import {createResidentMountArt,residentMountEyeHeight,residentMountRiderOffset,residentMountSeatHeight} from '../src/settlement/resident-mount-art.js';

const ids=['trailPony','medievalHorse','bicycle','scooter','hoverboard'];
function checkFinite(group){
  group.updateMatrixWorld(true);let meshes=0;
  group.traverse(o=>{assert.ok(o.matrixWorld.elements.every(Number.isFinite));if(o.isMesh){meshes++;assert.ok(o.geometry.attributes.position.count>0);}});
  assert.ok(meshes>0&&meshes<45,`${meshes} mesh draw calls`);
  const b=new T.Box3().setFromObject(group);
  assert.ok([...b.min.toArray(),...b.max.toArray()].every(Number.isFinite));
}
test('every mount has finite lightweight art, correct facing/baseline and lifecycle',()=>{
  const scene=new T.Scene(),art=createResidentMountArt(scene,{ground:()=>3});
  for(const id of ids){
    art.sync(id,{x:2,z:4,yaw:.75},1/60,false);
    assert.equal(art.group.visible,true);assert.deepEqual(art.group.position.toArray(),[2,3,4]);assert.equal(art.group.rotation.y,.75);
    assert.ok(residentMountEyeHeight(id)>residentMountSeatHeight(id));
    assert.ok(residentMountRiderOffset(id)>0);
    for(let i=0;i<60;i++)art.sync(id,{x:2+i/60,z:4,footY:4,yaw:.75},1/60,true);
    assert.deepEqual(art.group.position.toArray(),[2+59/60,4,4]);checkFinite(art.group);
    const b=new T.Box3().setFromObject(art.group);
    assert.ok(b.min.y>=3.90,`${id} sinks into terrain (${b.min.y})`);
  }
  art.sync(null,null);assert.equal(art.group.visible,false);
  art.sync('bicycle',{x:0,z:0});assert.equal(art.group.visible,true);
  art.sync('bicycle',{x:NaN,z:0});assert.equal(art.group.visible,false);
  art.dispose();art.dispose();assert.ok(!scene.children.includes(art.group));
});
test('rolling wheels and hover idle use motion but respect reduced motion',()=>{
  const art=createResidentMountArt(new T.Scene());
  art.sync('bicycle',{x:0,z:0},.05,true);
  const wheel=art.group.getObjectByName('rolling wheel');
  art.sync('bicycle',{x:0,z:.2},.05,true);assert.ok(wheel.rotation.x>.1);
  art.sync('bicycle',{x:0,z:.4},.05,true,true);assert.equal(wheel.rotation.x,0);
  art.sync('hoverboard',{x:0,z:0},.05,false);const hover=art.group.getObjectByName('hover glide');
  assert.notEqual(hover.position.y,0);
  art.sync('hoverboard',{x:0,z:0},.05,false,true);assert.equal(hover.position.y,0);art.dispose();
});
async function loadTestHorse(){
  const raw=fs.readFileSync(new URL('../src/assets/upgrades/horse.glb',import.meta.url)),offset=20+raw.readUInt32LE(12);
  const json=JSON.parse(raw.subarray(20,offset));delete json.images;delete json.textures;json.materials=json.materials?.map(()=>({}));
  const hdr=Buffer.from(raw.subarray(0,20)),str=JSON.stringify(json),chunk=Buffer.from(str.padEnd(Math.ceil(str.length/4)*4));
  hdr.writeUInt32LE(chunk.length,12);hdr.writeUInt32LE(hdr.length+chunk.length+raw.length-offset,8);
  const data=Buffer.concat([hdr,chunk,raw.subarray(offset)]);
  return prepareAsset(await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),''));
}
test('lazy-loaded CC0 rig upgrades fallback and animates without disposing shared kit',async()=>{
  let calls=0;const extras=new Map(),art=createResidentMountArt(new T.Scene(),{extras,wantExtra:key=>{assert.equal(key,'horse');calls++;}});
  art.sync('trailPony',{x:0,z:0},.05,false);
  art.sync('trailPony',{x:0,z:0},.05,false);assert.equal(calls,1);
  const asset=await loadTestHorse();extras.set('horse',asset);
  let disposed=false;asset.scene.traverse(o=>{if(o.isMesh)o.geometry.addEventListener('dispose',()=>disposed=true);});
  art.sync('trailPony',{x:0,z:0},.05,false);
  assert.ok(art.group.getObjectByName('Head'));
  for(let i=0;i<40;i++)art.sync('trailPony',{x:0,z:i*.1},.05,true);
  checkFinite(art.group);
  art.sync('medievalHorse',{x:0,z:0},.05,false);checkFinite(art.group);
  art.dispose();assert.equal(disposed,false);
});
test('mounted avatar uses real rig hip and articulated limbs; first person hands hold the controls',async()=>{
 const {assetObject}=await import('../src/view/models.js'),{mountRiderPose,riderContact}=await import('../src/settlement/mount-rider-pose.js');
 const raw=fs.readFileSync(new URL('../src/assets/forest/keeper.glb',import.meta.url)),off=20+raw.readUInt32LE(12);
 const j=JSON.parse(raw.subarray(20,off));delete j.images;delete j.textures;j.materials=j.materials.map(()=>({}));
 const h=Buffer.from(raw.subarray(0,20)),str=JSON.stringify(j),chunk=Buffer.from(str.padEnd(Math.ceil(str.length/4)*4));h.writeUInt32LE(chunk.length,12);h.writeUInt32LE(h.length+chunk.length+raw.length-off,8);
 const data=Buffer.concat([h,chunk,raw.subarray(off)]),asset=prepareAsset(await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),''));
 for(const id of ids){
   const scene=new T.Scene(),avatar=assetObject(asset,1.84*Math.max(...asset.size)/asset.size.y);scene.add(avatar);
   avatar.position.set(0,0,0);const hips=avatar.getObjectByName('hips');assert(hips);
   const before=avatar.getObjectByName('upperarml').quaternion.clone();
   const offset=mountRiderPose(avatar,id,0,0,false);
   assert(Object.values(offset).every(Number.isFinite));
   if(id!=='hoverboard')assert(Math.abs(hips.getWorldPosition(new T.Vector3()).y-residentMountSeatHeight(id)-.045)<.001,id);
   assert(!before.equals(avatar.getObjectByName('upperarml').quaternion),id);
   assert.equal(offset.z,riderContact[id].back);
   const art=createResidentMountArt(scene,{firstPerson:true});art.sync(id,{x:0,z:0});
   assert.equal(Boolean(art.group.getObjectByName('Mounted hands and reins')),id!=='hoverboard');art.dispose();
 }
});
