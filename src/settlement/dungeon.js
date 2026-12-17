// Coordinates are in world units, X right and Z down. This clock is driven only
// by the active playfield, never by the town's fast-forward or offline ticks.
const themes = ['cave', 'forest', 'beach'];
// Cue, reach, primary damage scale, seconds until the next move.
const moves = {
  sword: [['crosscut',4.4,1,.68],['step-cut',4.95,1,.66],['sun-arc',4.5,1.1,.82]],
  staff: [['star-bolt',5.25,1,.73],['orbit',4.8,.9,.65],['thorn-ring',4.9,1,.82]],
  polearm: [['guard-break',4.3,1.15,.82],['sweep',4.6,.95,.70],['tidal-thrust',5.25,1,.73]],
};
export const chargeSeconds=.68;
const chargeHits=8;
const finishers={sword:['sunfall',5.1],staff:['starburst',6.1],polearm:['thunder-ring',5.2]};
const finisherKinds=Object.values(finishers).map(([kind])=>kind);
const pendingFinisher=d=>d.effects.some(e=>finisherKinds.includes(e.kind));
const attacks = ['slash','nova','vine','tide','slam','bolt',
  ...Object.values(moves).flat().map(move=>move[0]),...finisherKinds];

function heroStyle(p) {
  if(Object.hasOwn(moves,p.gear?.weaponClass))return p.gear.weaponClass;
  const weapon=p.gear?.weapon;
  if(weapon==='ember' || p.gear?.attack==='nova')return 'sword';
  if(weapon==='briar' || p.gear?.attack==='vine')return 'staff';
  if(weapon==='surf' || p.gear?.attack==='tide')return 'polearm';
  return p.id==='rune'?'staff':p.id==='orla'?'polearm':'sword';
}
const currentMove=p=>moves[heroStyle(p)][p.moveIndex??0];
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const clamp = (n,b) => Math.max(-b,Math.min(n,b));
const positive = n => Number.isFinite(n) && n>0;
const nonnegative = n => Number.isFinite(n) && n>=0;

function chamber(index,floor,seed) {
  // Keep a clear central route and leave both flanks open for kiting.
  const layouts = [
    [[-4,4,.98],[4,-2,1.32],[-5,-6,.95]],
    [[-4,-2,.96],[4,4,.83],[5,-5,.87],[-6,4,.87]],
    [[-5,3,1.28],[5,1,1.08],[-4,-5,1.14]],
  ];
  const sign = (seed+floor)%2 ? 1 : -1;
  const obstacles = layouts[index].map(([x,z,r]) =>
    ({x:sign*x,z:z+(floor-2)*.45,r,kind:['rock','tree','coral'][index]}));
  return {width:16,depth:20,obstacles,exit:{x:0,z:-8},chest:{x:0,z:-5}};
}

function encounter(index,floor) {
  const groups = [
    [['mote',-2,1],['mote',2,-1],['brute',0,-6]],
    [['swarm',-2,2],['swarm',2,2],['swarm',-1,0],['swarm',1,0],
      ['swarm',-2,-4],['swarm',2,-4],['swarm',-1,-6],['swarm',1,-6]],
    [['mote',-2,0],['mote',2,0],['boss',0,-6]],
  ];
  const species = {
    mote:['Wisp',14,4,.45], brute:['Keeper',25,6,.65], swarm:['Spark',7,3,.32],
    boss:[['Echo Monarch','Briar Crown','Reef Titan'][index],88,10,.94],
  };
  return groups[floor-1].map(([kind,x,z],i)=>{
    const [name,health,power,r] = species[kind];
    const hp = Math.ceil(health*(1+index*.2));
    return {id:'foe-'+floor+'-'+i,kind,name,x,z,r,boss:kind==='boss',hp,maxHp:hp,
      power:power+index,guard:0,facing:0,attack:0,hit:0,cooldown:0,awake:false};
  });
}

