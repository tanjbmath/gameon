import {taskWaypoint} from './task-waypoint.js';
import {restaurantStation,diningPoint} from './resident-restaurant.js';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// A route is a queue of forward waypoints. Never reselect a passed corner,
// and never point at an object through a rock or a locked building.
export function createRestaurantGuide(){
  let cache=null,last=null;
  function waypoint(goal,eye,walkingNav){
    if(!goal||!eye||!walkingNav)return null;
    const nav=walkingNav.foodNavigation?.()??walkingNav,stand=goal.stand,focus=goal.point;
    const key=stand.x+','+stand.z,visualKey=key+':'+focus.x+','+focus.z+':'+goal.lift;
    if(last&&last.nav===nav&&last.key===visualKey&&last.x===eye.x&&last.z===eye.z)return last.result;
    const result=value=>{last={nav,key:visualKey,x:eye.x,z:eye.z,result:value};return value;};
    if(nav.lineClear(eye,stand)){cache=null;
      // First lead to the walkable side of a solid counter or crop bed.
      // Once within interaction range, descend onto the actual object.
      return result({...taskWaypoint(gap(eye,stand)<=1.3?focus:stand,eye,goal.lift),stand,focus});
    }
    const waypoint=cache?.route[cache.index];
    if(!cache||cache.nav!==nav||cache.key!==key||(waypoint?gap(eye,waypoint)<.35||!nav.lineClear(eye,waypoint):gap(eye,cache.origin)>.25)){
      cache={nav,key,route:nav.route(eye,stand)??[],index:0,origin:{x:eye.x,z:eye.z}};
    }
    const c=cache;
    // Skip only corners that are actually visible from the current position.
    for(let i=c.route.length-1;i>c.index;i--)if(nav.lineClear(eye,c.route[i])){c.index=i;break;}
    const next=c.route[c.index];
    return result(next&&nav.lineClear(eye,next)?{...taskWaypoint(next,eye,.15),stand,focus}:null);
  }
  return {waypoint,clear(){cache=null;last=null;}};
}
export function waiterRestaurantGoal(layout,frame){
  if(!layout||!frame?.waiter)return null;
  const held=frame.orders.find(o=>o.service==='guest');
  if(held){const stand=diningPoint(layout,held.slot),table=layout.dining[held.slot===2?1:0];return {point:table,stand,lift:1.18};}
  if(frame.orders.some(o=>o.service==='pass'))return restaurantStation(layout,'serve');
  return null;
}
