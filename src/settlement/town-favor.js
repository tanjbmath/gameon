import {entrance} from './layout.js';
import {buildings} from './definitions.js';

const reach=2.45;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function marketParcelStops(state){
  const sites=state.buildings.filter(p=>p.sector==='commerce'&&Object.hasOwn(buildings,p.kind));
  const preferred=sites.filter(p=>p.id==='coppercross-market'||['tradeStall','greenMarket'].includes(p.kind));
  return (preferred.length?preferred:sites).flatMap(p=>
    [0,-.85,.85].map(side=>({...entrance(p,1.35,side),site:p.id})));
}

export function parcelStop(state,eye,nav){
  for(const point of marketParcelStops(state).filter(p=>nav.clear(p)).sort((a,b)=>gap(eye,a)-gap(eye,b))){
    const path=nav.route(eye,point);
    if(path)return {point,path};
  }
  return null;
}

export function parcelResident({state,village,eye,nav,range=reach}){
  return state.realm.parcelFavor?null:nearbyTownResident({state,village,eye,nav,range});
}

export function townResidentsInReach({state,village,eye,nav,range=reach,watch=[],id}){
  if(!eye||!nav)return [];
  const nearby=[];
  function consider(p,isWatch){
    if(p.away||(id&&p.id!==id)||!state.realm.people[p.id]||gap(eye,p)>=range)return;
    const appearance=isWatch?{}:village.visual(p);
    if(appearance.hidden||appearance.sleeping||!nav.lineClear(eye,p))return;
    nearby.push(p);
  }
  for(const p of village.people)consider(p,false);
  for(const p of watch)consider(p,true);
  return nearby;
}

export function nearbyTownResident(options){
  return townResidentsInReach(options).sort((a,b)=>gap(options.eye,a)-gap(options.eye,b))[0]??null;
}

export function canHandOver(eye,stop,nav){
  return !!stop&&gap(eye,stop)<=reach&&nav.lineClear(eye,stop);
}

export function isParcelFavor(value){
  return value===undefined||(
    value!==null&&['carrying','done'].includes(value.stage)&&
    typeof value.giver==='string'&&value.giver.length>0&&value.giver.length<=80
  );
}
