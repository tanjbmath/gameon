import {entrance, makeNavigation} from './layout.js';
import {buildings} from './definitions.js';

const smooth=t=>{const n=Math.min(1,Math.max(0,t));return n*n*(3-2*n);};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export const visualVisitAge=(visit,time)=>Math.max(0,Math.min(time,visit.settledAt??time)-visit.startedAt);

// A real entrance if safely reachable, otherwise a doorstep glance from the
// reserved clearing. No route or visual phase is written into the visit record.
export function planLetterArrival(state,visit){
  const host=state.buildings.find(p=>p.id===visit.siteId);
  if(!host)return null;
  const nav=makeNavigation([...state.buildings,...state.jobs.filter(j=>!j.upgrade).map(j=>j.pose)],state.ownedPlots,.32);
  const candidates=[host,...state.buildings.filter(p=>p!==host&&!p.id.startsWith('store-'))
    .sort((a,b)=>gap(a,visit)-gap(b,visit))].filter(p=>buildings[p.kind]?.indoor);
  for(const building of candidates){
    const stop=entrance(building,.85);
    if(gap(stop,visit)>7.4||!nav.clear(stop))continue;
    const route=nav.route(visit,stop);
    if(!route)continue;
    const legs=[];
    let from=visit,length=0;
    for(const to of route){
      const distance=gap(from,to);
      if(distance>.001){
        if(!nav.lineClear(from,to)){length=Infinity;break;}
        legs.push({from,to,start:length,length:distance});length+=distance;
      }
      from=to;
    }
    if(length>.48&&length<=8)return {legs,length,toward:building,stop};
  }
  return {legs:[],length:0,toward:host,stop:visit};
}

function along(plan,progress,backward){
  const target=smooth(progress)*plan.length;
  const leg=plan.legs.find(l=>target<=l.start+l.length)??plan.legs.at(-1);
  const f=(target-leg.start)/leg.length;
  return {x:leg.from.x+(leg.to.x-leg.from.x)*f,z:leg.from.z+(leg.to.z-leg.from.z)*f,
    facing:backward?heading(leg.to,leg.from):heading(leg.from,leg.to)};
}

export function letterArrivalPose(visit,plan,age,steady=false){
  const toward=plan?.toward??{x:visit.siteX,z:visit.siteZ}, turn=heading(visit,toward);
  const travel=plan?.length?Math.max(1.15,plan.length/2):0, arrived=travel+.4,
    search=arrived+1.4, back=search+1.8, ready=back+travel;
  const mail=(x,z,facing,action,time,waiting=false)=>({x,z,facing,action,time,waiting});
  if(steady||age>=ready)return mail(visit.x,visit.z,turn+(steady?.40:.28*Math.sin((age-ready)*.80)),
    'idle',steady?.42:age,true);
  if(travel&&age<arrived)return {...along(plan,(age-.4)/travel,false),action:age<.4?'idle':'walk',time:age,waiting:false};
  const stop=plan?.stop??visit, doorFacing=heading(stop,toward);
  if(age<search)return mail(stop.x,stop.z,doorFacing,'talk',age-arrived);
  if(age<back)return mail(stop.x,stop.z,doorFacing+.82*Math.sin((age-search)/1.8*Math.PI*2),'idle',age-search);
  if(travel)return {...along(plan,(ready-age)/travel,true),action:'walk',time:age-back,waiting:false};
  return mail(visit.x,visit.z,turn,'idle',age,true);
}

export const pedlarDisplay=Object.freeze([
  {start:1.65,from:[-.15,.51,.19],to:[-.70,.526,.24]},
  {start:3.05,from:[-.04,.50,-.14],to:[-.72,.526,-.20]},
  {start:4.45,from:[ .22,.51,.28],to:[-.68,.526,.00]},
]);

export function pedlarArrivalPose(age,steady=false){
  const t=steady?6:age, item=pedlarDisplay.find(p=>t>=p.start-.13&&t<p.start+1.04);
  const opening=t>=.3&&t<1.52;
  const reach=item?smooth((t-item.start+.13)/.29)*(1-smooth((t-item.start-.74)/.30)):0;
  const x=-1.12, z=item?-.10+(item.to[2]*.86+.10)*reach:-.10;
  return {x,z,facing:opening||item?Math.PI/2:.40*Math.sin(Math.max(0,t-5.7)*.9),
    action:opening?'talk':item?'pick':'idle',time:opening?t-.3:item?Math.max(0,t-item.start+.13):t};
}

export function pedlarUnpack(age,steady=false){
  const t=steady?6:age;
  return {open:smooth((t-.40)/.80),goods:pedlarDisplay.map(item=>{
    const u=smooth((t-item.start)/.95);
    const [x,y,z]=item.from.map((from,i)=>from+(item.to[i]-from)*u);
    return [x,y+Math.sin(u*Math.PI)*.38,z];
  })};
}
