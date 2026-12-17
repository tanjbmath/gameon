import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDungeon,stepDungeon,advanceDungeon,claimDungeon,validateDungeon,floorCount} from '../src/settlement/dungeon.js';
import {boltEnd,expanseSafe,stance} from '../src/settlement/dungeon-expanse.js';
const hero={id:'vale',hero:true,name:'Vale',power:4,guard:2};
const companion={id:'moss',name:'Moss',power:1,guard:2};
const run=(seed,index=0)=>createDungeon({seed,index,format:2,party:[hero,companion]});
const resume=d=>JSON.parse(JSON.stringify(d));

test('all routes are reproducible, bigger, populated and roll four to seven floors',()=>{
  const lengths=new Set();
  for(let seed=0;seed<56;seed++)for(let index=0;index<3;index++){
    const d=run(seed,index);
    assert.deepEqual(d,run(seed,index));
    lengths.add(floorCount(d));
    const total=floorCount(d);
    for(let floor=1;floor<=total;floor++){
      assert.ok(d.map.width>=30&&d.map.depth>=40);
      assert.ok(d.enemies.length>=8&&d.enemies.length<=14);
      assert.equal(d.enemies.filter(e=>e.boss).length,floor===total?1:0);
      assert.ok(d.enemies.every(e=>expanseSafe(e,d.map,e.r)));
      assert.ok(d.party.every(p=>expanseSafe(p,d.map,p.r)));
      assert.ok(validateDungeon(d));
      for(const e of d.enemies)e.hp=0;
      stepDungeon(d,.02);
      if(floor<total)assert.ok(advanceDungeon(d));
    }
    assert.ok(claimDungeon(d));assert.equal(claimDungeon(d),null);
  }
  assert.deepEqual([...lengths].sort(),[4,5,6,7]);
});

function faceOne(kind){
  const d=run(1);
  const e=d.enemies.find(e=>e.kind===kind);
  assert.ok(e);
  for(const p of d.enemies)if(p!==e)p.hp=0;
  d.party[1].hp=0;
  const h=d.party[0];
  Object.assign(h,{x:0,z:7,cooldown:20});
  Object.assign(e,{x:0,z:1,awake:true});
  return {d,e,h};
}

test('a rush locks its lane, persists over reload, and can be dodged',()=>{
  const {d,e,h}=faceOne('charger');
  const hp=h.hp;
  stepDungeon(d,.02);
  assert.equal(e.tell.kind,'rush');
  assert.equal(e.tell.left,stance.rush.windup);
  assert.ok(validateDungeon(d));
  const save=resume(d);
  stepDungeon(d,1,{x:1});stepDungeon(save,1,{x:1});
  assert.deepEqual(save,d);
  assert.equal(h.hp,hp);
  assert.ok(e.z>1);
  for(let i=0;i<8;i++){stepDungeon(d,.06);assert.ok(validateDungeon(d));}
});

test('bolts travel before damage; hex strikes the marked spot instead of homing',()=>{
  {
    const {d,e,h}=faceOne('spitter');const hp=h.hp;
    stepDungeon(d,.02);assert.equal(e.tell.kind,'bolt');
    stepDungeon(d,.68);
    assert.equal(h.hp,hp);assert.equal(d.projectiles.length,1);
    const clone=resume(d);assert.ok(validateDungeon(clone));
    stepDungeon(d,.7);stepDungeon(clone,.7);assert.deepEqual(clone,d);
    assert.ok(h.hp<hp);assert.equal(d.projectiles.length,0);
  }
  {
    const {d,e,h}=faceOne('hexer');const hp=h.hp;
    stepDungeon(d,.02);assert.equal(e.tell.kind,'hex');
    assert.deepEqual([e.tell.x,e.tell.z],[h.x,h.z]);
    stepDungeon(d,.66,{x:1});stepDungeon(d,.45);
    assert.equal(h.hp,hp);
    assert.ok(d.effects.some(e=>e.kind==='hex-impact'));
  }
});

