import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visitGuestPosition} from '../src/settlement/visit-visual.js';

test('the pedlar stands beside the cart at all eight orientations',()=>{
  const visit={kind:'pedlar',x:8,z:-3};
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,{x,z}=visitGuestPosition(visit,0,a);
    const localX=Math.cos(a)*(x-visit.x)-Math.sin(a)*(z-visit.z);
    assert.ok(localX<-.92,'pedlar remains outside the cart’s .52-wide side');
    assert.ok(Math.hypot(x-visit.x,z-visit.z)<1.4,'pedlar remains inside the reserved spot');
  }
});

test('the two travellers stand beside each other and clear of their packs',()=>{
  const visit={kind:'travellers',x:3,z:7};
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,p=visitGuestPosition(visit,0,a),q=visitGuestPosition(visit,1,a);
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>1.1);
    for(const {x,z} of [p,q]){
      const forward=Math.sin(a)*(x-visit.x)+Math.cos(a)*(z-visit.z);
      assert.ok(forward>.48,'boots sit forward of their packs');
      assert.ok(Math.hypot(x-visit.x,z-visit.z)<1.4,'both guests stay inside the reserved spot');
    }
  }
});
