import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDungeon,stepDungeon,advanceDungeon,claimDungeon,validateDungeon,floorCount} from '../src/settlement/dungeon.js';
import {expanseSafe,stance} from '../src/settlement/dungeon-expanse.js';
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
