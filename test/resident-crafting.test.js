import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,decodeRealm,townLife} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {residentWork} from '../src/settlement/resident-jobs.js';
import {homeCraftBench,homeDecor,craftBenchInReach,purchaseHomeDecoration,setUpHome,relocateHomeDecoration} from '../src/settlement/resident-home.js';
import {craftingBag,craftStatus,craftAtHome,buyCloth} from '../src/settlement/resident-crafting.js';

import {unlockResidentSheep,woolTargets,useWoolTarget,woolCooldown} from '../src/settlement/resident-wool.js';
function make(){
  const s=newRealm(()=>.57);townLife(s);assert.ok(setUpHome(s));return s;
}
test('old save reads empty processed materials, and unaffordable recipes change nothing',()=>{
  const s=make();
  assert.deepEqual(craftingBag(s),{logs:0,stone:0,planks:0,bricks:0,cloth:0,wool:0});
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
  assert.deepEqual(craftingBag(s),{logs:0,stone:0,planks:1,bricks:2,cloth:0,wool:0});
  assert.deepEqual(craftStatus(s,'gardenBench').missing,[['planks',11],['bricks',2]]);
  r.craftMaterials={planks:12,bricks:5};
  assert.equal(craftAtHome(s,'gardenBench').output.item,'built-garden-bench');
  assert.equal(craftAtHome(s,'gardenBench'),null);
  assert.equal(residentWork(s).gold,19);assert.deepEqual(r.forage.patches.fixture,patch);
  s=decodeRealm(JSON.stringify(s));
  assert.ok(craftStatus(s,'gardenBench').owned);
  assert.deepEqual(craftingBag(s),{logs:0,stone:0,planks:0,bricks:1,cloth:0,wool:0});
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
 assert.deepEqual(craftingBag(s),{logs:0,stone:0,planks:0,bricks:0,cloth:0,wool:0});
});

test('bought cloth crafts distinct owned outfits, no gold-equipment bypass or second debit, and looks survive restore',async()=>{
 const {avatarGoods,avatarDefaults,chooseAvatarGood,readAvatarLook}=await import('../src/settlement/avatar-profile.js');
 const {buyResidentGear,equipResidentGear}=await import('../src/settlement/resident-personal-store.js');
 const {residentLook}=await import('../src/settlement/resident-profile.js');
 let s=make();s.realm.residentCreated=true;s.discoveries.push('pasture-sheep');const purse=residentWork(s);purse.gold=62;
 assert.equal(buyCloth(s,13),null);assert.deepEqual(buyCloth(s,5),{quantity:5,cost:10});
 assert.equal(buyResidentGear(s,'stitched-alder-cap'),null);assert.equal(chooseAvatarGood(s,'stitched-alder-cap'),null);
 assert.equal(equipResidentGear(s,'stitched-alder-cap'),false);
 for(let i=0;i<4;i++)assert.ok(buyCloth(s,5));
 s.realm.craftMaterials.planks=1;
 const recipes=[['alderCap','headwear'],['workJacket','outfit'],['trailTrousers','bottom'],['riverPack','accessory']];
 const picked={};
 for(const [key,slot] of recipes){
   const crafted=craftAtHome(s,key),id=crafted.output.gear;assert.equal(avatarGoods[id].slot,slot);
   assert.ok(equipResidentGear(s,id));assert.ok(!craftAtHome(s,key));
   assert.notEqual(avatarGoods[id].color,avatarGoods[avatarDefaults[slot]].color);
   picked[slot]=id;
 }
 assert.equal(purse.gold,12);assert.equal(craftingBag(s).cloth,0);assert.equal(craftingBag(s).planks,0);
 s=decodeRealm(JSON.stringify(s));
 const look=residentLook(s);assert.deepEqual(readAvatarLook(look),{...avatarDefaults,...picked});
 assert.equal(residentWork(s).gold,12);
});
test('new large furniture belongs to decoration inventory, can support a small item at home, and can never be bought',()=>{
 const state=make(),home=state.realm.residentHome;
 state.realm.craftMaterials={planks:60,bricks:40,cloth:0,wool:0};
 for(const key of ['cedarTable','bookcase','stonePlanter','keepsakeChest']){
   const item=craftAtHome(state,key).output.item;
   assert.ok(home.owned.includes(item));assert.equal(purchaseHomeDecoration(state,item),null);
 }
 const room={width:5.6,depth:6.4,fixtures:{}};
 assert.ok(relocateHomeDecoration(state,'built-cedar-table',{x:1.35,z:-.98},'interior',null,null,room));
 residentWork(state).gold=40;assert.ok(purchaseHomeDecoration(state,'shelf-mug'));
 assert.ok(relocateHomeDecoration(state,'shelf-mug',{x:1.35,z:-.98,y:.806,surface:'cabin:built-cedar-table'},'interior',null,null,room));
 assert.equal(relocateHomeDecoration(state,'built-cedar-table',{x:-1.35,z:-.98},'interior',null,null,room),false);
});
test('two completed Sunmeadow buildings unlock sheep; wool floats no duplicate, regrows and weaves after reload',()=>{
 let s=make();s.realm.residentCreated=true;residentWork(s).gold=20;
 assert.equal(unlockResidentSheep(s),false);
 s.realm.craftMaterials={cloth:8};assert.equal(craftAtHome(s,'workJacket'),null);assert.equal(buyCloth(s,1),null);
 for(const [i,x] of [-11,-19].entries())s.buildings.push({id:'wool-home-'+i,sector:'agriculture',kind:i?'granary':'farmWell',x,z:8,angle:0,level:1});
 assert.ok(unlockResidentSheep(s));assert.equal(unlockResidentSheep(s),false);
 const p=woolTargets(s).find(p=>p.kind==='shear'),nav={lineClear:()=>true};
 assert.equal(useWoolTarget(s,p,{x:99,z:99},nav),null);
 assert.equal(useWoolTarget(s,p,p,nav),'shear');
 assert.equal(useWoolTarget(s,p,p,nav),null);
 const pickup=woolTargets(s).find(q=>q.i===p.i&&q.kind==='wool');
 assert.equal(useWoolTarget(s,pickup,pickup,nav),'wool');
 assert.equal(useWoolTarget(s,pickup,pickup,nav),null);
 s=decodeRealm(JSON.stringify(s));
 assert.equal(craftingBag(s).wool,1);assert.ok(craftAtHome(s,'wovenCloth'));assert.equal(craftingBag(s).cloth,10);
 assert.equal(woolTargets(s).some(q=>q.i===p.i),false);
 s.time+=woolCooldown+.01;assert.ok(woolTargets(s).some(q=>q.i===p.i&&q.kind==='shear'));
 assert.equal(residentWork(s).gold,20);
});