function beginFloor(d) {
  d.map=chamber(d.index,d.floor,d.seed);
  d.enemies=encounter(d.index,d.floor);
  d.phase='fight';
  d.effects=[];
  d.party.forEach((p,i)=>{
    p.x=[0,-1.25,1.25][i];
    p.z=i ? 8 : 7;
    p.facing=Math.PI;
    p.cooldown=p.attack=p.hit=0;
    if(p.hero && p.charge!==undefined)p.charge=0;
    if (p.hp>0) p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.25));
  });
  return d;
}

function validParty(party) {
  return Array.isArray(party) && party.length>=1 && party.length<=3 &&
    party.every(p=>p && typeof p.id==='string' && p.id && typeof p.name==='string' &&
      positive(p.power) && nonnegative(p.guard) && positive(p.level??1)) &&
    party.filter(p=>p.hero).length===1 && new Set(party.map(p=>p.id)).size===party.length;
}

// Power/guard already include equipment. Snapshot gear so changing inventory
// back home cannot reroll or alter a suspended encounter.
export function createDungeon({index,party,seed}={}) {
  if (!Number.isInteger(index) || !themes[index] || !validParty(party) ||
      !Number.isInteger(seed) || seed<0 || seed>0xffffffff) return null;
  const units=[...party].sort((a,b)=>Number(!!b.hero)-Number(!!a.hero)).map(p=>{
    const hero=!!p.hero, level=p.level??1;
    const hp=(hero?68:32)+4*p.guard+2*level;
    return {id:p.id,name:p.name,hero,level,power:p.power,guard:p.guard,
      gear:{...p.gear},...(hero?{style:heroStyle(p),moveIndex:0}:{}),weapon:p.gear?.weapon??'',r:hero ? .48 : .39,hp,maxHp:hp};
  });
  return beginFloor({index,seed,party:units,theme:themes[index],floor:1,time:0});
}

function move(d,p,dx,dz,step,steer=false) {
  if (!dx && !dz) return;
  const scale=step/Math.max(1,Math.hypot(dx,dz));
  let x=p.x+dx*scale,z=p.z+dz*scale;
  for (const rock of d.map.obstacles) {
    const radius=rock.r+p.r, rx=x-rock.x, rz=z-rock.z;
    const length=Math.hypot(rx,rz);
    if (length>=radius) continue;
    // Project onto the obstacle rim. AI also takes a tangent step to
    // avoid getting stuck if its destination is directly behind the rock.
    const side=steer ? Math.sign(rx*dz-rz*dx)||1 : 0;
    x=rock.x+(rx*radius-rz*side*step)/length;
    z=rock.z+(rz*radius+rx*side*step)/length;
  }
  p.x=clamp(x,d.map.width/2-p.r);
  p.z=clamp(z,d.map.depth/2-p.r);
  p.facing=Math.atan2(dx,dz);
}

function nearest(p,units) {
  let closest=null;
  for (const u of units) if (u.hp>0 && (!closest || distance(p,u)<distance(p,closest))) closest=u;
  return closest;
}

