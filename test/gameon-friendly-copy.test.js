import test from 'node:test';
import assert from 'node:assert/strict';
import {advise} from '../src/settlement/advisor.js';
import {visitors} from '../src/settlement/visitors.js';
import {townIncidents} from '../src/settlement/town-incidents.js';

test('Rowan keeps two short replies for each topic in every supported language',()=>{
  for(const lang of ['en','ms','zh'])for(const topic of ['agriculture','residential','entertainment','healthcare','commerce','welcome']){
    const first=advise(topic,lang,null,()=>0);
    const second=advise(topic,lang,first,()=>0);
    assert.equal(first.language,lang);
    assert.equal(second.language,lang);
    assert.notEqual(first.message,second.message);
    for(const {message} of [first,second]){
      assert.ok(message.length<125,message);
      assert.ok(!/under the weather|do wonders/.test(message));
    }
  }
});
test('visits and incidents retain their story cues in short player-facing lines',()=>{
  for(const {arrival,farewell} of Object.values(visitors)){
    assert.ok(arrival.length<90);
    assert.ok(farewell.length<90);
  }
  for(const {message,recovery} of Object.values(townIncidents)){
    assert.ok(message.length<100,message);
    assert.ok(recovery.length<105,recovery);
    assert.ok(!/skep|facilities|supplies are being secured/.test(message+' '+recovery));
  }
});
