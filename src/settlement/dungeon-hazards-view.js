import {stance} from './dungeon-expanse.js';

const colors={rush:'#ff946d',bolt:'#ffdd83',hex:'#e5a4ff',quake:'#ff765e'};
const tau=Math.PI*2;
// Project world-space danger boundaries; the edges match collision geometry.
function groundCircle(c,x,z,r,project){
  c.beginPath();
  for(let i=0;i<=28;i++){
    const a=i/28*tau,p=project(x+Math.cos(a)*r,z+Math.sin(a)*r,.055);
    if(i)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);
  }
  c.closePath();
}

export function drawHazards(c,d,project,scale,reduced){
  c.save();
  for(const e of d.enemies){
    const t=e.hp>0&&e.tell;
    if(!t)continue;
    const s=stance[t.kind],color=colors[t.kind], progress=1-t.left/s.windup;
    c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2.1;
    if(t.kind==='rush'||t.kind==='bolt'){
      const dx=t.x-t.ax,dz=t.z-t.az,m=Math.hypot(dx,dz)||1;
      const width=s.width,a=dz/m*width,b=-dx/m*width;
      const corners=[[t.ax+a,t.az+b],[t.x+a,t.z+b],[t.x-a,t.z-b],[t.ax-a,t.az-b]];
      c.beginPath();
      for(const [i,[x,z]] of corners.entries()){
        const at=project(x,z,.055);
        if(i)c.lineTo(at.x,at.y);else c.moveTo(at.x,at.y);
      }
      c.closePath();c.globalAlpha=reduced?.23:.16+progress*.25;c.fill();
      c.globalAlpha=.88;c.setLineDash(t.kind==='bolt'?[5,4]:[]);c.stroke();c.setLineDash([]);
      const tip=project(t.x,t.z,.10);
      c.beginPath();c.arc(tip.x,tip.y,4,0,tau);c.fill();
    } else {
      groundCircle(c,t.x,t.z,s.width,project);
      c.globalAlpha=reduced?.22:.17+progress*.22;c.fill();
      c.globalAlpha=.83;c.stroke();
      if(!reduced){
        groundCircle(c,t.x,t.z,s.width*(.24+progress*.75),project);
        c.setLineDash([4,3]);c.lineWidth=1.5;c.stroke();c.setLineDash([]);
      }
    }
  }
  for(const e of d.effects){
    if(e.kind!=='hex-impact'&&e.kind!=='quake-impact')continue;
    const kind=e.kind==='hex-impact'?'hex':'quake',p=e.age/e.duration;
    c.strokeStyle=colors[kind];c.fillStyle=colors[kind];c.lineWidth=2.5;
    c.globalAlpha=(1-p)*.73;
    groundCircle(c,e.x,e.z,stance[kind].width*(reduced?1:.36+.64*p),project);
    c.stroke();
    if(!reduced){c.globalAlpha=.19*(1-p);c.fill();}
  }
  for(const b of d.projectiles){
    const a=project(b.x,b.z,.66),tail=project(b.x-b.dx*.09,b.z-b.dz*.09,.66);
    c.globalAlpha=.86;c.strokeStyle='#ffa74f';c.lineWidth=Math.max(2.4,scale*.10);c.lineCap='round';
    if(!reduced){c.beginPath();c.moveTo(tail.x,tail.y);c.lineTo(a.x,a.y);c.stroke();}
    c.fillStyle='#fff6b8';c.beginPath();c.arc(a.x,a.y,Math.max(2.2,scale*.10),0,tau);c.fill();
  }
  c.restore();
}

export function drawDungeonMap(c,d,w,h){
  const mw=76,mh=78,l=w-mw-13,top=h-mh-20,pad=7;
  const sx=x=>l+pad+(x/d.map.width+.5)*(mw-2*pad);
  const sy=z=>top+pad+(z/d.map.depth+.5)*(mh-2*pad);
  c.save();
  c.fillStyle='#161b32db';c.strokeStyle='#ddc795ad';c.lineWidth=1;
  c.beginPath();c.roundRect(l,top,mw,mh,10);c.fill();c.stroke();
  c.fillStyle='#8d91a99a';
  for(const o of d.map.obstacles){
    c.beginPath();c.arc(sx(o.x),sy(o.z),Math.max(1.6,o.r*1.7),0,tau);c.fill();
  }
  for(const e of d.enemies)if(e.hp>0){
    c.fillStyle=e.boss?'#ffd379':e.awake?'#ff8f87':'#bc91b7';
    c.beginPath();c.arc(sx(e.x),sy(e.z),e.boss?3.3:1.9,0,tau);c.fill();
  }
  for(const p of d.party)if(p.hp>0){
    c.fillStyle=p.hero?'#a9ff83':'#8fe5f4';
    c.beginPath();c.arc(sx(p.x),sy(p.z),p.hero?3.2:1.6,0,tau);c.fill();
  }
  c.restore();
}
