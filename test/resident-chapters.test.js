import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {decodeRealm,newRealm} from '../src/settlement/realm.js';
import {createResident,residentLookDefaults} from '../src/settlement/resident-profile.js';
import {setUpHome,restoreChapterKeepsakes,purchaseHomeDecoration} from '../src/settlement/resident-home.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {castleLayout,surveyCastle} from '../src/settlement/medieval-castle.js';
import {residentStoryCatalog as catalog} from '../src/settlement/resident-story-catalog.js';
import {discoverResidentChapters,chapterOpen,chapterGoal,chapterSite,activateResidentChapter,finishChapterStep,residentChapterDecor,activeResidentStory,guidedResidentStory} from '../src/settlement/resident-chapters.js';

import {startResidentJob,residentLead,abandonResidentJob} from '../src/settlement/resident-jobs.js';

function create(s=newRealm(()=>.4)){
  createResident(s,'Robin',residentLookDefaults);setUpHome(s);return s;
}
test('Forest and Medieval stories unlock from autonomous town milestones without doing earlier jobs',()=>{
  const s=create();
  s.realm.clock.active=179;assert.equal(discoverResidentChapters(s),false);
  s.realm.clock.active=180;assert.equal(discoverResidentChapters(s),true);
  assert.deepEqual(Object.keys(s.realm.residentChapters),['firstHearth']);
  s.realm.clock.active=480;assert.equal(discoverResidentChapters(s),true);
  assert.deepEqual(Object.keys(s.realm.residentChapters),['firstHearth','fair']);
  s.realm.clock.active=589;assert.equal(chapterOpen(s,'fair'),false);
  s.realm.clock.active=590;assert.equal(chapterOpen(s,'fair'),true);
  assert.equal(s.realm.residentChapters.fair.helped,false);
  s.buildings[0].era='medieval';assert.equal(discoverResidentChapters(s),true);
  assert.ok(s.realm.residentChapters.market);
  assert.equal(s.realm.residentChapters.castle,undefined);
  assert.equal(activateResidentChapter(s,'castle','crate'),false);
  assert.equal(discoverResidentChapters(s),false);
});
function medieval(){
  const s=decodeRealm(readFileSync(new URL('./fixtures/castle-medieval-town.json',import.meta.url),'utf8'));
  s.realm.clock.active=50000;
  s.realm.castle=surveyCastle(s);
  assert.ok(s.realm.castle);
  s.realm.castle.cursor=castleLayout(s.realm.castle).length-1;
  return create(s);
}
test('castle story waits for opening, then the main gate route is reachable and persists across reload',()=>{
  const s=medieval(),c=s.realm.castle;
  discoverResidentChapters(s); assert.equal(s.realm.residentChapters.castle,undefined);
  c.cursor++;
  assert.equal(discoverResidentChapters(s),true);
  const nav=heroGround(s),p=chapterSite(s,'castle',nav);
  assert.ok(p&&nav.route(nav.project({x:0,z:0}),p));
  assert.ok(activateResidentChapter(s,'castle','crate'));
  const reload=decodeRealm(JSON.stringify(s));
  assert.equal(activeResidentStory(reload),'castle');
  assert.equal(chapterGoal(reload,'castle',heroGround(reload)).label,'Raise the castle banner');
});
test('exactly ten stories per era, with all new choices working and keepsakes awarded once',()=>{
  const base=medieval();base.realm.castle.cursor++;base.realm.clock.active=64800;
  discoverResidentChapters(base);
  assert.equal(Object.values(catalog).filter(c=>c.era==='Forest').length+1,10);
  assert.equal(Object.values(catalog).filter(c=>c.era==='Medieval').length,10);
  assert.equal(Object.keys(base.realm.residentChapters).length,19);
  for(const [id,c] of Object.entries(catalog).filter(([,c])=>['Forest','Medieval'].includes(c.era))){
    for(const choice of Object.keys(c.choices)){
      const s=decodeRealm(JSON.stringify(base)),nav=heroGround(s);
      const money=[s.gold,s.lumber,s.stone,s.realm.residentWork];
      assert.ok(activateResidentChapter(s,id,choice));
      let g=chapterGoal(s,id,nav);
      assert.ok(g&&nav.route(nav.project({x:0,z:0}),g.point),id+' '+choice+' starts on reachable ground');
      assert.equal(finishChapterStep(s,id,g,{x:59,z:43},nav),null);
      if(c.choices[choice].source){
        assert.equal(finishChapterStep(s,id,g,g.point,nav)?.type,'pickup');
        assert.equal(finishChapterStep(s,id,g,g.point,nav),null);
        g=chapterGoal(s,id,nav);
      }
      assert.ok(nav.route(nav.project({x:0,z:0}),g.point));
      assert.equal(finishChapterStep(s,id,g,g.point,nav)?.type,'help');
      assert.equal(chapterGoal(s,id,nav),null);
      s.realm.clock.active+=c.seconds;
      const site=chapterSite(s,id,nav);
      assert.ok(residentChapterDecor(s,nav).some(p=>p.asset===c.choices[choice].asset&&Math.hypot(p.x-site.x,p.z-site.z)<3));
      g=chapterGoal(s,id,nav);
      assert.equal(finishChapterStep(s,id,g,g.point,nav)?.type,'reward');
      assert.equal(finishChapterStep(s,id,g,g.point,nav),null);
      assert.equal(purchaseHomeDecoration(s,'chapter-'+id),null);
      assert.equal(restoreChapterKeepsakes(s),true);
      assert.equal(restoreChapterKeepsakes(s),false);
      assert.deepEqual([s.gold,s.lumber,s.stone,s.realm.residentWork],money);
    }
  }
});
test('switching chapters preserves the earlier pickup and only one route is active',()=>{
  const s=medieval();discoverResidentChapters(s);
  const nav=heroGround(s);
  activateResidentChapter(s,'fair','wood');
  const g=chapterGoal(s,'fair',nav);
  assert.equal(finishChapterStep(s,'fair',g,g.point,nav)?.type,'pickup');
  activateResidentChapter(s,'market','crate');
  assert.equal(activeResidentStory(s),'market');
  assert.equal(s.realm.residentChapters.fair.carrying,true);
  const old=chapterGoal(s,'fair',nav);
  assert.equal(finishChapterStep(s,'fair',old,old.point,nav),null);
  assert.equal(activateResidentChapter(s,'fair',''),true);
  assert.equal(activeResidentStory(s),'fair');
  assert.equal(finishChapterStep(s,'fair',old,old.point,nav)?.type,'help');
});

