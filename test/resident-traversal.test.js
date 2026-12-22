import test from 'node:test';
import assert from 'node:assert/strict';
import {newRealm,townLife} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {footHeight,requestJump,traversalRoute,walkingHeight,walkVertical} from '../src/settlement/resident-traversal.js';

const straight=(p,n,nav,route,dx=0,dz=0,climb=0)=>{for(let i=0;i<n;i++)walkVertical(p,dx,dz,1/60,nav,route,climb);};
const make=()=>{const state=newRealm(()=>.5);townLife(state);const nav=heroGround(state);return {nav,route:traversalRoute(nav)};};
const close=(p,n)=>assert.ok(Math.abs(footHeight(p)-n)<.025,`height ${footHeight(p)} expected ${n}`);

test('land on the stone, annex and flat roof in progressively higher jumps; step off safely',()=>{
  const {nav,route}=make();const [stone,shed,roof]=route.blocks;
  const player={x:stone.x-1.01,z:stone.z};
  straight(player,30,nav,route,.057);assert.ok(player.x<stone.x-.79,'cannot walk into stone');
  for(const target of [stone,shed,roof]){
    assert.ok(requestJump(player));assert.ok(!requestJump(player),'no double jump');
    straight(player,10,nav,route);
    while(player.x<target.x-.25&&player.grounded===false)straight(player,1,nav,route,.057);
    straight(player,65,nav,route);
    close(player,target.top);assert.equal(player.grounded,true);
  }
  straight(player,55,nav,route,.057);straight(player,65,nav,route);
  close(player,walkingHeight(player.x,player.z));assert.equal(player.grounded,true);
});
test('walk up actual steps and climb the ladder only while pushing into its face',()=>{
  const {nav,route}=make();const [,shed,roof]=route.blocks;
  const player={x:shed.x,z:route.z+3.46};
  straight(player,64,nav,route,0,-.042);straight(player,18,nav,route);
  close(player,shed.top);
  const ladder=route.ladder,climber={x:ladder.x,z:ladder.z+.35};
  straight(climber,40,nav,route);close(climber,walkingHeight(climber.x,climber.z));
  straight(climber,100,nav,route,0,-.04,1);
  close(climber,roof.top);assert.equal(climber.climbing,false);
  assert.ok(climber.z<ladder.z);
  const wall={x:roof.x,z:roof.z-1.6};
  assert.ok(requestJump(wall));straight(wall,60,nav,route,0,.058);
  assert.ok(wall.z<roof.z-1.3,'cannot jump through full-height rear wall');
});
test('jump still respects permanent map boundaries including the river',()=>{
  const {nav,route}=make();let point,blocked;
  for(let x=27;x>-65;x-=.1){
    const a={x,z:8},b={x:x-.45,z:8};
    if(nav.clear(a)&&!nav.clear(b)){point=a;blocked=b;break;}
  }
  assert.ok(point);assert.ok(requestJump(point));
  straight(point,55,nav,route,-.055);
  assert.ok(nav.clear(point));assert.ok(point.x>blocked.x);
  close(point,walkingHeight(point.x,point.z));
});

test('Westwatch tower decks are physical, rank gated and retain the old Timber Lookout',()=>{
  const state=newRealm(()=>.57);townLife(state);state.realm.watch=1;
  let nav=heroGround(state),route=traversalRoute(nav);
  assert.equal(route.towers.length,1);assert.ok(route.ladder);
  state.realm.training={left:1,duration:2};state.realm.watch=2;
  nav=heroGround(state);route=traversalRoute(nav);
  assert.equal(route.towers.length,1,'no ladder for an unfinished tower');
  state.realm.watch=3;state.realm.training=null;
  nav=heroGround(state);route=traversalRoute(nav);
  assert.equal(route.towers.length,2);
  assert.ok(Math.abs(route.towers[0].x+39)>.75,'guard ladder is safely beside the existing lantern post');
  for(const t of route.towers){
    const player={x:t.x,z:t.z+.35};
    assert.ok(nav.clear(player));
    straight(player,25,nav,route);close(player,walkingHeight(player.x,player.z));
    straight(player,240,nav,route,0,-.04,1);
    close(player,t.top);assert.equal(player.grounded,true);assert.equal(player.climbing,false);
    const before={...player};straight(player,50,nav,route,.045,0);
    assert.ok(player.x<t.deck.x+t.deck.w/2-.10,'side rail prevents falling off the watch deck');
    close(player,t.top);
    Object.assign(player,before);
    straight(player,260,nav,route,0,.04,-1);
    close(player,walkingHeight(player.x,player.z));assert.equal(player.grounded,true);
    assert.equal(player.climbing,false);
  }
});
