import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {battleEra,raidStyles,wave,waveName} from '../src/settlement/raid-catalog.js';
import {newRealm,decodeRealm,townLife} from '../src/settlement/realm.js';
import {districtEras} from '../src/settlement/progression.js';

test('only completed sites advance the watch, with a separate cast for each era',()=>{
  const s=newRealm();
  assert.equal(battleEra(s),'forest');
  for(const era of districtEras){
    s.jobs.push({pose:{era}});
    assert.notEqual(battleEra(s),era);
    s.buildings.push(s.jobs.pop().pose);
    assert.equal(battleEra(s),era);
  }
  assert.equal(new Set(Object.values(raidStyles).flatMap(x=>x.foes)).size,10);
  for(const era of ['forest',...districtEras]) {
    const pack=wave(era,7,()=>.4);
    assert.equal(pack.length,7);
    assert.equal(new Set(pack).size,2);
    assert.notEqual(pack[0],wave(era,2,()=>.8)[0]);
    assert.ok(pack.every(k=>raidStyles[era].foes.includes(k)));
  }
});

test('an encounter survives a new era and reload, including its journal entry',()=>{
  const s=newRealm(),life=townLife(s,()=>.3);
  s.realm.nextRaid=0;
  life.step(.2);
  const original=s.realm.raid;
  assert.equal(original.era,'forest');
  s.buildings.find(p=>p.kind==='workshop').era='medieval';
  assert.equal(battleEra(s),'medieval');
  const restored=decodeRealm(JSON.stringify(s));
  assert.deepEqual(restored.realm.raid,original);
  const after=townLife(restored,()=>.45);
  for(let i=0;i<165;i++)after.step(.2);
  assert.ok(restored.realm.report.text.includes(waveName(original)));
  restored.realm.nextRaid=0;
  after.step(.2);
  assert.equal(restored.realm.raid.era,'medieval');
});

test('a legacy battle keeps its skeletons and invalid waves cannot be loaded',()=>{
  const s=newRealm();
  s.realm.raid={start:0,ids:['watch-0'],count:3,resolved:false};
  const migrated=decodeRealm(JSON.stringify(s));
  assert.deepEqual(migrated.realm.raid.foes,['warden','sentry','warden']);
  const raid=migrated.realm.raid;
  raid.foes[1]='novaray';
  assert.throws(()=>decodeRealm(JSON.stringify(migrated)));
  raid.foes[1]='sentry';
  raid.count=4;
  assert.throws(()=>decodeRealm(JSON.stringify(migrated)));
});

test('each uniform has six wearable parts and every creature has an animated rig',async()=>{
  async function model(path) {
    const b=await readFile(new URL('../src/assets/'+path+'.glb',import.meta.url));
    assert.equal(b.toString('ascii',0,4),'glTF');
    return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
  }
  for(const [era,style] of Object.entries(raidStyles)) {
    const suit=await model('westwatch/'+era+'Watch');
    const nodes=suit.nodes.map(n=>n.name);
    for(const part of ['Headwear','Uniform','BootL','BootR','SleeveL','SleeveR'])assert.ok(nodes.includes(part));
    for(const key of style.foes) {
      if(era==='medieval') {
        const rig=await model('forest/'+key);
        assert.ok(rig.animations.some(a=>a.name.startsWith('1H_Melee_Attack')));
      } else {
        const rig=await model('westwatch/'+key);
        assert.ok(rig.nodes.some(n=>/^(Foot|Arm|Wing|Tail|Rotor)L$/.test(n.name)));
      }
    }
  }
});

// Exercise the actual models and clips without requiring a GPU or browser
// image decoder. Keep the geometry, scene, skeletons and animation channels.
async function loadRig(path) {
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {prepareAsset}=await import('../src/view/models.js');
  const raw=await readFile(new URL('../src/assets/'+path+'.glb',import.meta.url));
  const offset=20+raw.readUInt32LE(12);
  const json=JSON.parse(raw.subarray(20,offset));
  delete json.images;
  delete json.textures;
  json.materials=json.materials?.map(()=>({}));
  const header=Buffer.from(raw.subarray(0,20));
  const clean=JSON.stringify(json);
  const chunk=Buffer.from(clean.padEnd(Math.ceil(clean.length/4)*4));
  header.writeUInt32LE(chunk.length,12);
  header.writeUInt32LE(header.length+chunk.length+raw.length-offset,8);
  const data=Buffer.concat([header,chunk,raw.subarray(offset)]);
  return prepareAsset(await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),''));
}

test('soldiers change clothes on patrol, use period equipment, and clean up between attacks',async()=>{
  const {Scene}=await import('three');
  const {createBattleView}=await import('../src/settlement/battle-view.js');
  const files=['forest/hero','forest/guardian','forest/keeper','forest/warden','forest/sentry','settlement/workAnimations'];
  for(const [era,style] of Object.entries(raidStyles)){
    files.push('westwatch/'+era+'Watch');
    if(era!=='medieval')for(const key of [style.equipment,...style.foes])files.push('westwatch/'+key);
  }
  const assets=Object.fromEntries(await Promise.all(files.map(async f=>[f.split('/')[1],await loadRig(f)])));
  const scene=new Scene(),s=newRealm();
  const draw=createBattleView(scene,assets,()=>0,()=>null,{matches:false});
  for(const [era,style] of Object.entries(raidStyles)) {
    s.buildings[0].era=era;
    draw(s);
    const hat=scene.getObjectByName('Headwear');
    assert.equal(hat.children[0].geometry,assets[era+'Watch'].scene.getObjectByName('Headwear').children[0].geometry);
    assert.equal(scene.getObjectByName('Knight_Helmet').visible,era==='medieval');
    assert.equal(scene.getObjectByName('1H_Sword').visible,era==='medieval');
    if(era!=='medieval')assert.ok(scene.getObjectByName(style.equipment));
    s.realm.raid={era,start:0,ids:['watch-0','watch-1'],count:2,foes:style.foes,resolved:false};
    for(const t of [0,10,10.45,10.74,11.5,20,24]) {
      s.time=t;
      s.realm.raid.resolved=t>=22;
      draw(s);
      scene.updateMatrixWorld();
      scene.traverseVisible(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)));
    }
    s.realm.raid=null;
    draw(s);
    assert.equal(scene.children.filter(c=>c.visible).length,2);
  }

  const ids=['vale','rune','orla'];
  s.realm.people=Object.fromEntries(ids.map(id=>[id,{sector:'watch',rest:0,gear:{}}]));
  s.time=10.5;
  for(const [era,style] of Object.entries(raidStyles)){
    s.realm.raid={era,start:0,ids,count:2,foes:style.foes,resolved:false};
    for(const weapon of [null,'briar','surf','ember']){
      s.realm.people.vale.gear.weapon=weapon;
      draw(s);
      let tips=0;
      scene.traverseVisible(n=>{
        if(n.userData.chargePoint)tips++;
        assert.ok(!/^(Knife|1H_Sword|2H_Staff)/.test(n.name));
        if(style.equipment)assert.notEqual(n.name,style.equipment);
      });
      assert.equal(tips,ids.length);
    }
  }
});
