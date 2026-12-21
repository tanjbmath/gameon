import { buildings,buildingFinishes } from './definitions.js';
import { eraModel } from './building-eras.js';

// Only layouts using the verified, open-sided KayKit tent. Other eras and
// tent-shaped booths keep their footprint until their own layout is checked.
const walkThrough=new Set(['camp','festivalTent','storyPavilion']);
export const hasWalkThroughCanopy=pose=>walkThrough.has(pose.kind)&&!eraModel(pose)&&!pose.id?.startsWith('store-');

export function canopyObstacles(pose) {
  const {size,width,depth}=buildings[pose.kind];
  const c=Math.cos(pose.angle),s=Math.sin(pose.angle),axes=[[c,-s],[s,c]];
  const box=(x,z,hx,hz)=>({x:pose.x+c*x+s*z,z:pose.z-s*x+c*z,axes,half:[hx,hz]});
  // tent.glb ground-contact corners: from ±.1849 to ±.2451 on each
  // axis. The renderer scales by its .516 maximum extent.
  const scale=size/.516;
  const center=.215*scale,half=.0301*scale;
  const boxes=[-1,1].flatMap(x=>[-1,1].map(z=>box(x*center,z*center,half,half)));
  // Solid objects actually placed under/next to this art in buildingMesh.
  if(pose.id==='green')boxes.push(box(1.7,1.1,.35,.35));
  if(pose.kind==='storyPavilion')boxes.push(box(-1.62,1.25,.76,.31),box(1.8,-1.12,.25,.25));
  if(buildingFinishes[pose.finish]){
    const side=pose.finish%2?-1:1;
    boxes.push(box(width*.38*side,depth*.34,.29,.24));
    // The other finish accents are mugs and flowers, not ground obstacles.
    if(pose.finish%3===1)boxes.push(box(-width*.35*side,depth*.37,.60,.30));
    if(pose.level>2&&(pose.finish+1)%3===1)boxes.push(box(width*.34*side,-depth*.35,.36,.22));
  }
  return boxes;
}
