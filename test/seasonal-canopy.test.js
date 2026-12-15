import {test} from 'node:test';
import assert from 'node:assert/strict';
import { canopyAt, canopyDuration, seasonVisual, treeSeasonKey } from '../src/settlement/seasonal-canopy.js';
import { seasonLength } from '../src/settlement/seasons.js';
import { decodeSettlement, newSettlement, stepSettlement } from '../src/settlement/simulation.js';
import { incidentTiming, townIncidents } from '../src/settlement/town-incidents.js';
import { snowCoverScale } from '../src/settlement/town-incident-scene.js';

const length=seasonLength(), row=['summer','autumn','winter','spring'];
const state=(season,age)=>({...newSettlement(),season,seasonAt:length*row.indexOf(season),time:length*row.indexOf(season)+age});
const keys=Array.from({length:32},(_,i)=>treeSeasonKey(i*12.18-80,i*2.66-36));
const stages=(season,age,name)=>keys.map(k=>canopyAt(seasonVisual(state(season,age)),k,name));

test('real settlement rollover holds summer foliage, then staggers autumn; no scene-wide swap',()=>{
  const town=state('summer',length-.02);
  const before=keys.map(key=>canopyAt(seasonVisual(town),key));
  stepSettlement(town,.03);
  assert.equal(town.season,'autumn');
  assert.deepEqual(keys.map(key=>canopyAt(seasonVisual(town),key)),before);
  const mid=stages('autumn',32);
  assert.ok(mid.some(x=>x.leaves===1));
  assert.ok(mid.some(x=>x.leaves>0&&x.leaves<1));
  assert.ok(mid.some(x=>x.leaves<.20));
  assert.ok(mid.some(x=>x.colour===1)&&mid.some(x=>x.colour<1));
  assert.ok(stages('autumn',canopyDuration).every(x=>x.leaves===0));
  assert.ok(stages('winter',0).every(x=>x.leaves===0));
});
test('canopy loss and return are monotonic per tree, and conifers keep their needles',()=>{
  for(const season of ['autumn','spring']){
    let old=stages(season,0);
    for(let i=1;i<=canopyDuration+10;i++){
      const now=stages(season,i);
      assert.ok(now.every((v,j)=>season==='autumn'?v.leaves<=old[j].leaves:v.leaves>=old[j].leaves));
      old=now;
    }
  }
  const growth=stages('spring',29);
  assert.ok(growth.some(x=>x.leaves>0&&x.leaves<1));
  assert.ok(growth.some(x=>x.bloom>0)&&growth.some(x=>x.bloom===0));
  for(const season of row)for(const age of [0,28,60,380,599.9]){
    assert.ok(stages(season,age,'pine').every(x=>x.leaves===1&&x.bloom===0));
  }
  assert.ok(stages('spring',599.9).every(x=>x.bloom<.001));
});
test('the same saved mark resumes at exactly the same phase; elapsed wall time is irrelevant',()=>{
  const now=state('autumn',31.624);
  const restored=decodeSettlement(JSON.stringify(now));
  assert.deepEqual(seasonVisual(restored),seasonVisual(now));
  assert.deepEqual(keys.map(k=>canopyAt(seasonVisual(restored),k)),keys.map(k=>canopyAt(seasonVisual(now),k)));
  const legacy={...state('summer',371),version:8};
  delete legacy.season;delete legacy.seasonAt;
  const initial=seasonVisual(decodeSettlement(JSON.stringify(legacy)));
  assert.equal(initial.from,'summer');
  assert.equal(initial.to,'summer');
  assert.equal(initial.blend,1);
});
test('lighting and dusting begin at the old seasonal look, and weather adds/removes only its share',()=>{
  assert.deepEqual(row.map(s=>seasonVisual(state(s,0)).from),['summer','summer','autumn','winter']);
  assert.equal(seasonVisual(state('winter',0)).snow,0);
  assert.ok(seasonVisual(state('winter',24)).snow>0&&seasonVisual(state('winter',24)).snow<1);
  assert.equal(seasonVisual(state('spring',0)).snow,1);
  assert.equal(seasonVisual(state('spring',canopyDuration)).snow,0);
  const specification=townIncidents.coldSnap,duration=specification.duration;
  const transition=duration*incidentTiming.recoveryStart;
  const winter=state('winter',18),base=seasonVisual(winter).snow;
  const before={spec:specification,elapsed:transition-.001,recovering:false};
  const after={spec:specification,elapsed:transition,recovering:true};
  assert.equal(seasonVisual(winter,before).storm,seasonVisual(winter,after).storm);
  assert.equal(seasonVisual(winter,{spec:specification,elapsed:duration,recovering:true}).storm,0);
  assert.equal(seasonVisual(winter,after).snow,base);
  assert.equal(snowCoverScale({seasonSnow:base,kind:'coldSnap',recovering:true,elapsed:duration,duration}),base);
});
