import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {heroes} from '../src/settlement/realm.js';
import {awardGear,gearItems,gearStats,starterWeapons,rollGear,validateHeroGear,equipGear} from '../src/settlement/hero-gear.js';
import {fitHeroGear} from '../src/settlement/hero-gear-view.js';
import {heroGearMarkup,handleGearAction} from '../src/settlement/hero-gear-ui.js';

test('equipment is individual, bounded, survives JSON and cannot be changed on a trip',()=>{
  const vale={rest:0},orla={rest:0},s={time:0,realm:{people:{vale,orla}}};
  assert.ok(validateHeroGear(vale));
  const click=()=>handleGearAction(s,{dataset:{id:'vale',item:'ember'}});
  assert.equal(click(),false);
  assert.equal(awardGear(vale,'__proto__'),false);
  assert.ok(awardGear(vale,'ember'));
  assert.equal(awardGear(vale,'ember'),false);
  assert.ok(click());
  assert.equal(gearStats(orla).power,0);
  assert.ok(awardGear(vale,'reef')&&equipGear(vale,'reef'));
  assert.equal(gearStats(vale).guard,2);
  assert.equal(gearStats(vale).effect,'splash');
  assert.equal(gearStats(vale).weaponClass,'sword');
  s.realm.trip={ids:['vale']};
  assert.equal(click(),false);
  assert.match(heroGearMarkup('vale',vale,true),/aria-pressed="true" disabled/);
  assert.deepEqual(gearStats(JSON.parse(JSON.stringify(vale))),gearStats(vale));
  assert.ok(validateHeroGear(vale));
  for(const patch of [{weapon:'reef'},{armor:'dusk'},{bag:['reef','reef']},{weapon:'__proto__'}])
    assert.equal(validateHeroGear({gear:{...vale.gear,...patch}}),false);
  s.realm.trip=null;
  assert.ok(click());
  assert.equal(gearStats(vale).power,0);
});
test('biome rolls are repeatable and only drop the intended pair or resources',()=>{
  for(const [theme,pair] of Object.entries({forest:['briar','glade'],cave:['ember','dusk'],beach:['surf','reef']})){
    const rolls=Array.from({length:1000},(_,i)=>rollGear(i,theme));
    assert.deepEqual(new Set(rolls),new Set([null,...pair]));
    assert.ok(rolls.filter(Boolean).length<300);
    rolls.forEach((item,i)=>assert.equal(rollGear(i,theme),item));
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
test('all three real rigs swap readable weapon meshes while preserving the original props',async()=>{
  for(const [id,h] of Object.entries(heroes)){
    const {scene}=await loadRig('forest/'+h.model),p={};
    const hand=scene.getObjectByName('handslotr');
    const native=hand.children.find(n=>n.isMesh);
    fitHeroGear(scene,p,id);
    assert.ok(scene.getObjectByName('head').getObjectByName('Regalia'));
    assert.equal(native.visible,false);
    const starter=hand.getObjectByName('Regalia').geometry;
    assert.ok(starterWeapons[id].weaponClass);
    for(const key of Object.keys(gearItems)){
      awardGear(p,key);
      equipGear(p,key);
      fitHeroGear(scene,p,id);
      fitHeroGear(scene,p,id);
      assert.equal(hand.children.filter(n=>n.name==='Regalia').length,1);
      assert.equal(native.visible,false);
    }
    assert.ok(scene.getObjectByName('chest').getObjectByName('Regalia'));
    equipGear(p,p.gear.weapon);
    fitHeroGear(scene,p,id);
    assert.equal(hand.getObjectByName('Regalia').geometry,starter);
    assert.ok(hand.children.includes(native));
    assert.equal(native.visible,false);
  }
});
