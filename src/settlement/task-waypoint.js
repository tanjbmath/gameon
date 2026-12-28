import {waiterArrowPosition} from './restaurant-waypoint.js';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

// Same physical marker for every activity. Point is the actual interaction
// focus; a route step is used only when the approach is obstructed.
export function taskWaypoint(point,eye,height=.9,maxRise=4.2){
  if(!point||!eye||![point.x,point.z,eye.x,eye.z,height].every(Number.isFinite))return null;
  return {x:point.x,z:point.z,lift:height+.18+clamp((gap(point,eye)-1)*.37,0,maxRise)};
}
export function routedTaskWaypoint(focus,stand,next,eye,nav,height=.9,indoor=false){
  if(!focus||!eye)return null;
  const detour=stand&&next&&nav&&!nav.lineClear(eye,stand)&&gap(next,stand)>1.1&&gap(eye,next)>1.15;
  return {...taskWaypoint(detour?next:focus,eye,detour?.15:height,indoor?.15:4.2),stand:stand??focus,focus};
}
// The same green shape is used only for a small edge cue when the camera
// cannot show the mesh. No compass or distance numbers.
export const taskTurnMarkup='<div id="waiter-target-arrow" hidden aria-hidden="true"><svg viewBox="0 0 64 74" focusable="false"><path d="M22 5 Q22 2 26 2 H38 Q42 2 42 5 V37 H53 Q60 37 56 43 L35 70 Q32 74 29 70 L8 43 Q4 37 11 37 H22 Z" fill="#64df45" stroke="#174b25" stroke-width="4.5" stroke-linejoin="round"/><path d="M26 8 H38 V34" fill="none" stroke="#d5ffbd" stroke-width="3" stroke-linecap="round" opacity=".9"/></svg></div>';
export function createTaskTurnCue(root,marker){
  let bounds,nextMeasure=0,prevPanel=null;
  return (target,eye,project,now,panel=null)=>{
    if(!target||!eye){marker.hidden=true;return;}
    if(!bounds||now>=nextMeasure||panel!==prevPanel){
      const s=root.getBoundingClientRect(),h=root.querySelector('.pov-head').getBoundingClientRect(),p=panel?.getBoundingClientRect();
      bounds={width:s.width,height:s.height,top:h.bottom-s.top,panel:p?{left:p.left-s.left,top:p.top-s.top,bottom:p.bottom-s.top}:null};
      nextMeasure=now+250;prevPanel=panel;
    }
    const pos=waiterArrowPosition(eye,target,project,bounds);
    if(!pos){marker.hidden=true;return;}
    // Look up/down if the marker is above or below the visible scene.
    if(pos.rotation===0){const p=project(target.x,target.z,target.lift);if(p?.ny> .93){pos.rotation=180;pos.y=Math.min(bounds.height-90,bounds.top+95);}else if(p?.ny<-.93){pos.rotation=0;pos.y=bounds.height-75;}else{marker.hidden=true;return;}}
    marker.hidden=false;
    marker.style.translate=Math.round(pos.x)+'px '+Math.round(pos.y)+'px';
    marker.style.setProperty('--waiter-turn',pos.rotation+'deg');
  };
}
