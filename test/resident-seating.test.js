import test from 'node:test';
import assert from 'node:assert/strict';
import {roomSeats,reachableSeats} from '../src/settlement/resident-seating.js';
import {allTownInteriors,interiorNavigation} from '../src/settlement/town-interiors.js';
import {westwatchBuildings,westwatchObstacles} from '../src/settlement/westwatch-layout.js';
test('classroom arithmetic takes precedence over casual school seating; worktables never become seats',()=>{
  assert.equal(roomSeats(allTownInteriors.school,'school',true).length,0);
  assert.equal(roomSeats(allTownInteriors.school,'school').length,4);
  assert.equal(roomSeats(allTownInteriors.workshop,'workshop').length,0);
});
test('cathedral pews are individual usable seats accessible from the central aisle',()=>{
  const room=allTownInteriors.medCathedral,seats=roomSeats(room,'medCathedral');
  assert.equal(seats.length,8);
  const p=seats[0],eye={x:p.x+1.1,z:p.z,yaw:-Math.PI/2};
  assert.ok(reachableSeats(seats,eye,interiorNavigation(room)).some(a=>a===p));
  assert.equal(reachableSeats(seats,{...eye,seated:true},interiorNavigation(room)).length,0);
});
test('Westwatch development keeps authored centres and rank-sensitive footprints, away from main road',()=>{
  const b=westwatchBuildings;
  assert.deepEqual(b.map(a=>a.x),[-39,-34.6,-43.6]);
  assert.equal(westwatchObstacles({realm:{watch:1}}).length,1);
  assert.equal(westwatchObstacles({realm:{watch:1,training:{}}}).length,2);
  assert.equal(westwatchObstacles({realm:{watch:3}}).length,3);
  assert.ok(b.every(a=>a.z+a.d/2< -2));
  assert.ok(Math.abs(b[0].x-b[1].x)>b[0].w/2+b[1].w/2);
});
