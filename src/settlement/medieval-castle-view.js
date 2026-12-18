import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {assetObject} from '../view/models.js';
import {castleJob,standingCastle,castlePieces} from './medieval-castle.js';

const limestone=['#838788','#a2a3a0','#b1aea4','#969b9b','#c1bba9'];
const materials=[new T.MeshStandardMaterial({vertexColors:true,roughness:.98}),
  new T.MeshStandardMaterial({color:'#476377',roughness:.86,side:T.DoubleSide}),
  new T.MeshStandardMaterial({color:'#664b36',roughness:1})];
const color=new T.Color();
const archRadius=1.52, spring=1.65, archWidth=4.18;
const clamp=T.MathUtils.clamp;
function masonry(p,emit){
  let serial=0;
  const stone=(x,y,z,w,h,d,palette)=>emit(0,new T.BoxGeometry(w,h,d),palette??limestone[(serial++*7+p.id.length)%limestone.length],x,y,z);
  const timber=(x,y,z,w,h,d)=>emit(2,new T.BoxGeometry(w,h,d),'#ffffff',x,y,z);
  if(p.type==='wall'){
    stone(0,.23,0,p.width+.07,.46,.86,'#939697');
    const courses=5;
    for(let r=0;r<courses;r++){
      const n=Math.ceil(p.width/.76)+(r%2),w=p.width/n;
      for(let j=0;j<n;j++)stone((j+.5)*w-p.width/2,.43+(r+.5)*.29,0,w-.028,.275,.69+.05*((j+r)%3));
    }
    stone(0,1.99,0,p.width+.03,.20,.91,'#bbb7aa');
    const n=Math.max(2,Math.round(p.width/.83));
    for(let j=0;j<n;j++)stone((j+.5)*p.width/n-p.width/2,2.23,0,.44,.38,.84,'#a7a89e');
  }else if(p.type==='tower'){
    stone(0,.19,0,1.77,.38,1.77);
    stone(0,1.57,0,1.49,2.7,1.49,'#a8a69d');
    for(let r=0;r<7;r++){
      const y=.39+r*.371;
      for(const d of [-1,1]){
        stone(d*.65,y,d*.695,.25,.34,.2,r%2?'#b1aba0':'#8d9292');
        stone(-d*.695,y,d*.65,.2,.34,.25,r%2?'#b1aba0':'#8d9292');
      }
    }
    stone(0,2.92,0,1.71,.19,1.71,'#777f83');
    stone(0,3.09,0,1.8,.18,1.8,'#c4beb0');
    for(const x of [-.66,0,.66])for(const z of [-.66,0,.66])
      if(x||z)stone(x,3.31,z,.34,.38,.34,'#aeaa9f');
    if(p.id==='southwest-tower'||p.id==='northeast-tower'){
      timber(0,3.82,0,.065,1.19,.065);
      const pennant=new T.Shape().moveTo(0,0).lineTo(0,.40).lineTo(.90,.22).lineTo(.56,.10).closePath();
      emit(1,new T.ShapeGeometry(pennant),'#ffffff',.045,3.98,0);
    }
    for(const side of [-1,1]){
      stone(0,2.09,side*.747,.15,.44,.026,'#465960');
      stone(side*.747,2.09,0,.026,.44,.15,'#465960');
    }
  }else{
    const r=archRadius,R=archWidth/2;
    for(const side of [-1,1]){
      const w=R-r,x=(R+r)*side/2;
      stone(x,.16,0,w+.1,.32,1.13,'#898e8e');
      for(let i=0;i<5;i++)stone(x,.31+(i+.5)*.27,0,w-.014,.255,1.0);
      stone(x,1.67,0,w+.06,.18,1.13,'#bdb6a5');
    }
    // The true open arch is assembled from separate voussoirs.
    for(let n=0;n<11;n++){
      const a=Math.PI*n/11+.009,b=Math.PI*(n+1)/11-.009;
      const radius=R-.15;
      const shape=new T.Shape().moveTo(r*Math.cos(a),r*Math.sin(a))
        .lineTo(radius*Math.cos(a),radius*Math.sin(a))
        .lineTo(radius*Math.cos(b),radius*Math.sin(b))
        .lineTo(r*Math.cos(b),r*Math.sin(b)).closePath();
      const geo=new T.ExtrudeGeometry(shape,{depth:1.05,bevelEnabled:false});
      emit(0,geo,n===5?'#d0c4ab':limestone[n%limestone.length],0,spring,-.525);
    }
    for(const side of [-1,1]){
      timber(0,3.45,side*.42,.65,.66,.08);
      const badge=new T.Shape().moveTo(-.27,.31).lineTo(.27,.31).lineTo(.27,-.14).lineTo(0,-.32).lineTo(-.27,-.14).closePath();
      emit(1,new T.ShapeGeometry(badge),'#ffffff',0,3.42,side*.47);
    }
  }
}

