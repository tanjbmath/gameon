import {riverAt,riverHalfWidth,workSites} from './definitions.js';
import {pointUnderBuilding} from './town-trees.js';

const trees=new Set(['treeSmall','treeLarge','pine','deadTree']);
export const fernWeeds=Object.freeze([
  {id:'fern-weed-1',name:'grass',type:'weed',x:34.9,z:2.14,size:.8,rotation:.47},
  {id:'fern-weed-2',name:'grass',type:'weed',x:38.8,z:2.14,size:.81,rotation:1.42},
  {id:'fern-weed-3',name:'grass',type:'weed',x:42.6,z:2.14,size:.83,rotation:2.51},
]);
const fixed=new Map(fernWeeds.map(n=>[n.id,n]));
export const fernWeedById=id=>fixed.get(id);
const reach=2.7, maxTracked=360;
export const resourceKind=name=>trees.has(name)?'tree':name==='rock'||name==='rockTall'?'rock':name==='grass'?'grass':null;
export function resourceNode(item){
  const type=item.type??resourceKind(item.name);
  if(!type)return null;
  // Keep authored work nodes, lantern/quest fixtures and campfire rock rings.
  if(Object.values(workSites).some(p=>Math.hypot(item.x-p.x,item.z-p.z)<1.9))return null;
  const key=item.id??type+':'+item.x.toFixed(4)+':'+item.z.toFixed(4);
  return {...item,id:key,type};
}
export function plantedResource(tree){
  return resourceNode({...tree,name:'treeSmall',size:2.65,id:'town-tree:'+tree.x+':'+tree.z+':'+tree.at,type:'tree'});
}
export function forageBag(state){
  const raw=state.realm?.forage?.bag;
  const clean=x=>Number.isSafeInteger(x)&&x>=0?x:0;
  return {logs:clean(raw?.logs),stone:clean(raw?.stone)};
}
const now=state=>Math.max(0,state.time??0);
export function forageMark(state,node){
  const patches=state.realm?.forage?.patches;
  const m=patches&&Object.hasOwn(patches,node.id)?patches[node.id]:null;
  return m&&Number.isInteger(m.hits)&&m.hits>=1&&m.hits<=3&&Number.isFinite(m.until)&&m.until>now(state)?m:null;
}
export function forageStage(state,node){
  const m=forageMark(state,node);
  if(!m)return {hits:0,cleared:false,loot:false,scale:1};
  const limit=node.type==='tree'||node.type==='rock'?3:1;
  const cleared=m.hits>=limit;
  let scale=1;
  const grow=node.type==='tree'?38:node.type==='rock'?16:12;
  if(cleared){
    scale=m.until-now(state)<grow?Math.max(.12,1-(m.until-now(state))/grow):0;
  }else if(node.type==='rock')scale=1-(m.hits*.24);
  return {hits:m.hits,cleared,loot:cleared&&m.loot===true&&m.until-now(state)>=grow,scale};
}
const landSafe=(s,n)=>Math.abs(n.x-riverAt(n.z))>riverHalfWidth(n.z)+.18&&
  !s.buildings.some(p=>pointUnderBuilding(p,n,.25))&&!s.jobs.some(j=>!j.upgrade&&pointUnderBuilding(j.pose,n,.22));
export function forageInReach(s,n,eye,nav){
  if(!n||!eye||!nav||!landSafe(s,n))return false;
  const dx=n.x-eye.x,dz=n.z-eye.z,d=Math.hypot(dx,dz);
  return d>.15&&d<=reach&&dx*Math.sin(eye.yaw)+dz*Math.cos(eye.yaw)>d*.56
    &&nav.clear(n)&&nav.lineClear(eye,n);
}
export function foragePrompt(s,n){
  const a=forageStage(s,n);
  if(a.loot)return n.type==='tree'?'Collect logs':'Collect stone';
  if(a.cleared)return '';
  if(n.type==='tree')return 'Chop tree · '+(a.hits+1)+'/3';
  if(n.type==='rock')return 'Chip rock · '+(a.hits+1)+'/3';
  return n.type==='weed'?'Pull weed':'Pluck grass';
}
function writable(s){
  const bag=forageBag(s);
  const raw=s.realm.forage?.patches;
  const patches=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
  const keys=Object.keys(patches);
  if(keys.length>=maxTracked)for(const k of keys)if(!patches[k]||patches[k].until<=now(s))delete patches[k];
  s.realm.forage={bag,patches};return s.realm.forage;
}
export function takeForageAction(s,n,eye,nav){
  if(!forageInReach(s,n,eye,nav))return null;
  const previous=forageStage(s,n);
  if(previous.cleared&&!previous.loot)return null;
  const data=writable(s),patch=data.patches;
  if(!Object.hasOwn(patch,n.id)&&Object.keys(patch).length>=maxTracked)return null;
  if(previous.loot){
    const bagKey=n.type==='tree'?'logs':'stone';
    data.bag[bagKey]=Math.min(Number.MAX_SAFE_INTEGER,data.bag[bagKey]+(bagKey==='logs'?2:1));
    patch[n.id]={...patch[n.id],loot:false};
    return {kind:'collect',item:bagKey,total:data.bag[bagKey]};
  }
  const hit=previous.hits+1;
  const heavy=n.type==='tree'||n.type==='rock';
  patch[n.id]={hits:hit,loot:heavy&&hit===3,until:now(s)+(heavy?(hit<3?450:150):60)};
  return {kind:heavy?'strike':'pull',type:n.type,hit,complete:heavy?hit===3:true};
}
export function readyFernWeeds(s){
  const p=s.realm.forage?.patches;
  if(p)for(const n of fernWeeds)delete p[n.id];
}
export function forageVisualKey(s){
  const marks=s.realm?.forage?.patches;
  if(!marks)return '';
  return Object.entries(marks).filter(([,m])=>m?.until>now(s)).map(([id,m])=>
    id+'='+m.hits+','+Number(m.loot)+','+Math.min(38,Math.ceil(m.until-now(s)))).join('|');
}

// Visit resources remain on the host. The visitor's one-time local pickup
// sits beside the unchanged world object, rather than hiding its collider.
export const visitPickupPoint=node=>({x:node.x+.78,z:node.z+.48});
