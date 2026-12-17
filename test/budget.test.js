import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,townLife,decodeRealm,depart} from '../src/settlement/realm.js';
import {goods,resources,receive,budgetPercents,otherBudgetWeights,setBudgetPercent} from '../src/settlement/budget.js';
import {pace} from '../src/settlement/realm-pacing.js';
import {travelTime} from '../src/settlement/trade.js';

function split(s,weights) {
  for(const [id,b] of Object.entries(s.realm.budgets))b.weight=weights[id]??0;
}
const amounts=s=>goods(s.lumber,s.gold,s.stone);

test('each work payment spends a fixed amount at current weights and never reallocates prior stock',()=>{
  const s=newRealm(),game=townLife(s),r=s.realm;
  split(s,{industry:3,watch:1});
  for(let i=0;i<pace.workPayout;i++)game.step(1);
  assert.deepEqual(r.payday.spent,goods(6,3,4));
  assert.deepEqual(r.budgets.industry.stock,goods(4.5,2.25,3));
  assert.deepEqual(r.budgets.watch.stock,goods(1.5,.75,1));
  assert.deepEqual(amounts(s),goods(83,102,56.6));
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

test('a percentage change redraws the whole split and keeps the other districts in proportion',()=>{
  const s=newRealm(), b=s.realm.budgets;
  split(s,{watch:20,industry:30,education:10});
  b.watch.stock=goods(12,15,18);
  assert.deepEqual(Object.values(budgetPercents(b)).filter(Boolean).sort(),[16.7,33.3,50]);
  assert.equal(setBudgetPercent(b,'watch',60),true);
  assert.equal(b.watch.weight,60);
  assert.equal(b.industry.weight,30);
  assert.equal(b.education.weight,10);
  assert.equal(Object.values(b).filter(row=>row.weight).length,3);
  assert.equal(Object.values(budgetPercents(b)).reduce((n,p)=>n+p,0),100);
  assert.deepEqual(b.watch.stock,goods(12,15,18));
  receive(s,'work',goods(6,3,4));
  assert.deepEqual(b.watch.stock,goods(15.6,16.8,20.4));
});

test('dragging to 100 and back restores the proportions without waking unfunded districts',()=>{
  const s=newRealm(), b=s.realm.budgets;
  split(s,{watch:20,industry:30,education:10});
  const ratios=otherBudgetWeights(b,'watch');
  setBudgetPercent(b,'watch',100,ratios);
  assert.equal(Object.values(b).filter(row=>row.weight).length,1);
  setBudgetPercent(b,'watch',40,ratios);
  assert.equal(b.watch.weight,40);
  assert.equal(b.industry.weight,45);
  assert.equal(b.education.weight,15);
  assert.equal(Object.values(b).filter(row=>row.weight).length,3);
  assert.deepEqual(decodeRealm(JSON.stringify(s)).realm.budgets,b);
});

test('the first drag from paused funding divides the remaining share evenly',()=>{
  const s=newRealm(),b=s.realm.budgets;
  split(s,{});
  assert.ok(Object.values(budgetPercents(b)).every(p=>p===0));
  assert.equal(setBudgetPercent(b,'missing',50),false);
  assert.equal(setBudgetPercent(b,'watch',NaN),false);
  setBudgetPercent(b,'watch',40);
  assert.equal(b.watch.weight,40);
  const others=Object.values(otherBudgetWeights(b,'watch'));
  assert.ok(Math.max(...others)-Math.min(...others)<=.1+1e-9);
  assert.equal(Math.round(10*Object.values(budgetPercents(b)).reduce((n,p)=>n+p,0)),1000);
});
