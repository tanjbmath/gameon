import test from 'node:test';
import assert from 'node:assert/strict';
import { spruceSnowCoverage, spruceSnowVisible } from '../src/settlement/spruce-snow.js';

test('spruce stays green outside winter and the spring thaw',()=>{
  for(const mode of [0,1])for(const peak of [false,true]){
    assert.equal(spruceSnowCoverage(mode,45,[.5,.5],peak),0);
    assert.equal(spruceSnowVisible(mode,45,peak),false);
  }
});
test('snow is staggered, builds within the existing winter ramp and never grows in spring',()=>{
  for(const peak of [false,true]){
    for(const key of [[0,0],[.2,.9],[.7,.3],[1,1]]){
      assert.equal(spruceSnowCoverage(2,0,key,peak),0);
      assert.equal(spruceSnowCoverage(2,52,key,peak),1);
      assert.equal(spruceSnowCoverage(3,0,key,peak),1);
      assert.equal(spruceSnowCoverage(3,52,key,peak),0);
      for(let age=1;age<=52;age++){
        assert.ok(spruceSnowCoverage(2,age,key,peak)>=spruceSnowCoverage(2,age-1,key,peak));
        assert.ok(spruceSnowCoverage(3,age,key,peak)<=spruceSnowCoverage(3,age-1,key,peak));
      }
    }
  }
  assert.ok(spruceSnowCoverage(2,18,[0,.7])>spruceSnowCoverage(2,18,[1,.7]));
  assert.ok(spruceSnowCoverage(3,18,[0,.7])<spruceSnowCoverage(3,18,[1,.7]));
});
test('the deeper layer starts late and melts before the initial dusting',()=>{
  const key=[.6,.6];
  assert.equal(spruceSnowCoverage(2,19,key,true),0);
  assert.equal(spruceSnowVisible(2,19,true),false);
  assert.ok(spruceSnowCoverage(2,19,key)>0);
  assert.equal(spruceSnowCoverage(3,24,key,true),0);
  assert.equal(spruceSnowVisible(3,24,true),false);
  assert.ok(spruceSnowCoverage(3,24,key)>0);
});
