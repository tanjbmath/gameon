import * as THREE from 'three';

const positiveY=new THREE.Vector3(0,1,0),negativeY=new THREE.Vector3(0,-1,0);
const flatness=.985,step=.025;
const snap=n=>Math.round(n*40)/40;
export function createHomeSurfaceProbe(){
  const ray=new THREE.Raycaster(),start=new THREE.Vector3(),direction=new THREE.Vector3();
  const normal=new THREE.Vector3(),matrix=new THREE.Matrix3();
  function tags(node,omit){
    let support=null,decorated=false;
    for(let p=node;p;p=p.parent){
      if(omit&&p.userData.homeItem===omit)return null;
      if(p.userData.homeItem)decorated=true;
      if(p.userData.homeSupport)support='garden:'+p.userData.homeSupport;
      if(p.userData.cabinSupport)support='cabin:'+p.userData.cabinSupport;
    }
    return {support,decorated};
  }
  function cast(roots,from,toward,far,omit){
    ray.set(from,toward);ray.near=.009;ray.far=far;
    return ray.intersectObjects(roots,true).find(hit=>hit.face&&tags(hit.object,omit));
  }
  function flatHit(hit){
    matrix.getNormalMatrix(hit.object.matrixWorld);
    return normal.copy(hit.face.normal).applyNormalMatrix(matrix).y>=flatness;
  }
  function supportId(hit,side,omit){
    const meta=tags(hit.object,omit);
    return side==='interior'&&!meta.decorated?'cabin-flat':meta.support;
  }
  return function probe({roots,eye,side,height,ground,size,omit}){
    if(!eye||!roots?.length)return null;
    const sy=Math.sin(eye.pitch),cy=Math.cos(eye.pitch);
    start.set(eye.x,height+1.62,eye.z);
    direction.set(Math.sin(eye.yaw)*cy,sy,Math.cos(eye.yaw)*cy);
    const limit=ground?Math.hypot(ground.x-eye.x,ground.z-eye.z)/Math.max(.001,cy)+.085:7.5;
    const hit=cast(roots,start,direction,limit,omit);
    if(!hit)return null;
    if(side==='interior'&&hit.point.y<.115&&!tags(hit.object,omit).decorated)return null;
    const point={x:snap(hit.point.x),z:snap(hit.point.z),y:Math.round(hit.point.y*1000)/1000};
    const support=supportId(hit,side,omit);
    const blocked={point,ok:false};
    if(!support||!flatHit(hit)||point.y>height+1.62||size.floorOnly)return blocked;
    const u=size.w*.5+step,v=size.d*.5+step;
    // All corners and edge midpoints must land on the same level and
    // support. This prevents using a tabletop edge, gap or sloped mesh.
    for(const ox of [-u,0,u])for(const oz of [-v,0,v]){
      const worldX=point.x+ox,worldZ=point.z+oz;
      start.set(worldX,point.y+.072,worldZ);
      const f=cast(roots,start,negativeY,.16,omit);
      if(!f||Math.abs(f.point.y-point.y)>.027||!flatHit(f)||supportId(f,side,omit)!==support)return blocked;
      start.set(worldX,point.y+.035,worldZ);
      if(cast(roots,start,positiveY,Math.max(.03,size.height-.025),omit))return blocked;
    }
    return {point:{...point,surface:support},ok:true};
  };
}
