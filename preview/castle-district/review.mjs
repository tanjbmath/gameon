import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeRealm} from '../../src/settlement/realm.js';
import {box,districtLayout,gateShoulders,interior,keep,layoutReview,footprintsOverlap} from './layout.js';
import {makeNavigation,entrance,fieldSpots,footprint} from '../../src/settlement/layout.js';
import {buildings} from '../../src/settlement/definitions.js';

const town=decodeRealm(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
const {pieces,gates}=districtLayout(),review=layoutReview(town);
const occupied=town.buildings;
const main=gates.filter(p=>p.type==='gatehouse');
assert.equal(main.length,1);
assert.ok(main[0].x<0,'the gatehouse is on the bridge approach');
assert.equal(main[0].road,0,'front opens onto the existing east-west trade road');
assert.equal(review.kept.length,17);
assert.equal(new Set(review.kept.map(b=>b.sector)).size,3);
assert.deepEqual(review.conflicts,[]);
assert.deepEqual(review.keepConflicts,[]);
const gateBoxes=gates.flatMap(gateShoulders);
assert.ok(occupied.every(b=>!gateBoxes.some(box=>footprintsOverlap(box,footprint(b,.1)))));
const obstacles=[box(keep),...pieces.filter(p=>p.type==='wall'||p.type==='tower').map(p=>box(p)),...gateBoxes];
const before=makeNavigation(occupied,town.ownedPlots);
const after=makeNavigation(occupied,town.ownedPlots,undefined,obstacles);
const square={x:0,z:0};
for(const b of occupied){
  const points=buildings[b.kind].style==='field'?fieldSpots(b).map(f=>f.edge):[entrance(b)];
  for(const point of points)if(before.route(square,point))assert.ok(after.route(square,point),b.id+' loses its route');
}
for(const gate of gates){
  const sides=[-1,1].map(sign=>({x:gate.x+Math.sin(gate.angle)*2.1*sign,z:gate.z+Math.cos(gate.angle)*2.1*sign}));
  assert.ok(after.route(square,gate),'the square cannot reach '+gate.type);
  assert.ok(after.lineClear(...sides),'the entrance does not actually pass through '+gate.type);
}
console.log('17 existing buildings in 3 districts wholly inside the walls; no overlaps; 5 open road crossings; no existing doorway or crop route lost.');

const {Scene}=await import('three');
const {landmarks}=await import('./landmarks.js');
const {placeCastleDistrict}=await import('./art.js');
for(const id of Object.keys(landmarks)){
  const scene=new Scene();
  const {mesh,landmarkBox}=placeCastleDistrict(scene,()=>0,undefined,'finished',id);
  assert.ok(landmarkBox.min.x>=keep.x-keep.width/2&&landmarkBox.max.x<=keep.x+keep.width/2,id+' exceeds lot width');
  assert.ok(landmarkBox.min.z>=keep.z-keep.depth/2&&landmarkBox.max.z<=keep.z+keep.depth/2,id+' exceeds lot depth');
  for(const [x,z] of [[landmarkBox.min.x,landmarkBox.min.z],[landmarkBox.max.x,landmarkBox.min.z],[landmarkBox.min.x,landmarkBox.max.z],[landmarkBox.max.x,landmarkBox.max.z]]){
    assert.ok(interior({x,z}),id+' crosses the enclosure');
  }
  assert.equal(scene.children.length,1);
  console.log(id,mesh.geometry.attributes.position.count/3,'triangles including walls and gates; fits the landmark lot');
  mesh.geometry.dispose();
  mesh.material.dispose();
}
