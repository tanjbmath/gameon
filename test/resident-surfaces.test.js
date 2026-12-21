import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHomeSurfaceProbe} from '../src/settlement/resident-surfaces.js';
import {decodeRealm,newRealm} from '../src/settlement/realm.js';
import {homeDecorPosition,homeDecor,homeInteriorFixtures,homeHasSurfaceItems,personalLand,purchaseHomeDecoration,relocateHomeDecoration,removeHomeDecoration,setUpHome} from '../src/settlement/resident-home.js';
import {residentSkills,residentWork} from '../src/settlement/resident-jobs.js';

const top=()=>{const node=new THREE.Mesh(new THREE.BoxGeometry(1,.1,1),new THREE.MeshBasicMaterial());node.position.y=.75;node.updateMatrixWorld(true);return node;};
const eyeTo=(x,y,z)=>({x:0,z:1.7,yaw:Math.atan2(x,z-1.7),pitch:Math.atan2(y-1.62,Math.hypot(x,z-1.7))});
test('the ray accepts a level surface only when the full footprint and height fit',()=>{
  const run=createHomeSurfaceProbe(),table=top();
  const request={roots:[table],eye:eyeTo(0,.8,0),side:'interior',height:0,size:{w:.24,d:.24,height:.32}};
  assert.deepEqual(run(request)?.point,{x:0,z:0,y:.8,surface:'cabin-flat'});
  assert.equal(run({...request,eye:eyeTo(.43,.8,0)})?.ok,false);
  assert.equal(run({...request,size:{w:1.1,d:1.1,height:.4}})?.ok,false);
  const lowShelf=top();lowShelf.position.y=1.07;lowShelf.updateMatrixWorld(true);
  assert.equal(run({...request,roots:[table,lowShelf],eye:eyeTo(0,.8,.45)})?.ok,false);
  assert.equal(run({...request,size:{...request.size,floorOnly:true}})?.ok,false);
});
test('flat garden furniture is tagged and free-standing supports cannot be moved out from under items',()=>{
  const s=newRealm(()=>.4);setUpHome(s);const l=personalLand(s);
  const funds=residentWork(s);funds.gold=150;for(const d of Object.keys(residentSkills))funds.skills[d]=20;
  assert.ok(purchaseHomeDecoration(s,'garden-barrel'));assert.ok(purchaseHomeDecoration(s,'zodiac-rat'));
  const support={x:l.x+2.5,z:l.z+2.3};
  assert.ok(relocateHomeDecoration(s,'garden-barrel',support,'garden'));
  assert.ok(relocateHomeDecoration(s,'zodiac-rat',{...support,y:1.1,surface:'garden:garden-barrel'},'garden'));
  assert.equal(homeHasSurfaceItems(s,'garden-barrel'),true);
  assert.equal(removeHomeDecoration(s,'garden-barrel'),false);
  const restored=decodeRealm(JSON.stringify(s));
  const flower=homeDecor(restored,'garden').find(item=>item.id==='zodiac-rat');
  assert.equal(homeDecorPosition(restored,flower).y,1.108);
  assert.ok(removeHomeDecoration(s,'zodiac-rat'));assert.ok(removeHomeDecoration(s,'garden-barrel'));
});
test('tabletop objects save at the hit height, without blocking foot traffic around the table',()=>{
  const s=newRealm(()=>.4);setUpHome(s);residentWork(s).gold=50;purchaseHomeDecoration(s,'shelf-mug');
  const room={width:5.6,depth:6.4,fixtures:{table:{x:1.6,z:-1,w:1,d:1}}};
  assert.ok(relocateHomeDecoration(s,'shelf-mug',{x:1.65,z:-1,y:.795,surface:'cabin-flat'},'interior',null,null,room));
  const restored=decodeRealm(JSON.stringify(s));
  assert.equal(homeDecor(restored,'interior')[0].point.y,.795);
  assert.deepEqual(homeInteriorFixtures(restored),{});
});
