import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newRealm,decodeRealm,planSite} from '../src/settlement/realm.js';
import {heroGround,moveHero} from '../src/settlement/hero-pov.js';
import {restaurantLayout,restaurantStation,createRestaurant,foodSave,foodBag,menu,serviceTargets,diningPoint} from '../src/settlement/resident-restaurant.js';
import {createRestaurantGuide,waiterRestaurantGoal} from '../src/settlement/restaurant-route.js';
import {residentWork} from '../src/settlement/resident-jobs.js';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const load=name=>decodeRealm(fs.readFileSync(new URL('./fixtures/'+name+'.json',import.meta.url),'utf8'));
function walk(s,from,to,nav=heroGround(s)){
  const a={...from,yaw:0},guide=createRestaurantGuide(),goal={point:to,stand:to,lift:1};
  for(let i=0;i<800&&gap(a,to)>.65;i++){
    const step=guide.waypoint(goal,a,nav);assert(step,'missing route '+JSON.stringify({a,to}));
    a.yaw=Math.atan2(step.x-a.x,step.z-a.z);
    moveHero(a,{x:0,z:-1},.075,nav);
  }
  assert(gap(a,to)<=.65,JSON.stringify({a,to}));return a;
}
test('restaurant guidance leads actual walking around scenery and castle corners without teleporting',()=>{
  for(const [s,pairs] of [[newRealm(()=>.5),[['spawn','grain'],['spawn','eggs'],['grain','water'],['mill','water'],['carrot','serve']]], [load('castle-medieval-town'),[['carrot','spawn'],['help','spawn']]],[load('castle-tight-town'),[['serve','grain'],['mill','spawn']]]]){
    const l=restaurantLayout(s),nav=heroGround(s),point=id=>id==='spawn'?nav.project({x:3.8,z:-.48}):restaurantStation(l,id).stand;
    for(const [from,to] of pairs)walk(s,point(from),point(to),nav);
  }
});
test('water guide reaches the usable side before pinpointing the solid urn',()=>{
 const s=newRealm(()=>.5),l=restaurantLayout(s),nav=heroGround(s),guide=createRestaurantGuide(),goal=restaurantStation(l,'water');
 const a={...nav.project({x:3.8,z:-.48}),yaw:0};
 for(let i=0;i<800&&(gap(a,goal.stand)>1.3||!nav.lineClear(a,goal.stand));i++){
  const p=guide.waypoint(goal,a,nav);assert(p);a.yaw=Math.atan2(p.x-a.x,p.z-a.z);moveHero(a,{x:0,z:-1},.075,nav);
 }
 assert(gap(a,goal.stand)<=1.3&&nav.lineClear(a,goal.stand));
 const marker=guide.waypoint(goal,a,nav);assert.deepEqual({x:marker.x,z:marker.z},goal.point);
 assert(createRestaurant(s).targets(a,nav).some(p=>p.id==='water'));
});
test('a real autonomous washhouse plan relocates the kitchen without cancelling loaded/carrying food',()=>{
  let seed=3;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
  const s=newRealm(rng),c=createRestaurant(s,()=>0);
  foodSave(s).bag={flour:2,water:2};
  let old=null,newLayout=null,eye=null,order=null;
  for(let i=0;i<18;i++){
    const sector=i%2?'residential':'agriculture',job=planSite(s,sector,rng);if(!job)continue;
    const before=restaurantLayout(s);
    if(i===7){old=before;eye=restaurantStation(before,'pan').stand;assert(c.help(s.time));assert(c.perform('insert',s.time));order=c.phase.id;}
    if(job.upgrade||job.demolish){const index=s.buildings.findIndex(p=>p.id===(job.demolish?.id??job.pose.id));if(index>=0)s.buildings.splice(index,1,job.pose);}
    else{s.buildings.push(job.pose);s.nextId++;s.districts[sector].level++;}
    if(i===7){newLayout=restaurantLayout(s);break;}
  }
  assert(old&&newLayout&&gap(old.kitchen,newLayout.kitchen)>9);
  assert.equal(c.syncChefLocation(s.time,eye,true,newLayout),false);assert(c.relocating);assert(c.chef);
  assert.equal(c.phase.id,order);assert.equal(c.phase.loaded.flour,1);assert.deepEqual(foodBag(s),{grain:0,flour:2,carrot:0,egg:0,water:2});
  const nav=heroGround(s),newPan=restaurantStation(newLayout,'pan').stand,arrival=walk(s,nav.project(eye),newPan,nav);
  assert.equal(c.syncChefLocation(s.time,arrival,true,newLayout),false);assert(!c.relocating);assert(c.chef);
  assert(c.perform('insert',s.time));assert.equal(c.phase.stage,'cooking');
  s.time+=menu.flatbread.seconds;c.tick(s.time);assert.equal(c.phase.stage,'ready');assert(c.perform('pickup',s.time));
  // A second move after pickup must preserve the held meal as well.
  const moved={...newLayout,kitchen:{x:newLayout.kitchen.x+20,z:newLayout.kitchen.z}};
  assert.equal(c.syncChefLocation(s.time,arrival,true,moved),false);assert(c.relocating);assert.equal(c.phase.id,order);assert.equal(c.phase.stage,'carrying');
  assert.equal(c.syncChefLocation(s.time,moved.kitchen,true,moved),false);assert(!c.relocating);
  assert.equal(c.perform('serve',s.time).gold,12);assert.equal(residentWork(s).gold,12);assert.equal(foodSave(s).served,1);assert.equal(c.perform('serve',s.time),null);
  assert(c.syncChefLocation(s.time,{x:moved.kitchen.x+15,z:moved.kitchen.z},true,moved));assert(!c.chef);
});
test('co-op waiter marker routes to the same counter and table focus as validated interaction',()=>{
 const s=newRealm(()=>.5),l=restaurantLayout(s),nav=heroGround(s),c=createRestaurant(s,()=>0),k=l.kitchen;
 c.tick(0);c.tick(10);assert(c.waiterAction('waiter-join',10,{x:k.x,z:k.z+1.1,grounded:true},nav));
 let goal=waiterRestaurantGoal(l,c);assert(goal);
 const pickup=walk(s,{x:k.x,z:k.z+1.1},goal.stand,nav);
 assert.deepEqual(serviceTargets(s,c,pickup,nav).find(p=>p.id==='waiter-pickup').point,goal.point);
 assert(c.waiterAction('waiter-pickup',11,pickup,nav));
 goal=waiterRestaurantGoal(l,c);const arrive=walk(s,pickup,goal.stand,nav);
 assert.deepEqual(serviceTargets(s,c,arrive,nav).find(p=>p.id==='waiter-deliver').point,goal.point);
 assert.equal(c.waiterAction('waiter-deliver',12,arrive,nav).wage,4);assert.equal(c.waiterAction('waiter-deliver',12,arrive,nav),null);
});
