import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm} from '../src/settlement/realm.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {heroGround,moveHero} from '../src/settlement/hero-pov.js';
import {canopyObstacles,hasWalkThroughCanopy} from '../src/settlement/hero-canopies.js';

const s=newRealm(()=>.8),camp=s.buildings.find(p=>p.id==='green');
assert.ok(camp);
const spot=(p,x,z)=>({x:p.x+Math.cos(p.angle)*x+Math.sin(p.angle)*z,z:p.z-Math.sin(p.angle)*x+Math.cos(p.angle)*z});
test('the old full footprint blocked the open tent; the hero can now cross both ways without a door',()=>{
  assert.equal(makeNavigation(s.buildings,s.ownedPlots,.36).clear(camp),false);
  for(const kind of ['camp','festivalTent','storyPavilion']){
    const p={...camp,kind,finish:1,level:3,angle:Math.PI/5};
    const nav=heroGround({...s,buildings:[p]});
    for(const sign of [-1,1]){
      const eye={...spot(p,0,sign*3.1),yaw:p.angle+(sign===1?Math.PI:0)};
      for(let i=0;i<26;i++)moveHero(eye,{x:0,z:-1},.075,nav);
      const target=spot(p,0,-sign*3.1);
      assert.ok(Math.hypot(eye.x-target.x,eye.z-target.z)<.64,kind);
    }
    for(const post of canopyObstacles(p).slice(0,4))assert.equal(nav.clear(post),false,kind);
  }
});
test('posts, the original camp crate, and the pavilion bench remain solid',()=>{
  assert.equal(heroGround(s).clear(spot(camp,1.7,1.1)),false);
  const story={...camp,id:'a-story-pavilion',kind:'storyPavilion',angle:1.3};
  assert.equal(heroGround({...s,buildings:[story]}).clear(spot(story,-1.62,1.25)),false);
});
test('different era models, booths, and unfinished scaffolding are not opened by this change',()=>{
  for(const era of ['medieval','industrial','modern','space']){
    const next={...camp,era};
    assert.equal(hasWalkThroughCanopy(next),false,era);
    assert.equal(heroGround({...s,buildings:[next]}).clear(next),false,era);
  }
  const booth={...camp,kind:'market'};
  assert.equal(heroGround({...s,buildings:[booth]}).clear(booth),false);
  assert.equal(heroGround({...s,buildings:[],jobs:[{pose:camp,upgrade:false}]}).clear(camp),false);
});
