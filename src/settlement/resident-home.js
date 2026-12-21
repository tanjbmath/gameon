import {zodiacCatalogue} from './flower-catalog.js';
import {footprint,footprintsOverlap,makeNavigation,roadDistance,entrance} from './layout.js';
import {facingDoor} from './cottage-visit.js';
import {residentWork} from './resident-jobs.js';

export const homeFlowerBeds=Object.freeze({flowerWest:'Left bed',flowerEast:'Right bed',flowerPorch:'Porch bed'});
export const zodiacHomeCatalog=Object.freeze(Object.fromEntries(zodiacCatalogue.map(([sign,name,collection])=>{
  const id='zodiac-'+sign.toLowerCase().replaceAll(' ','-');
  return [id,{name,sign,collection,side:'garden',slot:'flowerWest',flower:id,price:42,size:1.24}];
})));
export const homeCatalog=Object.freeze({
  ...zodiacHomeCatalog,
  'garden-flowers':{name:'Sunset flowers',side:'garden',slot:'planter',asset:'flowers',price:12,size:1.5},
  'garden-tree':{name:'Little garden tree',side:'garden',slot:'planter',asset:'treeSmall',price:24,size:2.1},
  'garden-bench':{name:'Garden bench',side:'garden',slot:'seat',asset:'bench',price:18,size:2.0},
  'garden-barrel':{name:'Rain barrel',side:'garden',slot:'seat',asset:'barrel',price:15,size:1.14},
  'door-blue':{name:'River-blue pennant',side:'garden',slot:'door',asset:'flagBlue',price:16,size:1.95},
  'door-yellow':{name:'Harvest pennant',side:'garden',slot:'door',asset:'flagYellow',price:16,size:1.95},
  'hearth-basket':{name:'Hearth basket',side:'interior',slot:'hearth',asset:'berryBasket',price:12,size:.66},
  'hearth-flowers':{name:'Hearth flowers',side:'interior',slot:'hearth',asset:'flowers',price:14,size:.72},
  'shelf-mug':{name:'Potter’s mug',side:'interior',slot:'shelf',asset:'mug',price:10,size:.36},
  'shelf-book':{name:'Illustrated storybook',side:'interior',slot:'shelf',asset:'openJournal',price:16,size:.63},
  'rug-river':{name:'River-blue runner',side:'interior',slot:'rug',paint:'#4f8394',price:22},
  'rug-berry':{name:'Berry runner',side:'interior',slot:'rug',paint:'#994e6b',price:22},
});
const sites=[[8.4,24.8],[17,24.4],[22.6,26],[7.5,28.5],[20.5,47.5],[8,37],[21.4,49.4],[-24,28]];
const id='personal-home', axes=[[1,0],[0,1]];
const box=(x,z,rx,rz)=>({x,z,axes,half:[rx,rz]});
const sides=new Set(['garden','interior']);
export const homeRoomSlots=Object.freeze({hearth:[-2.25,.56,-2.25],shelf:[1.75,.89,-1.0],rug:[0,.033,.43]});
export const gardenSlots=Object.freeze({planter:[-3.35,1.6],seat:[3.3,2.2],door:[2.85,-.28],flowerWest:[-3.25,3.68],flowerEast:[3.25,3.68],flowerPorch:[-2.55,.34]});
export function personalLand(state){
  const data=state.realm?.residentHome;
  if(!data||!sites.some(([x,z])=>data.x===x&&data.z===z))return null;
  return {...data,lot:box(data.x,data.z,5.15,5.25)};
}
export function homeCottage(state){
  const l=personalLand(state);
  return l?{id,kind:'cabin',sector:'residential',x:l.x,z:l.z-1.67,angle:0,level:1}:null;
}
export function setUpHome(state,extra=[]){
  if(personalLand(state))return true;
  const sitesTaken=[...state.buildings,...state.jobs.map(j=>j.pose)].map(p=>footprint(p,.35)).concat(extra);
  const nav=makeNavigation(state.buildings,state.ownedPlots,.36,extra);
  const root=nav.project({x:0,z:0});
  for(const [x,z] of sites){
    const plot=box(x,z,5.15,5.25);
    if(sitesTaken.some(b=>footprintsOverlap(plot,b)))continue;
    const points=[[x,z],[x-4.8,z-4.9],[x+4.8,z-4.9],[x-4.8,z+4.9],[x+4.8,z+4.9]];
    if(points.some(([a,b])=>roadDistance(a,b)<1.8||!nav.clear({x:a,z:b})))continue;
    const gate={x,z:z+5.9};if(!nav.clear(gate)||!nav.route(root,gate))continue;
    state.realm.residentHome={x,z,owned:[],placed:{}};
    return true;
  }
  return false;
}
export function purchaseHomeDecoration(state,key){
  if(!Object.hasOwn(homeCatalog,key)||!personalLand(state))return null;
  const home=state.realm.residentHome,item=homeCatalog[key];
  if(!Array.isArray(home.owned))home.owned=[];
  if(home.owned.includes(key))return {paid:0};
  const purse=residentWork(state);
  if(purse.gold<item.price)return null;
  purse.gold-=item.price;home.owned.push(key);
  return {paid:item.price};
}
export function placeHomeDecoration(state,key,bed){
  if(!Object.hasOwn(homeCatalog,key)||!personalLand(state))return false;
  const home=state.realm.residentHome;
  if(!Array.isArray(home.owned)||!home.owned.includes(key))return false;
  if(!home.placed||typeof home.placed!=='object'||Array.isArray(home.placed))home.placed={};
  const item=homeCatalog[key],slot=item.flower?(bed??item.slot):item.slot;
  if(item.flower){
    if(!Object.hasOwn(homeFlowerBeds,slot))return false;
    for(const k of Object.keys(homeFlowerBeds))if(home.placed[k]===key)delete home.placed[k];
  }
  home.placed[slot]=key;return true;
}
export function homeOrder(state,key){
  const result=purchaseHomeDecoration(state,key);
  if(result)placeHomeDecoration(state,key);
  return result;
}
export function removeHomeDecoration(state,key){
  if(!Object.hasOwn(homeCatalog,key)||!personalLand(state))return false;
  const home=state.realm.residentHome,item=homeCatalog[key];
  const slot=item.flower?Object.keys(homeFlowerBeds).find(k=>home.placed?.[k]===key):item.slot;
  if(home.placed?.[slot]!==key)return false;
  delete home.placed[slot];return true;
}
export function homeDecor(state,side){
  if(!sides.has(side))return [];
  const home=personalLand(state);
  if(!home||!Array.isArray(home.owned))return [];
  return Object.entries(home.placed??{}).flatMap(([slot,id])=>{
    const item=Object.hasOwn(homeCatalog,id)&&homeCatalog[id];
    return item?.side===side&&(item.flower?Object.hasOwn(homeFlowerBeds,slot):item.slot===slot)&&home.owned.includes(id)?[{id,...item,slot}]:[];
  });
}
export function homeBlocks(state){
  const data=personalLand(state),site=homeCottage(state);
  if(!data||!site)return [];
  const {x,z}=data;
  const list=[footprint(site),box(x-5,z,.14,5.1),box(x+5,z,.14,5.1),box(x,z-5,5,.14),
    box(x-3.14,z+5,1.86,.14),box(x+3.14,z+5,1.86,.14)];
  for(const item of homeDecor(state,'garden')){
    if(item.flower)continue;
    const [dx,dz]=gardenSlots[item.slot];
    list.push(box(x+dx,z+dz,item.slot==='seat'?.94:.38,item.slot==='seat'?.40:.38));
  }
  return list;
}
export function personalLotClear(state,pose){
  const home=personalLand(state);return !home||!footprintsOverlap(home.lot,footprint(pose,.34));
}
export function atHomeGarden(state,eye){
  const home=personalLand(state);
  return !!(home&&eye&&Math.abs(home.x-eye.x)<4.8&&Math.abs(home.z-eye.z)<4.8);
}
export function homeDoor(state,eye,nav){
  const site=homeCottage(state);
  if(!site||!eye||!nav)return null;
  const curb=entrance(site,.93),focus=entrance(site,0);
  return Math.hypot(eye.x-curb.x,eye.z-curb.z)<1.65&&facingDoor(eye,focus)
    &&nav.clear(curb)&&nav.lineClear(eye,curb)?{focus,curb}:null;
}

// The pillow is at the north end of the cabin mattress. Keep the real
// movement pose at the bed's edge; only the first-person camera lies down.
export function homeBedInReach(eye,nav,bed){
  if(!eye||!nav||!bed)return false;
  const side=bed.x+bed.w/2;
  const stand={x:side+.33,z:bed.z};
  return eye.x>=side&&Math.hypot(eye.x-stand.x,eye.z-stand.z)<=1.25&&nav.lineClear(eye,stand);
}
export function homeBedView(bed,id){
  return {id,x:bed.x,z:bed.z-bed.d*.32,yaw:Math.PI/2,pitch:.38,eyeY:.91,resting:true};
}
