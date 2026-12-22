import test from 'node:test';
import assert from 'node:assert/strict';
import {residentMarkerScreen} from '../src/settlement/resident-marker.js';

test('resident star stays twelve pixels above its projected head on every view size',()=>{
  for(const [w,h] of [[320,640],[844,390],[1440,900]]){
    const a=residentMarkerScreen({x:0,y:0,z:0},w,h);
    assert.deepEqual(a,{x:w/2,y:h/2-12});
    const b=residentMarkerScreen({x:.3,y:-.2,z:.2},w,h);
    assert.ok(b.x>a.x&&b.y>a.y);
  }
});
test('resident star is hidden beyond the camera clip or screen border',()=>{
  for(const p of [null,{x:NaN,y:0,z:0},{x:0,y:0,z:-2},{x:0,y:0,z:2},{x:1,y:0,z:0},{x:-1,y:0,z:0},{x:0,y:1,z:0}])
    assert.equal(residentMarkerScreen(p,320,640),null);
});
