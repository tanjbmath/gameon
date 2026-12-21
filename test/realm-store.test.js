import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,decodeRealm,townLife,resumeTown} from '../src/settlement/realm.js';
import {cancelLandmark,orderLandmark,planLandmark,retireDecorationFor,storeJob,storePlacement} from '../src/settlement/realm-store.js';
import {goldStore,sectors} from '../src/settlement/definitions.js';
import {groupedLandmarks} from '../src/settlement/landmark-catalog.js';
import {placementProblem,roadDistance} from '../src/settlement/layout.js';
import {plannedLots} from '../src/settlement/realm-planning.js';
import {chapters} from '../src/settlement/realm-idle.js';
import {goods} from '../src/settlement/budget.js';
import {forestProgress} from '../src/settlement/progression.js';

const rng=()=>.4;
function town(){
  const s=newRealm(rng);
  s.gold=100000;
  s.incidents={nextAt:1e6,lastKind:null,active:null};
  for(const key of ['nextVisitor','nextGathering','nextGate','nextRaid','nextBuild','nextArrival','nextIncome'])s.realm[key]=1e6;
  return s;
}
function reloaded(s){return decodeRealm(JSON.stringify(s));}
test('all 40 Lumvee2 landmarks have a lawful starting-town site',()=>{
  const s=town();
  const kinds=groupedLandmarks().flatMap(shelf=>shelf.items.map(([kind])=>kind));
  assert.deepEqual([...kinds].sort(),Object.keys(goldStore).sort());
  assert.equal(kinds.length,40);
  for(const kind of kinds){
    const plan=planLandmark(s,kind);
    assert.ok(plan,kind);
    assert.equal(placementProblem(plan.pose,s.buildings,s.ownedPlots,s.reserveTiers),'',kind);
    assert.ok(Math.hypot(plan.pose.x+39,plan.pose.z)>8);
  }
});
test('valid commissions debit treasury once, persist, finish with no district levels or era credit',()=>{
  const s=town(),g=townLife(s,rng),kind='giantsTea',before=s.gold,levels=structuredClone(s.districts);
  const progression=forestProgress(s);
  assert.equal(orderLandmark(s,kind,g.village.people),'ordered');
  assert.equal(orderLandmark(s,kind,g.village.people),'unavailable');
  assert.equal(s.gold,before-goldStore[kind].price);
  assert.deepEqual(reloaded(s).realm.landmarkOrder,s.realm.landmarkOrder);
  g.step(1);
  assert.equal(s.realm.landmarkOrder,undefined);
  assert.ok(storeJob(s,kind));
  const restored=reloaded(s),world=townLife(restored,rng);
  restored.realm.clock.stamp=new Date(2026,0,1).getTime();
  const job=storeJob(restored,kind);
  resumeTown(restored,restored.realm.clock.stamp+3600000);
  assert.equal(job.elapsed,0);
  const afterAway=restored.gold;
  world.village.step=()=>{}; // Isolate commissions from autonomous trade deliveries.
  for(let i=0;i<225;i++)world.step(1);
  assert.ok(storePlacement(restored,kind));
  assert.ok(!storeJob(restored,kind));
  assert.equal(restored.gold,afterAway);
  assert.deepEqual(forestProgress(restored),progression);
  for(const [id,d] of Object.entries(levels))assert.equal(restored.districts[id].level,d.level);
  assert.equal(orderLandmark(restored,kind,world.village.people),'unavailable');
  assert.ok(storePlacement(reloaded(restored),kind));
});
test('queued commissions can be refunded once; blocked orders never debit the treasury',()=>{
  const s=town(),kind='trailStone',gold=s.gold;
  assert.equal(orderLandmark(s,kind,[]),'ordered');
  assert.equal(cancelLandmark(s),kind);
  assert.equal(cancelLandmark(s),null);
  assert.equal(s.gold,gold);
  // A queued future build in each district can fill every open area; the
  // planner must consider those footprints before offering any placement.
  for(const [sector,spec] of Object.entries(sectors)){
    const b=spec.buildBounds??spec.bounds;
    for(let z=b[2]+1;z<b[3];z+=2.5)for(let x=b[0]+1;x<b[1];x+=2.5){
      s.jobs.push({upgrade:false,pose:{id:'test-'+s.jobs.length,sector,kind:'cabin',x,z,angle:0,level:1}});
    }
  }
  s.ownedPlots=[];
  assert.equal(orderLandmark(s,kind,[]),'no-site');
  assert.equal(s.gold,gold);
});
test('era layout escalates from unplanned to road-facing lots to streets with grid alignments',()=>{
  const {sector} = newRealm().buildings[0];
  assert.deepEqual(plannedLots('forest',sector),[]);
  const medieval=plannedLots('medieval',sector),modern=plannedLots('modern',sector);
  assert.ok(medieval.length);
  assert.ok(modern.length>medieval.length);
  assert.ok(Math.abs(modern[0].x/5.4-Math.round(modern[0].x/5.4))<1e-10);
  const p=medieval[0];
  const door=a=>roadDistance(p.x+Math.sin(a)*3,p.z+Math.cos(a)*3);
  assert.ok(door(p.angle)<=door(p.angle+Math.PI)+1e-8);
});


