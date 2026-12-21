import {useTownFunding} from './budget.js';
import {hire,research,studies} from './realm.js';

// Resident mode never writes the player's old district priorities. The
// town still constructs sites and handles raids without money or a budget screen.
export function setupResidentTown(state){
  useTownFunding(state);
  let review=state.time+2;
  return function townDecisions(){
    if(state.time<review)return false;
    review=state.time+60;
    if(state.realm.clock.active>=180&&!state.realm.study){
      for(const id of Object.keys(studies))if(research(state,id))return true;
    }
    for(const [id,minimum] of [['vale',480],['orla',1440],['rune',2700]])
      if(state.realm.clock.active>=minimum&&hire(state,id))return true;
    return false;
  };
}
