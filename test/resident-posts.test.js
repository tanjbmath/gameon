import assert from 'node:assert/strict';
import test from 'node:test';
import {newRealm,decodeRealm,townLife} from '../src/settlement/realm.js';
import {setupResidentTown} from '../src/settlement/resident-town.js';
import {residentLead,startResidentJob,residentWork,residentJobTarget} from '../src/settlement/resident-jobs.js';
import {districtMeetingPost,postDistricts,watchMeetingPost,watchPostPose} from '../src/settlement/resident-posts.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {decodeSharedTown,sharedTownFrame} from '../src/settlement/realm-coop-protocol.js';

const rng=()=>.6;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

test('resident leads use reachable posts, walk briefly and come back',()=>{
  const s=newRealm(rng);setupResidentTown(s);
  const {village}=townLife(s,rng),nav=heroGround(s);
  const leads=postDistricts.map(d=>{
    const p=village.people.find(p=>p.id===residentLead(s,d));
    assert.ok(p,d);
    const post=districtMeetingPost(s,d,nav).point;
    assert.ok(nav.route(nav.project({x:1,z:0}),post),d+' post is reachable from town center');
    return {d,p,post,atPost:0,walked:false};
  });
  for(let i=0;i<248;i++){
    s.time+=.5;
    village.step(.5);
    if(i===70||i===247)for(const {d,p,post} of leads){
      assert.equal(p.phase,'leadPost',d);
      assert.ok(gap(p,post)<1,d+' is by its meeting point');
      assert.equal(village.visual(p).hidden,undefined);
    }
    if(i>60)for(const lead of leads){
      if(lead.p.phase==='leadPost')lead.atPost++;
      if(lead.p.moving&&gap(lead.p,lead.post)>1)lead.walked=true;
    }
  }
  for(const lead of leads){assert.ok(lead.atPost>155,lead.d);assert.ok(lead.walked,lead.d);}
  const frame=decodeSharedTown(sharedTownFrame(s,village,true));
  assert.equal(Object.keys(frame.state.realm.workLeads).length,8);
  village.snapshot();
  const saved=decodeRealm(JSON.stringify(s));
  assert.ok(saved.citizens.find(c=>c.id==='moss'&&c.phase==='idle'));
  assert.ok(startResidentJob(s,'chop',residentLead(s,'industry')));
  residentWork(s).job.index=4;
  const waiting=residentJobTarget(s,nav);
  assert.deepEqual(waiting.stand,leads[0].post);
  const moss=leads[0].p,live=residentJobTarget(s,nav,{id:moss.id,name:'Moss',x:moss.x,z:moss.z});
  assert.equal(live.recipient,'moss');
});

test('watch lead has a short reversible walk, not the normal continuous patrol',()=>{
  const nav=heroGround(newRealm(rng));
  assert.ok(nav.clear(watchMeetingPost));
  for(let time=0;time<84;time+=.25)assert.ok(nav.clear(watchPostPose(time)));
  const points=Array.from({length:84},(_,time)=>watchPostPose(time));
  assert.ok(points.filter(p=>gap(p,watchMeetingPost)<.01).length>=73);
  assert.ok(points.some(p=>p.moving&&gap(p,watchMeetingPost)>2));
  assert.deepEqual(watchPostPose(0),watchPostPose(84));
});
