import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {residentJobs,residentJobTarget,canUseJobTarget,finishResidentStep} from '../src/settlement/resident-jobs.js';
import {jobStageArt,jobMarkerLabel,jobGuideText,jobStageLift,jobActionCandidate,makeJobRoute,paintJobMarker,jobTaskWaypoint} from '../src/settlement/resident-job-guidance.js';
import {decodeRealm,newRealm,townLife} from '../src/settlement/realm.js';import {heroGround} from '../src/settlement/hero-pov.js';
import {fernWeeds,forageStage} from '../src/settlement/resident-forage.js';import {allTownInteriors,interiorNavigation} from '../src/settlement/town-interiors.js';import {classroomJobTarget,classroomSeat} from '../src/settlement/resident-class.js';
const eyeAt=(p,f)=>({...p,yaw:Math.atan2(f.x-p.x,f.z-p.z),pitch:0});
const project=(x,z,lift)=>({x:200,y:180,nx:0,ny:0,visible:true,lift});
test('all 48 jobs and 247 saved stages have concrete marker copy and routable stands in a populated town',()=>{
 const s=decodeRealm(readFileSync(new URL('./fixtures/castle-medieval-town.json',import.meta.url),'utf8')),nav=heroGround(s);let stages=0;
 for(const [id,j] of Object.entries(residentJobs))for(let index=0;index<j.steps.length;index++){
   stages++;s.realm.residentWork={gold:0,job:{id,index},skills:{}};const t=residentJobTarget(s,nav),key=id+' '+index;
   assert.ok(nav.route(nav.project({x:0,z:0}),t.stand),key);assert.ok(jobMarkerLabel(t),key);assert.ok(Number.isFinite(jobStageLift(t)),key);
   const near=jobTaskWaypoint(t,t.stand,nav,t.stand),far=jobTaskWaypoint(t,{x:t.stand.x+30,z:t.stand.z+30},nav,t.stand);assert.equal(near.x,t.focus.x,key);assert.equal(near.z,t.focus.z,key);assert(far.lift>near.lift,key);
   const eye=eyeAt(t.stand,t.focus),copy=jobGuideText(t,eye,t.stand,false);assert.ok(copy.startsWith((index+1)+'/'+j.steps.length),key);
   if(t.handoff||t.classSeat)continue;
   assert.ok(Math.hypot(t.focus.x-eye.x,t.focus.z-eye.z)>.15,key);assert.ok(canUseJobTarget(t,eye,nav,s),key);assert.ok(jobActionCandidate(t,eye,project),key);
   if(!t.weedId&&!['tool','pickaxe'].includes(t.tool))assert.ok(jobStageArt(t),key);
 }
 assert.equal(Object.keys(residentJobs).length,48);assert.equal(stages,247);
});
test('exact numbered weed stand and facing agree with actual action; no misleading green prompt',()=>{
 const s=newRealm(()=>.4);townLife(s);const nav=heroGround(s);s.realm.residentWork={gold:0,skills:{},job:{id:'weeding',index:0}};
 for(const [index,weed] of fernWeeds.entries()){
   const t=residentJobTarget(s,nav);assert.equal(t.weedId,weed.id);assert.equal(t.focus.x,weed.x);assert.equal(t.focus.z,weed.z);
   const at=eyeAt(t.stand,t.focus);assert.equal(jobMarkerLabel(t),'Weed '+(index+1)+'/3');assert.ok(canUseJobTarget(t,at,nav,s));
   assert.equal(canUseJobTarget(t,{...at,yaw:at.yaw+Math.PI},nav,s),false);assert.equal(canUseJobTarget(t,{...weed,yaw:0},nav,s),false);
   assert.ok(finishResidentStep(s,t,at,nav));assert.equal(forageStage(s,weed).cleared,true);
 }
});
test('green arrow preserves routed waypoints and removes compass and distance copy',()=>{
 const t={id:'sweep',index:0,total:4,stand:{x:0,z:2},focus:{x:0,z:3},label:'Sweep doorstep',district:'residential'},eye={x:0,z:0,yaw:0};
 const waypoint={x:3,z:0},nav={lineClear:()=>false,route:()=>[waypoint,t.stand]};const next=makeJobRoute()(t,eye,nav,10);assert.deepEqual(next,waypoint);
 const copy=jobGuideText(t,eye,next,false);assert.match(copy,/1\/4/);assert.doesNotMatch(copy,/[↑↗→↘↓↙←↖]|\d+ m/);assert.ok(!copy.includes(t.label));const marker=jobTaskWaypoint(t,eye,nav,next);assert.equal(marker.x,waypoint.x);assert.equal(marker.z,waypoint.z);
 assert.equal(jobActionCandidate(t,{...eye,yaw:Math.PI},project),null);assert.ok(jobActionCandidate(t,eye,project));
});
test('exact active marker follows visible focus and avoids guide/control areas',()=>{
 const t={id:'sweep',index:0,total:4,stand:{x:0,z:2},focus:{x:0,z:3},label:'Sweep doorstep',district:'residential'},eye={x:0,z:0,yaw:0},nav={lineClear:()=>true};
 const pin={hidden:true,style:{},textContent:'',parentElement:{getBoundingClientRect:()=>({top:0,height:600,width:400})}},guide={getBoundingClientRect:()=>({bottom:100})};
 paintJobMarker(pin,t,eye,nav,project,t.stand,guide);assert.equal(pin.hidden,false);assert.equal(pin.textContent,'Sweep here');assert.equal(pin.style.translate,'200px 180px');
 paintJobMarker(pin,t,eye,nav,()=>({x:200,y:104,nx:0,ny:0,visible:true}),t.stand,guide);assert.equal(pin.hidden,true);
});
test('classroom has indoor active guide target in all five eras but not unrelated rooms',()=>{
 for(const k of ['school','medSchool','industrialSchool','modernSchool','spaceSchool']){const room=allTownInteriors[k],nav=interiorNavigation(room),site={kind:'school'},job={id:'classwork',index:0};const t=classroomJobTarget(job,site,room,nav);assert.ok(t,k);assert.ok(t.indoor);assert.ok(classroomSeat(site,room,eyeAt(t.stand,t.focus),nav));assert.equal(classroomJobTarget(job,{kind:'clinic'},room,nav),null);}
});
