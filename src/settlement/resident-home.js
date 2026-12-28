import {residentStoryRewards} from './resident-story-catalog.js';
import {landingKeepsake,landingReserve} from './resident-landing.js';
import {zodiacCatalogue} from './flower-catalog.js';
import {footprint,footprintsOverlap,makeNavigation,roadDistance,entrance} from './layout.js';
import {facingDoor} from './cottage-visit.js';
import {residentShopRank,residentWork} from './resident-jobs.js';
import {townInteriors} from './town-interiors.js';

// House deeds are separate from the decorating inventory and the existing
// cottage/garden improvement tracks. The lot and navigation never move.
const houseEras=['forest','medieval','industrial','modern','space'];
export const houseCatalog=Object.freeze({
  cottage:{name:'Greenroof Cottage',price:0,era:'forest',description:'The cozy original cottage.'},
  woodland:{name:'Goldenleaf Lodge',price:2500,era:'forest',description:'A woodland retreat with honey timber and a moss-green roof.'},
  manor:{name:'Rosecourt Manor',price:6000,era:'medieval',description:'A noble stone home with rose-red roofs and gilded arches.'},
  townhouse:{name:'Clockwork Residence',price:15000,era:'industrial',description:'A brick townhouse with brass trim and a slate roof.'},
  villa:{name:'Azure Glass Villa',price:35000,era:'modern',description:'A luminous modern villa with glass walls and pale stone.'},
  orbital:{name:'Starlight Residence',price:70000,era:'space',description:'An elegant lunar home with glowing blue accents.'},
});
// The start cottage retains every original coordinate. Luxury homes use
// progressively larger shells and genuine walkable floorplans; fixtures keep
// human-scale widths rather than stretching along with the room.
const houseDimensions={
  cottage:[4.1,4.3,5.6,6.4,3.25],
  woodland:[4.65,4.55,6.8,7.4,3.55],
  manor:[5.25,4.85,8.0,8.2,3.95],
  townhouse:[5.8,5.15,9.0,9.0,4.25],
  villa:[6.65,5.6,10.4,10.0,4.65],
  orbital:[7.4,6.0,11.6,10.8,5.05],
};
const houseRooms=Object.freeze(Object.fromEntries(Object.entries(houseDimensions).filter(([id])=>id!=='cottage').map(([id,[,,width,depth,height]])=>{
  const x=width/2,z=depth/2;
  // Each era has a different layout with functional circulation and at
  // least one free central decorating zone. Fixed pieces are real obstacles.
  const bed={x:-x+.83,z:-z+2.13,w:1.35,d:2.02};
  const hearth={x:-.70,z:-z+.60,w:1.6,d:.72};
  const seedBench={x:x-.65,z:-.60,w:.98,d:2.10};
  const rack={x:x-1.10,z:-z+.35,w:1.50,d:.43};
  const extra={};
  if(id==='woodland'){
    extra.reading={x:x-.75,z:z-1.40,w:.95,d:1.15};
  }else if(id==='manor'){
    bed.z=-z+1.5;hearth.x=x-1.15;seedBench.z=z-1.55;rack.x=-.5;
    extra.feast={x:-x+1.30,z:1.25,w:1.45,d:2.2};
  }else if(id==='townhouse'){
    bed.z=-z+1.6;hearth.x=1.25;seedBench.z=-z+2.65;rack.x=-.7;
    extra.factoryDesk={x:-x+1.0,z:1.35,w:1.60,d:1.10};
  }else if(id==='villa'){
    bed.z=-z+2;hearth.x=-.10;seedBench.x=x-1.15;seedBench.z=-z+1.65;seedBench.d=1.28;seedBench.w=1.95;
    extra.sofa={x:x-1.25,z:1.25,w:1.05,d:2.50};
    extra.coffee={x:x-2.85,z:1.25,w:.85,d:1.42};
  }else{
    bed.z=-z+1.65;hearth.x=0;seedBench.x=x-1.25;seedBench.z=-z+1.55;seedBench.w=2.1;seedBench.d=1.18;
    extra.command={x:x-1.4,z:1.35,w:2.05,d:1.25};
    extra.bio={x:-x+.72,z:1.45,w:1.05,d:2.1};
  }
  const f=Object.freeze({bed,hearth,seedBench,rack,...extra});
  return [id,Object.freeze({name:houseCatalog[id].name,width,depth,height,fixtures:f,
    spawn:{x:0,z:z-.75,yaw:Math.PI,pitch:-.075},door:{x:0,z:z-.08}})];
})));
export const houseSize=id=>houseDimensions[Object.hasOwn(houseDimensions,id)?id:'cottage'];
export const houseRoom=id=>Object.hasOwn(houseRooms,id)?houseRooms[id]:townInteriors.cabin;
export function personalHomeRoom(state){return houseRoom(residentHouse(state));}
const houseId=id=>typeof id==='string'&&Object.hasOwn(houseCatalog,id);
export function residentHouse(state){
  const id=state.realm?.residentHome?.houseStyle;
  return houseId(id)?id:'cottage';
}
export function ownedHouses(state){
  const deeds=state.realm?.residentHome?.ownedHouses;
  return ['cottage',...new Set(Array.isArray(deeds)?deeds.filter(id=>houseId(id)&&id!=='cottage'):[])];
}
export function residentHouseUnlocked(state,id){
  if(!houseId(id))return false;
  if(ownedHouses(state).includes(id))return true;
  const era=(state.buildings??[]).reduce((best,b)=>Math.max(best,houseEras.indexOf(b.era)),0);
  return era>=houseEras.indexOf(houseCatalog[id].era);
}
export function validResidentHouses(home){
  if(!home||typeof home!=='object'||Array.isArray(home))return false;
  const style=home.houseStyle??'cottage',deeds=home.ownedHouses??[];
  return (!Object.hasOwn(home,'houseStyle')||houseId(home.houseStyle))&&
    (!Object.hasOwn(home,'ownedHouses')||Array.isArray(home.ownedHouses))&&
    Array.isArray(deeds)&&deeds.every(houseId)&&new Set(deeds).size===deeds.length&&
    (style==='cottage'||deeds.includes(style));
}
export function buyResidentHouse(state,id){
  if(!houseId(id)||!personalLand(state)||!residentHouseUnlocked(state,id))return null;
  const home=state.realm.residentHome,offer=houseCatalog[id];
  if(id===residentHouse(state))return {paid:0,returned:0,name:offer.name};
  const deeds=ownedHouses(state),paid=deeds.includes(id)?0:offer.price;
  const wallet=state.realm.residentWork;
  if(paid&&(!Number.isSafeInteger(wallet?.gold)||wallet.gold<paid))return null;
  const returned=new Set([...Object.values(home.placed??{}),...Object.keys(home.free??{})]
    .filter(id=>home.owned?.includes(id)&&Object.hasOwn(homeCatalog,id))).size;
  // Only placement mappings are removed. Owned, crafted and rewarded items
  // remain in their existing inventory, including objects supported by others.
  if(paid)wallet.gold-=paid;
  home.houseStyle=id;
  home.ownedHouses=deeds.includes(id)?deeds:[...deeds,id];
  home.placed={};
  home.free={};
  return {paid,returned,name:offer.name};
}
export const homeImprovements=Object.freeze({
  cottage:[
    {name:'Warm cottage',price:120,requires:3},
    {name:'Cedar cottage',price:260,requires:5},
    {name:'Keeper’s cottage',price:480,requires:7},
  ],
  garden:[
    {name:'Garden path',price:110,requires:3},
    {name:'Painted garden',price:230,requires:5},
    {name:'Lantern garden',price:420,requires:7},
  ],
});
export function homeImprovementLevel(state,track){
  const level=state.realm?.residentHome?.improvements?.[track];
  return Object.hasOwn(homeImprovements,track)&&Number.isInteger(level)&&level>=0&&level<=homeImprovements[track].length?level:0;
}
export function buyHomeImprovement(state,track){
  if(!Object.hasOwn(homeImprovements,track)||!personalLand(state))return null;
  const level=homeImprovementLevel(state,track),offer=homeImprovements[track][level],wallet=residentWork(state);
  if(!offer||residentShopRank(state)<offer.requires||wallet.gold<offer.price)return null;
  const cottage=homeImprovementLevel(state,'cottage'),garden=homeImprovementLevel(state,'garden');
  wallet.gold-=offer.price;
  state.realm.residentHome.improvements={cottage,garden,[track]:level+1};
  return {level:level+1,paid:offer.price,name:offer.name};
}
export const homeFlowerBeds=Object.freeze({flowerWest:'Left bed',flowerEast:'Right bed',flowerPorch:'Porch bed'});
export const zodiacHomeCatalog=Object.freeze(Object.fromEntries(zodiacCatalogue.map(([sign,name,collection],index)=>{
  const id='zodiac-'+sign.toLowerCase().replaceAll(' ','-');
  return [id,{name,sign,collection,side:'garden',slot:'flowerWest',flower:id,price:110,requires:[3,5,7,9][Math.floor((index%12)/3)],size:1.24}];
})));
export const homeCatalog=Object.freeze({
  ...zodiacHomeCatalog,
  ...residentStoryRewards,
  [landingKeepsake]:{name:"Riverside sketchbook",side:"interior",slot:"shelf",asset:"openJournal",size:.56,storyReward:true},
  'built-cedar-table':{name:'Cedar cottage table',side:'interior',slot:'table',asset:'craftTable',size:1.46,w:1.46,d:.85,support:true,floorOnly:true,crafted:true},
  'built-bookcase':{name:'Cottage bookcase',side:'interior',slot:'shelfFloor',asset:'craftShelf',size:1.46,w:1.17,d:.47,support:true,floorOnly:true,crafted:true},
  'built-stone-planter':{name:'Stone flower planter',side:'garden',slot:'planter',asset:'craftPlanter',size:1.06,w:1.06,d:1.05,floorOnly:true,crafted:true},
  'built-keepsake-chest':{name:'Keepsake chest',side:'interior',slot:'chest',asset:'craftChest',size:1.15,w:1.15,d:.66,floorOnly:true,crafted:true},
  'built-garden-bench':{name:'Handmade garden bench',side:'garden',slot:'seat',asset:'gardenBench',size:1.72,crafted:true},
  'built-cottage-stool':{name:'Handmade sitting bench',side:'interior',slot:'hearth',asset:'gardenBench',size:1.45,crafted:true},
  'built-garden-marker':{name:'Carved garden marker',side:'garden',slot:'planter',asset:'waystone',size:.83,crafted:true},
  'garden-flowers':{name:'Sunset flowers',side:'garden',slot:'planter',asset:'flowers',price:20,size:1.5},
  'garden-tree':{name:'Little garden tree',side:'garden',slot:'planter',asset:'treeSmall',price:42,requires:7,size:2.1},
  'garden-bench':{name:'Garden bench',side:'garden',slot:'seat',asset:'gardenBench',price:30,size:2.0},
  'garden-barrel':{name:'Rain barrel',side:'garden',slot:'seat',asset:'barrel',price:25,requires:3,size:1.14},
  'door-blue':{name:'River-blue pennant',side:'garden',slot:'door',asset:'flagBlue',price:28,requires:5,size:1.95},
  'door-yellow':{name:'Harvest pennant',side:'garden',slot:'door',asset:'flagYellow',price:28,requires:5,size:1.95},
  'hearth-basket':{name:'Hearth basket',side:'interior',slot:'hearth',asset:'berryBasket',price:20,size:.66},
  'hearth-flowers':{name:'Hearth flowers',side:'interior',slot:'hearth',asset:'flowers',price:24,requires:3,size:.72},
  'shelf-mug':{name:'Potter’s mug',side:'interior',slot:'shelf',asset:'mug',price:18,size:.36},
  'shelf-book':{name:'Illustrated storybook',side:'interior',slot:'shelf',asset:'openJournal',price:28,requires:7,size:.63},
  'porch-planter':{name:'Porch flower planter',side:'garden',slot:'planter',asset:'flowers',price:62,requires:5,size:1.6},
  'garden-seat':{name:'Reading seat',side:'garden',slot:'seat',asset:'gardenBench',price:84,requires:7,size:1.65},
  'cottage-stool':{name:'Wooden sitting bench',side:'interior',slot:'hearth',asset:'gardenBench',price:68,requires:5,size:1.45},
  'cottage-flowerpot':{name:'Flowerpot for the shelf',side:'interior',slot:'shelf',asset:'flowers',price:62,requires:7,size:.68},
  'rug-gold':{name:'Harvest gold runner',side:'interior',slot:'rug',paint:'#ab7848',price:95,requires:9},
  'rug-river':{name:'River-blue runner',side:'interior',slot:'rug',paint:'#4f8394',price:38,requires:9},
  'rug-berry':{name:'Berry runner',side:'interior',slot:'rug',paint:'#994e6b',price:38,requires:9},
});
const sites=[[8.4,24.8],[17,24.4],[22.6,26],[7.5,28.5],[20.5,47.5],[8,37],[21.4,49.4],[-24,28]];
const id='personal-home', axes=[[1,0],[0,1]];
const box=(x,z,rx,rz)=>({x,z,axes,half:[rx,rz]});
const sides=new Set(['garden','interior']);
export const homeRoomSlots=Object.freeze({table:[-1.33,0,.16],shelfFloor:[2.13,0,-1.95],chest:[1.22,0,-2.12],hearth:[-2.25,.56,-2.25],shelf:[1.75,.89,-1.0],rug:[0,.033,.43]});
export const gardenSlots=Object.freeze({planter:[-3.35,1.6],seat:[3.3,2.2],door:[2.85,-.28],flowerWest:[-3.25,3.68],flowerEast:[3.25,3.68],flowerPorch:[-2.55,.34]});
export function personalLand(state){
  const data=state.realm?.residentHome;
  if(!data||!sites.some(([x,z])=>data.x===x&&data.z===z))return null;
  return {...data,lot:box(data.x,data.z,5.15,5.25)};
}
export function homeCottage(state){
  const l=personalLand(state);
  if(!l)return null;
  const style=residentHouse(state),[width,depth]=houseSize(style);
  // Keep rear facade safely ahead of the back fence; the entry and collision
  // follow the actual enlarged facade. The initial home is byte-for-byte unchanged.
  return {id,kind:'cabin',sector:'residential',x:l.x,z:style==='cottage'?l.z-1.67:l.z-1.48,angle:0,level:1,
    ...(style==='cottage'?{}:{width,depth})};
}
export function setUpHome(state,extra=[]){
  if(personalLand(state))return true;
  const sitesTaken=[...state.buildings,...state.jobs.map(j=>j.pose)].map(p=>footprint(p,.35)).concat(extra,landingReserve(state)??[]);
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
  if(!Object.hasOwn(homeCatalog,key)||homeCatalog[key].storyReward||homeCatalog[key].crafted||!personalLand(state))return null;
  const home=state.realm.residentHome,item=homeCatalog[key];
  if(!Array.isArray(home.owned))home.owned=[];
  if(home.owned.includes(key))return {paid:0};
  if(item.requires&&residentShopRank(state)<item.requires)return null;
  const purse=residentWork(state);
  if(purse.gold<item.price)return null;
  purse.gold-=item.price;home.owned.push(key);
  return {paid:item.price};
}
export function restoreLandingKeepsake(state){
  const home=personalLand(state)&&state.realm.residentHome;
  if(!state.realm.landing?.rewarded||!home)return false;
  if(!Array.isArray(home.owned))home.owned=[];
  if(home.owned.includes(landingKeepsake))return false;
  home.owned.push(landingKeepsake);
  return true;
}
export function restoreChapterKeepsakes(state){
  const home=personalLand(state)&&state.realm.residentHome;
  if(!home)return false;
  if(!Array.isArray(home.owned))home.owned=[];
  let changed=false;
  for(const id of Object.keys(residentStoryRewards)){
    if(state.realm.residentChapters?.[id.slice(8)]?.rewarded&&!home.owned.includes(id)){home.owned.push(id);changed=true;}
  }
  return changed;
}
export function homeHasSurfaceItems(state,key){
  const home=personalLand(state);
  return Object.values(home?.free??{}).some(p=>p?.surface==='garden:'+key||p?.surface==='cabin:'+key);
}
export function placeHomeDecoration(state,key,bed){
  if(!Object.hasOwn(homeCatalog,key)||!personalLand(state)||homeHasSurfaceItems(state,key))return false;
  const home=state.realm.residentHome;
  if(!Array.isArray(home.owned)||!home.owned.includes(key))return false;
  if(!home.placed||typeof home.placed!=='object'||Array.isArray(home.placed))home.placed={};
  const item=homeCatalog[key],slot=item.flower?(bed??item.slot):item.slot;
  if(item.flower){
    if(!Object.hasOwn(homeFlowerBeds,slot))return false;
    for(const k of Object.keys(homeFlowerBeds))if(home.placed[k]===key)delete home.placed[k];
  }
  if(home.free&&Object.hasOwn(home.free,key))delete home.free[key];
  home.placed[slot]=key;return true;
}
export function homeOrder(state,key){
  const result=purchaseHomeDecoration(state,key);
  if(result)placeHomeDecoration(state,key);
  return result;
}
export function removeHomeDecoration(state,key){
  if(!Object.hasOwn(homeCatalog,key)||!personalLand(state)||homeHasSurfaceItems(state,key))return false;
  const home=state.realm.residentHome,item=homeCatalog[key];
  if(home.free&&Object.hasOwn(home.free,key)){delete home.free[key];return true;}
  const slot=item.flower?Object.keys(homeFlowerBeds).find(k=>home.placed?.[k]===key):item.slot;
  if(home.placed?.[slot]!==key)return false;
  delete home.placed[slot];return true;
}
export function homeDecor(state,side){
  if(!sides.has(side))return [];
  const home=personalLand(state);
  if(!home||!Array.isArray(home.owned))return [];
  const free=Object.entries(home.free??{}).flatMap(([id,point])=>{
    const item=Object.hasOwn(homeCatalog,id)&&homeCatalog[id];
    return item?.side===side&&home.owned.includes(id)&&validHomePoint(home,side,point)?[{id,...item,point}]:[];
  });
  return free.concat(Object.entries(home.placed??{}).flatMap(([slot,id])=>{
    const item=Object.hasOwn(homeCatalog,id)&&homeCatalog[id];
    return item?.side===side&&(item.flower?Object.hasOwn(homeFlowerBeds,slot):item.slot===slot)&&home.owned.includes(id)&&!free.some(p=>p.id===id)?[{id,...item,slot}]:[];
  }));
}
// Stay out of the main gate and doorway and preserve existing player décor.
// The first clear spot is shared by art, interaction, pathing and placement.
export function homeCraftBench(state){
  const home=personalLand(state),house=homeCottage(state);
  if(!home||!house)return null;
  const items=homeDecor(state,'garden').filter(d=>!d.point?.surface).map(d=>[homeDecorPosition(state,d),homeDecorFootprint(d)]);
  const cottage=footprint(house,.24);
  for(const [dx,dz] of [[3.87,3.78],[-3.87,3.78],[3.72,1.18],[-3.72,1.18],[2.68,4.0],[-2.68,4.0],[3.66,2.21],[-3.66,2.21]]){
    const x=home.x+dx,z=home.z+dz,solid=box(x,z,.66,.31),stand={x,z:z-.94};
    if(footprintsOverlap(cottage,box(x,z-.42,.73,.77)))continue;
    if(items.some(([p,f])=>Math.abs(p.x-x)<f.w/2+.72&&Math.abs(p.z-(z-.40))<f.d/2+.78))continue;
    return {x,z,solid,stand};
  }
  return null;
}
export function craftBenchInReach(state,eye,nav){
  const bench=homeCraftBench(state);
  return bench&&eye&&nav&&Math.hypot(eye.x-bench.stand.x,eye.z-bench.stand.z)<1.1&&facingDoor(eye,bench)&&nav.lineClear(eye,bench.stand)?bench:null;
}
export function homeBlocks(state){
  const data=personalLand(state),site=homeCottage(state);
  if(!data||!site)return [];
  const {x,z}=data;
  const list=[footprint(site),box(x-5,z,.14,5.1),box(x+5,z,.14,5.1),box(x,z-5,5,.14),
    box(x-3.14,z+5,1.86,.14),box(x+3.14,z+5,1.86,.14)];
  const station=homeCraftBench(state);if(station)list.push(station.solid);
  for(const item of homeDecor(state,'garden')){
    if(item.point?.surface||item.flower&&!item.point)continue;
    const pos=homeDecorPosition(state,item),size=homeDecorFootprint(item);
    list.push(box(pos.x,pos.z,size.w/2,size.d/2));
  }
  return list;
}
// Keep save coordinates in world space outside, and room-local space inside.
const validHomePoint=(home,side,p)=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&
  (p.surface===undefined||(Number.isFinite(p.y)&&p.y>-.5&&p.y<5&&
    (side==='interior'?(p.surface==='cabin-flat'||p.surface==='cabin:built-cedar-table'||p.surface==='cabin:built-bookcase'):['garden:garden-bench','garden:garden-barrel'].includes(p.surface))))&&
  (side==='garden'?Math.abs(p.x-home.x)<5&&Math.abs(p.z-home.z)<5:Math.abs(p.x)<houseRoom(home.houseStyle).width*.5&&Math.abs(p.z)<houseRoom(home.houseStyle).depth*.5);