export function createCastleView(scene,assets,height){
  const root=new T.Group(), finished=new T.Group(), building=new T.Group();
  root.name='Medieval Castle';
  root.add(finished,building);scene.add(root);
  let signature=null,workId=null,workStep=-1,scaffolding=null;
  const demolitions=new Map();
  function clear(group){
    for(const obj of [...group.children]){group.remove(obj);if(obj.isMesh)obj.geometry.dispose();}
  }
  function fill(group,items,ceiling=Infinity){
    const batches=materials.map(()=>[]);
    for(const p of items){
      const floor=height(p.x,p.z)+.045;
      masonry(p,(mat,source,tint,x,y,z)=>{
        if(ceiling!==Infinity){
          source.computeBoundingBox();
          if(source.boundingBox.max.y+y>ceiling){source.dispose();return;}
        }
        let geo=source.index?source.toNonIndexed():source;
        if(geo!==source)source.dispose();
        geo.deleteAttribute('uv');color.set(tint);
        const rgb=new Float32Array(geo.attributes.position.count*3);
        for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
        geo.setAttribute('color',new T.BufferAttribute(rgb,3));
        geo.translate(x,y,z);geo.rotateY(p.angle);
        geo.translate(p.x,floor,p.z);
        batches[mat].push(geo);
      });
    }
    for(const [i,geos] of batches.entries()){
      if(!geos.length)continue;
      const mesh=new T.Mesh(mergeGeometries(geos),materials[i]);
      geos.forEach(g=>g.dispose());
      mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
    }
  }
  return state=>{
    if(!state.realm?.castle)return;
    const standing=standingCastle(state);
    const key=standing.map(p=>p.id).join(',');
    if(key!==signature){signature=key;clear(finished);fill(finished,standing);}
    const active=new Set();
    for(const job of state.jobs){
      if(!job.castleClearance||job.elapsed/job.duration>=.20)continue;
      for(const id of job.castleClearance){
        const key=job.id+':'+id;
        active.add(key);
        const piece=castlePieces.find(p=>p.id===id);
        if(!demolitions.has(key)){
          const group=new T.Group();
          root.add(group);fill(group,[piece]);
          demolitions.set(key,group);
        }
        const group=demolitions.get(key);
        group.scale.y=Math.max(.01,1-job.elapsed/(job.duration*.20));
        group.position.y=(height(piece.x,piece.z)+.045)*(1-group.scale.y);
      }
    }
    for(const [key,group] of demolitions){
      if(active.has(key))continue;
      clear(group);group.removeFromParent();demolitions.delete(key);
    }
    const work=castleJob(state);
    const p=work?.wall;
    const id=work?.id;
    if(id!==workId){
      workId=id;workStep=-1;
      clear(building);
      scaffolding?.removeFromParent();scaffolding=null;
      if(p){
        if(assets.scaffold){
          scaffolding=assetObject(assets.scaffold,p.type==='tower'?1.65:1.36);
          const {x,z}=work.workPoint;
          scaffolding.position.set(x+Math.cos(p.angle)*.65,height(x,z),z-Math.sin(p.angle)*.65);
          scaffolding.rotation.y=p.angle;
          root.add(scaffolding);
        }
      }
    }
    if(p){
      const progress=clamp(work.elapsed/work.duration,0,1);
      const step=work.supplied?Math.floor(progress*8):-1;
      if(step!==workStep){
        workStep=step;clear(building);
        const top=p.type==='wall'?2.43:p.type==='gate'?3.70:4.42;
        if(step>=0)fill(building,[p],.47+(top-.47)*(step/8));
      }
      if(scaffolding)scaffolding.visible=work.supplied;
    }
  };
}
