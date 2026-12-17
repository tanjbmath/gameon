import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { writeFile } from 'node:fs/promises';
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend();}
};
const pi=Math.PI;
let root=new T.Group();
function form(parent,geometry,color,x,y,z){
  const obj=new T.Mesh(geometry,new T.MeshBasicMaterial({color}));
  obj.position.set(x,y,z);
  parent.add(obj);
  return obj;
}
function block(p,c,x,y,z,w,h,d){return form(p,new T.BoxGeometry(w,h,d),c,x,y,z)}
function round(p,c,x,y,z,r,b,h,s=10){return form(p,new T.CylinderGeometry(r,b,h,s),c,x,y,z)}
function ball(p,c,x,y,z,w,h,d,detail=0){
  const mesh=form(p,new T.DodecahedronGeometry(1,detail),c,x,y,z);
  mesh.scale.set(w,h,d);
  return mesh;
}
function cut(p,c,points,z,depth,bevel=.015){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  return form(p,new T.ExtrudeGeometry(shape,{depth,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel}),c,0,0,z);
}
const brass='#edac49', copper='#a4592f', night='#143349',mint='#67ffda',glow='#ffdf72', ivory='#fff1bc',moss='#649948';
function star(p,x,y,z,r,c=glow){
  return cut(p,c,Array.from({length:8},(_,i)=>{
    const angle=pi*i/4,size=i%2?r*.3:r;
    return [x+size*.76*Math.cos(angle),y+size*Math.sin(angle)]
  }),z,.02,.003);
}

// Keep pivots as named groups. Merge each rigid part into at most two draw calls.
const dark='#252530',berry='#ec4857',jade='#21a885',violet='#8758cb',pink='#ff72ea',ice='#66e8ff';
const sides=[-1,1];
const luminous=new Set([mint,glow,ivory,pink,ice]);
function joint(name,side,x,y,z) {
  const g=new T.Group();
  g.name=name+(side<0?'L':'R');
  g.position.set(x*side,y,z);
  root.add(g);
  return g;
}
function eye(p,x,y,z,r,c=glow) {
  ball(p,dark,x,y,z,r*1.38,r*1.38,r*.73);
  ball(p,c,x,y,z+r*.39,r,r,r*.62);
  ball(p,ivory,x-r*.23,y+r*.32,z+r,.025,.027,.015);
}
function band(p,c,y,r,h=.06) { round(p,c,0,y,0,r,r,h,12); }
function spike(p,c,x,y,z,r,h) {return round(p,c,x,y,z,.009,r,h,6);}
async function exportModel(name,folder) {
  const scene=new T.Group();
  scene.name=name;
  for(const part of [root,...root.children.filter(n=>n.isGroup)]) {
    const dest=part===root?scene:new T.Group();
    if(part!==root) {
      dest.name=part.name;
      dest.position.copy(part.position);
      scene.add(dest);
    }
    const layers=[[],[]];
    for(const m of part.children.filter(n=>n.isMesh)) {
      m.updateMatrix();
      const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix);
      g.deleteAttribute('uv');
      g.computeVertexNormals();
      const color=m.material.color;
      const a=new Float32Array(g.attributes.position.count*3);
      for(let i=0;i<a.length;i+=3)color.toArray(a,i);
      g.setAttribute('color',new T.BufferAttribute(a,3));
      layers[Number(luminous.has('#'+color.getHexString()))].push(g);
    }
    layers.forEach((list,i)=>{
      if(!list.length)return;
      const geo=mergeVertices(mergeGeometries(list));
      const mat=i?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
      dest.add(new T.Mesh(geo,mat));
    });
  }
  const bytes=await new GLTFExporter().parseAsync(scene,{binary:true});
  await writeFile('src/assets/'+folder+'/'+name+'.glb',new Uint8Array(bytes));
  console.log(name,bytes.byteLength);
  root=new T.Group();
}

export {T,pi,root,form,block,round,ball,cut,brass,copper,night,mint,glow,ivory,moss,star,
  dark,berry,jade,violet,pink,ice,sides,joint,eye,band,spike,exportModel};
