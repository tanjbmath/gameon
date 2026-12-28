import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTaskTrailRoute,createTaskTrailArt} from '../src/settlement/task-trail.js';
import {routedTaskWaypoint} from '../src/settlement/task-waypoint.js';
import {newRealm} from '../src/settlement/realm.js';
import {heroGround} from '../src/settlement/hero-pov.js';
import {restaurantLayout,restaurantStation} from '../src/settlement/resident-restaurant.js';
import {createRestaurantGuide} from '../src/settlement/restaurant-route.js';
const nav={clear:p=>Math.abs(p.x)<6&&Math.abs(p.z)<6&&!(Math.abs(p.x)<.8&&Math.abs(p.z)<1.2),lineClear(a,b){for(let i=0;i<=100;i++)if(!this.clear({x:a.x+(b.x-a.x)*i/100,z:a.z+(b.z-a.z)*i/100}))return false;return true;}};
test('indoor trail routes around fixture and disappears when task ends',()=>{
 const maker=createTaskTrailRoute(),eye={x:0,z:-3},goal={x:0,z:3},target={...goal,stand:goal};
 const route=maker(target,eye,nav,0);assert(route.complete);assert(route.points.length>2);
 for(let i=1;i<route.points.length;i++)assert(nav.lineClear(route.points[i-1],route.points[i]));
 assert.equal(maker(null,eye,nav,10),null);
});
test('routed task keeps actual interaction stand rather than aiming through object',()=>{
 const start={x:0,z:-3},stand={x:2,z:-1},focus={x:0,z:0},target=routedTaskWaypoint(focus,stand,stand,start,nav);
 const route=createTaskTrailRoute()(target,start,nav,0);assert.deepEqual(route.goal,stand);assert(route.complete);
});
test('actual outdoor chef trail uses scenery-aware route to each station, never shortcuts obstacles',()=>{
 const s=newRealm(()=>.5),n=heroGround(s),l=restaurantLayout(s),g=createRestaurantGuide(),r=createTaskTrailRoute(),start=n.project({x:3.8,z:-.48});
 for(const key of ['grain','eggs','water','mill','carrot','serve']){
 const goal=restaurantStation(l,key),target=g.waypoint(goal,start,n);assert(target,key);
 const route=r(target,start,n,performance.now());assert(route?.complete,key);
 for(let i=1;i<route.points.length;i++)assert(n.foodNavigation().lineClear(route.points[i-1],route.points[i]),key);
 }
});
test('trail is translucent depth-tested terrain-following single ribbon and destination ring, no arrow',()=>{
 const scene=new THREE.Scene(),room=new THREE.Scene(),art=createTaskTrailArt(scene,(x,z)=>z*.2);
 const route={points:[{x:0,z:0},{x:0,z:3}],goal:{x:0,z:3},complete:true};
 assert.equal(art.group.visible,false);assert(art.set(route));assert(art.ribbon.material.opacity<1);assert(art.ribbon.material.depthTest);assert(!art.ribbon.material.depthWrite);assert(art.ribbon.geometry.drawRange.count>0);
 assert(art.ring.visible);assert(Math.abs(art.ring.position.y-.695)<.001);
 assert(art.set(route,room,()=>0));assert.equal(art.group.parent,room);assert(art.set(null));assert(!art.group.visible);
});
