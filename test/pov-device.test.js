import test from 'node:test';
import assert from 'node:assert/strict';
import {usesTouchPOV,showRotatePrompt} from '../src/settlement/pov-device.js';

test('touch phones and tablets use split controls without mistaking a Mac trackpad for an iPad',()=>{
  assert.equal(usesTouchPOV({pointer:'mouse',coarse:false,platform:'Win32'}),false);
  assert.equal(usesTouchPOV({platform:'MacIntel',touchPoints:0}),false);
  assert.equal(usesTouchPOV({platform:'MacIntel',touchPoints:5}),true);
  assert.equal(usesTouchPOV({agent:'Mozilla/5.0 (Linux; Android 14)',pointer:'mouse'}),true);
  assert.equal(usesTouchPOV({pointer:'touch',platform:'Win32'}),true);
  assert.equal(usesTouchPOV({coarse:true}),true);
});
test('only portrait touch sessions show rotation guidance and can dismiss it',()=>{
  assert.equal(showRotatePrompt({touch:true,portrait:true,continued:false}),true);
  assert.equal(showRotatePrompt({touch:true,portrait:false,continued:false}),false);
  assert.equal(showRotatePrompt({touch:true,portrait:true,continued:true}),false);
  assert.equal(showRotatePrompt({touch:false,portrait:true,continued:false}),false);
});
