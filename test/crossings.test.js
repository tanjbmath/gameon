import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {snapshot} from '../preview/modern/fixture.js';
import {fullReserveTown} from '../preview/reserves/full-town.js';
import {newSettlement,decodeSettlement,stepSettlement} from '../src/settlement/simulation.js';
import {advanceTownEventCycle,roundKinds,townEventKind} from '../src/settlement/town-event-cycle.js';
import {activeTownMoment,crossingClearance,crossingFor,crossingKinds,crossingSeconds,isCrossingMoment,restoreTownMoment,startsTownMoment,townMoments} from '../src/settlement/town-moments.js';
import {activeSantaVisit} from '../src/settlement/santa-visit.js';
import {activeDucklingVisit} from '../src/settlement/duckling-visit.js';
import {publicScene} from '../src/settlement/visit-protocol.js';
import {createCrossingVisual} from '../src/settlement/crossing-visual.js';
import {readFileSync} from 'node:fs';

// The ship is a library model that arrives asynchronously, so the visual test
// mounts a stand-in of the same shape: one group holding one mesh, added to the
// crossing root exactly as extraObject adds the real one.
const stubShip=()=>({
  want(){},
  has:()=>true,
  make(name,size,parent){
    const group=new THREE.Group();
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,.3,.4),new THREE.MeshStandardMaterial());
    mesh.position.y=.15;group.add(mesh);
    group.scale.setScalar(size);
    parent.add(group);
    return group;
  },
});

const KINDS=['santa','duckling','fiddler','star','pedlar','dog','letter','travellers','carpet','ship'];
const developed=(buildings=[])=>{
  const s=newSettlement();
  s.lessons.push({id:'lesson',activity:'arithmetic-practice'});
  s.districts.industry.level=2;
  s.buildings.push(...buildings);
  return s;
};
const cycleFor=(s,kind)=>{
  const seed=1234, list=roundKinds(s);
  const serial=Array.from({length:12},(_,i)=>i).find(i=>townEventKind(seed,i,list)===kind);
  assert.notEqual(serial,undefined,'no slot deals '+kind);
  s.townMoment=s.santaVisit=s.ducklingVisit=s.townShow=s.modernTownEvent=null;
  s.townEventCycle={seed,serial,nextAt:s.time};
  return serial;
};

test('the round deals the carpet in every era and the ship only once Space is reached',()=>{
  const plain=roundKinds(newSettlement());
  assert.deepEqual(plain,['santa','duckling','fiddler','star','pedlar','dog','letter','travellers','carpet']);
  const space=fullReserveTown(true);
  assert.ok(space.buildings.some(pose=>pose.era==='space'),'the full reserve town is a Space town');
  assert.deepEqual(roundKinds(space),[...KINDS]);
  // Five kinds deal every kind once a round and never repeat across a boundary.
  const list=roundKinds(newSettlement());
  for(const seed of [0,1,1234,123456,0xffffffff]){
    const rolls=Array.from({length:500},(_,i)=>townEventKind(seed,i,list));
    for(let i=0;i+list.length<=rolls.length;i+=list.length)
      assert.equal(new Set(rolls.slice(i,i+list.length)).size,list.length);
    for(let i=1;i<rolls.length;i++)assert.notEqual(rolls[i-1],rolls[i]);
  }
});

test('the Space crossing ship matches its recorded triangle count and carries no exhaust cones',()=>{
  const bytes=readFileSync(new URL('../src/assets/upgrades/spaceship.glb',import.meta.url));
  assert.equal(bytes.readUInt32LE(0),0x46546c67);
  const jsonLength=bytes.readUInt32LE(12);
  const model=JSON.parse(bytes.subarray(20,20+jsonLength).toString('utf8'));
  // Drawn triangles, not unique ones: the same fin or booster mesh is instanced
  // several times over the node tree, and it is the drawn count that costs.
  let triangles=0, draws=0;
  for(const node of model.nodes){
    if(node.mesh==null) continue;
    for(const primitive of model.meshes[node.mesh].primitives){
      const accessor=model.accessors[primitive.indices??primitive.attributes.POSITION];
      triangles+=accessor.count/3;
      draws++;
    }
  }
  // The count is recorded rather than trusted: the manifest states what the file
  // should contain and this checks the file against it.
  const manifest=JSON.parse(readFileSync(new URL('../src/assets/upgrades/manifest.json',import.meta.url),'utf8'));
  const recorded=manifest.assets.find(asset=>asset.name==='spaceship');
  assert.equal(triangles,recorded.triangles,'the GLB no longer matches the manifest');
  assert.equal(draws,recorded.draws,'the GLB no longer matches the manifest');
  assert.ok(triangles<45000,'triangles: '+triangles);
  assert.ok(!(model.images??[]).length,'the ship is flat colour, no textures');
  // The three additive exhaust cones were stripped: at crossing size they read
  // as solid orange wedges, so nothing blended may survive in the shipped file.
  assert.ok(model.materials.every(material=>material.alphaMode!=='BLEND'),'no blended materials');
  assert.ok(model.meshes.every(mesh=>mesh.primitives.length>0),'no empty meshes');
});

