import test from 'node:test';
import assert from 'node:assert/strict';
import {newSettlement,decodeSettlement,stepSettlement} from '../src/settlement/simulation.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {startTownMoment,activeTownMoment,inviteTownMoment,townMoments,fiddlerClearing,fiddlerPose} from '../src/settlement/town-moments.js';
import {publicScene} from '../src/settlement/visit-protocol.js';
import {snapshot} from '../preview/modern/fixture.js';
import {fullReserveTown} from '../preview/reserves/full-town.js';
import {townShowFixture} from '../preview/town-shows/fixture.js';
import {advanceTownEventCycle,roundKinds,townEventKind} from '../src/settlement/town-event-cycle.js';

function developed(){
  const s=newSettlement();
  s.districts.industry.level=2;
  s.lessons.push({id:'first-upgrade',activity:'arithmetic-practice'});
  return s;
}
function found(){
  const s=developed();startTownMoment(s,'fiddler',0);
  assert.equal(activeTownMoment(s)?.kind,'fiddler');
  return s;
}
test('the first town moments do not interrupt onboarding',()=>{
  const s=newSettlement();
  for(let i=0;i<500;i++)stepSettlement(s,1);
  assert.equal(s.townMoment,null);
});
test('a late invitation gets the full scene; duplicate invite/reload cannot repeat or award Gold',()=>{
  const s=found(),m=activeTownMoment(s),gold=s.gold;
  assert.equal(inviteTownMoment(s,'star',m.startedAt),false);
  assert.equal(inviteTownMoment(s,'fiddler',m.startedAt+1),false);
  s.time=m.startedAt+townMoments.fiddler.window-.5;
  assert.ok(inviteTownMoment(s,'fiddler',m.startedAt));
  assert.equal(inviteTownMoment(s,'fiddler',m.startedAt),false);
  const reopened=decodeSettlement(JSON.stringify(s));
  assert.deepEqual(reopened.townMoment,s.townMoment);
  assert.equal(inviteTownMoment(reopened,'fiddler',m.startedAt),false);
  assert.equal(s.gold,gold);assert.equal(reopened.gold,gold);
  const publicVisit=publicScene(reopened,{people:[]},true);
  assert.equal(Object.hasOwn(publicVisit,'townMoment'),false);
  s.time+=townMoments.fiddler.scene-.01;
  assert.ok(activeTownMoment(s));
  s.time+=.02;
  assert.equal(activeTownMoment(s),null);
});
test('missing an event costs nothing and invalid optional checkpoint values preserve regular saves',()=>{
  const s=found(),m=activeTownMoment(s),gold=s.gold;
  s.time=m.startedAt+townMoments.fiddler.window+.25;
  assert.equal(activeTownMoment(s),null);assert.equal(s.gold,gold);
  for(const townMoment of [undefined,{ordinal:-1,nextAt:-9},{...m,invitedAt:s.time+1},{...m,ordinal:1.5}]){
    const reopened=decodeSettlement(JSON.stringify({...s,townMoment}));
    assert.equal(reopened.townMoment,null);
    assert.deepEqual(reopened.buildings,s.buildings);
  }
});
test('fiddler walks a dry, clear stage and stops at the same spot when invited',()=>{
  const s=found(),m=activeTownMoment(s),path=fiddlerClearing(s),nav=makeNavigation(s.buildings,s.ownedPlots,2.6);
  assert.ok(path);assert.ok(nav.lineClear(path.a,path.b));
  const t=m.startedAt+1;
  const pose=fiddlerPose(path,m,t);
  const stopped=fiddlerPose(path,{...m,invitedAt:t},t+2);
  assert.ok(pose.moving);assert.ok(nav.clear(pose));
  assert.equal(stopped.moving,false);
  assert.equal(stopped.x,pose.x);assert.equal(stopped.z,pose.z);
});

// The ten spots the fiddler used to have were a fixed list, and a grown town
// filled every one of them: the eight building kinds shipped in 96ba855 took the
// last. The stage is now derived from the town, so these tests hold a built-out
// town to a stage and fail if a future building takes the last one.
const danceGround=[[9.1,6.7],[11.1,7.5],[7,5.8],[14.2,6.5],[18.5,4.5],[22,8.5],[5.15,13.2],[12.2,17],[20,17.5],[23,19]];
const fiddlerNav=state=>makeNavigation([...state.buildings,...state.jobs.filter(job=>!job.upgrade).map(job=>job.pose)],state.ownedPlots,2.6);

test('a built-out town still gives the fiddler a stage, in every era',()=>{
  const towns={fullReserve:fullReserveTown(true)};
  for(const era of ['forest','medieval','industrial','modern','space'])towns[era]=snapshot(era);
  for(const [name,state] of Object.entries(towns)){
    const path=fiddlerClearing(state);
    assert.ok(path,name+' has no stage');
    assert.ok(fiddlerNav(state).lineClear(path.a,path.b),name+' stage is not clear');
  }
});

test('the stage comes from the town, not from a fixed list that can run out',()=>{
  const state=townShowFixture('forest');
  for(const [x,z] of danceGround)
    state.buildings.push({id:`block-${x}-${z}`,kind:'cabin',sector:'residential',era:'forest',x,z,angle:0,level:1});
  const path=fiddlerClearing(state);
  assert.ok(path,'no stage once every fixed spot was built over');
  assert.ok(fiddlerNav(state).lineClear(path.a,path.b));
  const fixed=danceGround.map(([x,z])=>`${(x-.8).toFixed(2)},${(z-.7).toFixed(2)}`);
  assert.equal(fixed.includes(`${path.a.x.toFixed(2)},${path.a.z.toFixed(2)}`),false,'the stage was one of the fixed spots');
});

test('the live cycle stages a fiddler, not a meteor, in a built-out town',()=>{
  const state=snapshot('modern');
  const seed=1234,serial=Array.from({length:24},(_,i)=>i).find(i=>townEventKind(seed,i,roundKinds(state))==='fiddler');
  state.townMoment=state.santaVisit=state.ducklingVisit=state.townShow=state.modernTownEvent=null;
  state.townEventCycle={seed,serial,nextAt:state.time};
  advanceTownEventCycle(state);
  assert.equal(activeTownMoment(state)?.kind,'fiddler');
});
