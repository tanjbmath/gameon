import {stance,boltEnd,laneDistance} from './dungeon-expanse.js';

const colors={rush:'#ff7e51',bolt:'#ffdd73',hex:'#d794ff',quake:'#ff5f53',swipe:'#ff9962'};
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
  const hero=d.party[0];
  let danger=false;
  for(const e of d.enemies){
    const t=e.hp>0&&e.tell;
    if(!t)continue;
    const s=stance[t.kind],color=colors[t.kind], progress=1-t.left/s.windup;
    c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2.1;
    const lane=t.kind==='rush'||t.kind==='bolt';
    const end=t.kind==='bolt'?boltEnd(d.map,t):t;
    const angle=Math.atan2(end.z-t.az,end.x-t.ax);
    const gap=lane?laneDistance(hero.x,hero.z,t.ax,t.az,end.x,end.z):Math.hypot(hero.x-t.x,hero.z-t.z);
    if(gap<s.width+hero.r)danger=true;
    // Rounded ends match the swept collision test, including a rush cut
    // short by a wall. Project all edges in world space at the floor pitch.
    if(lane){
      c.beginPath();
      for(const side of [0,1])for(let i=0;i<=10;i++){
        const a=angle+(i/10-.5+side)*Math.PI;
        const x=(side?t.ax:end.x)+Math.cos(a)*s.width;
        const z=(side?t.az:end.z)+Math.sin(a)*s.width;
        const v=project(x,z,.055);
        c.lineTo(v.x,v.y);
      }
      c.closePath();
    }else groundCircle(c,t.x,t.z,s.width,project);
    c.globalAlpha=reduced?.18:.11+.17*progress;c.fill();
    c.globalAlpha=.72;c.strokeStyle='#401734';c.lineWidth=4;c.stroke();
    c.globalAlpha=.98;c.strokeStyle=color;c.lineWidth=2;
    if(t.kind==='bolt')c.setLineDash([6,4]);
    c.stroke();c.setLineDash([]);
    if(lane){
      const a=project(t.ax,t.az,.055),b=project(end.x,end.z,.055);
      const length=Math.hypot(b.x-a.x,b.y-a.y);
      const at=reduced?.68:.18+.72*progress;
      if(length>16){
        c.save();c.translate(a.x+(b.x-a.x)*at,a.y+(b.y-a.y)*at);
        c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
        const size=Math.min(10,scale*s.width*.7);
        c.beginPath();c.moveTo(-size,-size);c.lineTo(0,0);c.lineTo(-size,size);
        c.lineWidth=3;c.strokeStyle='#fff8c9';c.stroke();c.restore();
      }
    }else{
      groundCircle(c,t.x,t.z,s.width*(.15+progress*.85),project);
      c.strokeStyle='#fff3d5';c.lineWidth=1.5;c.setLineDash([5,4]);c.stroke();c.setLineDash([]);
    }
  }
  // Show the hero's collision footprint whenever even the edge is at risk.
  if(danger){
    groundCircle(c,hero.x,hero.z,hero.r,project);
    c.globalAlpha=.96;c.strokeStyle='#721738';c.lineWidth=4;c.stroke();
    c.strokeStyle='#fff5be';c.lineWidth=2;c.stroke();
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
    c.fillStyle='#fff6b8';c.beginPath();c.arc(a.x,a.y,Math.max(2.2,scale*stance.bolt.width),0,tau);c.fill();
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
