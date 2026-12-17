import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Scene} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareAsset} from '../src/view/models.js';
import {newRealm,decodeRealm,townLife,depart} from '../src/settlement/realm.js';
import {visitors,visitLength} from '../src/settlement/visitors.js';
import {createVisitorView} from '../src/settlement/visitor-view.js';

const rng=()=>.5;
function start(era) {
  const s=newRealm(rng);
  if(era)s.buildings[0].era=era;
  s.realm.nextVisitor=0;
  const game=townLife(s,rng);
  game.step(.2);
  return {s,game};
}

test('friendly encounters use completed eras, freeze their cast and return the host to work once',()=>{
  for(const [era,kind] of [[null,'mossHopper'],['medieval','mossHopper'],['industrial','scrapGolem'],['modern','scrapGolem'],['space','sporeFloater']]){
    const {s,game}=start(era);
    const v=visitors[kind];
    assert.equal(s.realm.visitor.kind,kind);
    for(let n=0;n<40;n++)game.step(.2);
    const id=s.realm.visitor.host;
    const host=game.village.people.find(p=>p.id===id);
    assert.equal(game.village.visual(host).motion,'talk');
    assert.ok(Math.hypot(host.x-v.x,host.z-v.z)<2);
    game.village.snapshot();
    const t=decodeRealm(JSON.stringify(s)),g=townLife(t,rng);
    assert.deepEqual(t.realm.visitor,s.realm.visitor);
    t.buildings[0].era='space';
    g.step(.2);
    assert.equal(t.realm.visitor.kind,kind);
    for(let n=0;n<83;n++)g.step(.2);
    assert.equal(t.realm.visitor,null);
    assert.ok(!g.village.people.some(p=>p.greeting));
    assert.ok(t.realm.nextVisitor>t.time+90);
    assert.equal(t.realm.log.filter(e=>e.text===v.farewell).length,1);
    assert.equal(t.realm.fallen.length,0);
  }
});

test('raid takes precedence, expeditions interrupt greetings, old towns load safely',()=>{
  const old=newRealm(rng);
  delete old.realm.visitor;
  delete old.realm.nextVisitor;
  const s=decodeRealm(JSON.stringify(old));
  assert.ok(s.realm.nextVisitor>s.time);
  s.realm.nextVisitor=s.realm.nextRaid=0;
  const life=townLife(s,rng);
  life.step(.2);
  assert.ok(s.realm.raid);
  assert.equal(s.realm.visitor,null);
  for(let i=0;i<170;i++)life.step(.2);
  assert.equal(s.realm.raid,null);
  assert.equal(s.realm.visitor,null);
  assert.ok(s.realm.nextVisitor>s.time+15);
  const {s:f,game}=start(null);
  game.step(.2);
  const host=f.realm.visitor.host;
  f.realm.gate={index:0,until:10};
  f.realm.gate=null;f.realm.trip={index:0,ids:[host],start:f.time,end:f.time+50};
  game.step(.2);
  assert.ok(!game.village.people.find(p=>p.id===host).greeting);
  assert.notEqual(f.realm.visitor.host,host);
  f.realm.visitor.kind='mystery';
  assert.throws(()=>decodeRealm(JSON.stringify(f)),/visitor/);
});

test('all visitor models load, move at game time, pause, and leave cleanly',async()=>{
  const assets={},scene=new Scene(),loader=new GLTFLoader();
  for(const [kind,v] of Object.entries(visitors)) {
    for(const name of [kind,v.item]) {
      const buf=await readFile(new URL('../src/assets/visitors/'+name+'.glb',import.meta.url));
      assets['visitor-'+name]=prepareAsset(await loader.parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),''));
    }
  }
  const reduce={matches:false},draw=createVisitorView(scene,assets,()=>0,reduce);
  const s=newRealm(),halo=scene.getObjectByName('Nursery beacon halo');
  for(const kind of Object.keys(visitors)) {
    s.realm.visitor={kind,start:0};
    for(const time of [1,4.2,9,11,13,17,visitLength-.5]) {
      s.time=time;
      draw(s);
      scene.updateMatrixWorld();
      scene.traverseVisible(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
      const body=scene.children.find(n=>n.visible&&n!==halo);
      const before=body.position.clone();
      draw(s);
      assert.deepEqual(body.position,before);
      if(time===9){
        assert.equal(scene.children.filter(n=>n.visible&&n!==halo).length,2);
        assert.equal(halo.visible,kind==='sporeFloater');
      }
    }
    reduce.matches=true;
    draw(s);
    if(kind==='sporeFloater'){
      const still=halo.scale.x;
      s.time=9;draw(s);
      assert.equal(halo.scale.x,still);
    }
    reduce.matches=false;
    s.realm.visitor=null;
    draw(s);
    assert.ok(!scene.children.some(n=>n.visible));
  }
});
