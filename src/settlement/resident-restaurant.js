// Resident-only farm-to-table gameplay. No changes to town economy or existing job IDs.
import {footprint,footprintsOverlap,roadDistance} from './layout.js';
import {sectors} from './definitions.js';
import {castleObstacles} from './medieval-castle.js';
import {homeBlocks} from './resident-home.js';
import {sceneryTop} from './scenery-collision.js';
import {residentWork} from './resident-jobs.js';
export const ingredients=Object.freeze({grain:'Grain',flour:'Flour',carrot:'Carrots',egg:'Eggs',water:'Water'});
export const ingredientIcons=Object.freeze({grain:'🌾',flour:'🥣',carrot:'🥕',egg:'🥚',water:'💧'});
export const menu=Object.freeze({
  flatbread:{name:'Golden flatbread',icon:'🥖',ingredients:{flour:1,water:1},gold:12,seconds:5},
  soup:{name:'Garden carrot soup',icon:'🥣',ingredients:{carrot:2,water:1},gold:14,seconds:6},
  eggToast:{name:'Egg & carrot toast',icon:'🍳',ingredients:{flour:1,egg:1,carrot:1},gold:18,seconds:7},
});
export const cropKinds=['grain','carrot'];
const limit=999,positive=n=>Number.isSafeInteger(n)&&n>=0&&n<=limit;
const timer=n=>Number.isFinite(n)&&n>=0;
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
export function validFoodSave(o){
  return plain(o)&&plain(o.bag)&&Object.keys(o.bag).every(k=>Object.hasOwn(ingredients,k)&&positive(o.bag[k]))&&
    plain(o.crops)&&Object.keys(o.crops).every(k=>cropKinds.includes(k)&&timer(o.crops[k]))&&
    timer(o.eggAt)&&timer(o.waterAt)&&Number.isSafeInteger(o.served)&&o.served>=0;
}
export function foodSave(s){
  let o=s.realm.residentFood;
  if(!validFoodSave(o))o=s.realm.residentFood={bag:{},crops:{},eggAt:0,waterAt:0,served:0};
  return o;
}
export function foodBag(s){const f=foodSave(s);return Object.fromEntries(Object.keys(ingredients).map(k=>[k,f.bag[k]??0]));}
function gain(s,k,n){const f=foodSave(s),qty=f.bag[k]??0;if(qty+n>limit)return false;f.bag[k]=qty+n;return true;}
export const growthSeconds=35,eggSeconds=26,waterSeconds=4;
export function cropPhase(s,k){const at=foodSave(s).crops[k];return at===undefined?'empty':s.time>=at?'ripe':'growing';}
export function missingIngredients(s,id){
  const d=menu[id];if(!d)return [];
  const bag=foodBag(s);return Object.entries(d.ingredients).filter(([k,n])=>bag[k]<n).map(([k,n])=>[k,n-bag[k]]);
}
export function gatherFood(s,id){
  const f=foodSave(s),bag=foodBag(s);
  if(cropKinds.includes(id)){
    if(cropPhase(s,id)==='empty'){f.crops[id]=s.time+growthSeconds;return {message:'Planted '+ingredients[id].toLowerCase()+'.',motion:'plant'};}
    if(cropPhase(s,id)!=='ripe')return null;
    if(!gain(s,id,3))return null;
    delete f.crops[id];return {message:'+3 '+ingredients[id].toLowerCase(),motion:'harvest'};
  }
  if(id==='mill'&&bag.grain>=2&&bag.flour<limit){f.bag.grain-=2;gain(s,'flour',1);return {message:'2 grain → 1 flour',motion:'mill'};}
  if(id==='eggs'&&s.time>=f.eggAt&&gain(s,'egg',2)){f.eggAt=s.time+eggSeconds;return {message:'+2 eggs',motion:'harvest'};}
  if(id==='water'&&s.time>=f.waterAt&&gain(s,'water',3)){f.waterAt=s.time+waterSeconds;return {message:'+3 water',motion:'water'};}
  return null;
}
export function serveFood(s,id){
  if(!Object.hasOwn(menu,id)||missingIngredients(s,id).length)return null;
  const f=foodSave(s),d=menu[id],wallet=residentWork(s);
  for(const [key,n] of Object.entries(d.ingredients))f.bag[key]-=n;
  f.served=Math.min(Number.MAX_SAFE_INTEGER,f.served+1);
  wallet.gold=Math.min(Number.MAX_SAFE_INTEGER,wallet.gold+d.gold);
  return d.gold;
}
const axes=[[1,0],[0,1]],box=(x,z,w,d)=>({x,z,axes,half:[w/2,d/2]});
const cache=new WeakMap();
function candidate(s,sector,preferred,w,d,occupied){
  const [l,r,t,b]=sectors[sector].bounds,spots=[...preferred];
  for(let z=t+d/2+.1;z<=b-d/2-.1;z+=.5)for(let x=l+w/2+.1;x<=r-w/2-.1;x+=.5)spots.push([x,z]);
  for(const [x,z] of spots){
    const shape=box(x,z,w+.4,d+.4);
    if(x-w/2<l||x+w/2>r||z-d/2<t||z+d/2>b||occupied.some(p=>footprintsOverlap(p,shape)))continue;
    const points=[{x,z},{x:x-w/2,z:z-d/2},{x:x+w/2,z:z-d/2},{x:x-w/2,z:z+d/2},{x:x+w/2,z:z+d/2}];
    if(points.some(p=>roadDistance(p.x,p.z)<1.5||Number.isFinite(sceneryTop(s,p,0.2))))continue;
    return {x,z};
  }
  return null;
}
// Recompute only when the public town layout changes. Never overwrite occupied
// buildings or owned decor. If an expansion consumes a site, relocate the pavilion.
export function restaurantLayout(s){
  if(!s?.realm||!s.buildings)return null;
  const old=cache.get(s),jobs=(s.jobs??[]).filter(j=>!j.upgrade).map(j=>j.pose);
  const key=JSON.stringify([s.buildings.map(p=>[p.id,p.x,p.z,p.angle,p.kind]),jobs,s.realm.castle?.cursor,s.realm.residentHome?.x,s.realm.residentHome?.z]);
  if(old?.key===key)return old.layout;
  const occupied=s.buildings.concat(jobs).map(p=>footprint(p,.25)).concat(castleObstacles(s),homeBlocks(s));
  const site=candidate(s,'residential',[[23.2,-6.4],[23.15,-9.2],[5.05,-17.8],[22.6,-18]],5.5,7.25,occupied);
  const kitchen=site?{x:site.x,z:site.z-1.5}:candidate(s,'residential',[[23.2,-4.9],[23.15,-9.2],[3.9,-17.8],[22.6,-20]],5.5,4.25,occupied);
  // Two tables in the open dining area, with a compact side-table fallback.
  const dining=site? [{x:kitchen.x-1.3,z:kitchen.z+3.35},{x:kitchen.x+1.3,z:kitchen.z+3.35}]:
    kitchen?[{x:kitchen.x-2.15,z:kitchen.z+.4},{x:kitchen.x+2.15,z:kitchen.z+.7}]:[];
  const farm=candidate(s,'agriculture',[[-18,4.5],[-15.8,3.9],[-4.6,18.4],[-18.2,19.2]],5.1,3.3,occupied);
  // Always keep the personal hand mill at the produce patch. The town's
  // autonomous mill may be fenced in or have a blocked entrance after expansion.
  // The personal station is never replaced by that building.
  const layout=kitchen&&farm?{kitchen,farm,dining,compact:!site,mill:{x:farm.x+.25,z:farm.z+1.16},hasMill:false}:null;
  cache.set(s,{key,layout});return layout;
}
export function restaurantObstacles(s){
  const l=restaurantLayout(s);if(!l)return [];
  const {kitchen:k,farm:f}=l;
  return [box(k.x,k.z-1.52,4.7,.8),box(k.x-2.15,k.z+.4,.65,1.6),box(k.x+2.15,k.z+.7,.65,1.5),...(!l.compact?l.dining.map(p=>box(p.x,p.z,1.02,.82)):[]),
    box(f.x-1.5,f.z-.7,1.2,1.1),box(f.x,f.z-.7,1.2,1.1),box(f.x+1.65,f.z-.8,1.15,.8)];
}
// Separate the safe standing position from the physical object so the arrow
// points at the crop, nest, urn or handle, not an arbitrary patch of ground.
export function restaurantStation(l,id){
  if(!l)return null;const {farm:f,kitchen:k}=l;
  const station=(x,z,lift,standX=x,standZ=z)=>({id,point:{x,z},stand:{x:standX,z:standZ},lift});
  if(id==='grain'||id==='carrot'){const x=f.x+(id==='grain'?-1.5:0);return station(x,f.z-.7,.55,x,f.z+.24);}
  if(id==='eggs')return station(f.x+1.65,f.z-.33,.65,f.x+1.65,f.z+.24);
  if(id==='mill')return station(l.mill.x,l.mill.z,.9,l.mill.x,l.mill.z-.1);
  if(id==='water')return station(k.x-2.15,k.z+.45,1.25,k.x-1.38,k.z+.55);
  if(id==='help')return station(k.x,k.z+.95,1);
  if(id==='pan')return station(k.x,k.z-1.37,1.43,k.x,k.z-.62);
  if(id==='serve')return station(k.x+1.42,k.z-1.37,1.15,k.x+1.42,k.z-.62);
  return null;
}
export function supplyGoal(s,l,food,preferred){
  const need=missingIngredients(s,food),bag=foodBag(s),data=foodSave(s);
  if(!l||!Object.hasOwn(menu,food))return null;
  if(!need.length)return {...restaurantStation(l,'help'),label:'Ingredients ready! Back to kitchen',ingredient:null,remaining:0};
  const [ingredient,remaining]=need.find(([k])=>k===preferred)??need[0];
  const id=ingredient==='flour'?(bag.grain>=2?'mill':'grain'):ingredient==='egg'?'eggs':ingredient;
  let label,wait=0;
  if(cropKinds.includes(id)){const phase=cropPhase(s,id);label=(phase==='empty'?'Plant ':phase==='ripe'?'Harvest ':'Growing ')+ingredients[id].toLowerCase();if(phase==='growing')wait=Math.max(1,Math.ceil(data.crops[id]-s.time));}
  else if(id==='mill')label='Grind grain into flour';
  else if(id==='eggs'){label='Collect eggs';wait=Math.max(0,Math.ceil(data.eggAt-s.time));}
  else {label='Fill water jug';wait=Math.max(0,Math.ceil(data.waterAt-s.time));}
  return {...restaurantStation(l,id),ingredient,remaining,wait,label:wait?label+' · '+wait+'s':label};
}
const orderNames=['Milo','Clover','Robin','Pip','Hazel','Ivy','Juniper','Fern'];
export const waiterWage=4;
const serviceStages=['waiting','pass','guest','npc','eating'];
export function restaurantPublic(controller){
  const phase=controller.phase,gesture=controller.gesture;
  return {chef:controller.chef,waiter:controller.waiter,orders:controller.orders.map(({id,food,customer,arrives,slot,service,serviceAt})=>({id,food,customer,arrives,slot,service,serviceAt})),
    phase:phase?{id:phase.id,food:phase.food,stage:phase.stage,readyAt:phase.readyAt??0,...(phase.stage==='loading'?{loaded:{...phase.loaded}}:{})}:null,
    ...(phase&&['loading','cooking'].includes(phase.stage)&&gesture?.kind==='insert'&&Object.hasOwn(menu[phase.food].ingredients,gesture.ingredient)?{gesture:{kind:'insert',ingredient:gesture.ingredient,at:gesture.at}}:{})};
}
export function readRestaurantPublic(raw){
  if(!plain(raw)||typeof raw.chef!=='boolean'||typeof raw.waiter!=='boolean'||!Array.isArray(raw.orders)||raw.orders.length>3)return null;
  const ids=new Set(),slots=new Set(),orders=[];
  for(const o of raw.orders){
    if(!plain(o)||!Number.isSafeInteger(o.id)||o.id<1||ids.has(o.id)||!Object.hasOwn(menu,o.food)||!orderNames.includes(o.customer)||!timer(o.arrives)||!Number.isInteger(o.slot)||o.slot<0||o.slot>2||slots.has(o.slot)||!serviceStages.includes(o.service)||!timer(o.serviceAt))return null;
    ids.add(o.id);slots.add(o.slot);orders.push({id:o.id,food:o.food,customer:o.customer,arrives:o.arrives,slot:o.slot,service:o.service,serviceAt:o.serviceAt});
  }
  const p=raw.phase;
  if(p!=null&&(!plain(p)||!ids.has(p.id)||orders.find(o=>o.id===p.id)?.food!==p.food||!['selected','loading','cooking','ready','carrying'].includes(p.stage)||!timer(p.readyAt)))return null;
  // Optional visual-only fields; old guests ignore them. Never expose bag,
  // crop saves, or an arbitrary gesture payload to the visitor.
  let loaded,gesture;
  if(p?.loaded!==undefined){if(p.stage!=='loading'||!plain(p.loaded)||Object.entries(p.loaded).some(([k,n])=>!Object.hasOwn(menu[p.food].ingredients,k)||!Number.isInteger(n)||n<0||n>menu[p.food].ingredients[k]))return null;loaded={...p.loaded};}
  if(raw.gesture!==undefined){const g=raw.gesture;if(!p||!['loading','cooking'].includes(p.stage)||!plain(g)||g.kind!=='insert'||!Object.hasOwn(menu[p.food].ingredients,g.ingredient)||!timer(g.at))return null;gesture={kind:'insert',ingredient:g.ingredient,at:g.at};}
  return {chef:raw.chef,waiter:raw.waiter,orders,phase:p?{id:p.id,food:p.food,stage:p.stage,readyAt:p.readyAt,...(loaded?{loaded}:{})}:null,...(gesture?{gesture}:{})};
}
export function diningPoint(l,slot){
  const p=l.dining[slot===2?1:0];
  return l.compact?{x:p.x+(slot===2?-.85:.85),z:p.z+(slot===1?.42:-.42)}:{x:p.x+(slot===1?.28:-.3),z:p.z-.83};
}
export function serviceTargets(s,frame,eye,nav){
  const l=restaurantLayout(s);if(!l||!frame||!eye||!nav||eye.space||eye.seat||eye.climbing||eye.grounded===false)return [];
  const k=l.kitchen,out=[],add=(id,label,p,lift=1,focus=p)=>{if(Math.hypot(eye.x-p.x,eye.z-p.z)<=2.15&&nav.lineClear(eye,p))out.push({id,label,point:focus,lift});};
  if(!frame.waiter)add('waiter-join','Help out · Waiter',{x:k.x,z:k.z+1.1});
  else {
    const held=frame.orders.find(o=>o.service==='guest'),pass=frame.orders.find(o=>o.service==='pass');
    if(held)add('waiter-deliver','Serve '+held.customer,diningPoint(l,held.slot),1,l.dining[held.slot===2?1:0]);
    else if(pass){const p=restaurantStation(l,'serve');add('waiter-pickup','Pick up '+menu[pass.food].name,p.stand,p.lift,p.point);}
  }
  return out;
}
export function createRestaurant(s,random=Math.random){
  let chef=false,waiter=false,orders=[],serial=0,next=0,phase=null,notice='',gesture=null,chefKitchen=null,relocating=false;
  const nextFood=()=>Object.keys(menu)[Math.min(2,Math.floor(random()*3))];
  function addOrder(now){const slot=[0,1,2].find(i=>!orders.some(o=>o.slot===i));const o={id:++serial,food:nextFood(),customer:orderNames[(serial-1)%orderNames.length],arrives:now,autoAt:now+9,slot,service:'waiting',serviceAt:now};orders.push(o);next=now+5+random()*7;return o;}
  const waiting=()=>orders.filter(o=>o.service==='waiting');
  function autoSelect(){if(chef&&!phase&&waiting().length)select(waiting().find(o=>!missingIngredients(s,o.food).length)?.id??waiting()[0].id);}
  function tick(now,enabled=true){
    if(!enabled){chef=false;waiter=false;phase=null;orders=[];next=now+2;chefKitchen=null;relocating=false;return;}
    orders=orders.filter(o=>o.service!=='eating'||now-o.serviceAt<8);
    if(orders.length<3&&now>=next)addOrder(now);
    if(!chef){const o=waiting()[0];if(o&&now>=o.autoAt&&!orders.some(o=>o.service==='pass')){o.service='pass';o.serviceAt=now;if(waiting()[0])waiting()[0].autoAt=now+7;}}
    if(phase?.stage==='cooking'&&now>=phase.readyAt)phase={...phase,stage:'ready'};
    for(const o of orders)if(o.service==='npc'&&now-o.serviceAt>=3){o.service='eating';o.serviceAt=now;}
    const pass=orders.find(o=>o.service==='pass');
    if(pass&&!orders.some(o=>o.service==='npc')&&(!waiter&&now-pass.serviceAt>=1||now-pass.serviceAt>=25)){pass.service='npc';pass.serviceAt=now;}
    if(orders.some(o=>o.service==='guest'&&now-o.serviceAt>=30))leaveWaiter(now);
    autoSelect();
  }
  function help(now){if(chef)return false;chef=true;chefKitchen=restaurantLayout(s)?.kitchen??null;relocating=false;if(!orders.length)addOrder(now);autoSelect();notice='Choose an order, then point at the pan.';return true;}
  function stop(now){if(!chef)return false;chef=false;phase=null;notice='';chefKitchen=null;relocating=false;if(waiting()[0])waiting()[0].autoAt=now+5;return true;}
  // Town construction can relocate the pavilion even during a loaded pan
  // or plate carry. Only a deliberate departure ends a shift; guide the
  // current order to the new site without touching ingredients or wages.
  function syncChefLocation(now,eye,allowed=true,layout=restaurantLayout(s)){
    if(!chef)return false;
    const k=layout?.kitchen;
    if(!allowed||!eye||!k)return stop(now);
    const moved=chefKitchen&&Math.hypot(k.x-chefKitchen.x,k.z-chefKitchen.z)>.01;
    chefKitchen=k;
    const distance=Math.hypot(eye.x-k.x,eye.z-k.z);
    if(moved&&distance>5)relocating=true;
    if(relocating){if(distance<=3)relocating=false;return false;}
    if(distance>9)return stop(now);
    return false;
  }
  function select(id){if(!chef||phase&&phase.stage!=='selected')return false;const order=waiting().find(o=>o.id===id);if(!order)return false;phase={id,stage:'selected',food:order.food,loaded:{}};notice='Aim at the pan to add ingredients.';return true;}
  function nextIngredient(){if(!phase||!['selected','loading'].includes(phase.stage))return null;return Object.entries(menu[phase.food].ingredients).find(([k,n])=>(phase.loaded[k]??0)<n)?.[0]??null;}
  function perform(stage,now){
    if(!chef||!phase||!waiting().some(o=>o.id===phase.id))return null;
    const d=menu[phase.food];
    if(stage==='insert'&&['selected','loading'].includes(phase.stage)){
      const k=nextIngredient();if(!k)return null;
      if((foodBag(s)[k]??0)<(phase.loaded[k]??0)+1){notice='Need more '+ingredients[k].toLowerCase()+'.';return {message:notice};}
      phase={...phase,stage:'loading',loaded:{...phase.loaded,[k]:(phase.loaded[k]??0)+1}};
      if(!nextIngredient()){phase={...phase,stage:'cooking',readyAt:now+d.seconds};notice='Cooking…';}
      else notice='Added '+ingredients[k].toLowerCase()+'.';
      return {motion:'insert',message:notice};
    }
    if(stage==='pickup'&&phase.stage==='ready'){phase={...phase,stage:'carrying'};notice='Carry the meal to the serving counter.';return {motion:'pickup',message:notice};}
    if(stage==='serve'&&phase.stage==='carrying'){
      if(orders.some(o=>o.service==='pass')){notice='Wait for the waiter to clear the serving counter.';return {message:notice};}
      const gold=serveFood(s,phase.food);if(gold===null){notice='Missing ingredients. Gather more first.';return {message:notice};}
      const order=orders.find(o=>o.id===phase.id);order.service='pass';order.serviceAt=now;
      phase=null;notice='Meal ready for waiter! +'+gold+' gold';const result=notice;autoSelect();return {motion:'serve',message:result,gold};
    }
    return null;
  }
  function leaveWaiter(now){waiter=false;for(const o of orders)if(o.service==='guest'){o.service='pass';o.serviceAt=now;}return true;}
  function waiterAction(action,now,eye,nav){
    if(action==='waiter-leave'){leaveWaiter(now);return {message:'NPC waiter takes over.'};}
    if(!serviceTargets(s,{waiter,orders},eye,nav).some(p=>p.id===action))return null;
    if(action==='waiter-join'&&!waiter){waiter=true;return {message:'Waiter shift started.'};}
    if(action==='waiter-pickup'&&waiter&&!orders.some(o=>o.service==='guest')){
      const o=orders.find(o=>o.service==='pass');if(!o)return null;o.service='guest';o.serviceAt=now;return {message:'Carry the meal to '+o.customer+'.'};
    }
    if(action==='waiter-deliver'&&waiter){const o=orders.find(o=>o.service==='guest');if(!o)return null;o.service='eating';o.serviceAt=now;return {message:'Meal served to '+o.customer+'!',order:o.id,wage:waiterWage};}
    return null;
  }
  function targets(eye,nav){
    const l=restaurantLayout(s);if(!l||!eye||!nav)return [];
    const food=foodSave(s),bag=foodBag(s),out=[];
    const add=(id,label,stationId=id)=>{const p=restaurantStation(l,stationId);if(p&&Math.hypot(eye.x-p.stand.x,eye.z-p.stand.z)<=1.8&&nav.lineClear(eye,p.stand))out.push({...p,id,label});};
    for(const id of cropKinds){const p=cropPhase(s,id);if(p!=='growing')add(id,(p==='empty'?'Plant ':'Harvest ')+ingredients[id].toLowerCase());}
    if(s.time>=food.eggAt)add('eggs','Collect eggs');
    if(bag.grain>=2)add('mill','Grind grain');
    if(s.time>=food.waterAt)add('water','Fill water jug');
    if(!chef)add('help','Help out · Chef');
    else if(nextIngredient()){const ingredient=nextIngredient(),available=bag[ingredient]>(phase.loaded[ingredient]??0);add('insert',(available?'Add ':'Find ')+ingredients[ingredient].toLowerCase(),'pan');}
    else if(phase?.stage==='ready')add('pickup','Pick up '+menu[phase.food].name.toLowerCase(),'pan');
    else if(phase?.stage==='carrying')add('serve','Place meal on serving counter');
    return out;
  }
  return {tick,help,stop,syncChefLocation,select,perform,targets,nextIngredient,waiterAction,leaveWaiter,setGesture(kind,ingredient,at){gesture={kind,ingredient,at};},get gesture(){return gesture;},cancel(){if(phase){phase=null;notice='Order released. Choose another.';return true;}return false;},
    get chef(){return chef;},get relocating(){return relocating;},get waiter(){return waiter;},get orders(){return orders;},get phase(){return phase;},get notice(){return notice;}};
}
