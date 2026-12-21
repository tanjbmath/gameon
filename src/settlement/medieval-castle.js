import {personalLand} from './resident-home.js';
// Civic construction is separate from district levels, budgets and offline pay.
import {footprint,footprintsOverlap,entrance,fieldSpots,makeNavigation,roadDistance} from './layout.js';
import {box,castleTemplates,gateShoulders,interior,keep} from './castle-layout.js';
import {landmarks} from './castle-landmarks.js';
import {ridgeGrade} from './highlands.js';
import {buildings,riverAt,riverHalfWidth} from './definitions.js';
import {chapters} from './realm-idle.js';

export const castleMilestone=(chapters.medieval+chapters.industrial)/2;
export const masonrySeconds=18;
const projectId='civic-keep-';
const eraRanks=['forest','medieval','industrial','modern','space'];
const landmarkKeys=Object.keys(landmarks);
const shapeCache=new WeakMap();
const gate=p=>p.type==='gatehouse'||p.type==='postern';
const pointsFor=p=>buildings[p.kind].style==='field'?fieldSpots(p).map(f=>f.edge):[entrance(p)];
const occupied=s=>[...s.buildings,...s.jobs.filter(j=>!j.upgrade).map(j=>j.pose)];
const castleLot=(x,z)=>({...keep,x,z,id:'signature-landmark',type:'landmark',side:1});
const surveyLot=castleLot(keep.x,keep.z);
const coordsOk=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const unitHash=n=>Math.abs(Math.imul(Math.floor(n)||0,0x45d9f3b)^(Math.floor(n)>>>16))>>>0;
export const castleBox=box;
function blockedBy(p){
  if(gate(p))return gateShoulders(p);
  return [castleBox(p)];
}
export function castleLayout(c){
  if(!c)return [];
  if(!shapeCache.has(c)){
    shapeCache.set(c,[...castleTemplates[c.template].pieces,castleLot(c.lot.x,c.lot.z)]);
  }
  return shapeCache.get(c);
}
function workPoint(p){
  // Work beside the wall without standing on its footprint.
  const offset=(p.depth/2+1)*p.side;
  return {x:p.x+Math.sin(p.angle)*offset,z:p.z+Math.cos(p.angle)*offset};
}
export function castleApproach(nav,p,from){
  const dx=Math.sin(p.angle),dz=Math.cos(p.angle),seen=new Set();
  for(const normal of [1,-1,1.6,-1.6]){
    for(const tangent of [0,-.75,.75,-1.4,1.4]){
      const n=(p.depth/2+1)*p.side*normal;
      const pt=nav.project({x:p.x+dx*n+dz*tangent,z:p.z+dz*n-dx*tangent});
      const key=pt.x+','+pt.z;
      if(seen.has(key)||Math.hypot(pt.x-p.x,pt.z-p.z)>(p.type==='landmark'?5.6:4.5))continue;
      seen.add(key);
      if(nav.lineClear(from,pt)||nav.route(from,pt))return pt;
    }
  }
  return null;
}
function hitsPoint(box,p){
  return box.axes.every(([x,z],i)=>Math.abs((p.x-box.x)*x+(p.z-box.z)*z)<box.half[i]);
}
export function interferes(p,pose){
  const structureBoxes=blockedBy(p);
  return structureBoxes.some(b=>footprintsOverlap({...b,half:b.half.map(v=>v+.06)},footprint(pose,.12))
    ||pointsFor(pose).some(point=>hitsPoint({...b,half:b.half.map(v=>v+.23)},point)));
}
function landAt(point){
  return Math.abs(point.x-riverAt(point.z))>riverHalfWidth(point.z)-.12;
}
const onLand=p=>{
  const samples=Math.max(2,Math.ceil(p.width/1.05));
  const dx=Math.cos(p.angle),dz=-Math.sin(p.angle);
  return Array.from({length:samples+1},(_,i)=>(i/samples-.5)*p.width)
    .every(offset=>landAt({x:p.x+dx*offset,z:p.z+dz*offset}));
};
function keepFits(p,template,placed){
  const border=castleBox(p,.15);
  return [-1,1].every(i=>[-1,1].every(j=>interior({x:p.x+i*border.half[0],z:p.z+j*border.half[1]},template.points)))
    &&onLand(p)&&roadDistance(p.x,p.z)>3.9&&ridgeGrade(p.x,p.z)<.8
    &&template.pieces.every(w=>blockedBy(w).every(b=>!footprintsOverlap(border,b)))
    &&placed.every(item=>!interferes(p,item));
}
function lotCandidates(template,placed){
  // The approved courtyard is the first choice. A saved, occupied plan
  // may use another clear plot inside the enclosure without moving homes.
  const result=[];
  if(keepFits(surveyLot,template,placed))result.push(surveyLot);
  if(result.length)return result;
  for(let z=-20;z<=14;z+=2)for(let x=-17;x<=23;x+=2){
    const p=castleLot(x,z);
    if(keepFits(p,template,placed))result.push(p);
  }
  return result.sort((a,b)=>Math.hypot(a.x-keep.x,a.z-keep.z)-Math.hypot(b.x-keep.x,b.z-keep.z)).slice(0,5);
}
function nearPrivateGarden(s,p){
  const home=personalLand(s);
  return home&&footprintsOverlap(home.lot,castleBox(p));
}
export function surveyCastle(s,permitPassages=false){
  const placed=occupied(s);
  const before=makeNavigation(placed,s.ownedPlots);
  const home=before.project({x:0,z:0});
  const targets=placed.flatMap(pointsFor);
  const reachable=before.reachable(home,targets);
  const access=targets.filter((_,i)=>reachable[i]);
  const hash=unitHash(s.realm.castleSeed??Math.round(placed.reduce((n,p)=>n+p.x*143+p.z*913,37)));
  const choices=[];
  for(const [template,t] of castleTemplates.entries()){
    const main=t.pieces.find(p=>p.type==='gatehouse');
    if(!main||nearPrivateGarden(s,main)||placed.some(b=>interferes(main,b)))continue;
    const blocked=t.pieces.filter(p=>nearPrivateGarden(s,p)||(!gate(p)&&!onLand(p))||placed.some(b=>interferes(p,b)));
    // Old saves can have a handful of gaps rather than losing an existing lot.
    if(blocked.length>Math.floor(t.pieces.length*.28))continue;
    const available=t.pieces.filter(p=>!blocked.includes(p));
    const enclosed=placed.filter(p=>interior(p,t.points)).length;
    if(enclosed<4)continue;
    for(const lot of lotCandidates(t,placed)){
      if(nearPrivateGarden(s,lot))continue;
      const open=[...blocked];
      const gates=available.filter(gate);
      const ends=[...gates,{x:lot.x,z:lot.z+lot.depth/2+.9},...access];
      const fixed=blockedBy(lot);
      // Tight older layouts may need one or two pedestrian passages.
      // Try removing only the nearest defensive run to each severed
      // approach. Never downgrade the main gate or remove an existing lot.
      let ok=false;
      for(let pass=0;pass<=(permitPassages?3:0);pass++){
        const sectionBoxes=available.filter(p=>!open.includes(p)).flatMap(blockedBy);
        const nav=makeNavigation(placed,s.ownedPlots,undefined,[...sectionBoxes,...fixed]);
        if(!gates.every(p=>nav.lineClear(...[-1,1].map(sign=>({x:p.x+Math.sin(p.angle)*2.2*sign,z:p.z+Math.cos(p.angle)*2.2*sign})))))break;
        const canReach=nav.reachable(home,ends);
        if(canReach.every(Boolean)){ok=true;break;}
        if(pass===(permitPassages?3:0))break;
        const missing=ends.filter((_,i)=>!canReach[i]);
        const nearby=available.filter(p=>p.type==='wall'&&!open.includes(p)).map(p=>{
          const b=castleBox(p);
          return [p,Math.min(...missing.map(target=>Math.hypot(...b.axes.map(([x,z],i)=>
            Math.max(0,Math.abs((target.x-b.x)*x+(target.z-b.z)*z)-b.half[i])))))];
        }).sort((a,b)=>a[1]-b[1]);
        if(!nearby.length||nearby[0][1]>6)break;
        open.push(nearby[0][0]);
      }
      if(!ok)continue;
      choices.push({template,lot:{x:lot.x,z:lot.z},version:1,landmark:landmarkKeys[hash%landmarkKeys.length],
        cursor:0,work:0,supplied:false,openings:open.map(p=>p.id),score:enclosed-open.length*5});
      break;
    }
  }
  choices.sort((a,b)=>b.score-a.score||((a.template+hash)%castleTemplates.length)-((b.template+hash)%castleTemplates.length));
  if(!choices.length)return permitPassages?null:surveyCastle(s,true);
  const {score,...chosen}=choices[0];
  return chosen;
}
export function validCastle(c){
  if(c===undefined)return true;
  if(!c||c.version!==1||!Number.isInteger(c.template)||!castleTemplates[c.template]||!coordsOk(c.lot)
    ||Math.abs(c.lot.x)>30||Math.abs(c.lot.z)>28||!Object.hasOwn(landmarks,c.landmark)
    ||!interior(c.lot,castleTemplates[c.template].points))return false;
  const layout=castleLayout(c),ids=new Set(layout.filter(p=>p.type!=='landmark').map(p=>p.id));
  return Number.isInteger(c.cursor)&&c.cursor>=0&&c.cursor<=layout.length
    &&Number.isFinite(c.work)&&c.work>=0&&c.work<=masonrySeconds
    &&typeof c.supplied==='boolean'&&Array.isArray(c.openings)&&new Set(c.openings).size===c.openings.length
    &&c.openings.every(id=>ids.has(id));
}
export function standingCastle(s){
  const c=s.realm?.castle;
  return c?castleLayout(c).slice(0,c.cursor).filter(p=>!c.openings.includes(p.id)):[];
}
export function validCastleClearance(list,c){
  const ids=new Set(castleLayout(c).filter(p=>p.type!=='landmark').map(p=>p.id));
  return Array.isArray(list)&&list.length>0&&new Set(list).size===list.length&&list.every(id=>ids.has(id));
}
export const castleObstacles=s=>standingCastle(s).flatMap(blockedBy);
export function castleJob(s){
  const c=s.realm?.castle,p=castleLayout(c)[c?.cursor];
  if(!p||c.openings.includes(p.id))return null;
  return {id:projectId+p.id,wall:p,workPoint:workPoint(p),castle:c,
    pose:{kind:'gardenGate',sector:p.x<0?'industry':'residential',era:'medieval',...p},
    duration:masonrySeconds,elapsed:c.work,supplied:c.supplied};
}
export function castlePlacement(s,era,heritageOnly=false){
  const c=s.realm.castle;
  if(!c&&(heritageOnly||!['forest','medieval'].includes(era)))return undefined;
  const wall=c?castleLayout(c).filter(p=>!c.openings.includes(p.id)&&(!heritageOnly||p.type==='landmark'))
    :[...castleTemplates[0].pieces,surveyLot];
  return wall.length?pose=>!wall.some(p=>interferes(p,pose)):undefined;
}
export function clearCastleFor(s,job,townEra){
  const c=s.realm.castle;
  if(!c||job.upgrade||eraRanks.indexOf(townEra)<2)return [];
  const built=standingCastle(s);
  const obstructing=castleLayout(c).filter(p=>p.type!=='landmark'&&!c.openings.includes(p.id)&&interferes(p,job.pose));
  for(const p of obstructing)c.openings.push(p.id);
  return obstructing.filter(p=>built.includes(p)).map(p=>p.id);
}
const surveys=new WeakMap();
export function stepCastle(s,village,era,active,record,cancel=false){
  const r=s.realm;
  if(!r.castle&&era==='medieval'&&r.clock.active>=castleMilestone){
    // Once per unchanged site list, not once per animation tick.
    const fingerprint=occupied(s).map(p=>[p.id,p.kind,p.x,p.z,p.angle].join(':')).join('|')+'|'+s.ownedPlots.join(',');
    if(surveys.get(r)===fingerprint)return false;
    surveys.set(r,fingerprint);
    const plan=surveyCastle(s);
    if(!plan)return false;
    r.castle=plan;
    record(s,'Castle works','The builders are marking where the castle walls will go.',[0,0]);
  }
  const c=r.castle,layout=castleLayout(c);
  if(!c||c.cursor>=layout.length||active<=0)return false;
  const p=layout[c.cursor],placed=occupied(s);
  const hit=nearPrivateGarden(s,p)||placed.some(b=>interferes(p,b));
  if(p.type==='landmark'&&(cancel||hit))return false; // Never sacrifice a protected lot.
  if(cancel||c.openings.includes(p.id)||hit){
    if(!c.openings.includes(p.id))c.openings.push(p.id);
  }else{
    const worker=village.people.find(w=>!w.away&&w.projectId===projectId+p.id&&w.phase==='build');
    if(!worker||!c.supplied)return false;
    c.work=Math.min(masonrySeconds,c.work+active);
    if(c.work<masonrySeconds)return false;
    // New district jobs can be commissioned after the initial survey.
    // Recheck paths before changing collision, not during every work frame.
    const boxes=castleObstacles(s);
    const before=makeNavigation(placed,s.ownedPlots,undefined,boxes);
    const after=makeNavigation(placed,s.ownedPlots,undefined,[...boxes,...blockedBy(p)]);
    const start=before.project({x:0,z:0});
    const targets=placed.flatMap(pointsFor);
    const expected=before.reachable(start,targets);
    const seen=after.reachable(start,targets);
    if(expected.some((ok,i)=>ok&&!seen[i])){
      if(p.type==='landmark'){c.work=0;return false;}
      c.openings.push(p.id);
    }
  }
  c.cursor++;
  c.work=0;
  c.supplied=false;
  if(c.cursor===layout.length)record(s,'Castle works complete',landmarks[c.landmark]+' is ready! The castle walls are finished too.',[p.x,p.z]);
  return !c.openings.includes(p.id);
}
