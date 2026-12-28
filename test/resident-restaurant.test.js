import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,decodeRealm} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {menu,foodSave,foodBag,validFoodSave,cropPhase,gatherFood,createRestaurant,restaurantLayout,restaurantObstacles,missingIngredients,growthSeconds,diningPoint,serviceTargets,restaurantPublic,readRestaurantPublic} from '../src/settlement/resident-restaurant.js';
import {residentWork} from '../src/settlement/resident-jobs.js';
test('farm supplies are personal, renewable and saved, with actual crop maturation and grain conversion',()=>{
 const s=newRealm(()=>.2),townGold=s.gold;
 s.realm.residentCreated=true;
 assert.deepEqual(foodBag(s),{grain:0,flour:0,carrot:0,egg:0,water:0});
 for(const crop of ['grain','carrot']){assert.equal(cropPhase(s,crop),'empty');assert(gatherFood(s,crop));assert.equal(cropPhase(s,crop),'growing');assert.equal(gatherFood(s,crop),null);}
 s.time+=growthSeconds;
 assert(gatherFood(s,'grain'));assert(gatherFood(s,'carrot'));assert(gatherFood(s,'mill'));assert(gatherFood(s,'eggs'));assert.equal(gatherFood(s,'eggs'),null);assert(gatherFood(s,'water'));
 assert.deepEqual(foodBag(s),{grain:1,flour:1,carrot:3,egg:2,water:3});
 assert.equal(s.gold,townGold);assert.equal(validFoodSave(s.realm.residentFood),true);assert.equal(validFoodSave({...s.realm.residentFood,bag:{egg:-1}}),false);
 const reload=decodeRealm(JSON.stringify(s));assert.deepEqual(foodBag(reload),foodBag(s));assert.equal(gatherFood(reload,'eggs'),null);
});
test('automatic chef serves NPCs without spending the player inventory; three playable meals pay once',()=>{
 const s=newRealm(()=>.2),f=foodSave(s);
 f.bag={grain:0,flour:4,carrot:4,egg:3,water:4};
 let roll=0; const c=createRestaurant(s,()=>roll);
 c.tick(0);assert.equal(c.orders.length,1);c.tick(10);assert.equal(c.orders[0].service,'pass');assert.equal(f.served,0);assert.equal(residentWork(s).gold,0);assert.equal(f.bag.flour,4);
 for(const [i,id]of Object.keys(menu).entries()){
   const now=20+i*40;roll=i/3+.02;
   c.stop(now);c.tick(now,false);c.tick(now+2,true);assert.equal(c.orders[0].food,id);
   c.help(now+3);c.select(c.orders[0].id);assert.equal(c.phase.food,id);assert.equal(c.perform('serve',now+3),null);
   const before={...f.bag};for(let j=0;j<Object.values(menu[id].ingredients).reduce((a,b)=>a+b,0);j++)assert(c.perform('insert',now+5));assert.equal(c.phase.stage,'cooking');assert.deepEqual(f.bag,before);
   assert.equal(c.perform('serve',now+5),null);
   c.tick(now+5+menu[id].seconds);assert.equal(c.phase.stage,'ready');assert.equal(c.perform('serve',now+5+menu[id].seconds),null);assert(c.perform('pickup',now+5+menu[id].seconds));const done=c.perform('serve',now+5+menu[id].seconds);
   assert.equal(done.gold,menu[id].gold);assert.equal(c.perform('serve',now+6+menu[id].seconds),null);
 }
 assert.equal(f.served,3);assert.equal(residentWork(s).gold,44);
 c.stop(150);assert.equal(c.chef,false);
});
test('missing ingredients cannot make food or wages; abandoning work leaves supplies intact',()=>{
 const s=newRealm(),c=createRestaurant(s,()=>0);
 c.help(0);assert.equal(c.phase.stage,'selected');assert(missingIngredients(s,'flatbread').length);assert.match(c.perform('insert',1).message,/Need/);assert.equal(c.phase.stage,'selected');
 assert.equal(c.perform('pickup',2),null);assert.equal(c.perform('serve',3),null);c.stop(4);assert.equal(residentWork(s).gold,0);
});
test('new village has a walkable restaurant and garden with non-overlapping solid stations',()=>{
 const s=newRealm(),l=restaurantLayout(s),nav=heroGround(s);assert(l);const {farm:f,kitchen:k}=l;
 assert(restaurantObstacles(s).length>=6);
 for(const p of [{x:k.x,z:k.z+.95},{x:k.x-1.4,z:k.z-.62},{x:k.x,z:k.z-.62},{x:k.x+1.42,z:k.z-.62},{x:k.x-1.38,z:k.z+.55},{x:f.x-1.5,z:f.z+.24},{x:f.x,z:f.z+.24},{x:f.x+1.65,z:f.z+.24},l.mill]){
   assert(nav.clear(p),JSON.stringify(p));assert(nav.route(nav.project({x:3.8,z:-.48}),p),JSON.stringify(p));
 }
});

