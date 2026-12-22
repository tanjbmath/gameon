import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,decodeRealm,townLife} from '../src/settlement/realm.js';
import {fernWeeds,forageBag,foragePrompt,forageStage,resourceNode,takeForageAction} from '../src/settlement/resident-forage.js';
import {residentLead,startResidentJob,residentJobTarget,finishResidentStep,residentWork} from '../src/settlement/resident-jobs.js';
import {recordVisitJob} from '../src/settlement/resident-visit-work.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {landscapeDecor} from '../src/settlement/landscape.js';
import {workSites} from '../src/settlement/definitions.js';

const inspect=(s,n,nav)=>{
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8, eye={x:n.x+Math.sin(a)*1.3,z:n.z+Math.cos(a)*1.3,yaw:a+Math.PI};
  if(nav.clear(eye)&&nav.lineClear(eye,n))return eye;
 }
 return null;
};
test('natural scenery IDs survive reload; two-step pickup cannot duplicate or pay wages',()=>{
 let s=newRealm(()=>.4);const nav=heroGround(s);
 for(const type of ['tree','rock','grass']){
  const node=landscapeDecor().map(resourceNode).filter(n=>n?.type===type&&nav.clear(n)).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)).find(n=>inspect(s,n,nav));
  assert.ok(node,type);
  const eye=inspect(s,node,nav);
  assert.equal(takeForageAction(s,node,{...eye,yaw:eye.yaw+Math.PI},nav),null);
  assert.equal(takeForageAction(s,node,{...eye,x:eye.x+30},nav),null);
  assert.equal(forageStage(s,node).hits,0);
  if(type==='grass'){
    assert.equal(takeForageAction(s,node,eye,nav).kind,'pull');
    assert.equal(foragePrompt(s,node),'');
  }else{
    for(let i=1;i<=3;i++)assert.equal(takeForageAction(s,node,eye,nav).hit,i);
    assert.equal(forageStage(s,node).loot,true);
    s=decodeRealm(JSON.stringify(s));
    assert.equal(takeForageAction(s,node,eye,nav).kind,'collect');
    s=decodeRealm(JSON.stringify(s));
    assert.equal(takeForageAction(s,node,eye,nav),null);
  }
  s.time+=149;
  if(type!=='grass')assert.ok(forageStage(s,node).scale>.9);
  s.time+=2;
  assert.equal(forageStage(s,node).hits,0);
 }
 assert.deepEqual(forageBag(s),{logs:2,stone:1});
 assert.equal(residentWork(s).gold,0);
 assert.equal(resourceNode({...workSites.mine,name:'rock'}),null);
 assert.equal(resourceNode({...workSites.fire,name:'rock'}),null);
});
test('three actual Fernbank weeds, report and lead hand-in earn one wage; guest cannot claim it',async()=>{
 const s=newRealm(()=>.4);townLife(s);
 const nav=heroGround(s),id=residentLead(s,'environment'),work=residentWork(s);
 for(let round=1;round<=2;round++){
  assert.ok(startResidentJob(s,'weeding',id));
  for(const weed of fernWeeds){
   const eye=inspect(s,weed,nav),target=residentJobTarget(s,nav);
   assert.ok(eye,weed.id);assert.equal(target.weedId,weed.id);
   assert.equal(finishResidentStep(s,target,{...eye,yaw:eye.yaw+Math.PI},nav),null);
   assert.equal(finishResidentStep(s,target,eye,nav).wage,0);
   assert.equal(forageStage(s,weed).scale,0);
  }
  let t=residentJobTarget(s,nav);assert.equal(t.station,'report');
  const approach={x:40.6,z:2.6,yaw:Math.PI};
  assert.ok(nav.clear(approach));
  assert.equal(finishResidentStep(s,t,approach,nav).wage,0);
  assert.equal(work.gold,(round-1)*8);
  const lead={id,x:37,z:3,name:'Fern'};t=residentJobTarget(s,nav,lead);
  const paid=finishResidentStep(s,t,t.focus,nav,lead);
  assert.equal(paid.wage,8);assert.equal(work.skills.environment,round);
  assert.equal(finishResidentStep(s,t,t.focus,nav,lead),null);
 }
 assert.equal(await recordVisitJob('weeding',{}),null);
 assert.equal(await recordVisitJob('joineryOrderLv9',{}),null);
});
