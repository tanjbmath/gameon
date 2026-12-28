import * as THREE from 'three';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
// Indoor navigation has collision queries but no route planner. A bounded
// grid search gives the trail a route around furniture without changing movement.
function indoorRoute(nav,from,to){
  const step=.3,key=p=>Math.round(p.x/step)+','+Math.round(p.z/step),queue=[from],seen=new Set([key(from)]),parents=new Map();
  for(let i=0;i<queue.length&&i<2500;i++){
    const p=queue[i];
    if(nav.lineClear(p,to)){
      const path=[to];let v=p;while(v!==from){path.unshift(v);v=parents.get(v);}
      const smooth=[];let start=from;
      while(path.length){let j=path.length-1;while(j>0&&!nav.lineClear(start,path[j]))j--;start=path[j];smooth.push(start);path.splice(0,j+1);}
      return smooth;
    }
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const q={x:p.x+dx*step,z:p.z+dz*step},id=key(q);
      if(seen.has(id)||!nav.clear(q)||!nav.lineClear(p,q))continue;
      seen.add(id);parents.set(q,p);queue.push(q);
    }
  }return null;
}
// Re-use the existing walking navigation; never direct the child through walls.
// Replan at controlled intervals and only advance to a visible future corner.
export function createTaskTrailRoute(){
  let cache=null,last=null;
  return (target,eye,walkingNav,now=performance.now())=>{
    if(!valid(target)||!valid(eye)||!walkingNav||eye.climbing||eye.grounded===false){cache=last=null;return null;}
    const nav=walkingNav.foodNavigation?.()??walkingNav;
    const raw=target.stand??target;
    if(last?.nav===nav&&dist(last.raw,raw)<.2&&dist(last.eye,eye)<.16&&now-last.at<240)return last.result;
    const result=value=>{last={nav,raw:{x:raw.x,z:raw.z},eye:{x:eye.x,z:eye.z},at:now,result:value};return value;};
    let goal=nav.clear?.(raw)===false?nav.project?.(raw):raw;
    // The inside door is sometimes just outside the walkable padding.
    if(!valid(goal)&&!nav.route){
      let best=Infinity;
      for(let i=0;i<24;i++)for(const r of [.2,.4,.65,.9]){const p={x:raw.x+Math.cos(i*Math.PI/12)*r,z:raw.z+Math.sin(i*Math.PI/12)*r};if(r<best&&nav.clear(p)){goal=p;best=r;}}
    }
    if(!valid(goal)){cache=null;return result(null);}
    const clear=(a,b)=>nav.lineClear(a,b);
    if(cache?.nav!==nav||!cache||dist(cache.goal,goal)>.32||now-cache.at>1200){
      // The route may be null when there is no legal connection. Never invent a straight line.
      const path=clear(eye,goal)?[goal]:(nav.route?nav.route(eye,goal):indoorRoute(nav,eye,goal));
      cache={nav,goal:{x:goal.x,z:goal.z},path:path?.filter(valid)??[],at:now,index:0};
    }
    const c=cache;
    if(!c.path.length)return result(null);
    let index=-1;
    for(let i=c.path.length-1;i>=c.index;i--)if(clear(eye,c.path[i])){index=i;break;}
    if(index<0){c.at=-Infinity;return result(null);}
    c.index=index;
    let origin=eye;const points=[{x:eye.x,z:eye.z}];
    for(const point of c.path.slice(index)){
      if(!clear(origin,point)){c.at=-Infinity;break;}
      if(dist(origin,point)>.025){points.push(point);origin=point;}
    }
    return result({points,goal:c.goal,arrived:dist(eye,c.goal)<.55,complete:dist(origin,c.goal)<.05});
  };
}
// A soft translucent walkable ribbon with a small destination ring, both
// depth-tested (no ghost through buildings). One fixed buffer, no per-frame meshes.
export function createTaskTrailArt(scene,ground){
  const group=new THREE.Group();group.name='Task guidance ground trail';group.visible=false;
  const max=1024, positions=new Float32Array(max*18);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setDrawRange(0,0);
  const material=new THREE.MeshBasicMaterial({color:'#65ef83',transparent:true,opacity:.48,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4});
  const ribbon=new THREE.Mesh(geometry,material);ribbon.frustumCulled=false;ribbon.renderOrder=9;group.add(ribbon);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.24,.44,36),new THREE.MeshBasicMaterial({color:'#8aff9b',transparent:true,opacity:.76,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-5}));
  ring.rotation.x=-Math.PI/2;ring.renderOrder=10;group.add(ring);scene.add(group);
  let last='';
  function set(route,parent=scene,groundAt=ground){
    const moved=group.parent!==parent;if(moved)parent.add(group);
    if(!route?.points?.length){const changed=group.visible;group.visible=false;last='';return changed;}
    const stamp=route.points.map(p=>[Math.round(p.x*10),Math.round(p.z*10)].join(',')).join(';')+':'+route.complete+':'+route.arrived;
    if(!moved&&stamp===last&&group.visible)return false;
    last=stamp;group.visible=true;let cursor=0;
    const vertex=(p)=>{positions[cursor++]=p.x;positions[cursor++]=groundAt(p.x,p.z)+.075;positions[cursor++]=p.z;};
    let travelled=0;
    // Sample slopes rather than drawing long flat strips across elevation.
    for(let i=1;i<route.points.length&&cursor<positions.length-18;i++){
      const a=route.points[i-1],b=route.points[i],len=dist(a,b);
      if(len<.025)continue;
      const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,w=.27;
      const steps=Math.ceil(len/.45);
      for(let j=0;j<steps&&cursor<=positions.length-18;j++){
        const t0=j*len/steps,t1=(j+1)*len/steps;
        if(travelled+t1<.32)continue;
        const point=(t,side)=>({x:a.x+dx*t-dz*w*side,z:a.z+dz*t+dx*w*side});
        const lo=Math.max(t0,.32-travelled);
        const p=point(lo,-1),q=point(lo,1),r=point(t1,-1),s=point(t1,1);
        vertex(p);vertex(q);vertex(r);vertex(q);vertex(s);vertex(r);
      }
      travelled+=len;
    }
    geometry.attributes.position.needsUpdate=true;geometry.setDrawRange(0,cursor/3);
    ring.visible=!!route.complete;ring.position.set(route.goal.x,groundAt(route.goal.x,route.goal.z)+.095,route.goal.z);
    return true;
  }
  return {group,ribbon,ring,set};
}
