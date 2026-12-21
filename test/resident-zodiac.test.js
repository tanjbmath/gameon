import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {decodeRealm,newRealm} from '../src/settlement/realm.js';
import {residentSkills,residentWork} from '../src/settlement/resident-jobs.js';
import {homeDecor,placeHomeDecoration,purchaseHomeDecoration,setUpHome,zodiacHomeCatalog} from '../src/settlement/resident-home.js';

test('all 24 original Zodiac flower models are sold in the resident garden collection',()=>{
  const entries=Object.values(zodiacHomeCatalog);
  assert.equal(entries.length,24);
  assert.equal(entries.filter(e=>e.collection==='Chinese Zodiac').length,12);
  assert.equal(entries.filter(e=>e.collection==='Western Zodiac').length,12);
  for(const entry of entries)assert.ok(existsSync(new URL('../src/assets/fernbank/'+entry.flower+'.glb.gz',import.meta.url)),entry.flower);
});
test('buying and moving Zodiac flowers preserves personal funds, bed limits, and saved placement',()=>{
  const state=newRealm(()=>.4);setUpHome(state);const legacy=state.gold;
  const id='zodiac-rabbit',other='zodiac-pisces';
  residentWork(state).gold=240;
  Object.assign(residentWork(state).skills,Object.fromEntries(Object.keys(residentSkills).map(k=>[k,80])));
  assert.equal(placeHomeDecoration(state,id,'flowerEast'),false);
  assert.deepEqual(purchaseHomeDecoration(state,id),{paid:120});
  assert.deepEqual(purchaseHomeDecoration(state,id),{paid:0});
  assert.deepEqual(purchaseHomeDecoration(state,other),{paid:120});
  assert.equal(purchaseHomeDecoration(state,'zodiac-tiger'),null);
  assert.equal(placeHomeDecoration(state,id,'hearth'),false);
  assert.equal(placeHomeDecoration(state,id,'flowerEast'),true);
  assert.equal(placeHomeDecoration(state,id,'flowerPorch'),true);
  assert.equal(placeHomeDecoration(state,other,'flowerEast'),true);
  const restored=decodeRealm(JSON.stringify(state));
  assert.deepEqual(homeDecor(restored,'garden').map(p=>[p.id,p.slot]),[[id,'flowerPorch'],[other,'flowerEast']]);
  assert.equal(residentWork(restored).gold,0);assert.equal(restored.gold,legacy);
});
