import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,townLife,decodeRealm,projectCost} from '../src/settlement/realm.js';
import {goods,resources,receive,payoutFunding} from '../src/settlement/budget.js';
import {pace} from '../src/settlement/realm-pacing.js';
import {travelTime} from '../src/settlement/trade.js';

function split(s,weights) {
  for(const [id,b] of Object.entries(s.realm.budgets))b.weight=weights[id]??0;
}
const amounts=s=>goods(s.lumber,s.gold,s.stone);

test('starter work uses the original contribution and never reallocates prior stock',()=>{
  const s=newRealm(),game=townLife(s),r=s.realm;
  split(s,{industry:3,watch:1});
  for(let i=0;i<pace.workPayout;i++)game.step(1);
  assert.deepEqual(r.payday.spent,goods(6,3,4));
  assert.deepEqual(r.budgets.industry.stock,goods(4.5,2.25,3));
  assert.deepEqual(r.budgets.watch.stock,goods(1.5,.75,1));
  for(const k of resources)assert.ok(Math.abs(s[k]-({lumber:80,gold:100,stone:55}[k]+r.payday.kept[k]))<1e-10);
  split(s,{watch:100});
  r.known.push('markets','forestry');
  for(let i=0;i<pace.workPayout;i++)game.step(1);
  assert.deepEqual(r.budgets.industry.stock,goods(4.5,2.25,3));
  assert.deepEqual(r.budgets.watch.stock,goods(7.5,3.75,5));
  assert.ok(r.payday.kept.gold>2);
  const saved=decodeRealm(JSON.stringify(s));
  townLife(saved).step(.2);
  assert.deepEqual(saved.realm.budgets,r.budgets);
  assert.deepEqual(amounts(saved),amounts(s));
});
test('short payments only spend available receipts and zero funding costs nothing',()=>{
  const s=newRealm(),start=amounts(s);
  split(s,{watch:1,industry:99});
  assert.deepEqual(receive(s,'work',goods(1,0,.5)).kept,goods());
  assert.deepEqual(amounts(s),start);
  assert.ok(Math.abs(s.realm.budgets.watch.stock.lumber-.01)<1e-12);
  assert.ok(Math.abs(s.realm.budgets.watch.stock.stone-.005)<1e-12);
  split(s,{});
  assert.deepEqual(receive(s,'work',goods(7,9,11)).spent,goods());
  assert.deepEqual(amounts(s),goods(87,109,66));
});
test('shipment pays just gold once, including across a reload',()=>{
  const s=newRealm(),game=townLife(s);
  split(s,{education:1});
  const cart=s.trade.cart={phase:'outbound',order:1,cargo:['timber'],capacity:1,rateVersion:1};
  cart.elapsed=travelTime(cart)-.1;
  game.step(.2);
  assert.deepEqual(s.realm.windfall.spent,goods(0,3,0));
  assert.deepEqual(s.realm.budgets.education.stock,goods(0,3,0));
  assert.equal(s.gold,153);
  const t=decodeRealm(JSON.stringify(s));
  townLife(t).step(.2);
  assert.equal(t.gold,153);
  assert.deepEqual(t.realm.windfall,s.realm.windfall);
});
test('expedition hauls settle once and all resources balance, including small shares',()=>{
  const s=newRealm(),game=townLife(s,()=>.2),start=amounts(s);
  s.realm.gate={index:1,until:8};
  s.realm.gate=null;
  s.realm.trip={index:0,ids:['moss'],start:0,end:.1};
  game.step(.2);
  const {windfall,budgets}=s.realm;
  assert.equal(windfall.source,'dungeon');
  assert.deepEqual(windfall.spent,goods(6,3,4));
  for(const k of resources) {
    const sum=Object.values(budgets).reduce((v,b)=>v+b.stock[k],0);
    assert.ok(Math.abs(sum-windfall.spent[k])<1e-10);
    assert.equal(s[k]+sum,start[k]+windfall.gross[k]);
  }
  const t=decodeRealm(JSON.stringify(s));
  townLife(t).step(.2);
  assert.deepEqual(t.realm.budgets,budgets);
  assert.deepEqual(amounts(t),amounts(s));
});


test('wealthier towns route more new gold, without retroactively touching treasury or stock',()=>{
  const s=newRealm(),r=s.realm,gross=goods(30,100,20);
  split(s,{industry:3,watch:1});
  r.clock.active=1800;
  assert.deepEqual(payoutFunding(s,'work',gross),goods(6,3,4));
  r.clock.active=3600;
  assert.deepEqual(payoutFunding(s,'trade',goods(0,100,0)),goods(0,31.5,0));
  r.clock.active=5400;
  assert.deepEqual(payoutFunding(s,'trade',goods(0,100,0)),goods(0,60,0));
  assert.deepEqual(payoutFunding(s,'dungeon',gross),goods(6,3,4));
  assert.deepEqual(payoutFunding(s,'work',goods(1,2,0)),goods(1,2,0));
  const before=s.gold;
  r.budgets.watch.stock.gold=14;
  const receipt=receive(s,'work',gross);
  assert.deepEqual(receipt.spent,goods(6,60,4));
  assert.equal(s.gold,before+40);
  assert.equal(r.budgets.industry.stock.gold,45);
  assert.equal(r.budgets.watch.stock.gold,29);
  assert.deepEqual(payoutFunding(s,'idle',goods(45,150,30),1.5),goods(9,90,6));
  split(s,{});
  assert.deepEqual(receive(s,'work',gross).kept,gross);
});

test('mature fortifications actually spend more district gold, only once across reload',()=>{
  const s=newRealm(()=>.4),r=s.realm;
  r.watch=8;
  split(s,{watch:100});
  const cost=projectCost(s,'watch');
  assert.equal(cost.gold,11);
  r.clock.active=5400;
  const mature=projectCost(s,'watch');
  assert.deepEqual(mature,goods(cost.lumber,27,cost.stone));
  assert.equal(projectCost(s,'education').gold,4);
  r.budgets.watch.stock=goods(100,100,100);
  r.nextBuild=0;
  townLife(s,()=>.4).step(1);
  assert.ok(r.training);
  assert.equal(r.budgets.watch.stock.gold,73);
  const saved=decodeRealm(JSON.stringify(s));
  townLife(saved,()=>.4).step(1);
  assert.ok(saved.realm.training);
  assert.equal(saved.realm.budgets.watch.stock.gold,73);
});
