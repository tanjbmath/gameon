import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshot} from '../preview/modern/fixture.js';
import {fullReserveTown} from '../preview/reserves/full-town.js';
import {newSettlement,decodeSettlement,stepSettlement} from '../src/settlement/simulation.js';
import {advanceTownEventCycle,roundKinds,townEventKind} from '../src/settlement/town-event-cycle.js';
import {activeTownVisit,settleTownVisit,startTownVisit,townVisitKinds,townVisits,visitSpot} from '../src/settlement/town-visits.js';
import {activeSantaVisit} from '../src/settlement/santa-visit.js';
import {activeDucklingVisit} from '../src/settlement/duckling-visit.js';
import {activeTownMoment} from '../src/settlement/town-moments.js';
import {publicScene} from '../src/settlement/visit-protocol.js';
import {makeNavigation} from '../src/settlement/layout.js';

const grown=()=>{
  const s=newSettlement();
  s.lessons.push({id:'lesson',activity:'arithmetic-practice'});
  s.districts.industry.level=2;
  return s;
};
const stage=(s,kind)=>{
  s.townMoment=s.santaVisit=s.ducklingVisit=s.townVisit=s.townShow=s.modernTownEvent=null;
  assert.ok(startTownVisit(s,kind),'no spot for '+kind);
  return activeTownVisit(s);
};

test('every visit is dealt by the live round and turns up through the cycle',()=>{
  const s=grown();
  const round=roundKinds(s);
  for(const kind of townVisitKinds){
    const seed=1234;
    const serial=Array.from({length:40},(_,i)=>i).find(i=>townEventKind(seed,i,round)===kind);
    assert.notEqual(serial,undefined,kind+' is not in the round');
    s.townMoment=s.santaVisit=s.ducklingVisit=s.townVisit=null;
    s.townEventCycle={seed,serial,nextAt:s.time};
    advanceTownEventCycle(s);
    const visit=activeTownVisit(s);
    assert.ok(visit,kind+' did not start');
    assert.equal(visit.kind,kind);
    assert.equal(visit.settledAt,null);
    assert.ok(!activeSantaVisit(s)&&!activeDucklingVisit(s)&&!activeTownMoment(s));
  }
});

test('a visit stands on ground the town actually has, in every era',()=>{
  // snapshot('space') only clears every era, so Space is the full reserve town.
  const towns={forest:snapshot('forest'),medieval:snapshot('medieval'),
    industrial:snapshot('industrial'),modern:snapshot('modern'),space:fullReserveTown(true)};
  for(const [era,town] of Object.entries(towns)){
    const nav=makeNavigation([...town.buildings,...town.jobs.filter(j=>!j.upgrade).map(j=>j.pose)],town.ownedPlots,1.4);
    for(const kind of townVisitKinds){
      const spot=visitSpot(town,kind);
      assert.ok(spot,kind+' has no spot in the '+era+' town');
      assert.ok(nav.clear({x:spot.x,z:spot.z}),kind+' spot is not clear in '+era);
      assert.ok(town.buildings.some(pose=>pose.id===spot.siteId),kind+' is not beside a real building');
    }
  }
});

test('the pedlar buys stored material and pays for it once',()=>{
  const s=grown(),visit=stage(s,'pedlar');
  const district=s.districts[visit.district];
  district.resource=200;
  const gold=s.gold, before=district.resource;
  const paid=settleTownVisit(s,'pedlar',visit.startedAt);
  const units=Math.min(Math.floor(before*.2),100);
  assert.equal(paid.gold,Math.min(300,Math.max(60,units*3)));
  assert.equal(paid.resource,0);
  assert.equal(s.gold,gold+paid.gold);
  assert.equal(district.resource,before-units);
  assert.equal(settleTownVisit(s,'pedlar',visit.startedAt),null,'a second tap pays nothing');
  const reopened=decodeSettlement(JSON.stringify(s));
  assert.equal(reopened.gold,s.gold);
  assert.equal(settleTownVisit(reopened,'pedlar',visit.startedAt),null);
});

test('a thin store is not worth a pedlar\'s visit and costs the town nothing',()=>{
  const s=grown(),visit=stage(s,'pedlar');
  const district=s.districts[visit.district];
  district.resource=40;
  const gold=s.gold;
  assert.deepEqual(settleTownVisit(s,'pedlar',visit.startedAt),{nothing:true});
  assert.equal(s.gold,gold);
  assert.equal(district.resource,40);
});

test('the letter brings material and no Gold',()=>{
  const s=grown(),visit=stage(s,'letter');
  const district=s.districts[visit.district];
  const gold=s.gold, before=district.resource;
  const got=settleTownVisit(s,'letter',visit.startedAt);
  assert.ok(got.resource>=25&&got.resource<=45,got.resource);
  assert.equal(got.gold,0);
  assert.equal(district.resource,before+got.resource);
  assert.equal(s.gold,gold);
});

