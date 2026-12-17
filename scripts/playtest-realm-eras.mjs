// One-second steps at 1× with the ordinary free budget. Skip walking only
// for batch runs. Pass --walk to include navigation and all work animations.
import {newRealm,townLife,decodeRealm,projectCost} from '../src/settlement/realm.js';
import {forestProgress,townSpaceProgress,districtEras,eraEntry,districtEnteredEra} from '../src/settlement/progression.js';
import {placementProblem} from '../src/settlement/layout.js';
import {chapters} from '../src/settlement/realm-idle.js';
import {modernDiscoveries} from '../src/settlement/modern-discoveries.js';
import {spaceLandmarks} from '../src/settlement/space-landmarks.js';
import {sectors} from '../src/settlement/definitions.js';
import {nextConversion} from '../src/settlement/simulation.js';
import assert from 'node:assert/strict';

const args=process.argv.slice(2),walk=args.includes('--walk');
const seeds=args.filter(x=>!x.startsWith('--')).map(Number);
const hours=t=>Math.round(t/36)/100;
const original=Math.random;
try{
  for(const seed of seeds.length?seeds:[11,29,73]){
    let n=seed;
    const rng=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/2**32);
    Math.random=rng;
    const s=newRealm(rng),game=townLife(s,rng),r=s.realm,ids=Object.keys(s.districts);
    if(!walk)game.village.step=()=>{};
    const first={},special=new Set(),blocked={gold:0,materials:0,crew:0,prerequisites:0,land:0};
    for(let t=1;t<=64*3600;t++){
      const completed=game.step(1);
      for(const {pose} of completed){
        const {era,sector,kind}=pose;
        if(modernDiscoveries[kind]||spaceLandmarks[kind])special.add(kind);
        if(!first.forest&&forestProgress(s).ready)first.forest=hours(t);
        if(era&&!first[era]){
          assert.ok(t>=chapters[era]&&sector==='education');
          if(era==='medieval')assert.ok(forestProgress(s).ready);
          if(era==='space')assert.ok(townSpaceProgress(s).ready);
          first[era]=hours(t);
          console.log(seed,era,first[era],s.buildings.length,'sites');
        }
        if(!pose.id.startsWith('building-'))continue;
        assert.equal(placementProblem(pose,s.buildings.filter(p=>p.id!==pose.id),s.ownedPlots,s.reserveTiers),'');
      }
      if(t%60===0)for(const id of ids){
        if(s.jobs.some(j=>j.pose.sector===id))continue;
        const stock=r.budgets[id].stock,cost=projectCost(s,id);
        const next=districtEras.find(era=>!districtEnteredEra(s,id,era));
        if(stock.gold<cost.gold)blocked.gold++;
        else if(stock.lumber<cost.lumber||stock.stone<cost.stone)blocked.materials++;
        else if(s.jobs.length>=game.crewSlots())blocked.crew++;
        else if(next&&chapters[next]<=t&&!eraEntry(s,id,next).allowed)blocked.prerequisites++;
        else if(game.noSite.has(id)&&!nextConversion(s,id)&&sectors[id].developments.some(kind=>!s.buildings.some(p=>p.kind===kind)))blocked.land++;
      }
      if(t%3600===0){
        game.village.snapshot();
        decodeRealm(JSON.stringify(s));
        if(t%21600===0)console.log(seed,t/3600,'hours',s.buildings.length,'sites',special.size,'discoveries');
      }
    }
    console.log(JSON.stringify({seed,walk,first,blockedDistrictMinutes:blocked,discoveries:special.size,space:townSpaceProgress(s).goals}));
    assert.ok(first.space);
  }
} finally {Math.random=original;}
