import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoxGeometry,Mesh,MeshBasicMaterial,Scene} from 'three';
import {newRealm,decodeRealm,depart,planSite,townLife} from '../src/settlement/realm.js';
import {developmentOptions} from '../src/settlement/simulation.js';
import {constructionPhase} from '../src/settlement/construction-material.js';
import {constructionSlice,rebuildStructure} from '../src/settlement/construction-view.js';
import {appearance} from '../src/settlement/workwear.js';
import {createOpeningView} from '../src/settlement/opening-view.js';
import {recruitSpecs} from '../src/settlement/recruits.js';

const rng=()=>.4;
function quiet() {
  const s=newRealm(rng);
  s.realm.nextVisitor=s.realm.nextRaid=s.realm.nextBuild=s.realm.nextGate=600;
  s.realm.nextGathering=0;
  return s;
}
function advance(game,n) {
  for(let i=0;i<n;i++)game.step(.2);
}
function reload(s,game) {
  game.village.snapshot();
  return decodeRealm(JSON.stringify(s));
}
test('clothes follow completed districts and preserve the same individual on reload',()=>{
  const s=quiet(),g=townLife(s,rng);
  const worker=id=>g.village.people.find(p=>p.id===id);
  const poppy={...worker('poppy').attire};
  assert.notEqual(worker('oat').attire.hair,poppy.hair);
  const p=s.buildings.find(b=>b.kind==='workshop');
  for(const era of ['medieval','industrial','modern','space']){
    const before=worker('moss').attire.era;
    s.jobs.push({id:'project-'+s.nextId++,pose:{...p,era,level:p.level+1},upgrade:true,elapsed:0,duration:1});
    g.step(.2);
    assert.equal(worker('moss').attire.era,before);
    g.step(1);
    assert.equal(worker('moss').attire.era,era);
    assert.deepEqual(worker('poppy').attire,poppy);
    const resumed=townLife(reload(s,g),rng);
    for(const person of resumed.village.people)assert.deepEqual(person.attire,worker(person.id).attire);
  }
});
test('all occupations including recruits have a headpiece and pin in every era',async()=>{
  async function nodes(file) {
    const b=await readFile(new URL('../src/assets/workwear/'+file+'.glb',import.meta.url));
    const json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
    return new Set(json.nodes.map(n=>n.name));
  }
  const pins=await nodes('pins'),hair=await nodes('hair');
  const outfits=townLife(quiet()).village.people.map(p=>p.attire);
  for(const spec of Object.values(recruitSpecs))outfits.push(appearance(spec.name,spec.occupation));
  for(const name of ['Carpenter','Storyteller'])outfits.push(appearance(name,name));
  for(const era of ['forest','medieval','industrial','modern','space']){
    const parts=await nodes(era+'Wear');
    assert.ok(parts.has('Coat'));
    for(const item of outfits){
      assert.ok(parts.has(item.hat),item.pin);
      assert.ok(pins.has(item.pin));
      assert.ok(hair.has(item.hair));
    }
  }
});
test('old saves gain a gathering timer without postponing approaching raids or visitors',()=>{
  const s=quiet();
  delete s.realm.gathering;
  delete s.realm.nextGathering;
  const t=decodeRealm(JSON.stringify(s)),g=townLife(t,rng);
  assert.equal(t.realm.nextGathering,t.time+27);
  t.realm.nextGathering=0;
  Object.assign(g.village.people.find(p=>p.id==='fern'),{x:35,z:1});
  for(const event of ['nextRaid','nextVisitor']){
    t.realm[event]=t.time+10;
    g.step(.2);
    assert.ok(!t.realm.gathering);
    t.realm[event]=600;
  }
  g.step(.2);
  assert.equal(t.realm.gathering.kind,'market');
  assert.ok(t.realm.nextGathering<t.realm.marketRetry);
});
test('a market break follows routes, restores its guests and yields to an expedition',()=>{
  const s=quiet(),g=townLife(s,rng);
  const fern=g.village.people.find(p=>p.id==='fern');
  fern.x=35;fern.z=1;
  g.step(.1);
  assert.equal(s.realm.gathering.kind,'market');
  const from=fern.z;
  g.step(.2);
  assert.ok(Math.abs(fern.z-from)<1);
  assert.equal(g.village.visual(fern).motion,'walk');
  advance(g,44);
  assert.equal(g.village.visual(fern).tool,'mug');
  assert.match(g.village.details(fern).activity,/market break/);
  const t=reload(s,g),after=townLife(t,rng);
  assert.deepEqual(t.realm.gathering,s.realm.gathering);
  t.realm.gate={index:0,until:t.time+30};
  t.realm.gate=null;t.realm.trip={index:0,ids:['fern'],start:t.time,end:t.time+50};
  after.step(.2);
  assert.equal(t.realm.gathering,null);
  assert.ok(!after.village.people.some(p=>p.gatheringMotion));
  assert.equal(t.realm.log.filter(e=>e.title==='Market break').length,1);
});
test('neighbours celebrate an opening without blocking paid work or requiring a tap',()=>{
  const s=quiet(),pose=developmentOptions(s,'residential')[0];
  s.realm.nextGathering=.5;
  s.realm.marketRetry=80; // A market cooldown should still allow opening day.
  s.jobs.push({id:'project-'+s.nextId++,pose,upgrade:false,elapsed:22.9,duration:23});
  const g=townLife(s,rng);
  g.step(.2);
  assert.equal(s.realm.opening.site,pose.id);
  assert.ok(!s.realm.gathering);
  assert.deepEqual(reload(s,g).realm.opening,s.realm.opening);
  advance(g,2);
  assert.equal(s.realm.gathering.site,pose.id);
  assert.equal(s.realm.gathering.kind,'opening');
  const t=reload(s,g),after=townLife(t,rng);
  const bad=structuredClone(t);
  bad.realm.gathering.ids.fill('moss');
  assert.throws(()=>decodeRealm(JSON.stringify(bad)),/gathering/);
  const [leaving,...staying]=t.realm.gathering.ids;
  assert.equal(staying.length,2);
  t.realm.gate={index:0,until:t.time+30};
  t.realm.gate=null;t.realm.trip={index:0,ids:[leaving],start:t.time,end:t.time+50};
  after.step(.2);
  assert.deepEqual(t.realm.gathering.ids,staying);
  let cheers=false;
  for(let i=0;i<100;i++){
    after.step(.2);
    if(after.village.people.some(p=>p.gatheringMotion?.motion==='cheer'))cheers=true;
  }
  assert.ok(cheers);
  assert.equal(t.realm.gathering,null);
  assert.equal(t.realm.log.filter(e=>e.title==='Opening day').length,1);
  assert.ok(t.buildings.some(p=>p.id===pose.id));
});
test('a crowded district preserves occupied sites and reloads partway through removal',()=>{
  const s=quiet();
  for(let i=0;i<5;i++){
    const pose=developmentOptions(s,'industry')[0];
    s.nextId++;
    if(pose.reserve)s.reserveTiers.industry=pose.reserve;
    s.buildings.push(pose);
  }
  const occupied=planSite(s,'industry',rng).demolish;
  assert.notEqual(planSite(s,'industry',rng,[{placeId:occupied.id}]).demolish.id,occupied.id);
  s.realm.budgets.industry.stock={lumber:50,stone:50,gold:50};
  s.realm.nextBuild=0;
  const g=townLife(s,rng);
  g.step(.2);
  const job=s.jobs[0];
  assert.ok(job.previous);
  assert.match(s.realm.log[0].text,/Rebuilding Alder Sawmill at level 2/);
  assert.equal(constructionPhase(job).stage,-1);
  const t=reload(s,g),after=townLife(t,rng);
  assert.deepEqual(t.jobs[0].previous,job.previous);
  const corrupt=structuredClone(t);
  corrupt.jobs[0].previous.x+=1;
  assert.throws(()=>decodeRealm(JSON.stringify(corrupt)));
  const stages=new Set();
  t.realm.nextBuild=500;
  for(let i=0;i<Math.ceil(job.duration*1.5/.2);i++){
    if(t.jobs.length)stages.add(constructionPhase(t.jobs[0]).stage);
    after.step(.2);
  }
  assert.deepEqual([...stages],[-1,0,1,2]);
  assert.equal(t.buildings.filter(b=>b.id===job.pose.id).length,1);
  assert.ok(!t.buildings.some(b=>b.id===job.previous.id));
});
test('building cutaway respects terrain height and never clips a neighbouring copy',()=>{
  const material=new MeshBasicMaterial();
  const mesh=new Mesh(new BoxGeometry(1,4,1),material);
  mesh.position.y=4;
  const slice=constructionSlice(mesh);
  assert.equal(slice(.25),3);
  assert.equal(slice(.75),5);
  assert.equal(material.clippingPlanes,null);
  assert.equal(mesh.material.clippingPlanes[0].constant,5);
});