test('the Space-era cycle actually starts a ship moment and the renderer draws it',()=>{
  // The rename from car to ship left two hand-written kind lists behind, one in
  // the round and one in the renderer, and both silently dropped the crossing.
  // These are the two gates, exercised end to end rather than inferred.
  const s=fullReserveTown(true);
  s.lessons.push({id:'lesson',activity:'arithmetic-practice'});
  s.districts.industry.level=2;
  cycleFor(s,'ship');
  advanceTownEventCycle(s);
  const event=activeTownMoment(s);
  assert.ok(event,'a ship slot started no town moment');
  assert.equal(event.kind,'ship');
  // The renderer's gate, which used to be event.kind==='carpet'||event.kind==='car'.
  assert.ok(isCrossingMoment(event.kind),'the renderer would not treat the ship as a crossing');
  const crossing=crossingFor(event,s);
  assert.ok(crossing,'the ship moment produced no crossing to draw');
  assert.equal(crossing.kind,'ship');
  assert.equal(crossing.clearance,crossingClearance);
  assert.ok(crossingClearance>6,'the crossing must clear the tallest building');
});

test('every moment kind is either drawn as a crossing or handled by name',()=>{
  // One list, derived from the specs: the two gates can no longer disagree.
  const space=fullReserveTown(true);
  assert.deepEqual([...crossingKinds],['carpet','ship']);
  for(const kind of Object.keys(townMoments)){
    assert.ok(startsTownMoment(kind),kind);
    const crossing=crossingFor({kind,ordinal:6,startedAt:800},space);
    if(townMoments[kind].crossing) assert.ok(crossing,'no crossing for '+kind);
    else assert.equal(crossing,null,kind+' is not a crossing');
  }
});

test('the ship rides at the crossing height instead of sinking below it',()=>{
  // The lift is measured from a world-space box while the root is already at the
  // crossing altitude, and it is stored once. If the box is read before the root's
  // matrix exists, the stored offset is wrong by the whole clearance and stays
  // wrong. Mount at three heights into a scene that has never been rendered, which
  // is exactly the state a crossing starts in.
  const stubShip=()=>({
    want(){}, has:()=>true,
    make(name,size,parent){
      const group=new THREE.Group();
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,.3,.4),new THREE.MeshStandardMaterial());
      mesh.position.y=.15;group.add(mesh);
      group.scale.setScalar(size);
      parent.add(group);
      return group;
    },
  });
  for(const lift of [7,10,14.5]){
    const scene=new THREE.Scene();
    const visual=createCrossingVisual(scene,'ship',stubShip());
    visual.draw(4,lift,4,.6,false,2);
    scene.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(scene.children[0]);
    const centre=(box.min.y+box.max.y)/2;
    assert.ok(Math.abs(centre-lift)<.2,'crossing at '+lift+' drew its ship centre at '+centre.toFixed(2));
  }
});

test('a save taken during the old flying-car crossing resumes as the ship',()=>{
  // The car was replaced by a library spaceship. A crossing keeps nothing, so
  // an old save caught mid-crossing simply continues as the ship.
  const restored=restoreTownMoment({kind:'car',ordinal:6,nextAt:0,startedAt:0,invitedAt:null},0);
  assert.equal(restored.kind,'ship');
  assert.equal(townMoments.ship.crossing,'ship');
  assert.equal(townMoments.car,undefined);
});

test('a crossing arrives through the live cycle with nothing to tap',()=>{
  const s=developed();
  cycleFor(s,'carpet');
  advanceTownEventCycle(s);
  const event=activeTownMoment(s);
  assert.equal(event.kind,'carpet');
  assert.equal(event.invitedAt,null);
  assert.equal(townMoments.carpet.window,18);
  assert.ok(!activeSantaVisit(s)&&!activeDucklingVisit(s));
  assert.ok(!Object.hasOwn(publicScene(s,{people:[]},true),'townMoment'));
});

test('a crossing runs its full length and then is gone',()=>{
  const s=developed();
  cycleFor(s,'carpet');
  advanceTownEventCycle(s);
  const started=s.time;
  s.time=started+townMoments.carpet.window-.01;
  assert.equal(activeTownMoment(s).kind,'carpet');
  s.time=started+townMoments.carpet.window;
  assert.equal(activeTownMoment(s),null);
});