// One companion takes the near flank; the other hangs back on the far side.
// Their destinations respond to hero heading and nearby threats, not a fixed world offset.
function guideCompanion(d,p,hero,index,x,z,dt) {
  const side=index===1 ? -1 : 1;
  const gap=distance(p,hero);
  const walking=Math.hypot(x,z)>.1;
  const buddy=d.party[index===1 ? 2 : 1];
  const foe=nearest(hero,d.enemies.filter(e=>e.hp>0 &&
    (e.awake || distance(e,hero)<5.7) && distance(e,hero)<6.9));
  const pressing=foe && gap<4.6;
  const heading=pressing ? Math.atan2(foe.x-hero.x,foe.z-hero.z) : hero.facing;
  const sin=Math.sin(heading),cos=Math.cos(heading);
  const sway=walking ? Math.sin(d.time*1.6+index*2.1)*.36 : 0;
  const lateral=side*(pressing ? 1.8 : 1.2+sway);
  const forward=pressing ? (index===1 ? 1.65 : -.45) : (index===1 ? -.55 : -1.55);

  // Try the intended flank, then alternatives on the same side. A boulder
  // or a narrow edge shouldn't pin a companion against the wall.
  let goal=null,score=Infinity;
  for (const [across,ahead,cost] of [[lateral,forward,0],[lateral*.55,forward-.8,1],
      [lateral*.25,forward+1.75,2],[-lateral,forward,3],[0,-2.2,4],[0,2.2,5]]) {
    const point={x:hero.x+cos*across+sin*ahead,z:hero.z-sin*across+cos*ahead};
    if (Math.abs(point.x)>d.map.width/2-p.r || Math.abs(point.z)>d.map.depth/2-p.r ||
        d.map.obstacles.some(o=>distance(point,o)<o.r+p.r+.18)) continue;
    const crowd=buddy?.hp ? Math.max(0,1.55-distance(point,buddy))*3 : 0;
    const weight=cost+crowd+distance(p,point)*.13;
    if(weight<score){goal=point;score=weight;}
  }
  if(!goal)return;
  let dx=goal.x-p.x,dz=goal.z-p.z;
  // Yield when their routes cross instead of walking through each other.
  if(buddy?.hp){
    const ux=p.x-buddy.x,uz=p.z-buddy.z,spacing=Math.hypot(ux,uz);
    if(spacing<1.15){
      const push=(1.15-spacing)*2.5;
      dx+=spacing>1e-6 ? ux/spacing*push : side*push;
      dz+=spacing>1e-6 ? uz/spacing*push : 0;
    }
  }
  if(Math.hypot(dx,dz)>(walking || pressing ? .28 : .55)){
    const speed=gap>3.15 ? 6.3 : pressing ? 4.9 : index===1 ? 4.65 : 4.25;
    move(d,p,dx,dz,dt*speed,true);
  }
}

function strike(d,p,target,enemy) {
  p.attack=.29;
  p.facing=Math.atan2(target.x-p.x,target.z-p.z);
  const move=p.hero?currentMove(p):null;
  const kind=enemy?'slam':move?.[0]??'bolt';
  p.cooldown=enemy?(p.boss?1.45:1.18):move?.[3]??1.05;
  p.move=kind;
  if(move) {
    p.style=heroStyle(p);
    p.moveIndex=((p.moveIndex??0)+1)%3;
  }
  const damage=enemy?p.power:Math.round((p.power+(p.hero?4:2))*(move?.[2]??1));
  function hit(unit,amount) {
    unit.hit=.16;
    const dealt=Math.min(unit.hp,Math.max(1,amount-Math.floor(unit.guard/2)));
    unit.hp-=dealt;
    d.effects.push({kind,fromX:p.x,fromZ:p.z,x:unit.x,z:unit.z,age:0,duration:.34,enemy});
    return dealt;
  }
  const dealt=hit(target,damage);
  if (p.boss) {
    for (const u of d.party) if (u!==target && u.hp>0 && distance(u,p)<2.7) hit(u,Math.ceil(damage*.6));
  }
  if (!p.hero) return;
  p.chargeHits=Math.min(chargeHits,(p.chargeHits??0)+1);
  const effect=p.gear.effect;
  if (effect==='drain') p.hp=Math.min(p.maxHp,p.hp+Math.ceil(dealt*.25));
  // Unenchanted moves still have distinct patterns. Rare effects enhance
  // every move in the chain, not just its matching signature.
  if(kind==='guard-break')target.cooldown=Math.max(target.cooldown,.55);
  const ring=kind==='orbit'||kind==='thorn-ring';
  const arc=kind==='sweep'||kind==='sun-arc';
  const thrust=kind==='tidal-thrust';
  if (effect!=='splash' && effect!=='pierce' && !ring && !arc && !thrust) return;
  for (const u of d.enemies) {
    if (u===target || !u.hp) continue;
    const x=u.x-p.x,z=u.z-p.z,s=Math.sin(p.facing),c=Math.cos(p.facing);
    const forward=x*s+z*c;
    const lined=forward>0 && forward<=7 && Math.abs(x*c-z*s)<u.r+.4;
    if (effect==='pierce' && lined) hit(u,damage);
    else if ((effect==='splash' && distance(target,u)<=2.6) ||
        (ring && distance(target,u)<=(kind==='orbit'?1.55:2.1)) ||
        (arc && forward>0 && distance(p,u)<=move[1]+u.r &&
          Math.abs(x*c-z*s)<forward*.9) || (thrust && lined)) {
      hit(u,Math.ceil(damage*(effect==='splash' ? .6 : .4)));
    }
  }
}

