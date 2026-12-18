// Version 1 site templates follow the bridge road and existing town blocks.
// Main streets stay connected regardless of the district underneath the curtain wall.
import {roadPaths, branchRoadPaths} from './layout.js';

export const anchors=[
  [-21.5,-26.3],[-12.0,-26.4],[-3.8,-25.0],[3.8,-22.0],[6,-22.8],[14.0,-23.85],[22.6,-22.8],
  [25.6,-19.1],[26.2,-8.7],[25.7,5.0],[26.4,13.7],[25.2,18.4],[20.2,18.65],[16.1,18.35],
  [14.35,14.95],[8.35,14.90],[3.4,15.15],[-3.08,12.90],[-3.30,4.2],[-9.9,2.15],
  [-16.5,2.6],[-20.55,4.8],[-21.24,2.6],[-20.7,-6],
];
export const keep={x:16.1,z:-19.4,width:5.0,depth:5.8,angle:0};
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const cross=([x,z],[u,v])=>x*v-z*u;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const distance=(a,b)=>Math.hypot(...sub(a,b));
const segment=(a,b,type,more={})=>({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,
  angle:-Math.atan2(b[1]-a[1],b[0]-a[0]),width:distance(a,b),depth:.78,type,...more});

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
      Object.assign(gate,{x:pos[0],z:pos[1],width:half*2*len,depth:main?2.65:1.05});
      pieces.push(gate);gates.push(gate);
      begin=right;
    }
    if(begin<.985)pieces.push(segment(mix(a,b,begin),b,'wall'));
  }
  for(const idx of [0,2,7,11,15,18,20]){
    const [x,z]=points[idx];
    pieces.push({type:'tower',x,z,angle:idx*.14,width:idx%2===0?1.95:1.72,depth:(idx%2===0?1.95:1.72)*1.12,round:idx%3!==0});
  }
  return {pieces,gates};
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
export function gateShoulders(p){
  const main=p.type==='gatehouse';
  const along=main?p.width/2+.42:1.66;
  const half=main?1.28:.43;
  return [-1,1].map(direction=>box({...p,
    x:p.x+Math.cos(p.angle)*along*direction,
    z:p.z-Math.sin(p.angle)*along*direction,
    width:half*2,depth:main?2.63:1.05,
  }));
}

// Keep this list append-only: saves refer to the template version/index.
const adjustments=[
  {},
  {1:[-.6,-.4],3:[.4,-.25],8:[.55,-.8],9:[.4,0],12:[0,.5],16:[.4,-.3],19:[-.2,-.3]},
  {1:[.25,.4],2:[-.4,.18],4:[-.35,-.15],8:[-.45,.6],10:[.28,-.5],13:[-.3,.35],20:[0,-.35]},
  {1:[-.25,.45],3:[.37,.35],5:[.35,-.2],8:[.8,0],10:[.2,.4],13:[-.4,-.2],17:[-.42,.4],19:[-.2,.3]},
  {1:[.1,-.25],2:[.25,-.1],4:[-.17,-.44],8:[-.3,-.6],10:[.32,.35],15:[.2,-.3],16:[.7,.12],19:[-.2,-.7]},
  {12:[0,3.1],13:[0,3.7],14:[.8,7],15:[.6,7.1],16:[0,3.3],17:[-5.5,1.6],18:[-7.1,-.6],19:[-1.9,-.65],23:[-1,0]},
  {12:[0,2.9],13:[.5,3.8],14:[1.8,6.7],15:[.5,7.3],16:[-.3,6.3],17:[-4.7,2.5],18:[-7.8,1.2],19:[-2.4,-.65],23:[-.9,0]},
  {11:[0,.75],12:[0,1.1],13:[0,1.1],15:[.2,1.25],16:[.37,1.55],17:[-.42,.4],19:[-.2,.3]},
  {11:[0,.95],12:[0,1.8],13:[0,1.55],15:[.2,1.4],16:[.37,1.8],17:[-.42,.4],19:[-.2,.3]},
];
export const castleTemplates=Object.freeze(adjustments.map(changes=>{
  const points=anchors.map(([x,z],i)=>[x+(changes[i]?.[0]??0),z+(changes[i]?.[1]??0)]);
  const {pieces}=districtLayout(points);
  const segments=pieces.flatMap(p=>{
    const n=p.type==='wall'?Math.ceil(p.width/5.1):1;
    const width=p.width/n;
    return Array.from({length:n},(_,i)=>{
      const offset=(i+.5-n/2)*width;
      return {...p,width,x:p.x+Math.cos(p.angle)*offset,z:p.z-Math.sin(p.angle)*offset};
    });
  });
  return {points,pieces:segments.map((p,i)=>Object.freeze({...p,id:'section-'+i,side:1}))};
}));
