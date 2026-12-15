import {carvedSymbol} from './carved-icons.js';

const visits = {
  santa: {name:'Santa', actions:['santa-gift']},
  duckling: {name:'the duckling', actions:['help-duckling']},
  pedlar: {name:'the pedlar', actions:['trade-pedlar']},
  dog: {name:'the stray dog', actions:['call-dog']},
  letter: {name:'the lost letter', actions:['open-letter']},
  travellers: {name:'the travellers', actions:['welcome-trader','welcome-gardener']},
};

export function createTownVisitControls(root){
  const bar=root.querySelector('#town-visit-actions');
  const shortcut=root.querySelector('#locate-town-visitor');
  const actions=[...bar.querySelectorAll('button')];
  let shownKind, onScreen;
  return {
    update(kind, point){
      const visit=visits[kind];
      const inFrame=Boolean(visit&&point?.visible);
      if(kind!==shownKind||inFrame!==onScreen){
        shownKind=kind;
        onScreen=inFrame;
        bar.hidden=!inFrame;
        shortcut.hidden=!visit||inFrame;
        for(const button of actions)button.hidden=!inFrame||!visit.actions.includes(button.id);
        if(visit&&!inFrame){
          const action=actions.find(button=>button.id===visit.actions[0]);
          shortcut.lastElementChild.innerHTML=kind==='duckling'?action.innerHTML:carvedSymbol(action.dataset.symbol);
          shortcut.title='Find '+visit.name;
          shortcut.setAttribute('aria-label',shortcut.title);
        }
      }
      if(inFrame){
        // Clamp the entire flex group using actual CSS dimensions and insets.
        // The two Travellers actions stay in the same left-to-right order.
        const dx=visit.actions.length===2?-46:8;
        bar.style.setProperty('--visit-x',Math.round(point.x+dx)+'px');
        bar.style.setProperty('--visit-y',Math.round(point.y-42)+'px');
      }
    },
    firstAction(kind){
      return actions.find(button=>button.id===visits[kind]?.actions[0]);
    },
  };
}