function heroAttack(d,p,target,dt) {
  const [kind,reach]=finishers[heroStyle(p)];
  const inReach=target && distance(p,target)<=reach+target.r;
  if(p.charge>0){
    p.charge=Math.max(0,p.charge-dt);
    if(target)p.facing=Math.atan2(target.x-p.x,target.z-p.z);
    if(p.charge>0)return;
    if(!inReach){p.cooldown=.52;return;} // Keep the charge earned, retry in range.
    p.chargeHits=0;
    p.attack=.29;
    p.cooldown=1.12;
    p.move=kind;
    const damage=Math.round((p.power+4)*1.9);
    for(const foe of d.enemies){
      if(foe.hp<=0)continue;
      const area=kind==='thunder-ring'?p:target;
      if(foe!==target && distance(area,foe)>(kind==='thunder-ring'?3.3:2.4)+foe.r)continue;
      foe.hit=.16;
      const dealt=Math.min(foe.hp,Math.max(1,(foe===target?damage:Math.ceil(damage*.44))-Math.floor(foe.guard/2)));
      foe.hp-=dealt;
      if(foe===target && p.gear.effect==='drain')p.hp=Math.min(p.maxHp,p.hp+Math.ceil(dealt*.25));
    }
    d.effects.push({kind,fromX:p.x,fromZ:p.z,x:target.x,z:target.z,age:0,duration:.72,enemy:false});
    return;
  }
  if(!target || p.cooldown)return;
  if(p.chargeHits===chargeHits && inReach){
    p.facing=Math.atan2(target.x-p.x,target.z-p.z);
    p.charge=chargeSeconds;
  } else if(distance(p,target)<=currentMove(p)[1]+target.r)strike(d,p,target,false);
}

function tick(d,dt,x,z) {
  d.time+=dt;
  d.effects=d.effects.filter(e=>(e.age+=dt)<e.duration);
  for (const p of [...d.party,...d.enemies]) {
    p.hit=Math.max(0,p.hit-dt);
    p.attack=Math.max(0,p.attack-dt);
    p.cooldown=Math.max(0,p.cooldown-dt);
  }
  const hero=d.party[0];
  move(d,hero,x,z,dt*(hero.charge>0?2.74:4.2));
  for (const [i,p] of d.party.entries()) {
    if (!p.hp) continue;
    if (i) guideCompanion(d,p,hero,i,x,z,dt);
    const target=nearest(p,d.enemies);
    if(!i)heroAttack(d,p,target,dt);
    else if(target && !p.cooldown && distance(p,target)<=4.2+target.r)strike(d,p,target,false);
  }
  if (!d.enemies.some(e=>e.hp>0)) {
    if(!pendingFinisher(d))d.phase=d.floor===3?'chest':'exit';
    return;
  }
  for (const e of d.enemies) {
    if (!e.hp) continue;
    const target=nearest(e,d.party);
    const gap=distance(e,target);
    if (gap<5.8 || e.hp<e.maxHp) e.awake=true;
    if (!e.awake) continue;
    if (gap>target.r+e.r+(e.boss ? .85 : .32)) {
      move(d,e,target.x-e.x,target.z-e.z,dt*(e.kind==='swarm'?2.6:e.boss?2.1:1.7),true);
    } else if (!e.cooldown) {
      strike(d,e,target,true);
      if (!hero.hp) { d.phase='defeat'; return; }
    }
  }
}

export function stepDungeon(d,dt,input={}) {
  if (d?.phase!=='fight' || !positive(dt)) return false;
  const x=Number.isFinite(input?.x)?clamp(input.x,1):0;
  const z=Number.isFinite(input?.z)?clamp(input.z,1):0;
  // Drop background-tab gaps instead of settling combat without the player.
  const elapsed=Math.min(dt,1), n=Math.ceil(elapsed*30);
  for (let i=0;i<n && d.phase==='fight';i++) tick(d,elapsed/n,x,z);
  return true;
}

