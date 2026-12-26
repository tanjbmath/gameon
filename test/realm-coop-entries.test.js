import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountRealmCoopHost} from '../src/settlement/realm-coop-host.js';

class Button extends EventTarget {
  constructor(){super();this.attrs={};this.hidden=false;this.classList={toggle(){}};}
  setAttribute(key,value){this.attrs[key]=value;}
  click(){this.dispatchEvent(new Event('click'));}
}
test('town and first-person co-op buttons open the same existing session dialog',()=>{
  const town=new Button(),pov=new Button(),children=new Map();
  const dialog={open:false,opens:0,querySelector(name){if(!children.has(name))children.set(name,new Button());return children.get(name);},
    showModal(){this.open=true;this.opens++;},close(){this.open=false;}};
  const prior=globalThis.window;
  globalThis.window={addEventListener(){}};
  try{
    const host=mountRealmCoopHost({button:town,additionalButtons:[pov],dialog,statusNote:{},marker:{},view:{},state:{},village:{},hostEye:()=>null,hostHero:()=>null,isRunning:()=>true});
    assert.equal(host.visitActive(),false);
    town.click();assert.equal(dialog.open,true);assert.equal(dialog.opens,1);
    pov.click();assert.equal(dialog.opens,1);
    dialog.close();pov.click();assert.equal(dialog.open,true);assert.equal(dialog.opens,2);
    assert.equal(town.attrs['aria-label'],'Co-op');
    assert.equal(pov.attrs['aria-label'],'Co-op');
  }finally{if(prior===undefined)delete globalThis.window;else globalThis.window=prior;}
});

test('resident first-person entry uses the same co-op host and six-column town layout',()=>{
  const page=readFileSync(new URL('../src/settlement/realm-main.js',import.meta.url),'utf8');
  const css=readFileSync(new URL('../src/settlement/resident-hud.css',import.meta.url),'utf8');
  assert.match(page,/id="pov-coop"/);
  assert.match(page,/additionalButtons:\[povCoopButton\]/);
  assert.match(page,/canControl:[^\n]+!coopDialog\.open/);
  assert.match(css,/grid-template-columns:repeat\(5,minmax\(38px,44px\)\) minmax\(0,1fr\)/);
  assert.match(css,/#resident-walk\{grid-column:6;grid-row:1/);
  assert.match(css,/#pov-coop,#guest-sound\)\{width:44px/);
});