test('replacement foundations and frame use two footprint-sized batches',()=>{
  const {root,frame}=rebuildStructure(4.6,4.2,'forest');
  const perimeter=root.getObjectByName('Stone perimeter courses');
  const posts=frame.getObjectByName('Braced posts and headers');
  assert.ok(perimeter.isInstancedMesh && posts.isInstancedMesh);
  assert.ok(perimeter.count>12 && posts.count>=12);
  assert.equal(frame.visible,false);
  perimeter.computeBoundingBox();posts.computeBoundingBox();
  assert.ok(perimeter.boundingBox.max.x<2.3 && perimeter.boundingBox.max.z<2.1);
  assert.ok(posts.boundingBox.max.y>1.5);
  assert.ok(posts.userData.ownsGeometry && perimeter.userData.ownsGeometry);
});
test('opening pennants never appear at an ordinary market break and leave afterward',()=>{
  const s=quiet(),scene=new Scene(),draw=createOpeningView(scene,()=>.5);
  const pennants=scene.getObjectByName('Opening-day pennants');
  s.realm.gathering={kind:'market',site:'coppercross-market'};
  draw(s);assert.equal(pennants.visible,false);
  s.realm.gathering.kind='opening';draw(s);assert.equal(pennants.visible,true);
  assert.equal(pennants.position.y,.5);
  s.realm.gathering=null;draw(s);assert.equal(pennants.visible,false);
  assert.equal(scene.children.length,1);
});
