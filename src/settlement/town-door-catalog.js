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
  countingHouse:['weighHouse',-.82],firstAid:['clinic'],moonbellHall:['lodge'],
};
// Fractional x/z relative to the final footprint. Covered walkways and
// buildings with big entrance awnings keep their walkable outside approach.
const modern={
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
  brasshourTower:['school',0,.36,1.26],
  copperdropBaths:['clinic',0,.20,1.47],
  mooncapCellar:['mill',0,.23,1.39],
  storyvaultLibrary:['school',0,.29,1.41],
};
export const historicDoorKinds=Object.freeze(Object.keys(historic));
const industrialTypes=new Set(['mill','depot','foundry','cottage','rowhouse','villa','gable','hotel','grain-mill','warehouse','assembly','academy','institute','clinic','storefront']);
const sectorRoom={industry:'workshop',residential:'cabin',agriculture:'mill',entertainment:'lodge',education:'school',commerce:'weighHouse',environment:'rangersLodge',healthcare:'clinic'};
const padded=(code)=>code[0].toUpperCase()+code.slice(1);
function key(era,kind){return era+padded(kind);}
export function extendedDoor(site){
  const kind=site?.kind,spec=buildings[kind];if(!spec)return null;
  if(Object.hasOwn(historic,kind)){
    const [base,x,z,lift]=historic[kind];
    return {base,key:key('historic',kind),name:spec.name,side:x*spec.width,front:z*spec.depth,lift};
  }
  if(site.id?.startsWith('store-'))return null;
  const model=eraModel(site),era=site.era??'forest';
  if(era==='forest'||!model){
    if(!Object.hasOwn(forest,kind))return null;
    const [base,side=0]=forest[kind];return {base,key:key('forest',kind),side,name:spec.name};
  }
  if(model.startsWith('industrial/')&&industrialTypes.has(model.slice(11))){
    return {base:sectorRoom[site.sector],key:key('industrial',kind),name:buildingName(site),side:0,lift:.86};
  }
  if(model.startsWith('modern/')&&Object.hasOwn(modern,kind)){
    const [x,z]=modern[kind];return {base:sectorRoom[site.sector],key:key('modern',kind),name:buildingName(site),side:x*spec.width,front:z*spec.depth,lift:.85};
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
      if(d?.base&&d.key.startsWith(era))entries.push([d.key,{...d,era}]);
    }
  for(const [kind,[base]] of Object.entries(forest)){
    const d=extendedDoor({kind,sector:likelySector(kind),era:'forest'});
    entries.push([d.key,{...d,base,era:'forest'}]);
  }
  for(const kind of historicDoorKinds){
    const d=extendedDoor({kind});entries.push([d.key,{...d,era:'forest'}]);
  }
  return Object.fromEntries(entries);
}
