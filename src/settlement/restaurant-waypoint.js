// Child-friendly, screen-space marker anchored to the actual restaurant
// station. No compass, numbers or extra world mesh/draw call is necessary.
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export function waiterWaypoint(layout,frame,eye){
  if(!layout||!frame?.waiter||!eye)return null;
  const held=frame.orders.find(o=>o.service==='guest'),pass=frame.orders.find(o=>o.service==='pass');
  if(!held&&!pass)return null;
  const k=layout.kitchen;
  // The delivery interaction is at the table approach. Anchor just above
  // the corresponding customer's table rather than an arbitrary waypoint.
  const table=held?layout.dining[held.slot===2?1:0]:null;
  const point=held?{x:table.x,z:table.z}:{x:k.x+1.42,z:k.z-1.32};
  const distance=Math.hypot(point.x-eye.x,point.z-eye.z);
  const height=held?1.18:1.42;
  return {...point,lift:height+.18+clamp((distance-1)*.37,0,4.2),stage:held?'deliver':'pickup'};
}
export function waiterArrowPosition(eye,target,project,viewport){
  if(!eye||!target||!viewport)return null;
  const {width,height,top=0,panel}=viewport;
  if(width<100||height<100)return null;
  const dx=target.x-eye.x,dz=target.z-eye.z;
  const angle=Math.atan2(dx,dz)-eye.yaw,bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
  const at=project(target.x,target.z,target.lift);
  const topLimit=Math.min(height-94,Math.max(64,top+62)),bottomLimit=height-65,edge=34;
  let x,y,rotation=0;
  // Only show a sideways turn cue when the actual target is out of sight.
  // Immediately revert to the floating down arrow when the camera faces it.
  if(Math.cos(bearing)<=.05||!at||!Number.isFinite(at.x)||Math.abs(at.nx)>.96){
    const right=Math.sin(bearing)>=0;x=right?width-edge:edge;y=(topLimit+bottomLimit)*.5;rotation=right?-90:90;
  }else{
    x=clamp(at.x,edge,width-edge);y=clamp(at.y,topLimit,bottomLimit);
  }
  // Keep the marker readable beside, rather than behind, the queue panel.
  if(panel&&x+30>panel.left&&y>panel.top&&y-58<panel.bottom){
    if(rotation===0)x=Math.max(edge,panel.left-35),rotation=-90;
    else y=clamp(panel.bottom+64,topLimit,bottomLimit);
  }
  return {x,y,rotation};
}
