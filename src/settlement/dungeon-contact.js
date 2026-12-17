// Draw short-lived effects from real pose samples and existing simulation hits.
// This layer does not move actors, award damage, or add a WebGL pass.
export const metalMoves=new Set(['crosscut','step-cut','sun-arc','guard-break','sweep','tidal-thrust','slash','sunfall','thunder-ring']);
const colors={
  sunfall:'#ffc76c',starburst:'#baacff','thunder-ring':'#88e9ff',
  crosscut:'#ffe29a','step-cut':'#ffce70','sun-arc':'#ffa84d','guard-break':'#ffd192',
  sweep:'#eac2ff','tidal-thrust':'#8cdfee',slash:'#ffe29a','star-bolt':'#b7afff',
  orbit:'#a3e6ff','thorn-ring':'#9affb5',bolt:'#addaff',nova:'#ffc078',vine:'#adffb9',tide:'#8cefff',slam:'#ffba7d',
};
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const trailWindow=.16, trailSamples=7;

export function addPose(history,time,move,base,tip){
  const last=history.at(-1);
  if(last&&time===last.time)return;
  if(last&&(last.move!==move||time-last.time>.16))history.length=0;
  while(history.length&&(history.length>=trailSamples||time-history[0].time>trailWindow))history.shift();
  history.push({time,move,base,tip});
}
export function pruneTrail(history,time){
  while(history.length&&time-history[0].time>trailWindow)history.shift();
}
export function drawTrail(c,history,project,time){
  pruneTrail(history,time);
  for(let i=1;i<history.length;i++){
    const prev=history[i-1],next=history[i],age=clamp(1-(time-next.time)/trailWindow,0,1);
    if(age<=0)continue;
    // The inner edge tapers up towards the tip as the previous pose fades.
    const a=project(lerp(prev.base.x,prev.tip.x,.28+(1-age)*.56),
      lerp(prev.base.z,prev.tip.z,.28+(1-age)*.56),lerp(prev.base.y,prev.tip.y,.28+(1-age)*.56));
    const b=project(lerp(next.base.x,next.tip.x,.26),lerp(next.base.z,next.tip.z,.26),lerp(next.base.y,next.tip.y,.26));
    const pa=project(prev.tip.x,prev.tip.z,prev.tip.y),pb=project(next.tip.x,next.tip.z,next.tip.y);
    const span=Math.hypot(pa.x-pb.x,pa.y-pb.y);
    if(span<1.2||span>140)continue; // Stationary blade or a discontinuous pose, not a swing.
    const grad=c.createLinearGradient(b.x,b.y,pb.x,pb.y);
    grad.addColorStop(0,'#fff4c900');grad.addColorStop(.46,colors[next.move]+'6d');grad.addColorStop(1,'#fff9e8ee');
    c.save();c.globalAlpha=age*age*.76;
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(pa.x,pa.y);c.quadraticCurveTo((pa.x+pb.x)/2,(pa.y+pb.y)/2,pb.x,pb.y);
    c.lineTo(b.x,b.y);c.closePath();c.fillStyle=grad;c.fill();c.restore();
  }
}

// Each spark has its own launch angle, deceleration and downward bend.
// Deterministic seeds make paused shots stable and keep the effects visual-only.
export function sparkPoint(seed,i,time,heading){
  const wiggle=(Math.sin(seed*18.61+(i+1)*23.19)*13757.67)%1;
  const r=Math.abs(wiggle),cross=i%4===0;
  const angle=heading+(cross?Math.PI:0)+(r-.5)*(cross?1.95:2.56);
  const speed=.74+(i%3)*.43+r*.48;
  const travel=speed*(1-Math.exp(-time*4.3));
  return {x:Math.cos(angle)*travel,y:Math.sin(angle)*travel*.76-.34*travel+time*time*.91};
}
export function isClash(e,other){
  return e!==other&&!!e.enemy!==!!other.enemy&&Math.abs(e.age-other.age)<.105&&
    Math.hypot(e.x-other.fromX,e.z-other.fromZ)<1.05&&
    Math.hypot(e.fromX-other.x,e.fromZ-other.z)<1.05;
}

