import {winterGroundOptions} from '../shared/winter-ground.js';
import './style.css';
import { createCitizens } from '../../src/settlement/citizens.js';
import { bindWorldInput } from '../../src/settlement/input.js';
import { industrialEra } from '../../src/settlement/building-eras.js';
import { industrialAssets } from '../../src/settlement/industrial-view.js';
import { freightRail, sectors } from '../../src/settlement/definitions.js';


import { industrialSnapshot } from './fixture.js';

import { advanceTrade, marketCapacity, requestCollection, stockMarket } from '../../src/settlement/trade.js';
import { createSettlementView } from '../../src/settlement/view.js';

const el = id=>document.getElementById(id);
const world = el('world');
const loading = el('loading');
const params=new URLSearchParams(location.search), capture=params.has('capture');
let state, medievalPoses, industrialPoses;
const district=el('district');
const era=el('era');
const primary = {industry:'wren',residential:'briar',agriculture:'poppy',entertainment:'lark',
  education:'clover',commerce:'saffron',environment:'fern',healthcare:'sage'};
const freightActivity={inbound:'Freight train approaching',loading:'Loading the freight cars',outbound:'Freight train departing'};

async function showPreview() {
  ({state, medievalPoses, industrialPoses} = industrialSnapshot());
  if(params.has('season')) state.season=params.get('season');
  if(capture) document.documentElement.dataset.capture='';
  const village=createCitizens(state,()=>.5);
  const view=await createSettlementView(world,state,village,winterGroundOptions(state));
  const input=bindWorldInput(world,view,{
    markerLayer:el('world-markers'),dragDraft:()=>false,placeDraft:()=>{},pan:view.pan,tap:()=>{},
  });
  const pause=el('pause'), stage=el('stage'), terminal=el('terminal');
  let paused=capture||matchMedia('(prefers-reduced-motion: reduce)').matches;
  let watchingFreight=false;
  let previous=performance.now(), shownStage;
  function setPause(){
    pause.textContent=paused?'Play':'Pause';
    pause.setAttribute('aria-pressed',String(paused));
  }
  function focus(){
    watchingFreight=false;
    terminal.hidden=district.value!=='commerce'||era.value!==industrialEra;
    const sites=state.buildings.filter(pose=>pose.sector===district.value);
    const middle=axis=>sites.reduce((sum,pose)=>sum+pose[axis],0)/sites.length;
    view.lookAt(middle('x'),middle('z')+1.6,true);
    view.zoom(.76);
  }
  const changeEra=()=>{
    const layouts=era.value===industrialEra?industrialPoses:medievalPoses;
    for(const [i,pose] of state.buildings.entries()){
      pose.era=layouts[i].era;
      pose.level=layouts[i].level;
    }
    state.trade.cart=null;
    state.trade.stock.length=0;
    for(const person of village.people){
      person.phase='idle';
      person.elapsed=0;
      person.duration=.25;
      person.row=null;
      person.careSlot=null;
      person.moving=false;
    }
    village.rebuild();
    focus();
    view.invalidate();
  };
  for(const [id,spec] of Object.entries(sectors)) district.add(new Option(spec.name,id));
  district.addEventListener('change',focus);
  era.addEventListener('change',changeEra);
  pause.addEventListener('click',()=>{paused=!paused;setPause();});
  terminal.addEventListener('click',()=>{
    watchingFreight=true;
    if(!state.trade.cart){
      const goods=['timber','stone','produce'];
      while(state.trade.stock.length<marketCapacity(state)){
        stockMarket(state,goods[state.trade.stock.length%goods.length]);
      }
      state.districts.commerce.activity=100;
      requestCollection(state);
    }
    view.lookAt(freightRail.platform.x+2,freightRail.platform.z,true);
    view.zoom(.76);
  });
  setPause();
  focus();
  if(capture){
    // Start the view's lazy loads, then wait for the same cached requests before
    // marking a capture ready. Otherwise a fast screenshot records placeholder art.
    view.render(0);
    const assets=new Set(state.buildings.filter(p=>p.era===industrialEra).flatMap(industrialAssets));
    await Promise.all([...assets].map(name=>view.loadUpgradeAsset(name)));
    view.invalidate();
  }
  previous=performance.now();
  const frame=now=>{
    const dt=paused||capture||document.hidden?0:Math.min(.18,Math.max(0,(now-previous)/1000));
    previous=now;
    if(dt){state.time+=dt;village.step(dt);if(state.trade.cart)advanceTrade(state,dt);}
    input.flush();
    view.render(dt,input.active());
    const person=village.people.find(person=>person.id===primary[district.value]);
    const current=watchingFreight ? freightActivity[state.trade.cart?.phase]??'Shipment delivered'
      : person && village.details(person).activity;
    if(current!==shownStage){
      stage.textContent=current??'';
      shownStage=current;
    }
    requestAnimationFrame(frame);
  };
  frame(performance.now());
  loading.hidden=true;
  document.documentElement.dataset.previewReady='';
  document.querySelector('.controls').hidden=false;
}

showPreview().catch(error=>{
  console.error(error);
  loading.textContent='The preview could not load. Check the browser console for details.';
});
