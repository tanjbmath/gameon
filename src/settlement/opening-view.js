import * as T from 'three';
import {buildings} from './definitions.js';
import {entrance} from './layout.js';

// One reusable bit of opening-day scenery, rendered only for the celebration.
export function createOpeningView(scene,ground) {
  const root=new T.Group();
  root.name='Opening-day pennants';
  root.visible=false;
  const timber=new T.MeshStandardMaterial({color:'#905735',roughness:.9});
  const brass=new T.MeshStandardMaterial({color:'#f3b94e',roughness:.7});
  const pole=new T.CylinderGeometry(.036,.067,2.16,8);
  const top=new T.SphereGeometry(.078,8,5);
  for(const side of [-1,1]){
    const stem=new T.Mesh(pole,timber),finial=new T.Mesh(top,brass);
    stem.position.set(side*1.19,1.08,0);finial.position.set(side*1.19,2.15,0);
    root.add(stem,finial);
  }
  const line=[],points=[],colors=[],swatches=['#ffbd3d','#d55b47','#307f7c','#f3c88a','#547dbb'];
  const height=x=>1.81+.21*(x/1.19)**2;
  for(let i=0;i<=10;i++){
    const x=-1.19+i*.238;
    line.push(new T.Vector3(x,height(x),0));
  }
  for(let i=0;i<7;i++){
    const x=-.99+.33*i,left=x-.139,right=x+.139;
    points.push(left,height(left),0,right,height(right),0,x+.017,height(x)-.33,.045);
    const color=new T.Color(swatches[i%swatches.length]).toArray();
    for(let j=0;j<3;j++)colors.push(...color);
  }
  root.add(new T.Line(new T.BufferGeometry().setFromPoints(line),new T.LineBasicMaterial({color:'#c49257'})));
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})));
  scene.add(root);
  let previous=null;
  return (s)=>{
    const a=s.realm.gathering,site=a?.kind==='opening'?s.buildings.find(b=>b.id===a.site):null;
    root.visible=!!site;
    if(!site || site===previous)return;
    const point=entrance(site,.29);
    root.position.set(point.x,ground(point.x,point.z),point.z);
    root.rotation.y=site.angle;
    root.scale.x=Math.min(1,buildings[site.kind].width/2.9);
    previous=site;
  };
}