export function homeDecorFootprint(item){
  if(item.w&&item.d)return {w:item.w,d:item.d};
  if(item.asset==='gardenBench')return {w:item.size,d:item.size*.375};
  switch(item.slot){
    case 'rug':return {w:1.37,d:2.06};
    case 'seat':return {w:.79,d:.79};
    case 'planter':return item.asset==='treeSmall'?{w:.83,d:.83}:{w:1.12,d:1.12};
    case 'door':return {w:.59,d:.49};
    default:return item.flower?{w:.82,d:.82}:item.asset==='mug'?{w:.24,d:.24}:item.asset==='openJournal'?{w:.49,d:.36}:{w:item.size??.5,d:item.size??.5};
  }
}
export function homeDecorPosition(state,item){
  if(item.point)return {...item.point,y:item.point.surface?item.point.y+.008:(item.paint ? .035 : 0)};
  if(item.side==='interior'){
    const room=personalHomeRoom(state),style=residentHouse(state);
    if(style==='cottage'){
      if(item.asset==='gardenBench')return {x:-1.80,y:0,z:1.76};
      const [x,y,z]=homeRoomSlots[item.slot];return {x,y,z};
    }
    const {width:w,depth:d,fixtures:f}=room;
    if(item.asset==='gardenBench')return {x:-w/2+1.02,y:0,z:d/2-1.35};
    // Slot decorations stay readable and clear of the enlarged room's open
    // walkway; shelf and hearth items use the fixture's actual support surface.
    const slots={table:[-1.33,0,.16],shelfFloor:[w/2-.75,0,d/2-1.35],chest:[1.22,0,-d/2+1.32],
      hearth:[f.hearth.x,1.30,f.hearth.z],shelf:[f.seedBench.x,.80,f.seedBench.z],rug:[0,.033,.43]};
    const [x,y,z]=slots[item.slot]??homeRoomSlots[item.slot];return {x,y,z};
  }
  const home=personalLand(state),[x,z]=gardenSlots[item.slot],site=homeCottage(state);
  if(residentHouse(state)==='cottage')return {x:home.x+x,z:home.z+z};
  const front=site.z-home.z+site.depth/2;
  const clearance=homeDecorFootprint(item).d/2+.18;
  // Move predefined garden slots forward when the dwelling grows, rather
  // than replacing a valid decoration inside its enlarged collision shell.
  const nz=Math.max(z,front+clearance);
  return {x:home.x+x,z:home.z+nz};
}
export function homeInteriorFixtures(state,omit=''){
  return Object.fromEntries(homeDecor(state,'interior')
    .filter(item=>(item.point&&!item.point.surface||item.asset==='gardenBench'&&!item.point)&&!item.paint&&item.id!==omit)
    .map(item=>['decor-'+item.id,{...homeDecorPosition(state,item),...homeDecorFootprint(item)}]));
}
export function aimHomeGround(eye,elevation,maxRange=8){
  if(!eye||!Number.isFinite(eye.pitch)||eye.pitch>=-.06)return null;
  const sy=Math.sin(eye.pitch),cy=Math.cos(eye.pitch);
  const dx=Math.sin(eye.yaw)*cy,dz=Math.cos(eye.yaw)*cy;
  const head=elevation(eye.x,eye.z)+1.62;
  let low=0;
  for(let high=.24;high<=maxRange;high+=.24){
    const x=eye.x+dx*high,z=eye.z+dz*high,y=head+sy*high;
    if(y<=elevation(x,z)){
      for(let n=0;n<6;n++){
        const m=(low+high)*.5;
        if(head+sy*m>elevation(eye.x+dx*m,eye.z+dz*m))low=m;
        else high=m;
      }
      return {x:Math.round((eye.x+dx*high)*20)/20,z:Math.round((eye.z+dz*high)*20)/20};
    }
    low=high;
  }
  return null;
}
export function canPlaceHomeDecoration(state,key,point,side,eye,nav,room){
  const home=personalLand(state),item=Object.hasOwn(homeCatalog,key)&&homeCatalog[key];
  if(!home||!item||item.side!==side||!validHomePoint(home,side,point)||!home.owned?.includes(key)||homeHasSurfaceItems(state,key))return false;
  const {w,d}=homeDecorFootprint(item),rx=w*.5,rz=d*.5;
  const {x,z}=point,over=(other,a,b)=>Math.abs(x-other.x)<rx+a+.09&&Math.abs(z-other.z)<rz+b+.09;
  const lifted=Boolean(point.surface);
  if(lifted){
    if(item.floorOnly||item.paint||item.slot==='seat'||item.asset==='treeSmall'||item.slot==='door')return false;
    if(side==='garden'&&!homeDecor(state,side).some(o=>'garden:'+o.id===point.surface))return false;
    if(side==='interior'&&point.surface!=='cabin-flat'&&!homeDecor(state,side).some(o=>o.support&&'cabin:'+o.id===point.surface))return false;
  }
  if(eye&&!lifted&&(!nav?.lineClear(eye,point)||(!item.paint&&over(eye,.27,.27))))return false;
  if(side==='garden'){
    const px=x-home.x,pz=z-home.z;
    if(Math.abs(px)+rx>4.69||Math.abs(pz)+rz>4.69)return false;
    const station=homeCraftBench(state);
    if(station&&footprintsOverlap(box(x,z,rx,rz),box(station.x,station.z-.42,.75,.84)))return false;
    const cf=footprint(homeCottage(state),.12);
    if(footprintsOverlap(box(x,z,rx,rz),cf))return false;
    if(!lifted&&!item.paint&&Math.abs(px)<.85+rx&&pz+rz>0)return false;
  }else{
    if(!room||Math.abs(x)+rx>room.width*.5-.2||Math.abs(z)+rz>room.depth*.5-.2)return false;
    if(!lifted&&!item.paint&&Math.abs(x)<.72+rx&&z+rz>room.depth*.5-1.5)return false;
    if(!lifted&&Object.values(room.fixtures).some(f=>over(f,f.w*.5,f.d*.5)))return false;
  }
  for(const o of homeDecor(state,side)){
    if(o.id===key)continue;
    const f=homeDecorFootprint(o);
    const pos=homeDecorPosition(state,o);
    if(o.point?.surface||lifted){
      if(o.point?.surface===point.surface&&Math.abs(pos.y-point.y)<.14&&over(pos,f.w*.5,f.d*.5))return false;
    }else if(over(pos,f.w*.5,f.d*.5))return false;
  }
  return true;
}
export function relocateHomeDecoration(state,key,point,side,eye,nav,room){
  if(!canPlaceHomeDecoration(state,key,point,side,eye,nav,room))return false;
  const home=state.realm.residentHome;
  if(!home.free||Array.isArray(home.free)||typeof home.free!=='object')home.free={};
  for(const slot of Object.keys(home.placed??{}))if(home.placed[slot]===key)delete home.placed[slot];
  home.free[key]={x:point.x,z:point.z,...(point.surface?{surface:point.surface,y:point.y}:{})};
  return true;
}
export function personalLotClear(state,pose){
  const home=personalLand(state),landing=landingReserve(state),area=footprint(pose,.34);
  return (!home||!footprintsOverlap(home.lot,area))&&(!landing||!footprintsOverlap(landing,area));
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
