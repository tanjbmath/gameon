import test from 'node:test';
import assert from 'node:assert/strict';
import {bindPOVTouchAction} from '../src/settlement/pov-touch-action.js';

function harness(){
  const listeners={};let presses=0,clicks=0;
  const button={hidden:false,disabled:false,addEventListener(type,fn){listeners[type]=fn;}};
  bindPOVTouchAction(button,()=>presses++);
  const dispatch=(type,options={})=>{
    const e={button:0,detail:1,pointerType:'touch',pointerId:2,preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;},stopImmediatePropagation(){this.stopped=true;},...options};
    listeners[type]?.(e);if(type==='click'&&!e.stopped)clicks++;return e;
  };
  return {button,dispatch,counts:()=>[presses,clicks]};
}
test('second touch acts immediately and only once even if a compatibility click follows',()=>{
  const h=harness();const down=h.dispatch('pointerdown',{pointerId:8,isPrimary:false});
  assert.ok(down.prevented&&down.stopped);assert.deepEqual(h.counts(),[1,0]);
  h.dispatch('click',{pointerId:8,isPrimary:false});assert.deepEqual(h.counts(),[1,0]);
  h.dispatch('pointerdown',{pointerId:9,isPrimary:false});assert.deepEqual(h.counts(),[2,0]);
});
test('mouse and keyboard still dispatch native clicks; disabled touch never acts',()=>{
  const h=harness();h.dispatch('pointerdown',{pointerType:'mouse'});h.dispatch('click',{pointerType:'mouse'});
  h.dispatch('click',{pointerType:'',detail:0});assert.deepEqual(h.counts(),[0,2]);
  h.button.disabled=true;h.dispatch('pointerdown');assert.deepEqual(h.counts(),[0,2]);
});
