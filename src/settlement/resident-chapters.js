import {castleApproach,castleLayout} from './medieval-castle.js';
import {residentStoryCatalog as catalog} from './resident-story-catalog.js';

const own=(a,k)=>Object.hasOwn(a,k);
export const residentChapterIds=Object.keys(catalog);
const tiers=['forest','medieval','industrial','modern','space'];
const eraPastForest=new Set(['medieval','industrial','modern','space']);
export function restoreResidentChapters(s){
  const r=s.realm, list=r.residentChapters;
  if(list!==undefined){
    const restored={};
    for(const key of residentChapterIds){
      const d=list?.[key];
      if(d&&Number.isFinite(d.start)&&d.start>=0&&d.start<=r.clock.active&&
          (d.choice===null||own(catalog[key].choices,d.choice))&&
          ['carrying','helped','rewarded'].every(k=>typeof d[k]==='boolean')&&
          (!d.carrying||(!d.helped&&d.choice&&catalog[key].choices[d.choice].source))&&
          (!d.helped||d.choice)&&(!d.rewarded||d.helped))restored[key]=d;
    }
    r.residentChapters=restored;
  }
  const selected=r.residentStory;
  if(!(selected==='landing'&&r.landing?.path)&&!(own(catalog,selected)&&r.residentChapters?.[selected]?.choice))
    delete r.residentStory;
}
function unlocked(s,id){
  const c=catalog[id],u=c.unlock,active=s.realm.clock.active,builds=s.buildings;
  if(c.era==='Forest'){
    return builds.some(p=>eraPastForest.has(p.era))||active>=u.at||(u.sites&&builds.length>=u.sites&&active>=120);
  }
  if(Number.isInteger(u.later)){
    const era=c.era.toLowerCase(),tier=tiers.indexOf(era);
    if(builds.some(p=>tiers.indexOf(p.era)>tier))return true;
    const count=builds.filter(p=>p.era===era).length;
    const eraStart=([0,9,18,32,56][tier])*3600;
    return count>=1+u.later*2||(count>0&&active>=eraStart+u.later*3600);
  }
  if(!builds.some(p=>eraPastForest.has(p.era)))return false;
  if(u.castle){
    const castle=s.realm.castle;
    if(!castle||castle.cursor!==castleLayout(castle).length)return castleStoryAtWestwatch(s,id);
  }
  if(id==='market'||id==='castle')return true;
  return builds.some(p=>['industrial','modern','space'].includes(p.era))||
    active>=u.at||builds.filter(p=>p.era==='medieval').length>=u.med;
}
export function castleStoryAtWestwatch(s,id){
  return !!catalog[id]?.unlock.castle&&!s.realm.castle&&s.buildings.some(p=>tiers.indexOf(p.era)>1);
}
export const storyPlace=(s,id)=>castleStoryAtWestwatch(s,id)?'Westwatch':catalog[id]?.place;
export function discoverResidentChapters(s){
  if(!s.realm.residentCreated)return false;
  let added=false;
  for(const id of residentChapterIds){
    if(s.realm.residentChapters?.[id]||!unlocked(s,id))continue;
    s.realm.residentChapters??={};
    s.realm.residentChapters[id]={start:s.realm.clock.active,choice:null,carrying:false,helped:false,rewarded:false};
    added=true;
  }
  return added;
}
export function chapterOpen(s,id){
  const d=s.realm.residentChapters?.[id];
  return !!d&&own(catalog,id)&&s.realm.clock.active-d.start>=catalog[id].seconds;
}
export function activeResidentStory(s){
  const r=s.realm,id=r.residentStory;
  if(own(catalog,id))return r.residentChapters?.[id]?.choice&&!r.residentChapters[id].rewarded?id:null;
  return r.landing?.pinned&&r.landing.path&&!r.landing.rewarded?'landing':null;
}
// The accepted job owns the guide. Keep the selected story and its
// supplies intact so the same step returns after work, even across a reload.
export function guidedResidentStory(s){
  return s.realm.residentWork?.job?null:activeResidentStory(s);
}
export function activateResidentChapter(s,id,choice){
  if(s.realm.residentWork?.job)return false;
  const d=s.realm.residentChapters?.[id];
  if(!d||d.rewarded||!own(catalog,id))return false;
  if(choice){
    if(d.helped||d.carrying||!own(catalog[id].choices,choice))return false;
    d.choice=choice;
  }
  if(!d.choice)return false;
  s.realm.residentStory=id;
  return true;
}
const points=new WeakMap();
const centre={x:0,z:0};
function nearest(nav,point){
  if(nav.clear(point))return point;
  const p=nav.project(point);
  return nav.clear(p)?p:null;
}
export function chapterSite(s,id,nav){
  if(!nav||!own(catalog,id))return null;
  let sites=points.get(nav);
  if(!sites){sites=new Map();points.set(nav,sites);}
  if(sites.has(id))return sites.get(id);
  const alternate=castleStoryAtWestwatch(s,id);
  const gate=catalog[id].unlock.castle&&s.realm.castle?castleLayout(s.realm.castle).find(p=>p.type==='gatehouse'):null;
  const gateSite=gate?castleApproach(nav,gate,nav.project(centre)):null;
  let p=alternate?nearest(nav,{x:id==='courtyard'?-37.5:-35.7,z:2.4}):catalog[id].site?nearest(nav,catalog[id].site):gateSite;
  if(id==='courtyard'&&gateSite){
    const side=[-1,1].map(sign=>nearest(nav,{x:gateSite.x+sign*1.8*Math.cos(gate.angle),z:gateSite.z-sign*1.8*Math.sin(gate.angle)}))
      .find(q=>q&&Math.hypot(q.x-gateSite.x,q.z-gateSite.z)<2.8&&nav.lineClear(gateSite,q));
    p=side??gateSite;
  }
  sites.set(id,p);return p;
}
export function chapterGoal(s,id,nav){
  const d=s.realm.residentChapters?.[id],c=own(catalog,id)?catalog[id]:null;
  if(!c||!d?.choice||d.rewarded||!nav)return null;
  const path=c.choices[d.choice],site=chapterSite(s,id,nav);
  if(d.helped)return site&&chapterOpen(s,id)?{id,type:'reward',label:'Collect keepsake',hint:storyPlace(s,id),point:site}:null;
  if(path.source&&!d.carrying){
    const p=nearest(nav,path.source);
    return p?{id,type:'pickup',label:({sack:'Pick up barley',crate:'Pick up the crate',wood:'Pick up the wood',bucket:'Fill the bucket',berryBasket:'Pick up the basket',mug:'Pick up the lantern'})[path.carry]??'Pick up supplies',
      hint:id==='fair'?'Sunmeadow farm':id==='market'?'Delivery crates':path.name,point:p}:null;
  }
  return site?{id,type:'help',label:path.act,hint:storyPlace(s,id),point:site}:null;
}
export function finishChapterStep(s,id,goal,eye,nav){
  if(guidedResidentStory(s)!==id)return null;
  const next=chapterGoal(s,id,nav);
  if(!next||!goal||goal.id!==id||!eye||goal.type!==next.type||
      Math.hypot(eye.x-next.point.x,eye.z-next.point.z)>1.55||!nav.lineClear(eye,next.point))return null;
  const d=s.realm.residentChapters[id];
  if(next.type==='pickup')d.carrying=true;
  else if(next.type==='help'){d.carrying=false;d.helped=true;}
  else{d.rewarded=true;delete s.realm.residentStory;if(s.realm.landing)s.realm.landing.pinned=false;}
  return {type:next.type,path:catalog[id].choices[d.choice]};
}
export function residentChapterDecor(s,nav){
  const props=[];
  for(const id of residentChapterIds){
    const d=s.realm.residentChapters?.[id];
    if(!d)continue;
    const p=chapterSite(s,id,nav);
    if(!p)continue;
    if(catalog[id].prop&&chapterOpen(s,id)){
      const a=nearest(nav,{x:p.x+1.28,z:p.z+.7});
      if(a)props.push({...a,asset:catalog[id].prop,scale:1.32});
    }
    if(d.helped){
      const a=nearest(nav,{x:p.x+.44,z:p.z+.72});
      const asset=catalog[id].choices[d.choice].asset;
      if(a)props.push({...a,asset,scale:asset.startsWith('flag')?1.28:.69});
    }
  }
  return props;
}
