import { entrance, makeNavigation } from './layout.js';
import {incidentTiming} from './town-incidents.js';
import {recoveryWaterTargets,repairProgress,waterSlots,workshopOpenAt,workshopRecoverySpot} from './incident-recovery.js';

export const incidentActions = {
  fire: { alarm:true, tool:'bucket', work:'water', cleanup:'pick' },
  storm: { alarm:true, tool:'sack', work:'drop', cleanup:'pick' },
  accident: { alarm:true, tool:'crate', work:'drop', cleanup:'pick' },
  drought: { alarm:false, tool:'bucket', work:'water', cleanup:'water' },
  outbreak: { alarm:false, tool:'mug', work:'pour', cleanup:'drop' },
  // Like other alarm incidents, the swarm gets an initial warning badge.
  // The keeper then carries an actual woven skep, not an unrelated supply sack.
  bees: { alarm:true, tool:'skep', work:'drop', cleanup:'pick' },
  // Frost is quiet but it is urgent, and the badge is most of what tells a player
  // something is happening at the field at all.
  coldSnap: { alarm:true, tool:'sack', work:'drop', cleanup:'pick' },
  // Grit sacks out of the store and onto the path: what people actually do while
  // it is coming down, and it reads at 25 px as somebody working.
  snowfall: { alarm:true, tool:'sack', work:'drop', cleanup:'pick' },
};

const walkingSpeed = 2.15;
const runningSpeed = 3.45;
const handoffSeconds = 1.6;
const alertSeconds = 1;
const regroupSeconds = 1.3;

function measuredPath(points) {
  const legs = [];
  let length = 0;
  for (let i=1;i<points.length;i++) {
    const from = points[i-1], to = points[i];
    const size = Math.hypot(to.x-from.x,to.z-from.z);
    if (size < .01) continue;
    legs.push({from,to,size,start:length});
    length += size;
  }
  return {legs,length};
}

function atDistance(path,distance) {
  const leg = path.legs.find(leg=>distance<leg.start+leg.size) ?? path.legs.at(-1);
  const t = Math.min(1,(distance-leg.start)/leg.size);
  return { x:leg.from.x+(leg.to.x-leg.from.x)*t, z:leg.from.z+(leg.to.z-leg.from.z)*t,
    facing:Math.atan2(leg.to.x-leg.from.x,leg.to.z-leg.from.z) };
}

export function planIncidentWorkers(incident,placements,ownedPlots) {
  const {site,active,spec} = incident;
  const setup = incidentActions[active.kind];
  const navigation = makeNavigation(placements,ownedPlots);
  return [-1,1].flatMap((side,index)=>{
    const drought=active.kind==='drought';
    const first=drought?recoveryWaterTargets(site,index)[0]:null;
    const work = navigation.project(first?.stop??entrance(site,1.35,side*2.6));
    if(!work)return [];
    const supplyChoices=first?[
      {x:work.x+(first.stop.x-first.target.x)*1.15,z:work.z+(first.stop.z-first.target.z)*1.15},
      ...[-2.6,2.6,-3.7,3.7].map(offset=>({x:work.x+Math.cos(site.angle)*offset,z:work.z-Math.sin(site.angle)*offset})),
    ]:[entrance(site,5.5,side*4.2)];
    let away,back,supply;
    for(const choice of supplyChoices){
      const point=navigation.project(choice);
      const route=point&&navigation.route(work,point);
      if(!route)continue;
      const points=[work,...route], next=measuredPath(points);
      if(next.length<1||next.length>10)continue;
      away=next;back=measuredPath(points.toReversed());supply=point;break;
    }
    if(!away)return [];
    const plan={away,back,setup,delay:index*1.5,duration:spec.duration,index,preWater:first?.target};
    if(active.kind==='drought'||active.kind==='fire'){
      const beginning=spec.duration*incidentTiming.recoveryStart;
      let prev=incidentWorkerPose(plan,beginning-.01,false)??supply;
      // Only walk on the same checked paths used by ordinary incident workers.
      const targets=active.kind==='drought'?recoveryWaterTargets(site,index)
        : [{stop:workshopRecoverySpot(site,index),target:entrance(site,.45,index?1.08:-1.08)}];
      const projectClose=(point)=>{
        const at=navigation.project(point);
        return at&&Math.hypot(at.x-point.x,at.z-point.z)<.9?at:null;
      };
      const steps=[];
      for(const {target,stop} of targets){
        const end=projectClose(stop);
        const leg=end&&navigation.route(prev,end);
        if(!leg){steps.length=0;break;}
        const path=measuredPath([prev,...leg]);
        if(path.length>(steps.length?4:10)){steps.length=0;break;}
        steps.push({end,target,path});
        prev=end;
      }
      plan.repair=steps;
    }
    return [plan];
  });
}

