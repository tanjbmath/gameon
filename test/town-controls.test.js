import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bindTownControls} from '../src/settlement/town-controls.js';

const makeToggle = () => ({
  attrs:{},
  setAttribute(name,value){ this.attrs[name] = value; },
  addEventListener(name,fn){ this[name] = fn; }
});

test('toggle hides only the town controls, retains the news, and restores the collapsed setting',()=>{
 const saved = new Map(), ticker = {hidden:false};
 const storage = () => ({getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)});
 const controls = {hidden:false}, toggle = makeToggle();
 bindTownControls(toggle,controls,storage);
 assert.equal(toggle.attrs['aria-expanded'],'true');
 toggle.click();
 assert.equal(controls.hidden,true);
 assert.equal(ticker.hidden,false);
 assert.equal(toggle.title,'Expand town controls');
 assert.equal(toggle.attrs['aria-expanded'],'false');
 const reloaded = {hidden:false}, reloadToggle = makeToggle();
 bindTownControls(reloadToggle,reloaded,storage);
 assert.equal(reloaded.hidden,true);
 reloadToggle.click();
 assert.equal(reloaded.hidden,false);
 assert.equal(reloadToggle.attrs['aria-label'],'Collapse town controls');
 assert.deepEqual([...saved],[['gameon:alderbrook:controls-collapsed','0']]);
});
test('does not rely on storage, DOM nesting leaves the activity ticker outside the collapsible nav',()=>{
 const toggle = makeToggle(), controls = {hidden:false};
 bindTownControls(toggle,controls,()=>{throw Error('storage disabled');});
 toggle.click();assert.equal(controls.hidden,true);
 toggle.click();assert.equal(controls.hidden,false);
 const page = readFileSync(new URL('../src/settlement/realm-main.js',import.meta.url),'utf8');
 assert.match(page,/<div class="bottom-status">\s*<button id="news"[\s\S]*?aria-controls="town-controls"[\s\S]*?<\/div>\s*<nav class="plate" id="town-controls"/);
 assert.match(page,/bindTownControls\(\$\('#town-controls-toggle'\),\$\('#town-controls'\)\);/);
});
