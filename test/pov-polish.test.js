import test from 'node:test';
import assert from 'node:assert/strict';
import {pickPOVTarget,touchLookDelta,povControlPreferences,povRaidCue} from '../src/settlement/pov-focus.js';
import {townResidentsInReach} from '../src/settlement/town-favor.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {newRealm,decodeRealm,finishLanternFavor} from '../src/settlement/realm.js';
import {lanternPickup,lanternPost,lanternPhase,lanternIsLit,takeLantern,keeperLightingPose} from '../src/settlement/lantern-favor.js';

test('POV targets the visible resident in front, not a nearer resident behind or through a wall',()=>{
  const eye={x:0,z:0,yaw:0};
  const behind={id:'briar',x:0,z:-1},front={id:'maple',x:0,z:1.6},blocked={id:'ash',x:.1,z:1.1};
  const state={realm:{people:{briar:{},maple:{},ash:{}}}};
  const nearby=townResidentsInReach({state,village:{people:[behind,front,blocked],visual:()=>({})},
    eye,nav:{lineClear:(_,p)=>p.id!=='ash'}});
  const targets=nearby.map(point=>({point,lift:1.42}));
  const project=()=>({visible:true,nx:0,ny:.07});
  assert.deepEqual(nearby,[behind,front]);
  assert.equal(pickPOVTarget(eye,targets,project)?.point,front);
  assert.equal(pickPOVTarget(eye,targets,()=>({visible:false})),null);
  assert.equal(pickPOVTarget(eye,targets,()=>({visible:true,nx:.76,ny:0})),null);
  const edge={point:{x:.7,z:1},lift:1.42};
  assert.equal(pickPOVTarget(eye,[edge,...targets],x=>({visible:true,nx:x,ny:0})).point,front);
});

test('equal normalized touch drags are consistent; preference caps and raid cues are safe',()=>{
  const move=(w,h)=>touchLookDelta(w*.25,h*.18,w,h);
  const portrait=move(390,844),landscape=move(844,390);
  assert.ok(portrait.every((v,i)=>Math.abs(v-landscape[i])<1e-9));
  assert.deepEqual(povControlPreferences({sensitivity:1000,portrait:true}),{sensitivity:160,portrait:true});
  assert.deepEqual(povControlPreferences({sensitivity:NaN,portrait:'true'}),{sensitivity:100,portrait:false});
  assert.match(povRaidCue('Defending',0,500),/look around/);
  assert.equal(povRaidCue('',1000,500),'You’re back in control.');
  assert.equal(povRaidCue('',1000,1000),'');
});

test('Westwatch route is walkable; favor saves in progress, does not time out or pay, and repeats next dusk',()=>{
  const s=newRealm(()=>.4);
  const watch=[{id:'watch-0',x:-36,z:1.1},{id:'watch-1',x:-37.5,z:1.1}],nav=heroGround(s);
  assert.ok(nav.clear(lanternPickup)&&nav.clear(lanternPost));
  assert.ok(nav.route(lanternPickup,watch[1]));
  const before=[s.gold,s.lumber,s.stone];
  assert.equal(takeLantern(s,lanternPickup,nav),false);
  s.time=72;
  assert.equal(lanternPhase(s),'available');
  assert.equal(takeLantern(s,{x:0,z:0},nav),false);
  assert.equal(takeLantern(s,lanternPickup,nav),true);
  const reload=decodeRealm(JSON.stringify(s));
  assert.equal(lanternPhase(reload),'carrying');
  s.time=155;
  assert.equal(lanternPhase(s),'carrying');
  assert.equal(finishLanternFavor(s,lanternPickup,nav,watch),null);
  s.realm.raid={resolved:false};
  assert.equal(finishLanternFavor(s,watch[1],nav,watch),null);
  s.realm.raid=null;
  assert.equal(finishLanternFavor(s,watch[1],nav,watch)?.id,'watch-1');
  assert.ok(lanternIsLit(s));
  assert.equal(finishLanternFavor(s,watch[1],nav,watch),null);
  assert.equal(s.realm.log.filter(x=>x.title==='Westwatch lantern lit').length,1);
  assert.deepEqual([s.gold,s.lumber,s.stone],before);
  s.time=372;
  assert.equal(lanternIsLit(s),false);
  assert.equal(takeLantern(s,lanternPickup,nav),true);
});

test('keeper uses the lamp, then rejoins patrol without affecting the simulation',()=>{
  const guard={x:-37.5,z:1.1};
  assert.equal(keeperLightingPose(guard,guard,.4).motion,'Walking_A');
  const light=keeperLightingPose(guard,guard,1.3);
  assert.equal(light.motion,'Use_Item');
  assert.ok(Math.hypot(light.x-lanternPost.x,light.z-lanternPost.z)<1.1);
  assert.equal(keeperLightingPose(guard,guard,3.6),null);
});
