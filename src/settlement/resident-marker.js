// Projected local avatar head -> a fixed-size HUD star. Keep its lower point
// just above the head, even when the overview camera is zoomed far out.
export function residentMarkerScreen(point,width,height){
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||!Number.isFinite(point.z)||
    point.z< -1||point.z>1||width<=0||height<=0)return null;
  const x=(point.x+1)*width/2,y=(1-point.y)*height/2-12;
  // Never put the star halfway outside the visible screen.
  if(x<12||x>width-12||y<12||y>height-12)return null;
  return {x,y};
}
