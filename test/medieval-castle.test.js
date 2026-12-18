import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene} from 'three';
import {newRealm,decodeRealm,resumeTown,townLife} from '../src/settlement/realm.js';
import {castleJob,castleMilestone,castleLayout,standingCastle,castleObstacles,
  castlePlacement,clearCastleFor,interferes,surveyCastle} from '../src/settlement/medieval-castle.js';
import {makeNavigation,entrance,fieldSpots} from '../src/settlement/layout.js';
import {createCastleView} from '../src/settlement/medieval-castle-view.js';
import {castleMesh} from '../src/settlement/castle-art.js';
import {interior,castleTemplates,box} from '../src/settlement/castle-layout.js';
import {landmarks} from '../src/settlement/castle-landmarks.js';
import {buildings} from '../src/settlement/definitions.js';
import {heritageValue,isHeritage,preserveOrReplace} from '../src/settlement/heritage.js';

const rng=()=>.4;
const fixture=readFileSync(new URL('./fixtures/castle-medieval-town.json',import.meta.url),'utf8');
function guest(era,active=0,large=false){
  const s=large?decodeRealm(fixture):newRealm(rng),r=s.realm;
  for(const key of ['nextVisitor','nextGathering','nextGate','nextRaid','nextBuild','nextArrival','nextIncome'])r[key]=1e6;
  s.jobs=[];s.citizens=[];
  if(era)s.buildings.find(b=>b.kind==='school').era=era;
  r.clock.active=active;
  return s;
}
function completed(s){
  const p=surveyCastle(s);
  assert.ok(p);
  s.realm.castle={...p,cursor:castleLayout(p).length};
  return s;
}
const reload=(s,life)=>{life?.village.snapshot();return decodeRealm(JSON.stringify(s));};

test('starts at the Medieval midpoint, not in Forest or migrated later eras',()=>{
  for(const [era,h,build] of [['medieval',castleMilestone-2,false],['medieval',castleMilestone-1,true],
    [null,castleMilestone,false],['industrial',castleMilestone,false]]){
    const s=guest(era,h);townLife(s,rng).step(1);
    assert.equal(!!s.realm.castle,build);
  }
});

test('the approved occupied town surveys an irregular area, with passable gates and preserved lots',()=>{
  const s=completed(guest('medieval',castleMilestone,true)),c=s.realm.castle;
  const enclosed=s.buildings.filter(p=>interior(p,castleTemplates[c.template].points));
  assert.equal(enclosed.length,17);
  assert.equal(new Set(enclosed.map(p=>p.sector)).size,3);
  assert.equal(c.openings.length,0);
  const nav=makeNavigation(s.buildings,s.ownedPlots,undefined,castleObstacles(s));
  const front=standingCastle(s).find(p=>p.type==='gatehouse');
  assert.equal(front.road,0);assert.ok(front.x<-20);
  for(const p of standingCastle(s))if(p.road!==undefined){
    assert.ok(nav.lineClear(...[-1,1].map(sign=>({x:p.x+Math.sin(p.angle)*2.2*sign,z:p.z+Math.cos(p.angle)*2.2*sign}))));
  }
  const access=s.buildings.flatMap(p=>buildings[p.kind].style==='field'?fieldSpots(p).map(f=>f.edge):[entrance(p)]);
  const origin={x:0,z:0};
  const before=makeNavigation(s.buildings,s.ownedPlots);
  const check=nav.reachable(origin,access);
  for(const [i,p] of access.entries())if(before.route(origin,p))assert.ok(check[i]&&nav.route(origin,p));
  assert.deepEqual(reload(s).realm.castle,c);
});

test('residents carry stone, build every section and finish one signature landmark without moving homes',()=>{
  let s=guest('medieval',castleMilestone-1),r=s.realm,life=townLife(s,rng);
  const old=structuredClone(s.buildings);
  let saved=false,carrying=false,hammering=false;
  for(let i=0;i<5400&&(!r.castle||r.castle.cursor<castleLayout(r.castle).length);i++){
    life.step(1);
    const job=castleJob(s),mason=life.village.people.find(w=>w.projectId===job?.id);
    if(job&&mason?.phase==='carry'){
      carrying=true;assert.equal(life.village.visual(mason).tool,'flint');
    }
    if(job&&mason?.phase==='build')hammering=true;
    if(!saved&&r.castle?.work>6){
      const c=structuredClone(r.castle);
      s=reload(s,life);r=s.realm;life=townLife(s,rng);
      assert.deepEqual(r.castle,c);
      assert.equal(life.village.people.find(w=>w.projectId===job.id)?.id,mason.id);
      saved=true;
    }
  }
  assert.ok(saved&&carrying&&hammering);
  assert.equal(r.castle.cursor,castleLayout(r.castle).length);
  assert.equal(standingCastle(s).filter(p=>p.type==='landmark').length,1);
  assert.equal(standingCastle(s).filter(p=>p.type==='gatehouse').length,1);
  assert.deepEqual(s.buildings,old);
  assert.equal(s.jobs.length,0);
  assert.deepEqual(reload(s,life).realm.castle,r.castle);
});

