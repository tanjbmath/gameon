import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localEntryRoute} from '../src/settlement/entry-routing.js';

const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('the Family Lodge URL offers only a local Classic redirect without scripts or storage edits',()=>{
  const html=source('family.html');
  assert.match(html,/http-equiv="refresh" content="0; url=\.\/\?classic"/);
  assert.match(html,/href="\.\/\?classic">Continue to your local village/);
  assert.doesNotMatch(html,/<script\b|localStorage|sessionStorage|firebase|Google sign-in/i);
});

test('old profile links are sanitized and open local Classic instead of importing cloud profiles',()=>{
  for(const input of ['?slot=s1&profile=private','?profile=legacy','?slot=s2','?classic&slot=s1&profile=private&look=original']){
    const route=localEntryRoute(input);
    const query=new URLSearchParams(route.search);
    assert.equal(route.mode,'classic');
    assert.equal(route.retiredProfile,true);
    assert.equal(query.has('slot'),false);
    assert.equal(query.has('profile'),false);
    assert.equal(query.has('classic'),true);
  }
  assert.equal(new URLSearchParams(localEntryRoute('?slot=s1&look=original').search).get('look'),'original');
  assert.equal(localEntryRoute('').mode,'resident');
  assert.equal(localEntryRoute('?classic').mode,'classic');
  assert.equal(localEntryRoute('?coop=visit&code=ABC123').mode,'guest');
  assert.equal(localEntryRoute('?look=original').retiredProfile,false);
  assert.match(source('src/settlement/entry.js'),/history\.replaceState/);
});

test('the active game hides the retired login and uses the untouched Classic local save namespace',()=>{
  const html=source('index.html');
  const classic=source('src/settlement/main.js');
  assert.doesNotMatch(html,/Family lodge|family-link|load-family|family\.html/i);
  assert.doesNotMatch(classic,/\.\.\/family\/|openVillage|profileStorage|family\.html|storage\.flush|showCloudSave|load-family|family-link|firebase/);
  assert.match(classic,/const storage = settlementStorage\(showSaveIssue\)/);
  assert.match(source('src/settlement/simulation.js'),/saveKey = 'lumvee-epochs:forest-settlement:v1'/);
});
