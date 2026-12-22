import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,decodeRealm,townLife} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {residentWork} from '../src/settlement/resident-jobs.js';
import {homeCraftBench,homeDecor,craftBenchInReach,purchaseHomeDecoration,setUpHome,relocateHomeDecoration} from '../src/settlement/resident-home.js';
import {craftingBag,craftStatus,craftAtHome} from '../src/settlement/resident-crafting.js';

function make(){
  const s=newRealm(()=>.57);townLife(s);assert.ok(setUpHome(s));return s;
}
test('old save reads empty processed materials, and unaffordable recipes change nothing',()=>{
  const s=make();
  assert.deepEqual(craftingBag(s),{logs:0,stone:0,planks:0,bricks:0});
  const old=JSON.stringify(s);
  for(const id of ['planks','bricks','gardenBench','cottageStool','gardenMarker','__proto__'])assert.equal(craftAtHome(s,id),null);
  assert.equal(JSON.stringify(s),old);
});
test('process logs and stone, make an item once, and preserve wallet, job, gathering and placement through reload',()=>{
  let s=make(),r=s.realm;
  const patch={hits:1,until:600};r.forage={bag:{logs:2,stone:2},patches:{fixture:patch}};
  residentWork(s).gold=19;
  assert.equal(purchaseHomeDecoration(s,'built-garden-bench'),null);
  assert.equal(craftAtHome(s,'planks').output.count,1);
  assert.equal(craftAtHome(s,'bricks').output.count,2);
  assert.deepEqual(craftingBag(s),{logs:0,stone:0,planks:1,bricks:2});
  assert.deepEqual(craftStatus(s,'gardenBench').missing,[['planks',11],['bricks',2]]);
  r.craftMaterials={planks:12,bricks:5};
  assert.equal(craftAtHome(s,'gardenBench').output.item,'built-garden-bench');
  assert.equal(craftAtHome(s,'gardenBench'),null);
  assert.equal(residentWork(s).gold,19);assert.deepEqual(r.forage.patches.fixture,patch);
  s=decodeRealm(JSON.stringify(s));
  assert.ok(craftStatus(s,'gardenBench').owned);
  assert.deepEqual(craftingBag(s),{logs:0,stone:0,planks:0,bricks:1});
  assert.equal(craftAtHome(s,'gardenBench'),null);
  const bench=homeCraftBench(s),home=s.realm.residentHome,nav=heroGround(s);
  assert.ok(!relocateHomeDecoration(s,'built-garden-bench',bench,'garden'));
  assert.ok(relocateHomeDecoration(s,'built-garden-bench',{x:home.x-3,z:home.z+2},'garden',null,nav));
  assert.deepEqual(homeDecor(s,'garden').map(x=>x.id),['built-garden-bench']);
});
test('bench reserves solid floor, requires nearby approach and facing, and is unavailable without a home',()=>{
  const s=make(),bench=homeCraftBench(s),nav=heroGround(s);
  assert.ok(bench);assert.equal(nav.clear(bench),false);assert.ok(nav.clear(bench.stand));
  const aim={...bench.stand,yaw:0,pitch:-.5};
  assert.ok(craftBenchInReach(s,aim,nav));
  assert.equal(craftBenchInReach(s,{...aim,yaw:Math.PI},nav),null);
  assert.equal(craftBenchInReach(s,{...aim,x:aim.x+5},nav),null);
  delete s.realm.residentHome;
  assert.equal(homeCraftBench(s),null);assert.equal(craftAtHome(s,'planks'),null);
});

test('handmade furniture requires its longer exact progression',()=>{
 const s=make();
 assert.deepEqual(craftStatus(s,'cottageStool').missing,[['planks',8]]);
 assert.deepEqual(craftStatus(s,'gardenMarker').missing,[['bricks',8]]);
 s.realm.craftMaterials={planks:8,bricks:8};
 assert.ok(craftAtHome(s,'cottageStool'));assert.ok(craftAtHome(s,'gardenMarker'));
 assert.deepEqual(craftingBag(s),{logs:0,stone:0,planks:0,bricks:0});
});
