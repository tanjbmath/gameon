// New expeditions use their own deterministic maps; old saved rooms are untouched.
const hash=n=>{
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
};
const rngFrom=seed=>()=>{seed=(seed+0x9e3779b9)>>>0;return hash(seed)/4294967296;};
export const floorCount=d=>d.format===2?4+hash(d.seed+29*d.index)%4:3;
export const stance=Object.freeze({
  rush:{range:7.4,windup:.84,cooldown:2.05,width:1.15},
  bolt:{range:9.4,windup:.65,cooldown:2.20,width:.20,speed:10.3,lifetime:1.15},
  swipe:{windup:.36,cooldown:1.18,width:.72},
  hex:{range:8.6,windup:1.04,cooldown:2.60,width:1.55},
  quake:{range:6.2,windup:1.19,cooldown:2.37,width:3.35},
});
export const specialFor=e=>e.boss ? ['quake','rush','hex'][e.pattern%3] :
  ({charger:'rush',spitter:'bolt',hexer:'hex'})[e.kind];
const safe=(p,map,r)=>Math.abs(p.x)<=map.width/2-r && Math.abs(p.z)<=map.depth/2-r &&
  map.obstacles.every(o=>Math.hypot(p.x-o.x,p.z-o.z)>=o.r+r);
const clamp=(n,b)=>Math.max(-b,Math.min(b,n));

export function expanseMap(d){
  const {seed,floor,index}=d,rng=rngFrom(seed^Math.imul(floor,67207)^(index*521));
  const width=30+Math.floor(rng()*3)*4,depth=40+Math.floor(rng()*3)*4;
  // Three biased rows and two offset corridors: alternate straight and
  // S-shaped routes with wide gaps that both helpers can navigate.
  const motif=Math.floor(rng()*3), obstacles=[];
  for(let row=0;row<3;row++){
    const bend=motif===0?0:(row-1)*(motif===1?2.55:-2.55);
    const z=(row-1)*depth*.255;
    for(const side of [-1,1]){
      const x=side*(width*.25+rng()*2)+bend;
      obstacles.push({x,z:z+(rng()-.5)*4,r:1.18+rng()*.65,kind:['rock','tree','coral'][index]});
    }
    if(row===1&&motif!==0)obstacles.push({x:(motif===1?1:-1)*2.3,z:1.1,r:1.32,kind:['rock','tree','coral'][index]});
  }
  const shift=(motif-1)*2.65;
  return {width,depth,obstacles,entry:{x:-shift||0,z:depth/2-3.2},exit:{x:shift,z:3-depth/2},chest:{x:shift,z:6-depth/2}};
}

const mobs={
  swarm:[7,3,.33], mote:[11,3,.44], brute:[22,5,.65], charger:[18,7,.62], spitter:[15,5,.46],
  hexer:[17,6,.55], boss:[104,11,1.02],
};
const labels=[
  {mote:'Cave Wisp',brute:'Basalt Keeper',swarm:'Crystal Spark',charger:'Ram Beetle',spitter:'Shard Spitter',hexer:'Rune Wisp',boss:'Echo Monarch'},
  {mote:'Forest Wisp',brute:'Mossback',swarm:'Briar Spark',charger:'Brambleback',spitter:'Spore Flier',hexer:'Root Caster',boss:'Briar Crown'},
  {mote:'Tide Wisp',brute:'Shell Keeper',swarm:'Foam Spark',charger:'Claw Runner',spitter:'Pearl Spitter',hexer:'Tide Caller',boss:'Reef Titan'},
];

export function expanseEncounter(d,map){
  const rng=rngFrom(d.seed^Math.imul(d.floor,85837)^(d.index*1783));
  const last=d.floor===floorCount(d), floor=d.floor;
  const pattern=Math.floor(rng()*3);
  const kits=[['swarm','swarm','charger','mote'],['mote','spitter','swarm','brute'],
    ['charger','hexer','swarm','spitter']];
  const n=8+Math.floor(rng()*3)+Math.min(4,floor-1);
  const packs=[];
  for(let i=0;i<n;i++){
    const group=Math.floor(i/4), slot=i%4, side=(group%2)?-1:1;
    const centreX=side*(map.width*.19)+(pattern-1)*2;
    const centreZ=map.depth*(.245-group*.165);
    const kind=i===0?'charger':i===4?'spitter':i===7?'hexer':kits[(pattern+group)%3][slot];
    packs.push([kind,centreX+(slot%2?1:-1)*2.2,centreZ+(slot>1?1:-1)*2.0]);
  }
  if(last)packs[packs.length-1]=['boss',map.exit.x,map.exit.z+6.5];
  const units=[];
  for(const [kind,x,z] of packs){
    const [health,power,r]=mobs[kind];
    let point={x,z};
    // Find a free spawn without adding collision geometry or hidden enemies.
    for(let k=0;k<48;k++){
      const candidate=k===0?point:{x:clamp(x+(rng()-.5)*9,map.width/2-1.7),z:clamp(z+(rng()-.5)*8,map.depth/2-1.7)};
      if(safe(candidate,map,r+.18) && units.every(o=>Math.hypot(o.x-candidate.x,o.z-candidate.z)>o.r+r+.48)){
        point=candidate;break;
      }
    }
    const hp=Math.ceil(health*(1+d.index*.09+(floor-1)*.068));
    units.push({id:'foe-'+floor+'-'+units.length,kind,name:labels[d.index][kind],...point,r,boss:kind==='boss',hp,maxHp:hp,
      power:power+Math.floor((floor-1)/2),guard:0,facing:0,attack:0,hit:0,cooldown:0,awake:false,pattern:0,tell:null,dash:null});
  }
  return units;
}

export function lineEnd(map,e,x,z,length){
  const dx=x-e.x,dz=z-e.z,dist=Math.hypot(dx,dz)||1;
  const vx=dx/dist,vz=dz/dist;
  const edge=(origin,direction,limit)=>direction===0?Infinity:(Math.sign(direction)*limit-origin)/direction;
  let travel=Math.min(length,edge(e.x,vx,map.width/2-e.r),edge(e.z,vz,map.depth/2-e.r));
  for(const o of map.obstacles){
    const xo=o.x-e.x,zo=o.z-e.z,fore=xo*vx+zo*vz;
    const cross=xo*vz-zo*vx,rr=(o.r+e.r)**2-cross*cross;
    if(fore>0&&rr>0)travel=Math.min(travel,fore-Math.sqrt(rr));
  }
  travel=Math.max(0,travel-.012);
  return {x:e.x+vx*travel,z:e.z+vz*travel};
}

// A spitter commits to a direction, not a homing target. Both the warning
// and projectile stop at the same obstacle, far wall or range limit.
export function boltEnd(map,tell){
  const {width,speed,lifetime}=stance.bolt;
  return lineEnd(map,{x:tell.ax,z:tell.az,r:width},tell.x,tell.z,speed*lifetime);
}

export function laneDistance(x,z,ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-ax-dx*t,z-az-dz*t);
}

export const expanseSafe=safe;