test('offline earnings and nonforeground steps do not advance masonry',()=>{
  const s=guest('medieval',castleMilestone),life=townLife(s,rng);
  life.step(.2);
  s.realm.clock.stamp=1e6;
  resumeTown(s,1e6+4*3600000);
  for(let i=0;i<120;i++)life.step(.5,0);
  assert.equal(s.realm.castle.cursor,0);assert.equal(s.realm.castle.work,0);
});

test('staged clearance affects only conflicting old walls, never the signature landmark',()=>{
  const s=completed(guest('medieval',castleMilestone,true)),c=s.realm.castle;
  const p=standingCastle(s).find(p=>p.type==='wall');
  const lot=standingCastle(s).find(p=>p.type==='landmark');
  const job=(p)=>({pose:{...p,kind:'mill',era:'industrial'},upgrade:false});
  assert.ok(interferes(p,job(p).pose));
  assert.deepEqual(clearCastleFor(s,job(p),'medieval'),[]);
  const ids=clearCastleFor(s,job(p),'industrial');
  assert.ok(ids.includes(p.id));assert.ok(ids.every(id=>id!==lot.id));
  assert.equal(standingCastle(s).length,c.cursor-ids.length);
  assert.equal(castlePlacement(s,'industrial',true)(job(lot).pose),false);
  assert.ok(!clearCastleFor(s,job(lot),'industrial').includes(lot.id));
  assert.ok(standingCastle(s).some(p=>p.id===lot.id));
});

test('every landmark mesh fits the protected footprint; finished frames reuse the batch',()=>{
  const s=completed(guest('medieval',castleMilestone)),scene=new Scene();
  const lot=standingCastle(s).find(p=>p.type==='landmark'),boundary=box(lot);
  for(const id of Object.keys(landmarks)){
    const {geometry}=castleMesh(()=>0,[lot],id);
    geometry.computeBoundingBox();
    const b=geometry.boundingBox;
    assert.ok(b.min.x>=lot.x-boundary.half[0]&&b.max.x<=lot.x+boundary.half[0],id);
    assert.ok(b.min.z>=lot.z-boundary.half[1]&&b.max.z<=lot.z+boundary.half[1],id);
    geometry.dispose();
  }
  const draw=createCastleView(scene,{},()=>0);
  const mesh=()=>{const found=[];scene.traverse(n=>{if(n.isMesh)found.push(n);});return found;};
  draw(s);const first=mesh();assert.equal(first.length,1);
  draw(s);assert.deepEqual(mesh(),first);
});

test('heritage replacement only considers strictly lower authored values, never ordinary projects',()=>{
  const s=guest('medieval',0,true);
  const old=s.buildings.find(p=>p.kind==='school');
  // Use a legal older lab plot that can be reused by the incoming landmark.
  const district='agriculture';
  const field=s.buildings.find(p=>p.kind==='field');
  const oldKind='pollinatorCarousel',id='building-protected';
  s.buildings=s.buildings.filter(p=>p.sector!=='agriculture'||p===field);
  for(const [x,z] of [[-11,14],[-12,12],[-9,12],[-13,17],[-14,14],[-11,21]]){
    const low={id,kind:oldKind,era:'space',sector:district,x,z,angle:0,level:1};
    s.buildings.push(low);
    const incoming={id:'building-new',kind:'moonsoilLab',era:'space',sector:district};
    const replacement=preserveOrReplace(s,incoming,new Set(),()=>true);
    if(replacement){
      assert.equal(replacement.demolish,low);assert.ok(replacement.heritage);
      assert.ok(heritageValue[incoming.kind]>heritageValue[low.kind]);
      assert.equal(preserveOrReplace(s,incoming,new Set([id]),()=>true),null);
      assert.equal(preserveOrReplace(s,{...incoming,kind:'mill'},new Set(),()=>true),null);
      assert.equal(preserveOrReplace(s,{...incoming,kind:oldKind},new Set(),()=>true),null);
      assert.equal(preserveOrReplace(s,incoming,new Set(),()=>false),null);
      assert.ok(isHeritage(low.kind));assert.ok(!isHeritage(old.kind));
      return;
    }
    s.buildings.pop();
  }
  assert.fail('could not find the legal test site');
});

test('a tight town opens a small pedestrian gap rather than blocking access or moving a home',()=>{
  const s=decodeRealm(readFileSync(new URL('./fixtures/castle-tight-town.json',import.meta.url),'utf8'));
  const old=structuredClone(s.buildings);
  const plan=surveyCastle(s);
  assert.ok(plan);
  assert.equal(plan.openings.length,1);
  assert.ok(castleLayout(plan).some(p=>p.type==='gatehouse'&&!plan.openings.includes(p.id)));
  assert.deepEqual(s.buildings,old);
});