export function drawContact(c,e,project,scale,{target=null,clash=false,reduced=false}={}){
  const metal=metalMoves.has(e.kind),color=colors[e.kind]??'#ffd19b';
  const dx=e.x-e.fromX,dz=e.z-e.fromZ,length=Math.hypot(dx,dz)||1;
  const near=target?Math.min(.44,target.r*.57):.18;
  const x=e.x-dx/length*near,z=e.z-dz/length*near,y=target?clamp(target.height*.53,.38,1.15):.66;
  const at=project(x,z,y),a=project(e.fromX,e.fromZ,.85);
  const heading=Math.atan2(at.y-a.y,at.x-a.x);
  const time=e.age/pDuration(e),power=clash?1.17:metal?.84:.57;
  const fly=!e.targetId&&!metal&&['star-bolt','bolt','tide'].includes(e.kind);
  if(!reduced&&fly){
    const p=clamp(time/.39,0,1),h=lerp(.95,y,p)+Math.sin(p*Math.PI)*.20;
    const head=project(lerp(e.fromX,x,p),lerp(e.fromZ,z,p),h);
    const tail=project(lerp(e.fromX,x,Math.max(0,p-.19)),lerp(e.fromZ,z,Math.max(0,p-.19)),h+.04);
    if(time<.47&&Math.hypot(head.x-tail.x,head.y-tail.y)>1.5){
      c.save();c.globalAlpha=1-clamp((time-.33)/.14,0,1);c.lineCap='round';
      const g=c.createLinearGradient(tail.x,tail.y,head.x,head.y);
      g.addColorStop(0,color+'00');g.addColorStop(.7,color+'a0');g.addColorStop(1,'#fffae6');
      c.strokeStyle=g;c.lineWidth=Math.max(1.8,scale*.108);c.beginPath();c.moveTo(tail.x,tail.y);c.lineTo(head.x,head.y);c.stroke();c.restore();
    }
  }
  const p=clamp((time-(fly?.32:0))/(fly?.68:1),0,1);
  if((fly&&time<.32)||p>=1||reduced&&p>.28)return;
  c.save();c.translate(at.x,at.y);c.scale(scale,scale);
  c.globalAlpha=(1-p)**1.6;
  // Quick white-hot contact glint; no full-screen flash.
  const radius=(clash?.29:.19)*power*(1-.55*p);
  const glow=c.createRadialGradient(0,0,0,0,0,radius*2.7);
  glow.addColorStop(0,'#fff8db');glow.addColorStop(.26,(metal?'#ffce72':color)+'cc');glow.addColorStop(1,color+'00');
  c.beginPath();c.arc(0,0,radius*2.7,0,Math.PI*2);c.fillStyle=glow;c.fill();
  if(!reduced){
    const count=clash?12:metal?8:5,seed=e.x*7.4+e.z*41.2+e.fromX*7;
    c.lineCap='round';
    for(let i=0;i<count;i++){
      const to=sparkPoint(seed,i,p,heading),from=sparkPoint(seed,i,Math.max(0,p-.16-i%3*.06),heading);
      c.globalAlpha=(1-p)**1.6*(.69+(i%3)*.12);
      c.beginPath();c.moveTo(from.x*power,from.y*power);c.lineTo(to.x*power,to.y*power);
      c.lineWidth=(i%3===0?.038:.021)*(1-p*.72);
      c.strokeStyle=metal?(i%3===0?'#fff4cd':i%3===1?'#ffb552':'#ff7e34'):(i%3===0?'#fff9dd':color);
      c.stroke();
    }
    if(['orbit','thorn-ring','nova','slam'].includes(e.kind)&&p<.78){
      const r=.15+p*1.06;
      c.globalAlpha=.45*(1-p);c.lineWidth=.032;c.strokeStyle=color;
      for(let i=0;i<4;i++){const spin=i*Math.PI/2+p*.56;c.beginPath();c.ellipse(0,.13,r,r*.55,0,spin,spin+.62);c.stroke();}
    }
  }
  c.restore();
}
function pDuration(e){return e.duration||.34;}

const finishColors={sword:'#ffc76c',staff:'#baacff',polearm:'#88e9ff'};
export function drawCharge(c,point,scale,progress,style,reduced){
  const color=finishColors[style]??finishColors.sword;
  const t=clamp(progress,0,1);
  const size=scale*(reduced?.43:.24+t*.48);
  c.save();c.translate(point.x,point.y);
  const glow=c.createRadialGradient(0,0,0,0,0,size);
  glow.addColorStop(0,'#fffbe9');glow.addColorStop(.23,color+'df');
  glow.addColorStop(.57,color+'71');glow.addColorStop(1,color+'00');
  c.fillStyle=glow;c.beginPath();c.arc(0,0,size,0,Math.PI*2);c.fill();
  if(!reduced){
    c.strokeStyle=color+'d5';c.lineWidth=1.2;
    c.beginPath();c.ellipse(0,0,size*.74,size*.37,-.55,-Math.PI/2,-Math.PI/2+2*Math.PI*t);c.stroke();
    c.fillStyle='#fff5dd';
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4+t*5, r=size*(1.1-.57*((t*1.3+i*.18)%1));
      c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r*.68,1+i%2*.5,0,Math.PI*2);c.fill();
    }
  }
  c.restore();
}

