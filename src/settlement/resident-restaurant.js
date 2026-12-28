// Resident-only farm-to-table gameplay. No changes to town economy or existing job IDs.
import {footprint,footprintsOverlap,roadDistance,entrance} from './layout.js';
import {sectors} from './definitions.js';
import {castleObstacles} from './medieval-castle.js';
import {homeBlocks} from './resident-home.js';
import {sceneryTop} from './scenery-collision.js';
import {residentWork} from './resident-jobs.js';
export const ingredients=Object.freeze({grain:'Grain',flour:'Flour',carrot:'Carrots',egg:'Eggs',water:'Water'});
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
  const kitchen=candidate(s,'residential',[[23.2,-4.9],[23.15,-9.2],[3.9,-17.8],[22.6,-20]],5.5,4.25,occupied);
  const farm=candidate(s,'agriculture',[[-18,4.5],[-15.8,3.9],[-4.6,18.4],[-18.2,19.2]],5.1,3.3,occupied);
  const mill=s.buildings.find(p=>p.sector==='agriculture'&&['mill','cloverMill'].includes(p.kind));
  const layout=kitchen&&farm?{kitchen,farm,mill:mill?entrance(mill,1.3):{x:farm.x+.25,z:farm.z+1.16},hasMill:!!mill}:null;
  cache.set(s,{key,layout});return layout;
}
export function restaurantObstacles(s){
  const l=restaurantLayout(s);if(!l)return [];
  const {kitchen:k,farm:f}=l;
  return [box(k.x,k.z-1.52,4.7,.8),box(k.x-2.15,k.z+.4,.65,1.6),box(k.x+2.15,k.z+.7,.65,1.5),
    box(f.x-1.5,f.z-.7,1.2,1.1),box(f.x,f.z-.7,1.2,1.1),box(f.x+1.65,f.z-.8,1.15,.8)];
}
const groceries=s=>foodBag(s);
const orderNames=['Milo','Clover','Robin','Pip','Hazel','Ivy','Juniper','Fern'];
export function createRestaurant(s,random=Math.random){
  let chef=false,orders=[],serial=0,next=0,phase=null,notice='';
  const nextFood=()=>Object.keys(menu)[Math.min(2,Math.floor(random()*3))];
  function addOrder(now){const o={id:++serial,food:nextFood(),customer:orderNames[(serial-1)%orderNames.length],arrives:now,autoAt:now+9};orders.push(o);next=now+5+random()*7;return o;}
  function tick(now,enabled=true){
    if(!enabled){chef=false;phase=null;orders=[];next=now+2;return;}
    if(orders.length<3&&now>=next)addOrder(now);if(chef&&!phase&&orders.length)select(orders.find(o=>!missingIngredients(s,o.food).length)?.id??orders[0].id);
    if(!chef&&orders.length&&now>=orders[0].autoAt){orders.shift();if(orders.length)orders[0].autoAt=now+7;}
    if(phase?.stage==='cooking'&&now>=phase.readyAt)phase={...phase,stage:'ready'};
  }
  function help(now){if(chef)return false;chef=true;notice='Choose an order, then use the prep counter.';if(!orders.length)addOrder(now);select(orders.find(o=>!missingIngredients(s,o.food).length)?.id??orders[0].id);return true;}
  function stop(now){if(!chef)return false;chef=false;phase=null;notice='';if(orders.length)orders[0].autoAt=now+5;return true;}
  function select(id){if(!chef||phase&&phase.stage!=='selected')return false;const order=orders.find(o=>o.id===id);if(!order)return false;phase={id,stage:'selected',food:order.food};notice='Prepare '+menu[order.food].name.toLowerCase()+'.';return true;}
  function perform(stage,now){
    if(!chef||!phase||!orders.some(o=>o.id===phase.id))return null;
    const d=menu[phase.food];
    if(stage==='prep'&&phase.stage==='selected'){
      const m=missingIngredients(s,phase.food);if(m.length){notice='Need '+m.map(([k,n])=>n+' '+ingredients[k].toLowerCase()).join(', ')+'.';return {message:notice};}
      phase={...phase,stage:'prepared'};notice='Ingredients prepared. Move to the stove.';return {motion:'prep',message:notice};
    }
    if(stage==='cook'&&phase.stage==='prepared'){phase={...phase,stage:'cooking',readyAt:now+d.seconds};notice='Cooking…';return {motion:'cook',message:notice};}
    if(stage==='serve'&&phase.stage==='ready'){
      const gold=serveFood(s,phase.food);if(gold===null){notice='Missing ingredients. Gather more first.';return {message:notice};}
      orders=orders.filter(o=>o.id!==phase.id);phase=null;notice='Served! +'+gold+' gold';const served=notice;if(orders.length)select(orders.find(o=>!missingIngredients(s,o.food).length)?.id??orders[0].id);return {motion:'serve',message:served,gold};
    }
    return null;
  }
  function targets(eye,nav){
    const l=restaurantLayout(s);if(!l||!eye||!nav)return [];
    const {kitchen:k,farm:f,mill}=l,food=foodSave(s),bag=groceries(s),out=[];
    const add=(id,label,x,z,lift=.65)=>{const p={x,z};if(Math.hypot(eye.x-x,eye.z-z)<=2.15&&nav.lineClear(eye,p))out.push({id,label,point:p,lift});};
    for(const [i,id] of cropKinds.entries()){const p=cropPhase(s,id);if(p!=='growing')add(id,(p==='empty'?'Plant ':'Harvest ')+ingredients[id].toLowerCase(),f.x-1.5+i*1.5,f.z+.24,.5);}
    if(s.time>=food.eggAt)add('eggs','Collect eggs',f.x+1.65,f.z+.24,.65);
    if(bag.grain>=2)add('mill','Grind grain',mill.x,mill.z+(l.hasMill?0:-.1),.8);
    if(s.time>=food.waterAt)add('water','Fill water jug',k.x-1.38,k.z+.55,.72);
    if(!chef)add('help','Help out · Chef',k.x,k.z+.95,1);
    else if(phase?.stage==='selected')add('prep','Prepare ingredients',k.x-1.4,k.z-.62,.95);
    else if(phase?.stage==='prepared')add('cook','Cook '+menu[phase.food].name.toLowerCase(),k.x,k.z-.62,.95);
    else if(phase?.stage==='ready')add('serve','Serve '+menu[phase.food].name.toLowerCase(),k.x+1.42,k.z-.62,.95);
    return out;
  }
  return {tick,help,stop,select,perform,targets,cancel(){if(phase){phase=null;notice='Order released. Choose another.';return true;}return false;},
    get chef(){return chef;},get orders(){return orders;},get phase(){return phase;},get notice(){return notice;}};
}