test('the two travellers give the same reward whichever is welcomed, and only once',()=>{
  const trader=grown(),visitTrader=stage(trader,'travellers');
  const gold=trader.gold;
  const gotTrader=settleTownVisit(trader,'travellers',visitTrader.startedAt,'trader');
  assert.ok(gotTrader.gold>=120&&gotTrader.gold<=200,gotTrader.gold);
  assert.equal(gotTrader.resource,0);
  assert.equal(trader.gold,gold+gotTrader.gold);
  assert.equal(trader.townVisit.choice,'trader');
  const gardener=grown(),visitGardener=stage(gardener,'travellers');
  const district=gardener.districts[visitGardener.district], before=district.resource, goldBefore=gardener.gold;
  const gotGardener=settleTownVisit(gardener,'travellers',visitGardener.startedAt,'gardener');
  assert.ok(gotGardener.resource>=30&&gotGardener.resource<=50,gotGardener.resource);
  assert.equal(gotGardener.gold,0);
  assert.equal(district.resource,before+gotGardener.resource);
  assert.equal(gardener.gold,goldBefore);
  assert.equal(settleTownVisit(gardener,'travellers',visitGardener.startedAt,'trader'),null);
});

test('the dog pays nothing but shortens the next project in its district',()=>{
  const s=grown(),visit=stage(s,'dog');
  const gold=s.gold;
  const got=settleTownVisit(s,'dog',visit.startedAt);
  assert.deepEqual(got,{gold:0,resource:0,district:visit.district});
  assert.equal(s.gold,gold);
  assert.deepEqual(s.dogBoost,{district:visit.district,startedAt:visit.startedAt});
  const quick=structuredClone(s);
  quick.jobs.push({id:'project-1',upgrade:false,elapsed:0,duration:100,
    pose:{id:'building-1',kind:'cabin',sector:visit.district,x:0,z:0,angle:0,era:'forest',level:1}});
  const plain=structuredClone(quick);plain.dogBoost=null;
  for(let i=0;i<90;i++){stepSettlement(quick,1);stepSettlement(plain,1);}
  assert.ok(quick.jobs.length<plain.jobs.length,'the dog should finish the project sooner');
  assert.ok(plain.jobs.length===1,'the town without the dog is still building');
  assert.equal(quick.dogBoost,null,'the boost is spent on the next project');
});

test('a visit that is never tapped costs nothing and leaves on time',()=>{
  const s=grown(),visit=stage(s,'pedlar');
  const gold=s.gold, snapshotOf={...s.districts[visit.district]};
  s.time=visit.startedAt+townVisits.pedlar.window;
  assert.equal(activeTownVisit(s),null);
  assert.equal(s.gold,gold);
  assert.deepEqual(s.districts[visit.district],snapshotOf);
});

test('a visit survives a reload and drops cleanly when its data is wrong',()=>{
  const s=grown(),visit=stage(s,'letter');
  const reopened=decodeSettlement(JSON.stringify(s));
  assert.deepEqual(activeTownVisit(reopened),visit);
  reopened.time+=1;
  assert.equal(activeTownVisit(reopened).kind,'letter');
  for(const bad of [{kind:'nope'},{...visit,x:NaN},{...visit,startedAt:-5},{...visit,settledAt:visit.startedAt-1}]){
    const other=decodeSettlement(JSON.stringify({...s,townVisit:bad}));
    assert.equal(other.townVisit,null);
    assert.deepEqual(other.buildings,s.buildings);
  }
});

test('visits stay private and never leak into a shared scene',()=>{
  const s=grown(),visit=stage(s,'dog');
  const shared=publicScene(s,{people:[]},true);
  assert.equal(Object.hasOwn(shared,'townVisit'),false);
  assert.equal(Object.hasOwn(shared,'dogBoost'),false);
  assert.ok(visit);
});

test('every visit prop is real geometry, bounded, still in reduced motion and released',async()=>{
  const THREE=await import('three');
  const {createVisitVisual}=await import('../src/settlement/visit-visual.js');
  const seen=new Set();
  for(const kind of townVisitKinds){
    const scene=new THREE.Scene();
    const visual=createVisitVisual(scene,kind);
    visual.draw(1,0,1,0,false,2);
    let meshes=0,triangles=0;
    scene.updateMatrixWorld(true);
    scene.traverse(node=>{
      if(!node.isMesh)return;
      meshes++;triangles+=node.geometry.attributes.position.count/3;
      assert.ok(node.matrixWorld.elements.every(Number.isFinite),kind);
    });
    const box=new THREE.Box3().setFromObject(scene.children[0]);
    const height=box.max.y-box.min.y;
    assert.ok(meshes>=3&&meshes<=24,kind+': '+meshes);
    assert.ok(triangles>10&&triangles<2000,kind+': '+triangles);
    // Big enough to notice beside a citizen 1.66 tall. The letter is flat on
    // purpose, so its ring counts rather than its height.
    const reach=Math.max(height,box.max.x-box.min.x,box.max.z-box.min.z);
    assert.ok(reach>=.6,kind+' is too small to see: '+reach.toFixed(2));
    seen.add(kind);
    visual.draw(1,0,1,0,true,2);const still=scene.children[0].children.map(child=>child.position.y);
    visual.draw(1,0,1,0,true,9);
    assert.deepEqual(scene.children[0].children.map(child=>child.position.y),still,kind);
    visual.dispose();
    assert.equal(scene.children.length,0,kind);
  }
  assert.equal(seen.size,townVisitKinds.length);
});