test('demolition fallback only replaces unoccupied old décor and can save mid-demolition',()=>{
  const s=town(),kind='giantsTea',pose=planLandmark(s,kind).pose;
  const old={...pose,id:'building-90',kind:'gardenGate'};
  s.buildings.push(old);
  const allow=p=>p.sector===old.sector;
  assert.equal(retireDecorationFor(s,kind,[{placeId:old.id}],allow),null);
  old.era='medieval';
  assert.equal(retireDecorationFor(s,kind,[],allow),null);
  delete old.era;
  old.kind='cottageBlue';
  assert.equal(retireDecorationFor(s,kind,[],allow),null);
  old.kind='gardenGate';
  const swap=retireDecorationFor(s,kind,[],allow);
  assert.equal(swap.demolish,old);
  assert.notEqual(planLandmark(s,kind)?.pose.x+','+planLandmark(s,kind)?.pose.z,old.x+','+old.z);
  // Treat this as a full-town commission after a safe replacement was found.
  s.buildings.pop();
  s.jobs.push({id:'project-92',pose:swap.pose,upgrade:false,commission:true,previous:old,elapsed:5,duration:155});
  assert.deepEqual(storeJob(reloaded(s),kind).previous,old);
});


test('queued landmarks cannot take the last crew from a funded first era rebuild',()=>{
  const setup=()=>{
    const s=town(),r=s.realm,g=townLife(s,rng);
    for(const [id,d] of Object.entries(s.districts)){
      d.level=6;
      s.discoveries.push(...sectors[id].developments,sectors[id].mature);
    }
    r.clock.active=chapters.medieval;
    r.nextBuild=1;
    for(const [id,b] of Object.entries(r.budgets))b.weight=id==='education'?10:0;
    r.budgets.education.stock=goods(1000,1000,1000);
    const builders=g.village.people.filter(p=>p.role==='builder');
    for(const p of builders.slice(1))r.people[p.id].rest=1000;
    g.village.people.forEach(p=>{if(builders.slice(1).includes(p))p.away=true;});
    assert.equal(g.crewSlots(),1);
    g.village.step=()=>{};
    return {s,r,g};
  };
  const base=setup(),shopping=setup(),kind='giantsTea';
  const start=shopping.s.gold;
  assert.equal(orderLandmark(shopping.s,kind,shopping.g.village.people),'ordered');
  base.g.step(1);shopping.g.step(1);
  assert.equal(base.s.jobs[0].pose.era,'medieval');
  assert.deepEqual(shopping.s.jobs,base.s.jobs);
  assert.equal(shopping.r.landmarkOrder.kind,kind);
  assert.equal(shopping.s.gold,start-goldStore[kind].price);
  assert.deepEqual(reloaded(shopping.s).realm.landmarkOrder,shopping.r.landmarkOrder);
  for(let i=0;i<240;i++)shopping.g.step(1);
  assert.ok(shopping.s.buildings.some(p=>p.sector==='education'&&p.era==='medieval'));
  assert.ok(storeJob(shopping.s,kind)||storePlacement(shopping.s,kind));
  assert.equal(shopping.r.landmarkOrder,undefined);
  assert.equal(shopping.s.gold,start-goldStore[kind].price);
});
