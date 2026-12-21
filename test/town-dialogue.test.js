import test from 'node:test';
import assert from 'node:assert/strict';
import {createTownTalk,dialogueLines} from '../src/settlement/town-dialogue.js';
import {nearbyTownResident} from '../src/settlement/town-favor.js';

test('first-person dialogue reflects the actual phase, profession and local era',()=>{
  const farm={id:'poppy',role:'Farmer',sector:'agriculture',phase:'carry'};
  assert.match(dialogueLines(farm)[0],/sack/);
  assert.ok(dialogueLines(farm).some(line=>line.includes('barley')));
  const forge={id:'ash',role:'Builder',sector:'industry'};
  assert.ok(!dialogueLines(forge).some(line=>line.includes('machines')));
  assert.ok(dialogueLines({...forge,era:'industrial'}).some(line=>line.includes('machines')));
  assert.ok(dialogueLines({role:'unfamiliar'}).every(line=>typeof line==='string'&&line.length<130));
});

test('residents rotate lines without immediately repeating when their context changes',()=>{
  const chatter=createTownTalk(), resident={id:'poppy',role:'Farmer',sector:'agriculture'};
  const first=chatter.next(resident);
  assert.notEqual(chatter.next({...resident,phase:'carry'}),first);
  const mira={id:'mira',role:'Housekeeper'};
  assert.match(chatter.next(mira),/kettle/);
  assert.match(chatter.next(mira),/rug/);
});

test('greeting comes before the offer, and an ignored offer yields more conversation',()=>{
  const talk=createTownTalk(),p={id:'ash',role:'Builder'};
  assert.equal(talk.readyForFavor(p.id),false);
  talk.next(p);
  assert.ok(talk.readyForFavor(p.id));
  talk.madeOffer(p.id);
  assert.equal(talk.readyForFavor(p.id),false);
  for(let i=0;i<3;i++)talk.next(p);
  assert.ok(talk.readyForFavor(p.id));
});

test('an off-duty guard can speak but a sleeping resident or blocked target cannot',()=>{
  const guard={id:'watch-0',x:1,z:0,watch:true},sleep={id:'moss',x:0,z:.5};
  const state={realm:{people:{'watch-0':{name:'Finch'},moss:{name:'Moss'}}}};
  const village={people:[sleep],visual:()=>({sleeping:true})};
  const target={state,village,eye:{x:0,z:0},watch:[guard]};
  assert.equal(nearbyTownResident({...target,nav:{lineClear:()=>true}}),guard);
  assert.equal(nearbyTownResident({...target,nav:{lineClear:()=>false}}),null);
});