test('a moving sword strike reloads at the same pose and lands exactly once',async()=>{
  const {attackPose,clipPhase}=await import('../src/settlement/dungeon-motion.js');
  const {d,e,h}=faceOne('charger');
  Object.assign(e,{z:3,hp:1,cooldown:10});
  h.cooldown=0;
  stepDungeon(d,.02);
  stepDungeon(d,.1,{x:1});
  assert.equal(e.hp,1);
  assert.equal(h.windup.targetId,e.id);
  assert.equal(h.facing,Math.atan2(e.x-h.x,e.z-h.z));
  const name='1H_Melee_Attack_Slice_Diagonal';
  const phase=clipPhase(attackPose(h),name);
  assert.ok(phase>0&&phase<.4);
  assert.ok(validateDungeon(d));
  const saved=resume(d);
  assert.deepEqual(attackPose(saved.party[0]),attackPose(h));
  for(const change of [{left:9},{targetId:'ghost'}]){
    const invalid=resume(d);
    Object.assign(invalid.party[0].windup,change);
    assert.equal(validateDungeon(invalid),false);
  }
  for(const run of [d,saved])stepDungeon(run,.12,{x:1});
  assert.deepEqual(resume(d),resume(saved));
  assert.equal(clipPhase(attackPose(h),name),.4);
  assert.equal(e.hp,0);
  assert.equal(h.chargeHits,1);
  assert.equal(d.effects[0].targetId,e.id);
  assert.equal(d.phase,'fight');
  assert.ok(validateDungeon(d));
  stepDungeon(d,.4);
  assert.equal(h.chargeHits,1);
  assert.equal(d.phase,'exit');
  assert.ok(validateDungeon(d));
});

test('a target lost during preparation awards neither damage nor charge',()=>{
  const {d,e,h}=faceOne('charger');
  h.cooldown=0;
  Object.assign(e,{z:3,cooldown:10});
  stepDungeon(d,.02);
  assert.ok(h.windup);
  e.z=-3;
  stepDungeon(d,.24);
  assert.equal(h.windup,undefined);
  assert.equal(h.chargeHits??0,0);
  assert.equal(e.hp,e.maxHp);
  assert.equal(d.effects.length,0);
});

test('a swarm swipe commits to the marked spot, allowing a sidestep',()=>{
  const {d,e,h}=faceOne('swarm');
  e.z=6;
  stepDungeon(d,.02);
  assert.equal(e.tell.kind,'swipe');
  assert.ok(validateDungeon(d));
  const still=resume(d);
  stepDungeon(d,.42,{x:1});
  assert.equal(h.hp,h.maxHp);
  stepDungeon(still,.42);
  assert.ok(still.party[0].hp<h.maxHp);
  assert.equal(still.effects.length,1);
});

test('the entire bolt path is telegraphed and stops at cover or range',()=>{
  const {d,e,h}=faceOne('spitter');
  stepDungeon(d,.02);
  const end=boltEnd(d.map,e.tell);
  assert.ok(end.z>h.z+1);
  const blocked=boltEnd({...d.map,obstacles:[{x:0,z:5,r:1}]},e.tell);
  assert.ok(blocked.z<4-stance.bolt.width && blocked.z>3.7);
  stepDungeon(d,.7,{x:1});
  const [shot]=d.projectiles;
  assert.ok(Math.abs(shot.z+shot.dz*shot.left-end.z)<1e-6);
  assert.ok(validateDungeon(d));
  stepDungeon(d,1);
  stepDungeon(d,.2);
  assert.equal(d.projectiles.length,0);
  assert.equal(h.hp,h.maxHp);
});

test('a companion targets another foe when the hero has a lethal strike lined up',()=>{
  const {d,e,h}=faceOne('charger');
  const ally=d.party[1],other=d.enemies.find(a=>a.kind==='swarm');
  Object.assign(ally,{x:1,z:7,hp:ally.maxHp});
  h.cooldown=0;
  Object.assign(e,{z:5,hp:1});
  Object.assign(other,{x:2,z:5,hp:other.maxHp});
  stepDungeon(d,.02);
  assert.equal(h.windup.targetId,e.id);
  assert.equal(ally.windup.targetId,other.id);
  assert.ok(validateDungeon(d));
  stepDungeon(d,.24);
  assert.equal(e.hp,0);
  assert.ok(other.hp<other.maxHp);
  assert.equal(h.chargeHits,1);
});