test('the line crosses the whole town, outside one edge to outside the other',()=>{
  for(const town of [newSettlement(),snapshot('modern'),fullReserveTown(true)]){
    const event={kind:'carpet',ordinal:4,startedAt:500};
    const crossing=crossingFor(event,town);
    assert.ok(crossing);
    const xs=town.buildings.map(p=>p.x),zs=town.buildings.map(p=>p.z);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
    const inside=p=>p.x>left&&p.x<right&&p.z>top&&p.z<bottom;
    assert.equal(inside(crossing.from),false,'start is outside the built town');
    assert.equal(inside(crossing.to),false,'end is outside the built town');
    assert.ok(crossing.clearance>=6,'clears the tallest building, which is about six high');
    assert.equal(crossing.seconds,crossingSeconds);
    const mid={x:(crossing.from.x+crossing.to.x)/2,z:(crossing.from.z+crossing.to.z)/2};
    assert.ok(Math.abs(mid.x-(left+right)/2)<.001&&Math.abs(mid.z-(top+bottom)/2)<.001);
  }
});

test('a crowded town cannot block a crossing, and the path is the same on every replay',()=>{
  const town=fullReserveTown(true);
  const event={kind:'ship',ordinal:6,startedAt:812.5};
  const once=crossingFor(event,town), twice=crossingFor({...event},town);
  assert.deepEqual(once,twice);
  assert.notDeepEqual(once,crossingFor({...event,ordinal:8},town));
  // Nothing is derived from navigation, so a packed layout changes nothing.
  const empty=structuredClone(town);empty.buildings=[];
  assert.equal(crossingFor(event,empty),null);
});

test('the direction is one of eight and comes from the save, not from chance',()=>{
  const town=snapshot('modern'), seen=new Set();
  for(let i=0;i<40;i++){
    const crossing=crossingFor({kind:'carpet',ordinal:i,startedAt:100+i*7.5},town);
    const turn=Math.round(crossing.angle/(Math.PI/4));
    assert.ok(Math.abs(crossing.angle-turn*Math.PI/4)<1e-9);
    seen.add(turn);
  }
  assert.ok(seen.size>2,'crossings should not all run the same way');
});

test('an in-flight crossing survives a reload with its kind intact',()=>{
  const s=developed();
  cycleFor(s,'carpet');
  advanceTownEventCycle(s);
  const before=activeTownMoment(s);
  const reopened=decodeSettlement(JSON.stringify(s));
  assert.equal(reopened.townMoment.kind,'carpet');
  assert.deepEqual(activeTownMoment(reopened),before);
  reopened.time+=1;
  assert.equal(activeTownMoment(reopened).kind,'carpet');
  // Older saves carry no kind and still resolve from the ordinal.
  const legacy=decodeSettlement(JSON.stringify({...s,townMoment:{ordinal:1,nextAt:s.time,startedAt:s.time,invitedAt:null}}));
  assert.equal(legacy.townMoment.kind,'star');
});

test('both crossing kinds build bounded art, stay still in reduced motion and release their meshes',()=>{
  for(const kind of ['carpet','ship']){
    const scene=new THREE.Scene();
    const visual=createCrossingVisual(scene,kind,kind==='ship'?stubShip():undefined);
    visual.draw(4,12,4,.6,false,2);
    const inspect=()=>{
      let meshes=0,triangles=0;
      scene.updateMatrixWorld(true);
      scene.traverse(m=>{
        if(!m.isMesh)return;
        meshes++;triangles+=m.geometry.attributes.position.count/3;
        assert.ok(m.matrixWorld.elements.every(Number.isFinite),kind);
      });
      assert.ok(meshes>=(kind==='ship'?1:4)&&meshes<=34,kind+': '+meshes);
      assert.ok(triangles>10&&triangles<6000,kind+': '+triangles);
      return scene.children[0].children.map(child=>child.position.y);
    };
    visual.draw(4,12,4,.6,false,2);const early=inspect();
    visual.draw(4,12,4,.6,false,2.9);assert.notDeepEqual(inspect(),early,kind);
    assert.equal(scene.children.length,2,'the crossing and its shadow');
    visual.draw(4,12,4,.6,true,2);const still=inspect();
    visual.draw(4,12,4,.6,true,9);assert.deepEqual(inspect(),still,kind);
    visual.visible(false);
    assert.equal(scene.children[0].visible,false);
    visual.dispose();
    assert.equal(scene.children.length,0,kind);
  }
});

test('a crossing never overlaps the four tap events in a live town',()=>{
  const s=snapshot('modern');
  s.lessons.push({id:'lesson',activity:'arithmetic-practice'});
  s.districts.industry.level=2;
  let crossings=0;
  for(let i=0;i<4000;i++){
    stepSettlement(s,1);
    const moment=activeTownMoment(s);
    if(moment&&(moment.kind==='carpet'||moment.kind==='ship'))crossings++;
    if(moment)assert.ok(!activeSantaVisit(s)&&!activeDucklingVisit(s));
  }
  assert.ok(crossings>0,'a crossing should turn up in a live town');
});