test('restaurant and crop beds can relocate without occupying buildings even in the mature castle fixture',async()=>{
 const fs=await import('node:fs/promises');
 const s=decodeRealm(await fs.readFile(new URL('./fixtures/castle-medieval-town.json',import.meta.url),'utf8'));
 assert(s.buildings.length>=50);const l=restaurantLayout(s),nav=heroGround(s);assert(l);const k=l.kitchen,f=l.farm;
 for(const p of [{x:k.x,z:k.z+.95},{x:k.x-1.4,z:k.z-.62},{x:k.x,z:k.z-.62},{x:k.x+1.42,z:k.z-.62},{x:k.x-1.38,z:k.z+.55},{x:f.x-1.5,z:f.z+.24},{x:f.x,z:f.z+.24},{x:f.x+1.65,z:f.z+.24},l.mill]){assert(nav.clear(p));assert(nav.route(nav.project({x:3.8,z:-.48}),p));}
});

test('pan insertion, hand carrying and NPC waiter follow physical service stages',()=>{
 const s=newRealm(),f=foodSave(s),c=createRestaurant(s,()=>0);f.bag={flour:2,water:3};
 c.help(0);assert.equal(c.nextIngredient(),'flour');c.perform('insert',1);assert.equal(c.nextIngredient(),'water');
 c.perform('insert',2);assert.equal(c.phase.stage,'cooking');assert.equal(c.perform('pickup',3),null);
 c.tick(7);assert.equal(c.phase.stage,'ready');c.perform('pickup',7);assert.equal(c.phase.stage,'carrying');
 const result=c.perform('serve',8);assert.equal(result.gold,12);assert.equal(c.orders[0].service,'pass');assert.equal(f.bag.flour,1);
 c.tick(9);assert.equal(c.orders[0].service,'npc');c.tick(12);assert.equal(c.orders[0].service,'eating');
 assert.equal(residentWork(s).gold,12);
});
test('guest waiter receives public meals, must approach counter/table, cannot claim twice, NPC takes over',()=>{
 const s=newRealm(),c=createRestaurant(s,()=>0),l=restaurantLayout(s),nav=heroGround(s),k=l.kitchen;
 const entry={x:k.x,z:k.z+1.8,grounded:true},pass={x:k.x+1.42,z:k.z-.32,grounded:true};
 c.tick(0);c.tick(10);assert.equal(c.orders[0].service,'pass');
 assert.equal(c.waiterAction('waiter-join',10,{x:0,z:0},nav),null);
 assert(c.waiterAction('waiter-join',10,entry,nav));assert.equal(c.waiter,true);
 assert(c.waiterAction('waiter-pickup',10,pass,nav));const order=c.orders.find(o=>o.service==='guest');assert(order);
 assert.equal(c.waiterAction('waiter-deliver',11,{x:0,z:0},nav),null);
 const table=diningPoint(l,order.slot);assert(nav.clear(table));assert(nav.route(pass,table));
 const result=c.waiterAction('waiter-deliver',12,table,nav);assert.equal(result.wage,4);assert.equal(result.order,order.id);
 assert.equal(c.waiterAction('waiter-deliver',12,table,nav),null);
 assert.equal(residentWork(s).gold,0);assert.deepEqual(readRestaurantPublic(restaurantPublic(c)),restaurantPublic(c));
 c.leaveWaiter(13);assert.equal(c.waiter,false);
});
