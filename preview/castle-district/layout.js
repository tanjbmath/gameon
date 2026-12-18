// Visual study only. World points are based on a real, completed Medieval game fixture.
// Main streets stay connected regardless of the district underneath the curtain wall.
import {roadPaths, branchRoadPaths, footprint} from '../../src/settlement/layout.js';

export const anchors=[
  [-21.5,-26.3],[-12.0,-26.4],[-3.8,-25.0],[3.8,-22.0],[6,-22.8],[14.0,-23.85],[22.6,-22.8],
  [25.6,-19.1],[26.2,-8.7],[25.7,5.0],[26.4,13.7],[25.2,18.4],[20.2,18.65],[16.1,18.35],
  [14.35,14.95],[8.35,14.90],[3.4,15.15],[-3.08,12.90],[-3.30,4.2],[-9.9,2.15],
  [-16.5,2.6],[-21.4,4.8],[-22.2,2.6],[-20.7,-6],
];
export const keep={x:16.1,z:-19.4,width:5.0,depth:5.8,angle:0};
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const cross=([x,z],[u,v])=>x*v-z*u;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const distance=(a,b)=>Math.hypot(...sub(a,b));
const segment=(a,b,type,more={})=>({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,
  angle:-Math.atan2(b[1]-a[1],b[0]-a[0]),width:distance(a,b),depth:.58,type,...more});

function streetCross(a,b,c,d){
  const ab=sub(b,a),cd=sub(d,c),from=sub(c,a),den=cross(ab,cd);
  if(Math.abs(den)<1e-8)return null;
  const t=cross(from,cd)/den,u=cross(from,ab)/den;
  return t>=0&&t<1&&u>=0&&u<1?{t,dx:cd[0],dz:cd[1]}:null;
}

export function districtLayout(points=anchors){
  const pieces=[],gates=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],len=distance(a,b);
    const crossings=[];
    for(const [road,r] of [...roadPaths,branchRoadPaths[3]].entries())for(let j=0;j<r.length-1;j++){
      const cross=streetCross(a,b,r[j],r[j+1]);
      if(cross)crossings.push({road,...cross});
    }
    let begin=0;
    for (const c of crossings.sort((a,b)=>a.t-b.t)){
      const pos=mix(a,b,c.t),main=c.road===0&&pos[0]<0;
      const half=(main?2.32:1.72)/len;
      const left=Math.max(0,c.t-half),right=Math.min(1,c.t+half);
      if(left>begin+.015)pieces.push(segment(mix(a,b,begin),mix(a,b,left),'wall'));
      const gate=segment(mix(a,b,left),mix(a,b,right),main?'gatehouse':'postern',{road:c.road});
      Object.assign(gate,{x:pos[0],z:pos[1],width:half*2*len,depth:main?2.55:1.05});
      pieces.push(gate);gates.push(gate);
      begin=right;
    }
    if(begin<.985)pieces.push(segment(mix(a,b,begin),b,'wall'));
  }
  for(const idx of [0,2,7,11,15,18,20]){
    const [x,z]=points[idx];
    pieces.push({type:'tower',x,z,angle:idx*.14,width:idx%2===0?1.95:1.72,depth:1.9,round:idx%3!==0});
  }
  return {pieces,gates};
}

export function footprintsOverlap(a,b){
  const projection=(p,axis)=>p.half.reduce((sum,h,i)=>sum+h*Math.abs(p.axes[i][0]*axis[0]+p.axes[i][1]*axis[1]),0);
  return [...a.axes,...b.axes].every(axis=>Math.abs((a.x-b.x)*axis[0]+(a.z-b.z)*axis[1])
    <projection(a,axis)+projection(b,axis));
}
export function box(p,pad=0){
  const c=Math.cos(p.angle),s=Math.sin(p.angle);
  return {x:p.x,z:p.z,axes:[[c,-s],[s,c]],half:[p.width/2+pad,p.depth/2+pad]};
}
export function interior(p,points=anchors){
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [x,z]=points[i],[a,b]=points[j];
    if((z>p.z)!==(b>p.z)&&p.x<(a-x)*(p.z-z)/(b-z)+x)inside=!inside;
  }
  return inside;
}
export function layoutReview(state,points=anchors){
  const {pieces,gates}=districtLayout(points);
  const occupied=state.buildings;
  const conflicts=pieces.flatMap(p=>occupied.filter(b=>footprintsOverlap(box(p,.08),footprint(b,.12)))
    .map(b=>[p.type,+p.x.toFixed(2),+p.z.toFixed(2),b.kind]));
  const kept=occupied.filter(p=>interior(p,points));
  return {gates,conflicts,kept:kept.map(p=>({kind:p.kind,x:p.x,z:p.z,sector:p.sector})),
    keepConflicts:occupied.filter(b=>footprintsOverlap(box(keep,.25),footprint(b,.2))).map(b=>b.kind)};
}

export function gateShoulders(p){
  const main=p.type==='gatehouse';
  const along=main?p.width/2+.42:1.43;
  const half=main?.98:.13;
  return [-1,1].map(direction=>box({...p,
    x:p.x+Math.cos(p.angle)*along*direction,
    z:p.z-Math.sin(p.angle)*along*direction,
    width:half*2,depth:main?1.96:.93,
  }));
}