export function incidentWorkerPose(plan,elapsed,recovering,reducedMotion=false) {
  const {setup,away,back,delay,duration} = plan;
  const time = elapsed-delay;
  const runEnd = alertSeconds+away.length/runningSpeed;
  const alarmTime = runEnd+regroupSeconds;
  const walkTime = away.length/walkingSpeed;
  const cycle = walkTime*2+handoffSeconds+.6;
  if (reducedMotion) return { ...atDistance(back,back.length),motion:'idle',tool:setup.tool };
  if (time < 0) return setup.alarm ? { ...atDistance(away,0),motion:'talk',alert:true } : null;
  if (setup.alarm && time < alarmTime) {
    if (time >= runEnd) return { ...atDistance(back,0),motion:'talk',alert:true,clipTime:time-runEnd };
    const running = time >= alertSeconds;
    const position = running ? atDistance(away,(time-alertSeconds)*runningSpeed) : atDistance(back,back.length);
    return { ...position,
      motion:running?'run':'talk',alert:true,clipTime:time };
  }
  const helpingTime = time-(setup.alarm ? alarmTime : 0);
  const rounds = Math.floor((duration-delay-(setup.alarm ? alarmTime : 0)-.7)/cycle);
  if (helpingTime >= rounds*cycle) return null;
  const step = helpingTime%cycle;
  if (step < walkTime) return { ...atDistance(back,step*walkingSpeed),motion:'walk',tool:setup.tool,clipTime:step };
  if (step < walkTime+handoffSeconds) {
    const motion = recovering ? setup.cleanup : setup.work;
    const position=atDistance(back,back.length);
    const target=plan.preWater;
    if(target&&motion==='water')position.facing=Math.atan2(target.x-position.x,target.z-position.z);
    return { ...position,motion,tool:motion==='pick'?null:setup.tool,clipTime:step-walkTime,waterTarget:target };
  }
  const returnTime = step-walkTime-handoffSeconds;
  return { ...atDistance(away,returnTime*walkingSpeed),motion:returnTime<walkTime?'walk':'idle',
    tool:recovering && setup.cleanup==='pick' ? setup.tool : null,clipTime:returnTime };
}

// A recovery is an authored visual pass, not a job or a resource schedule.
// Poses use incident age so reloading or looking away cannot restart the work.
export function recoveryWorkerPose(plan,incident,reduced=false){
  if(!incident.recovering||!plan.repair?.length)return null;
  const age=repairProgress(incident);
  const fire=incident.active.kind==='fire';
  const step=fire?0:age<.30?0:age<.60?1:2;
  const {arrive,pour,end}=waterSlots[step];
  const {end:stop,target,path}=plan.repair[step];
  const span=incident.spec.duration*(1-incidentTiming.recoveryStart);
  const start=step*.30, travelEnd=fire?.21:arrive;
  const facing=Math.atan2(target.x-stop.x,target.z-stop.z);
  if(reduced)return {...stop,facing,motion:'idle',tool:fire?'mallet':'bucket'};
  if(age<travelEnd&&path.length>.02){
    return {...atDistance(path,path.length*(age-start)/(travelEnd-start)),
      motion:'walk',tool:fire?'mallet':'bucket',clipTime:(age-start)*span};
  }
  const clock=(at)=>Math.max(0,(age-at)*span);
  if(fire){
    if(age<workshopOpenAt)return {...stop,facing,motion:'hammer',tool:'mallet',clipTime:clock(travelEnd)};
    if(plan.index===0)return {...stop,facing,motion:'hammer',tool:'mallet',clipTime:clock(workshopOpenAt)};
    return {...stop,facing,motion:age<.74?'pick':'idle',tool:age<.74?null:'crate',clipTime:clock(workshopOpenAt)};
  }
  if(age>=pour&&age<end)return {...stop,facing,motion:'water',tool:'bucket',waterTarget:target,clipTime:clock(pour)};
  return {...stop,facing,motion:'idle',tool:'bucket',clipTime:clock(end)};
}
