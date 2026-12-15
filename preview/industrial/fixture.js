import {hasMedievalModel, industrialEra, medievalEra} from '../../src/settlement/building-eras.js';
import {sawReward} from '../../src/settlement/carpentry.js';
import {barrowReward} from '../../src/settlement/logistics.js';
import {districtIndustrialProgress, eraPath} from '../../src/settlement/progression.js';
import {newSettlement, settleLesson, stepSettlement} from '../../src/settlement/simulation.js';

export function industrialSnapshot() {
  const state = newSettlement();
  const examples = [
    ['industry','joinery',-6,-12],['industry','forge',-17.4,-13.4],
    ['residential','well',17.3,-6.3],['residential','guestHouse',14.6,-12.8],
    ['agriculture','mill',-5.6,12.5],['agriculture','farmWell',-16.6,12.9],
    ['entertainment','hearthHall',15.5,12.3],['entertainment','storyPavilion',5.6,11],
    ['education','readingRoom',7,-39.8],['education','mapmakersTower',19.5,-35.8],
    ['commerce','weighHouse',46.3,-16.3],['commerce','exchange',46.2,-8.5],
    ['environment','greenWell',38,17.3],['environment','gardenGate',46,9.3],
    ['healthcare','apothecary',7.7,37.7],['healthcare','recoveryLodge',19.7,39.1],
  ];

  for(const [i,[sector,kind,x,z]] of examples.entries()) {
    state.buildings.push({id:`building-${101+i}`,sector,kind,x,z,angle:0,level:2});
  }
  for(const pose of state.buildings) if(hasMedievalModel(pose.kind)) pose.era=medievalEra;
  for(const district of Object.values(state.districts)) district.level=6;
  state.time=23;
  state.discoveries.push(sawReward,barrowReward);
  const medievalPoses=structuredClone(state.buildings);
  for(const sector of Object.keys(eraPath)){
    const {sites}=districtIndustrialProgress(state,sector);
    for(let i=0;i<sites.length;i++){
      state.gold=10000;
      state.districts[sector].resource=10000;
      const job=settleLesson(state,{id:`preview-${sector}-${i}`,sector,activity:'arithmetic-practice'},
        {score:100,difficulty:'hard'},()=>.999);
      if(job?.pose?.era!==industrialEra) throw Error('Could not convert '+sector+' at site '+(i+1)+' to the Industrial era');
      job.supplied=true;
      job.elapsed=job.duration;
      stepSettlement(state,0);
    }
  }
  return {state, medievalPoses, industrialPoses:structuredClone(state.buildings)};
}