export function advanceDungeon(d) {
  if (d?.phase!=='exit' || !validateDungeon(d)) return false;
  d.floor++;
  beginFloor(d);
  return true;
}

export function claimDungeon(d) {
  if (d?.phase!=='chest' || !validateDungeon(d)) return null;
  d.phase='looted';
  const {index,seed,theme}=d;
  return {index,seed,theme,roll:((Math.imul(seed,1664525)+1013904223)>>>0)/4294967296};
}

export function validateDungeon(d) {
  if (!d || !validParty(d.party) || !d.party[0].hero || ![1,2,3].includes(d.floor) ||
    ![0,1,2].includes(d.index) || d.theme!==themes[d.index] || !nonnegative(d.time) ||
    !Number.isInteger(d.seed) || d.seed<0 || d.seed>0xffffffff ||
    !Array.isArray(d.enemies) || !Array.isArray(d.effects) || d.effects.length>20) return false;
  const baseline=createDungeon(d);
  const enemies=encounter(d.index,d.floor);
  const map=chamber(d.index,d.floor,d.seed);
  const same=(point,expected)=>point?.x===expected.x && point.z===expected.z;
  if (d.map?.width!==map.width || d.map.depth!==map.depth || !same(d.map.chest,map.chest) ||
    !same(d.map.exit,map.exit) || !Array.isArray(d.map.obstacles) ||
    d.map.obstacles.length!==map.obstacles.length || !map.obstacles.every((rock,i)=>{
      const o=d.map.obstacles[i];
      return same(o,rock) && o.kind===rock.kind && o.r===rock.r;
    }) ||
    enemies.length!==d.enemies.length) return false;
  function unit(p,expected) {
    return p && p.id===expected.id && p.r===expected.r && p.maxHp===expected.maxHp &&
      p.power===expected.power && p.guard===expected.guard && p.kind===expected.kind &&
      p.hero===expected.hero && p.boss===expected.boss && nonnegative(p.hp) && p.hp<=p.maxHp &&
      Number.isFinite(p.facing) && Math.abs(p.x)<=8-p.r && Math.abs(p.z)<=10-p.r &&
      Number.isFinite(p.x) && Number.isFinite(p.z) && nonnegative(p.hit) &&
      map.obstacles.every(o=>distance(p,o)>=o.r+p.r-1e-6) &&
      nonnegative(p.attack) && nonnegative(p.cooldown) &&
      (p.move===undefined || attacks.includes(p.move));
  }
  if (!d.party.every((p,i)=>unit(p,baseline.party[i]) && p.gear &&
      (p.style===undefined || p.style===heroStyle(p)) &&
      (p.moveIndex===undefined || [0,1,2].includes(p.moveIndex)) &&
      (p.chargeHits===undefined || (p.hero && Number.isInteger(p.chargeHits) && p.chargeHits>=0 && p.chargeHits<=chargeHits)) &&
      (p.charge===undefined || (p.hero && nonnegative(p.charge) && p.charge<=chargeSeconds &&
        (!p.charge || p.chargeHits===chargeHits))) && (!p.gear.attack || attacks.includes(p.gear.attack))) ||
      !d.enemies.every((p,i)=>unit(p,enemies[i]) && typeof p.awake==='boolean') ||
      !d.effects.every(e=>e && attacks.includes(e.kind) && nonnegative(e.age) && e.age<e.duration &&
        e.duration===(finisherKinds.includes(e.kind)?.72:.34) && [e.fromX,e.fromZ,e.x,e.z].every(Number.isFinite))) return false;
  if (!d.party[0].hp) return d.phase==='defeat';
  if (d.enemies.some(e=>e.hp) || pendingFinisher(d)) return d.phase==='fight';
  return d.floor===3 ? ['chest','looted'].includes(d.phase) : d.phase==='exit';
}
