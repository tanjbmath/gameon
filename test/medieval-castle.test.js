import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {newRealm,decodeRealm,resumeTown,townLife,planSite} from '../src/settlement/realm.js';
import {castleJob,castleMilestone,castlePieces,standingCastle,castleObstacles,
  castlePlacement,clearCastleFor,interferes} from '../src/settlement/medieval-castle.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {createCastleView} from '../src/settlement/medieval-castle-view.js';
import {constructionPhase} from '../src/settlement/construction-material.js';

const rng=()=>.4;
function guest(era,active=0){
  const s=newRealm(rng),r=s.realm;
  for(const key of ['nextVisitor','nextGathering','nextGate','nextRaid','nextBuild','nextArrival','nextIncome'])r[key]=1e6;
  if(era)s.buildings.find(b=>b.kind==='school').era=era;
  r.clock.active=active;
  return s;
}
const finished=s=>{s.realm.castle={cursor:castlePieces.length,work:0,supplied:false,openings:[]};return s;};
const reload=(s,life)=>{life?.village.snapshot();return decodeRealm(JSON.stringify(s));};
const project=(pose)=>({id:'project-101',pose,upgrade:false,elapsed:0,duration:120});

test('starts only in Medieval at its midpoint, not in Forest or migrated later towns',()=>{
  for(const [era,h,build] of [['medieval',castleMilestone-2,false],['medieval',castleMilestone-1,true],
    [null,castleMilestone,false],['industrial',castleMilestone,false]]){
    const s=guest(era,h);townLife(s,rng).step(1);
    assert.equal(!!s.realm.castle,build);
  }
});

test('residents deliver stone and place all sixteen sections with open roads and no extra spend',()=>{
  let s=guest('medieval',castleMilestone-1),r=s.realm,life=townLife(s,rng);
  const districtLevels=Object.values(s.districts).map(d=>d.level);
  let saved=false,carrying=false,hammering=false;
  for(let i=0;i<700&&r.castle?.cursor!==castlePieces.length;i++){
    life.step(1);
    const job=castleJob(s);
    const mason=life.village.people.find(w=>w.projectId===job?.id);
    if(job&&mason?.phase==='carry'){
      carrying=true;assert.equal(life.village.visual(mason).tool,'flint');
    }
    if(job&&mason?.phase==='build')hammering=true;
    if(!saved&&r.castle?.work>6){
      const c={...r.castle};
      s=reload(s,life);r=s.realm;life=townLife(s,rng);
      assert.deepEqual(r.castle,c);
      assert.equal(life.village.people.find(w=>w.projectId===job.id)?.id,mason.id);
      saved=true;
    }
  }
  assert.ok(saved&&carrying&&hammering);
  assert.deepEqual(r.castle.openings,[]);
  assert.equal(standingCastle(s).length,16);
  assert.deepEqual(Object.values(s.districts).map(d=>d.level),districtLevels);
  // Ordinary commerce can still add income while masonry is going on.
  assert.ok(Object.values(r.budgets).every(b=>b.stock.lumber>=0&&b.stock.stone>=0&&b.stock.gold>=0));
  assert.equal(s.jobs.length,0);
  const nav=makeNavigation(s.buildings,s.ownedPlots,undefined,castleObstacles(s));
  for(const [x,z] of [[0,-9],[0,9],[-9,.4],[9,-.4]])assert.ok(nav.route({x:0,z:0},{x,z}));
  assert.equal(nav.clear({x:castlePieces[0].x,z:castlePieces[0].z}),false);
  assert.equal(reload(s,life).realm.castle.cursor,16);
});

test('offline earnings or a paused construction crew cannot build walls',()=>{
  const s=guest('medieval',castleMilestone),life=townLife(s,rng);
  life.step(.2);
  for(const p of life.village.people.filter(p=>p.role==='builder'))s.realm.people[p.id].rest=1e5;
  s.realm.clock.stamp=1e6;
  resumeTown(s,1e6+4*3600000);
  for(let i=0;i<50;i++)life.step(1);
  assert.equal(s.realm.castle.cursor,0);
  assert.equal(s.realm.castle.work,0);
});

test('new Forest towns keep a town-square perimeter clear without drawing walls early',()=>{
  const s=guest(null);
  for(const id of ['industry','residential','entertainment','agriculture']){
    const p=planSite(s,id,rng);
    assert.ok(p&&!castlePieces.some(piece=>interferes(piece,p.pose)));
  }
  assert.equal(standingCastle(s).length,0);
});

test('later eras prefer a clear plot and open only the necessary section',()=>{
  const s=finished(guest('medieval',castleMilestone));
  const p=castlePieces[0];
  const pose={id:'building-101',kind:'mill',sector:'agriculture',era:'industrial',level:1,x:p.x-.75,z:p.z+1.4,angle:0};
  const job=project(pose);
  assert.ok(interferes(p,pose));
  assert.deepEqual(clearCastleFor(s,job,'medieval'),[]);
  assert.equal(standingCastle(s).length,16);
  const school=s.buildings.find(b=>b.kind==='school');
  school.era='industrial';
  townLife(s,rng).step(.2);
  assert.equal(standingCastle(s).length,16);
  const preferable=castlePlacement(s,'industrial');
  assert.ok(!preferable(pose));
  const picked=planSite(s,'agriculture',rng);
  if(!picked.upgrade)assert.ok(preferable(picked.pose));
  assert.deepEqual(clearCastleFor(s,{...job,upgrade:true},'industrial'),[]);
  job.castleClearance=clearCastleFor(s,job,'industrial');
  assert.ok(job.castleClearance.includes(p.id));
  assert.equal(standingCastle(s).length,16-job.castleClearance.length);
  assert.ok(standingCastle(s).some(p=>p.id==='north-gate'));
  assert.equal(constructionPhase(job).label,'Clearing');
  assert.deepEqual(clearCastleFor(s,job,'industrial'),[]);
  s.jobs.push(job);
  const restored=reload(s);
  assert.deepEqual(restored.jobs[0].castleClearance,job.castleClearance);
  assert.equal(standingCastle(restored).length,standingCastle(s).length);
});

test('completed masonry is batched and unchanged frames reuse existing meshes',()=>{
  const s=finished(guest('medieval',castleMilestone)),scene=new Scene();
  const draw=createCastleView(scene,{},()=>0);
  draw(s);
  const meshes=()=>{const found=[];scene.traverse(n=>{if(n.isMesh)found.push(n);});return found;};
  const before=meshes();
  assert.equal(before.length,3);
  draw(s);
  assert.deepEqual(meshes(),before);
});
