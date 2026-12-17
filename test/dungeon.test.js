import test from 'node:test';
import assert from 'node:assert/strict';
import {createDungeon,validateDungeon,stepDungeon,advanceDungeon,claimDungeon} from '../src/settlement/dungeon.js';

const hero={id:'vale',name:'Vale',power:4,guard:2,hero:true};
const villagers=['Finch','Dell'].map(id=>({id,name:id,power:1,guard:2,hero:false}));
const run=(index=0,party=[...villagers,hero],seed=123)=>createDungeon({index,party,seed});
const resume=d=>JSON.parse(JSON.stringify(d));

test('one hero required, zero to two unique townsfolk; no silent auto-clear at spawn',()=>{
  assert.equal(run(0,villagers),null);
  assert.equal(run(0,[hero,{...hero,id:'rune'}]),null);
  assert.equal(run(0,[hero,...villagers,{...villagers[0],id:'Joe'}]),null);
  assert.equal(run(0,[hero,villagers[0],villagers[0]]),null);
  const d=run();
  assert.equal(d.party[0].id,'vale');
  const start=resume(d.enemies);
  for(let i=0;i<60;i++)stepDungeon(d,1);
  assert.deepEqual(start,d.enemies);
  assert.equal(advanceDungeon(d),false);
  assert.equal(claimDungeon(d),null);
});

test('analogue movement bounded by walls and scenery; companions follow and fire independently',()=>{
  const d=run();
  const rock=d.map.obstacles[0], effects=new Set();
  for(let i=0;i<50;i++){
    const h=d.party[0];
    stepDungeon(d,.1,{x:rock.x-h.x,z:rock.z-h.z});
    assert.ok(Math.hypot(h.x-rock.x,h.z-rock.z)>=rock.r+h.r-1e-6);
    for(const e of d.effects)effects.add(e.kind);
  }
  assert.ok(d.party.slice(1).every(p=>p.z<6));
  assert.ok(effects.has('bolt'));
  assert.ok(effects.has('crosscut'));
  for(let i=0;i<5;i++)stepDungeon(d,1,{x:-1});
  assert.ok(d.party[0].x>=-8+d.party[0].r);
});

test('clear all themes by joystick, with a mid-combat reload, swarm, boss, and one chest',()=>{
  for (const [index,theme] of ['cave','forest','beach'].entries()) {
    let d=run(index,[{...hero,power:6,guard:6,id:'orla'},...villagers]);
    assert.equal(d.theme,theme);
    for(let floor=1;floor<=3;floor++){
      assert.equal(d.floor,floor);
      assert.equal(claimDungeon(d),null);
      if(floor===2)assert.equal(d.enemies.filter(e=>e.kind==='swarm').length,8);
      if(floor===3)assert.equal(d.enemies.filter(e=>e.boss).length,1);
      for(let i=0;i<400 && d.phase==='fight';i++){
        const input={z:d.party[0].z>-5?-1:0};
        const copy=resume(d);
        stepDungeon(d,.1,input);
        stepDungeon(copy,.1,input);
        assert.deepEqual(copy,d);
        d=copy;
        assert.ok(validateDungeon(d));
      }
      assert.ok(d.enemies.every(e=>!e.hp));
      if(floor<3){
        assert.equal(claimDungeon(d),null);
        assert.ok(advanceDungeon(d));
      }
    }
    assert.equal(d.phase,'chest');
    assert.equal(advanceDungeon(d),false);
    assert.equal(claimDungeon(d).theme,theme);
    assert.equal(claimDungeon(resume(d)),null);
  }
});

test('solo rush can fail; defeat and malformed saves never grant a chest',()=>{
  const d=run(2,[hero]);
  for(let i=0;i<500 && d.phase!=='defeat';i++){
    stepDungeon(d,.1,{z:d.party[0].z>-5?-1:0});
    if(d.phase==='exit')advanceDungeon(d);
  }
  assert.equal(d.phase,'defeat');
  assert.ok(validateDungeon(resume(d)));
  assert.equal(claimDungeon(d),null);
  assert.equal(claimDungeon({...d,phase:'chest'}),null);
  for(const patch of [{enemies:[]},{party:[]},{map:null},{phase:'chest'},{effects:[null]}]){
    assert.equal(validateDungeon({...run(),...patch}),false);
  }
});

test('gear uses distinct original attack cues and resolves area, drain and line hits',()=>{
  for(const [attack,effect] of [['nova','splash'],['vine','drain'],['tide','pierce']]){
    const d=run(0,[{...hero,gear:{attack,effect}}]);
    const h=d.party[0], [target,beside,behind]=d.enemies;
    h.hp=30;
    Object.assign(target,{x:0,z:4});
    Object.assign(beside,{x:2,z:4});
    Object.assign(behind,{x:0,z:1});
    stepDungeon(d,.01);
    assert.equal(d.effects[0].kind,{nova:'crosscut',vine:'star-bolt',tide:'guard-break'}[attack]);
    assert.equal(h.hp>30,effect==='drain');
    assert.equal(beside.hp<beside.maxHp,effect==='splash');
    assert.equal(behind.hp<behind.maxHp,effect==='pierce');
  }
});

test('hero roles and equipped classes rotate three moves deterministically through saved games',()=>{
  const cases=[
    ['vale',{},['crosscut','step-cut','sun-arc']],
    ['rune',{},['star-bolt','orbit','thorn-ring']],
    ['orla',{},['guard-break','sweep','tidal-thrust']],
    ['rune',{weapon:'ember',weaponClass:'sword'},['crosscut','step-cut','sun-arc']],
    ['orla',{weapon:'briar',weaponClass:'staff'},['star-bolt','orbit','thorn-ring']],
    ['vale',{weapon:'surf',weaponClass:'polearm'},['guard-break','sweep','tidal-thrust']],
  ];
  for(const [id,gear,sequence] of cases){
    let d=run(0,[{...hero,id,gear}]);
    // Emulate a checkpoint written before the new move fields existed.
    delete d.party[0].style;
    delete d.party[0].moveIndex;
    assert.ok(validateDungeon(d));
    for(let i=0;i<6;i++){
      const target=d.enemies[2];
      target.x=0;
      target.z=4;
      target.hp=target.maxHp;
      d.party[0].cooldown=0;
      stepDungeon(d,.01);
      assert.equal(d.party[0].move,sequence[i%3]);
      assert.equal(d.effects.at(-1).kind,sequence[i%3]);
      assert.ok(validateDungeon(d));
      d=resume(d);
    }
  }
});
