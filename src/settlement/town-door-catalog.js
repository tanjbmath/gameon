import {buildingName,eraModel} from './building-eras.js';
import {buildings} from './definitions.js';

// Door positions are local frontage measurements from the active exterior,
// not the centre of the building footprint. Open shelters and roof hatches
// do not lead to a fabricated interior.
const forest={
  sawmill:['workshop',-.21],joinery:['workshop'],forge:['workshop',.54],brassForge:['workshop',.54],
  mine:['workshop'],cottageRed:['cabin'],cottageBlue:['cabin'],roseCottage:['cabin'],guestHouse:['lodge'],
  granary:['mill'],cloverMill:['mill'],studyTower:['school'],readingRoom:['school'],owlArchive:['school'],
  mapmakersTower:['school'],tradersHall:['lodge'],hearthHall:['lodge'],apothecary:['clinic'],
  birchInfirmary:['clinic'],recoveryLodge:['clinic'],limekiln:['workshop',.44],dairy:['mill'],
  countingHouse:['weighHouse',-.82],firstAid:['clinic'],weatherStation:['school'],
  tradeStall:['weighHouse',.46,.163,.626],greenMarket:['weighHouse',.464,.164,.632],
  exchange:['weighHouse',.480,.170,.654],puppetTheatre:['lodge',.416,.147,.566],
};
// Fractional x/z relative to the final footprint. Covered walkways and
// buildings with big entrance awnings keep their walkable outside approach.
const modern={
  solarWorkshop:[0,.151,.67],skyKitchen:[-.264,.142,.67],
  sawmill:[0,.18],mine:[-.21,.16],forge:[-.10,.18],brassForge:[0,.115],joinery:[0,.07],cottageRed:[0,.165],
  cottageBlue:[0,-.09],roseCottage:[0,.145],guestHouse:[0,.185],lodge:[0,.16],
  hearthHall:[0,.125],studyTower:[0,.25],readingRoom:[0,.03],owlArchive:[0,.10],
  mapmakersTower:[0,.28],tradersHall:[0,.065],weighHouse:[-.19,.07],rangersLodge:[0,.135],
  apothecary:[0,.095],birchInfirmary:[0,.115],recoveryLodge:[0,-.025],
  limekiln:[-.24,.13],washhouse:[0,.10],dairy:[-.18,.13],weatherStation:[-.20,.08],
  mill:[0,.125],cloverMill:[-.10,.18],granary:[0,.345],countingHouse:[0,.26],
  firstAid:[-.20,.08],cabin:[-.26,.172],clinic:[0,.163],school:[.287,.19],
};
// Space kit dimensions are authored in a 6-unit local footprint.
const space={
  school:[0,1.83],cabin:[.21,1.74],clinic:[0,1.66],workshop:[0,.887],forge:[-.78,.79],brassForge:[0,1.10],
  sawmill:[-.58,1.49],joinery:[-1.05,.62],cottageRed:[-1,.64],cottageBlue:[0,1.02],
  roseCottage:[0,.24],granary:[0,1.99],mill:[-.40,.91],lodge:[0,1.01],studyTower:[0,1.04],
  owlArchive:[0,.13],greenMarket:[0,1.14],recoveryLodge:[0,.59],birchInfirmary:[0,1.12],
  apothecary:[0,1.65],limekiln:[-.72,.92],washhouse:[-.92,.86],dairy:[-.60,1.04],firstAid:[-.62,1.00],
  countingHouse:[0,1.54],skybridgePlayhouse:[-1.21,.48],butterflyDome:[0,1.83],moonsoilLab:[.13,1.88],orbitPost:[0,1.04],
};
// Individually audited from the front-model contact sheet. The other
// collectible landmarks are open venues, kiosks, ornaments or equipment.
const historic={
  moonbellHall:['chapel',0,.382,.995],
  brasshourTower:['school',0,.36,1.26],
  copperdropBaths:['clinic',0,.20,1.47],
  mooncapCellar:['mill',0,.23,1.39],
  storyvaultLibrary:['school',0,.29,1.41],
};
export const historicDoorKinds=Object.freeze(Object.keys(historic));
// Measured on the actual GLB meshes. Rear-facing shells are turned in
// renderer (the lot, road, saved pose and footprint remain unchanged).
const industrialDoors={
  academy:[2.084,1.47,1.242,.771,.147,.599,true],clinic:[2.084,1.47,.942,.042,.147,.369,true],
  depot:[1.028,.734,1.30,.144,.139,.600,true],institute:[.884,.918,1.24,0,.138,.600,true],
  storefront:[.884,.893,1.09,.159,.125,.275,true],villa:[1.028,1.141,1.02,.134,.114,.460,true],
  warehouse:[1.322,.734,1.31,.383,.147,.205,true],'grain-mill':[2.084,1.925,1.87,-.375,.135,.715,true],
  assembly:[1.303,.773,.914,0,.139,.407,false],cottage:[1.828,1.138,1.140,-.548,.137,.400,false],
  foundry:[2.084,1.470,1.262,-.771,.132,.609,false],gable:[1.428,1.138,1.087,.057,.137,.493,false],
  hotel:[1.640,.893,1.008,.197,.116,.444,false],mill:[1.316,1.519,1.700,0,.122,.800,false],
  rowhouse:[1.428,1.138,1.406,.057,.137,.645,false]
};
export const rotateIndustrialDoorShell=model=>industrialDoors[model?.slice(11)]?.[6]===true;
const sectorRoom={industry:'workshop',residential:'cabin',agriculture:'mill',entertainment:'lodge',education:'school',commerce:'weighHouse',environment:'rangersLodge',healthcare:'clinic'};
const padded=(code)=>code[0].toUpperCase()+code.slice(1);
function key(era,kind){return era+padded(kind);}
export function extendedDoor(site){
  const kind=site?.kind,spec=buildings[kind];if(!spec)return null;
  if(kind==='ridgeAnnex')return {kind,base:'workshop',key:'ridgeAnnexRoom',name:spec.name,side:0,front:1.37,lift:.68};
  if(Object.hasOwn(historic,kind)){
    const [base,x,z,lift]=historic[kind];
    return {base,key:key('historic',kind),name:spec.name,side:x*spec.width,front:z*spec.depth,lift};
  }
  if(site.id?.startsWith('store-'))return null;
  const model=eraModel(site),era=site.era??'forest';
  if(era==='forest'||!model){
    if(!Object.hasOwn(forest,kind))return null;
    const [base,side=0,front,lift]=forest[kind];return {base,key:key('forest',kind),side,front,lift,name:spec.name};
  }
  if(model.startsWith('industrial/')&&Object.hasOwn(industrialDoors,model.slice(11))){
    const [sx,sy,sz,x,y,z]=industrialDoors[model.slice(11)];
    const scale=kind==='joinery'?4.25/Math.max(sx,sy,sz):Math.min(spec.width*.97/sx,spec.depth*.97/sz,spec.size/Math.max(sx,sy,sz));
    return {base:sectorRoom[site.sector],key:key('industrial',kind),name:buildingName(site),side:x*scale,front:z*scale,lift:y*scale};
  }
  if(model.startsWith('modern/')&&Object.hasOwn(modern,kind)){
    const [x,z,lift=.85]=modern[kind];return {base:kind==='skyKitchen'?'kitchen':sectorRoom[site.sector],key:key('modern',kind),name:buildingName(site),side:x*spec.width,front:z*spec.depth,lift};
  }
  if(model.startsWith('space/')&&Object.hasOwn(space,kind)){
    const [x,z]=space[kind];return {base:sectorRoom[site.sector],key:key('space',kind),name:buildingName(site),side:x*spec.width/6,front:z*spec.depth/6,lift:1.01};
  }
  return null;
}
const likelySector=kind=>Object.entries(sectorRoom).find(([,q])=>q===forest[kind]?.[0])?.[0];
export function extraRooms(allSectorKinds){
  const entries=[];
  for(const era of ['forest','industrial','modern','space'])for(const [sector,kinds] of Object.entries(allSectorKinds))
    for(const kind of kinds){
      const d=extendedDoor({id:'room',kind,sector,era});
      if(d?.base&&d.key.startsWith(era))entries.push([d.key,{...d,kind,era}]);
    }
  for(const [kind,[base]] of Object.entries(forest)){
    const d=extendedDoor({kind,sector:likelySector(kind),era:'forest'});
    entries.push([d.key,{...d,kind,base,era:'forest'}]);
  }
  for(const kind of historicDoorKinds){
    const d=extendedDoor({kind});entries.push([d.key,{...d,kind,era:'forest'}]);
  }
  entries.push(['ridgeAnnexRoom',{...extendedDoor({kind:'ridgeAnnex'}),kind:'ridgeAnnex',era:'modern'}]);
  return Object.fromEntries(entries);
}
