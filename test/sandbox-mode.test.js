import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newRealm,decodeRealm} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {startLanding,chooseLandingPath} from '../src/settlement/resident-landing.js';
import {createRestaurant,restaurantLayout} from '../src/settlement/resident-restaurant.js';
const src=name=>readFileSync(new URL('../src/settlement/'+name+'.js',import.meta.url),'utf8');

test('sandbox resident and visitor entry points never create or update quest navigation',()=>{
  const host=src('realm-main'),guest=src('realm-coop-guest'),view=src('view');
  for(const code of [host,guest,view]){
    assert.doesNotMatch(code,/createTaskTrail(Route|Art)|setTaskWaypoint\(|setWaiterWaypoint\(|makeJobRoute\(|createRestaurantGuide\(/);
  }
  assert.doesNotMatch(host,/data-act="journal"|pov-story-journal|landingJournal\(|discoverResidentChapters\(|startLanding\(|offerTownStory\(|startParcelFavor\(|finishLanternFavor\(/);
  assert.match(host,/function townHistory\(/);
  assert.match(host,/case 'town-history'/);
  assert.match(host,/function useRestaurant\(/);
  assert.match(host,/startResidentJob\(/);
  assert.match(host,/takeForageAction\(/);
  assert.match(host,/castRiverLine\(/);
  assert.match(host,/mountResidentHomeMenu\(/);
  assert.match(host,/case 'accept-job'/);
  assert.match(host,/townFrontier\.watchResidents\(/);
  assert.match(guest,/serviceTargets\(/);
  assert.match(guest,/Serve '\+held\.customer/);
  assert.doesNotMatch(src('lantern-view'),/lanternPhase\(|lanternIsLit\(/);
});

test('legacy story, inventory and personal gold stay decode-compatible; restaurant is independent',()=>{
  const s=newRealm(()=>.5);s.realm.residentCreated=true;
  const nav=heroGround(s);
  assert.ok(startLanding(s,nav));
  assert.ok(chooseLandingPath(s,'flowers'));
  s.realm.residentStory='landing';
  s.realm.residentWork={gold:785,job:null,skills:{industry:4}};
  const loaded=decodeRealm(JSON.stringify(s));
  assert.equal(loaded.realm.residentWork.gold,785);
  assert.equal(loaded.realm.residentWork.skills.industry,4);
  assert.deepEqual(loaded.realm.landing,s.realm.landing);
  assert.equal(loaded.realm.residentStory,'landing');
  assert.ok(restaurantLayout(loaded));
  const chef=createRestaurant(loaded,()=>.5);
  chef.tick(loaded.time,true);
  assert.ok(chef.orders.length>=1);
});
