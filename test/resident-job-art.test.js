import {heroGround} from '../src/settlement/hero-pov.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {chippedRockShape,makeResidentJobArt,residentJobCarry,residentJobCue} from '../src/settlement/resident-job-art.js';
import {nextHardArithmetic} from '../src/settlement/resident-hard-arithmetic.js';
import {classroomDesk,classroomSeat,correctClassAnswer} from '../src/settlement/resident-class.js';
import {interiorNavigation,townInteriors} from '../src/settlement/town-interiors.js';
import {newRealm,townLife} from '../src/settlement/realm.js';
import {finishResidentClass,finishResidentStep,residentJobTarget,residentJobs,residentLead,residentWork,startResidentJob} from '../src/settlement/resident-jobs.js';

test('each field step has its own visual and world response, with bounded cleanup',()=>{
  const scene=new THREE.Scene(),rock=new THREE.Mesh(new THREE.BoxGeometry(2,2,2));
  rock.position.y=1;scene.add(rock);
  const art=makeResidentJobArt(scene,{},()=>0,rock);
  const workArt=scene.children.at(-1);
  for(const [id,job] of Object.entries(residentJobs)){
    if(id==='classwork')continue;
    job.steps.forEach((_,index)=>{
      const recipe=residentJobCue(id,index);
      assert.ok(recipe?.visual&&recipe.motion&&recipe.sound,id);
      art.played(recipe,{x:0,z:0},{x:3,z:0,yaw:-Math.PI/2},1000,false);
      assert.ok(workArt.children.length>0,id);
      for(let i=0;i<75;i++)art.update(.15,1100+i*150,false);
    });
  }
  art.resetMine();assert.equal(workArt.children.length,0);assert.equal(rock.visible,true);
  assert.equal(residentJobCarry({id:'stock',index:1}),'crate');
  assert.equal(residentJobCarry({id:'stock',index:0}),null);
});

test('the rock loses a larger slice on each hit and the third clears the most',()=>{
  const b=new THREE.Box3(new THREE.Vector3(-1,0,-1),new THREE.Vector3(1,2,1));
  const edge=n=>Math.max(...chippedRockShape(b,n).map(v=>v.x));
  assert.ok(edge(0)>edge(1)&&edge(1)>edge(2)&&edge(2)>edge(3));
});

test('classwork uses only MiniSTEP Hard rules and awards Knowledge once',()=>{
  const school={kind:'school'},room=townInteriors.school,nav=interiorNavigation(room),desk=classroomDesk(room);
  const seat=classroomSeat(school,room,{x:desk.x+.19,z:desk.z+desk.d*.5+.53},nav);
  assert.ok(seat);assert.equal(classroomSeat({kind:'cabin'},room,seat.spot,nav),null);
  const set=new Set();
  for(let i=0;i<100;i++){
    const q=nextHardArithmetic(set);
    assert.equal(q.tier,'hard');
    if(q.operation==='addition')assert.ok(q.answer<=1000&&q.a+q.b===q.answer);
    if(q.operation==='subtraction')assert.ok(q.a<=1000&&q.a-q.b===q.answer);
    if(q.operation==='multiplication')assert.ok(q.a>=2&&q.b>=2&&q.a<=12&&q.b<=12&&q.a*q.b===q.answer);
    if(q.operation==='division')assert.ok(q.b>=1&&q.b<=12&&q.answer<=12&&q.b*q.answer===q.a);
    assert.equal(correctClassAnswer(q,String(q.answer)),true);
    assert.equal(correctClassAnswer(q,''),false);
  }
  const s=newRealm(()=>.4);townLife(s,()=>.4);assert.ok(startResidentJob(s,'classwork',residentLead(s,'education')));
  assert.equal(finishResidentClass(s,{type:'complete',tier:'medium',score:100}),null);
  assert.equal(finishResidentClass(s,{type:'complete',tier:'hard',score:0}),null);
  const completed={type:'complete',tier:'hard',answered:10,score:100};
  assert.equal(finishResidentClass(s,completed).wage,0);
  assert.equal(finishResidentClass(s,completed),null);
  assert.equal(residentWork(s).gold,0);
  assert.equal(residentWork(s).skills.education,undefined);
  const workNav=heroGround(s),recipient={...workNav.project({x:12,z:-33.5}),name:'Clover',id:residentLead(s,'education')};
  const handoff=residentJobTarget(s,workNav,recipient);
  assert.ok(handoff.handoff);
  assert.equal(finishResidentStep(s,handoff,handoff.stand,workNav,recipient)?.wage,12);
  assert.equal(finishResidentStep(s,handoff,handoff.stand,workNav,recipient),null);

  assert.equal(residentWork(s).gold,12);assert.equal(residentWork(s).skills.education,1);
});