test('a paid job pauses the saved story and preserves its exact next step',()=>{
  const s=medieval();discoverResidentChapters(s);
  let nav=heroGround(s);
  assert.ok(activateResidentChapter(s,'fair','wood'));
  const pickup=chapterGoal(s,'fair',nav);
  assert.equal(finishChapterStep(s,'fair',pickup,pickup.point,nav)?.type,'pickup');
  const next=chapterGoal(s,'fair',nav);
  assert.equal(guidedResidentStory(s),'fair');
  assert.ok(startResidentJob(s,'chop',residentLead(s,'industry')));
  assert.equal(guidedResidentStory(s),null);
  assert.equal(activeResidentStory(s),'fair');
  assert.equal(activateResidentChapter(s,'market','crate'),false);
  assert.equal(finishChapterStep(s,'fair',next,next.point,nav),null);
  const loaded=decodeRealm(JSON.stringify(s));nav=heroGround(loaded);
  assert.equal(guidedResidentStory(loaded),null);
  assert.equal(loaded.realm.residentChapters.fair.carrying,true);
  assert.ok(abandonResidentJob(loaded));
  assert.equal(guidedResidentStory(loaded),'fair');
  assert.deepEqual(chapterGoal(loaded,'fair',nav),next);
});

test('later eras have 10 distinct stories each; old castle-less saves get a Westwatch alternative',()=>{
 const s=create(),nav=heroGround(s),base=nav.project({x:0,z:0});
 for(const era of ['Industrial','Modern','Space'])assert.equal(Object.values(catalog).filter(c=>c.era===era).length,10);
 s.buildings[0].era='industrial';discoverResidentChapters(s);
 assert.ok(s.realm.residentChapters.castle);
 assert.ok(s.realm.residentChapters.courtyard);
 assert.ok(chapterSite(s,'castle',nav).x < -30);
 assert.ok(s.realm.residentChapters.boilerBell);
 assert.equal(s.realm.residentChapters.foundryOpen,undefined);
 assert.equal(s.realm.residentChapters.parkOpening,undefined);
 s.buildings[0].era='space';s.realm.clock.active=56*3600;discoverResidentChapters(s);
 assert.ok(s.realm.residentChapters.foundryOpen);
 assert.ok(s.realm.residentChapters.skySignal);
 assert.equal(s.realm.residentChapters.starArchive,undefined);
 s.realm.clock.active=65*3600;discoverResidentChapters(s);
 assert.ok(s.realm.residentChapters.starArchive);
 // Reach all 30 routes on the starter layout, the hardest case for fallback spots.
 for(const [id,c] of Object.entries(catalog).filter(([,c])=>Number.isInteger(c.unlock.later))){
  s.realm.residentChapters[id]={start:0,choice:null,helped:false,carrying:false,rewarded:false};
  assert.ok(activateResidentChapter(s,id,'wood'),id);
  let g=chapterGoal(s,id,nav);
  assert.ok(nav.route(base,g.point),id+' pickup reachable');
  assert.equal(finishChapterStep(s,id,g,g.point,nav).type,'pickup');
  g=chapterGoal(s,id,nav);
  assert.ok(nav.route(base,g.point),id+' hand-in reachable');
  assert.equal(finishChapterStep(s,id,g,g.point,nav).type,'help');
 }
});