export function drawFinisher(c,e,project,scale,reduced){
  if(!Object.hasOwn(colors,e.kind)||!['sunfall','starburst','thunder-ring'].includes(e.kind))return false;
  const staff=e.kind==='starburst', pole=e.kind==='thunder-ring';
  const color=colors[e.kind],p=clamp(e.age/e.duration,0,1);
  const origin=project(pole?e.fromX:e.x,pole?e.fromZ:e.z,.16);
  const hit=project(e.x,e.z,.78);
  c.save();
  if(reduced){
    c.globalAlpha=.66*(1-p);
    c.strokeStyle=color;c.lineWidth=2.1;
    c.beginPath();c.ellipse(origin.x,origin.y,scale*.58,scale*.37,0,0,Math.PI*2);c.stroke();
    c.restore();return true;
  }
  const r=scale*(.26+(pole?3.0:staff?2.5:2.2)*(1-(1-p)**3));
  c.globalAlpha=(1-p)**1.4;c.strokeStyle=color;c.lineCap='round';
  if(!staff){
    const src=project(e.fromX,e.fromZ,.48);
    const heading=Math.atan2(hit.y-src.y,hit.x-src.x);
    // Polearm hits the ground in a full ring; the sword cuts a bright crescent.
    const a=pole?0:heading-.94, b=pole?Math.PI*2:heading+1.16;
    c.lineWidth=scale*.11*(1-p)+1;
    c.beginPath();c.ellipse(origin.x,origin.y,r,r*.60,0,a,b);c.stroke();
    c.strokeStyle='#fff3d3';c.lineWidth=1.25;
    c.beginPath();c.ellipse(origin.x,origin.y,r*.96,r*.56,0,a,b);c.stroke();
  }
  if(staff || pole){
    for(let i=0;i<(staff?6:9);i++){
      const a=Math.PI*2*i/(staff?6:9)+.35;
      const x=origin.x+Math.cos(a)*r*.81,y=origin.y+Math.sin(a)*r*.48;
      c.lineWidth=staff?2.45:1.7;c.strokeStyle=i%2?'#fff5e2':color;
      c.beginPath();
      if(staff){
        const ray=scale*(.2+(1-p)*.32);
        c.moveTo(x-Math.cos(a)*ray,y-Math.sin(a)*ray);c.lineTo(x+Math.cos(a)*ray,y+Math.sin(a)*ray);
        c.moveTo(x-Math.sin(a)*ray*.65,y+Math.cos(a)*ray*.65);c.lineTo(x+Math.sin(a)*ray*.65,y-Math.cos(a)*ray*.65);
      } else {
        c.moveTo(x,y);c.lineTo(x+4,y-6);c.lineTo(x-3,y-8);c.lineTo(x+2,y-14);
      }
      c.stroke();
    }
  }
  if(p<.65){
    const size=scale*(.93+p*.62);
    const flash=c.createRadialGradient(hit.x,hit.y,0,hit.x,hit.y,size);
    flash.addColorStop(0,'#fffbdf');flash.addColorStop(.22,color+'dd');flash.addColorStop(1,color+'00');
    c.globalAlpha=(1-p/.65)**1.2;c.fillStyle=flash;c.beginPath();c.arc(hit.x,hit.y,size,0,Math.PI*2);c.fill();
  }
  c.restore();
  return true;
}

// Bridge the reach of magical blades and staffs from the animated socket.
// The leading edge reaches the victim on the same tick as the health change.
export function drawDelivery(c,move,from,to,scale,progress){
  const dx=to.x-from.x,dy=to.y-from.y,span=Math.hypot(dx,dy);
  if(span<scale*.42||progress<=0||progress>1)return;
  const metal=metalMoves.has(move);
  const color=colors[move]??colors.bolt;
  const t=progress,reach=span*t;
  const arc=move==='crosscut'||move==='sweep'||move==='sun-arc';
  const bend=arc?Math.min(span*.27,scale*.77)*(move==='sweep'?-1:1):0;
  const start=metal?0:Math.max(0,reach-scale*1.42);
  const width=Math.max(1.6,scale*(arc?.17:metal?.09:.073));
  c.save();c.translate(from.x,from.y);c.rotate(Math.atan2(dy,dx));
  const light=c.createLinearGradient(start,0,reach,0);
  light.addColorStop(0,color+'00');light.addColorStop(.64,color);light.addColorStop(1,'#fffde6');
  c.beginPath();c.moveTo(start,0);
  c.quadraticCurveTo((start+reach)/2,bend*t,reach,0);
  c.lineCap='round';c.globalAlpha=.36;c.lineWidth=width*2.3;c.strokeStyle=color;c.stroke();
  c.globalAlpha=.97;c.lineWidth=width;c.strokeStyle=light;c.stroke();
  c.fillStyle='#fff8cf';c.beginPath();c.arc(reach,0,width*(metal?.68:1.56),0,Math.PI*2);c.fill();
  c.restore();
}
