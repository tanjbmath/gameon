import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,townLife} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {elevation,landscapeDecor} from '../src/settlement/landscape.js';
import {resourceNode} from '../src/settlement/resident-forage.js';
import {acceptedGuestPose} from '../src/settlement/realm-coop-protocol.js';
import {sceneryTop,mountainSteppingStones,trailMountain,visibleRockPatches,decodeRockPatches} from '../src/settlement/scenery-collision.js';
import {requestJump,walkVertical,footHeight} from '../src/settlement/resident-traversal.js';

test('visible mountain footholds connect to the genuine summit without crossing solid rock',()=>{
  const state=newRealm(()=>.57);townLife(state);const nav=heroGround(state);
  const m=trailMountain,c=Math.cos(m.rotation),s=Math.sin(m.rotation);
  const local=(u,v)=>({x:m.x+(c*u+s*v)*m.size,z:m.z+(-s*u+c*v)*m.size});
  const p=local(.04,.82),start=footHeight(p);
  assert.ok(nav.clear(p));assert.ok(nav.route(nav.project({x:0,z:0}),p));
  for(const target of [...mountainSteppingStones,local(.206,-.10),local(.09,-.17)]){
    assert.ok(requestJump(p));
    const stand={...p};
    for(let i=0;i<64;i++){
      const q=i<9?stand:i<39?target:p;
      const gap=Math.hypot(q.x-p.x,q.z-p.z),a=Math.min(gap,.054)/Math.max(.0001,gap);
      walkVertical(p,(q.x-p.x)*a,(q.z-p.z)*a,1/60,nav,null);
    }
    assert.ok(Math.hypot(target.x-p.x,target.z-p.z)<.12);
    assert.ok(footHeight(p)>=sceneryTop(state,target)-.12);
  }
  assert.ok(p.grounded);assert.ok(footHeight(p)>start+4);
});
test('solid shrub and rock block ground movement, grasses do not become walls, and harvested rocks stay gone in visit snapshots',()=>{
  const state=newRealm(()=>.57),nav=heroGround(state),world=landscapeDecor();
  for(const kind of ['bush','rock']){
    const item=world.find(x=>{
      const from={x:x.x+x.size*1.13,z:x.z};
      return x.name===kind&&x.size>.6&&nav.clear(x)&&nav.clear(from)
        &&sceneryTop(state,from,.19)<=elevation(from.x,from.z)+.08
        &&sceneryTop(state,x)>elevation(x.x,x.z)+.25;
    });
    assert.ok(item);
    const p={x:item.x+item.size*1.13,z:item.z,yaw:0,moving:false};
    const next={x:item.x,z:item.z,yaw:0,moving:true};
    assert.ok(nav.sceneryBlocks(p,next,elevation(next.x,next.z)+.08));
    assert.equal(acceptedGuestPose(next,p,.5,nav),null);
    if(kind==='rock'){
      const n=resourceNode(item);assert.ok(n);
      state.realm.forage={bag:{logs:2,stone:5},patches:{[n.id]:{hits:3,until:state.time+120,loot:true}}};
      assert.ok(!nav.sceneryBlocks(p,next,elevation(next.x,next.z)+.26));
      const snapshots=visibleRockPatches(state);assert.equal(snapshots.length,1);assert.equal(snapshots[0].length,3);
      const patches=decodeRockPatches(snapshots,state.time);assert.deepEqual(patches[n.id],{hits:3,until:state.time+120,loot:false});
      assert.deepEqual(decodeRockPatches([['not-a-prop',3,state.time+120]],state.time),{});
    }
  }
  const grass=world.find(p=>p.name==='grass'&&nav.clear(p)&&!Number.isFinite(sceneryTop(state,p)));
  assert.ok(grass);
});
test('shared scenery carries visible host tree and grass changes without inventory or loot',()=>{
 const s=newRealm(()=>.4),nodes=landscapeDecor().map(resourceNode).filter(Boolean);
 const tree=nodes.find(n=>n.type==='tree'),grass=nodes.find(n=>n.type==='grass');assert.ok(tree&&grass);
 s.realm.forage={bag:{logs:993,stone:991},patches:{[tree.id]:{hits:2,until:s.time+300,loot:true},[grass.id]:{hits:1,until:s.time+45,loot:false}}};
 const frame=visibleRockPatches(s),decoded=decodeRockPatches(frame,s.time);
 assert.equal(frame.length,2);assert.deepEqual(decoded[tree.id],{hits:2,until:s.time+300,loot:false});assert.deepEqual(decoded[grass.id],{hits:1,until:s.time+45,loot:false});assert.doesNotMatch(JSON.stringify(frame),/993|991|bag|loot/);
});
