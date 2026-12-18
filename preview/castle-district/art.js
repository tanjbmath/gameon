import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {districtLayout,keep} from './layout.js';
import {landmarkArtists} from './landmarks.js';

// Code-native concept kit. Reuse the same batches across the wall, gate and
// great hall so the preview need not ship a separate model for every bend.
const palette=['#9b9c94','#b2ab9d','#bbb19f','#a3a49d','#a09a8c','#bfb9a8'];
const trim='#d7cbb2',shadow='#556268',slate='#4c6574',slateLight='#637d88',slateDark='#3f5667',
  wood='#654531',banner='#8f3c42',gold='#e3b979';
const color=new T.Color();

export function placeCastleDistrict(scene,height,points,stage='finished',landmark='hall'){
  const geometries=[];
  function sculpt(p,artist,scaleX=1,scaleZ=1){
    const floor=height(p.x,p.z)+.045;
    const unjoin=(src,tint,x,y,z,rot=0)=>{
      const g=src.index?src.toNonIndexed():src;
      if(g!==src)src.dispose();
      g.deleteAttribute('uv');g.rotateY(rot);g.translate(x,y,z);g.scale(scaleX,1,scaleZ);g.rotateY(p.angle);g.translate(p.x,floor,p.z);
      const rgb=new Float32Array(g.attributes.position.count*3);
      color.set(tint);
      for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
      g.setAttribute('color',new T.BufferAttribute(rgb,3));geometries.push(g);
    };
    function cube(x,y,z,w,h,d,c,rot){unjoin(new T.BoxGeometry(w,h,d),c,x,y,z,rot);}
    function cyl(x,y,z,radTop,radBottom,h,n,c,rot){unjoin(new T.CylinderGeometry(radTop,radBottom,h,n),c,x,y,z,rot);}
    function solid(points,d,c,x,y,z,rot){
      const shape=new T.Shape();points.forEach(([u,v],i)=>i?shape.lineTo(u,v):shape.moveTo(u,v));
      shape.closePath();
      unjoin(new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}).translate(0,0,-d/2),c,x,y,z,rot);
    }
    let seq=0;
    const stone=()=>palette[(seq++*7+Math.round(p.x*19+p.z*13)+6000)%palette.length];
    function window(x,y,z,w,h,rot=0){
      const shape=[[-w/2,0],[w/2,0],[w/2,h*.70],[0,h],[-w/2,h*.70]];
      solid(shape,.047,trim,x,y,z,rot);
      solid(shape.map(([a,b])=>[a*.69,b*.83+.10]),.052,shadow,x,y,z,rot);
      const nx=Math.sin(rot)*.04,nz=Math.cos(rot)*.04;
      cube(x+nx,y+h*.30,z+nz,w*.68,.05,.065,trim,rot);
      if(w>.33)cube(x+nx,y+h*.34,z+nz,.047,h*.66,.065,trim,rot);
    }
    function flag(x,y,z,dir=0,large=false){
      const n=large?1.24:.88,h=n*.65;
      cyl(x,y+h/2,z,.035,.035,h+.24,6,wood);
      cyl(x,y+h+.1,z,.064,.064,.1,8,gold);
      solid([[0,0],[n,.05],[n*.78,h*.32],[n,h*.70],[0,h*.72]],.02,banner,x,y+.12,z,dir);
      solid([[.16,.13],[.33,.13],[.42,.26],[.34,.41],[.16,.41],[.075,.27]],.024,gold,x,y+.12,z+.018,dir);
    }
    function shield(x,y,z,rot=0){
      solid([[-.29,.40],[.29,.40],[.29,-.08],[.18,-.24],[0,-.39],[-.18,-.24],[-.29,-.08]],.055,banner,x,y,z,rot);
      solid([[0,.26],[.13,.12],[0,-.07],[-.13,.12]],.065,gold,x,y,z,rot);
    }
    function roof(x,y,z,w,d,h,rot=0,colors=[slate,slateLight,slateDark]){
      const [low,high,dark]=colors;
      // A wide pitched roof with visible overlapping bands and dark ends.
      solid([[-w/2,0],[0,h],[w/2,0]],d,dark,x,y,z,rot);
      const a=Math.atan2(h,w/2),r=Math.hypot(h,w/2);
      for(const side of [-1,1]){
        for(let k=0;k<5;k++){
          const t=(k+.5)/5;
          const geo=new T.BoxGeometry(r/5+.045,.074,d+.18);
          geo.rotateZ(side===-1?a:-a);
          const tx=x+Math.cos(rot)*side*w/2*(1-t),tz=z-Math.sin(rot)*side*w/2*(1-t);
          unjoin(geo,k%2?low:high,tx,y+t*h+.01,tz,rot);
        }
      }
      cube(x,y+h,z,.145,.15,d+.24,dark,rot);
    }
    function tower(x,z,r,h,round,cap='battles'){
      const n=round?8:4,rot=round?Math.PI/8:Math.PI/4;
      cyl(x,.21,z,r*1.11,r*1.17,.42,n,shadow,rot);
      cyl(x,h*.50,z,r,r*1.04,h,n,stone(),rot);
      cyl(x,h-.16,z,r*1.11,r*1.025,.23,n,trim,rot);
      if(cap==='roof'){
        cyl(x,h+.20,z,r*1.23,r*1.18,.42,n,slateDark,rot);
        cyl(x,h+.80,z,r*.65,r*1.24,.85,n,slate,rot);
        cyl(x,h+1.45,z,.08,r*.69,.66,n,slateLight,rot);
        cyl(x,h+1.80,z,.07,.09,.16,n,gold);
      } else {
        for(let j=0;j<n;j++){
          const a=j*Math.PI*2/n;
          cube(x+Math.sin(a)*r*.84,h+.12,z+Math.cos(a)*r*.84,.37,.48,.33,trim,a);
        }
      }
      for(const side of [-1,1]){
        window(x,.54*h,z+side*r*(round?.927:.705),.24,h*.25,side===-1?Math.PI:0);
      }
    }
    artist({cube,cyl,solid,stone,flag,shield,tower,roof,window});
  }
  function wall(p,i){
    sculpt(p,({cube,stone})=>{
      const w=p.width;
      if(w<.07)return;
      cube(0,.13,0,w+.065,.26,.75,shadow);
      const top=2.17+(i%4===0?.16:0),rows=6;
      cube(0,top*.48,0,w+.055,top*.89,.60,stone());
      for(let r=0;r<rows;r++){
        const n=Math.max(1,Math.round(w/.86)+(r%2)),d=w/n,y=.27+(r+.5)*(top-.30)/rows;
        for(let j=0;j<n;j++)cube((j+.5)*d-w/2,y,0,Math.max(.05,d-.023),(top-.3)/rows-.033,.62+.045*((r+j)%3),stone());
      }
      cube(0,top+.05,0,w+.085,.16,.78,trim);
      const n=Math.max(1,Math.round(w/.80));
      for(let j=0;j<n;j++)cube((j+.5)*w/n-w/2,top+.26,0,Math.min(.47,w/n*.74),.36,.65,palette[(i+j)%palette.length]);
    });
  }
  function gate(p,main){
    sculpt(p,({cube,solid,stone,tower,flag,shield,window})=>{
      const half=p.width/2, inner=main?1.59:1.28, r=main?2.11:1.57,h=main?1.78:1.35;
      const D=main?1.63:.93;
      for(const n of [-1,1]){
        const x=n*(r+inner)/2;
        cube(x,.22,0,r-inner+.12,.42,D+.12,shadow);
        for(let i=0;i<5;i++)cube(x,.24+(i+.5)*(h-.24)/5,0,r-inner,(h-.24)/5-.017,D,stone());
      }
      for(let j=0;j<11;j++){
        const a=Math.PI*j/11+.006,b=Math.PI*(j+1)/11-.006;
        solid([[inner*Math.cos(a),inner*Math.sin(a)],[r*Math.cos(a),r*Math.sin(a)],[r*Math.cos(b),r*Math.sin(b)],[inner*Math.cos(b),inner*Math.sin(b)]],D,j===5?trim:stone(),0,h,0);
      }
      if(main){
        cube(0,h+r+.02,0,3.20,.36,D+.08,stone());
        cube(0,h+r+.25,0,3.40,.18,D+.26,trim);
        const x=half+.42;
        tower(-x,0,1.05,4.50,true,'roof');tower(x,0,1.16,4.68,true,'roof');
        flag(x,6.45,0,0,true);
        for(const side of [-1,1]){
          shield(0,h+r-.27,side*(D/2+.04),side<0?Math.PI:0);
          for(const j of [-1,1])window(j*.9,h+r-.40,side*(D/2+.038),.21,.40,side<0?Math.PI:0);
        }
      }else{
        shield(0,h+r-.24,D/2+.035);
      }
    });
  }
  function greatHall(){
    sculpt(keep,({cube,solid,stone,tower,roof,window,shield,flag})=>{
      const w=4.89,d=5.28,x=-.05,front=d/2;
      cube(0,.24,0,w+.06,.45,d+.15,shadow);
      cube(x,2.63,0,w,4.73,d,stone());
      cube(x,1.92,0,w+.10,.19,d+.14,trim);
      cube(x,3.55,0,w+.12,.19,d+.14,trim);
      cube(x,4.97,0,w+.16,.23,d+.15,trim);
      for(let i=0;i<9;i++){
        const y=.53+i*.482;
        for(const side of [-1,1])for(const end of [-1,1]){
          cube(x+side*(w/2-.22),y,end*(front+.015),i%2?.50:.31,.37,.078,trim);
          cube(x+side*(w/2+.015),y,end*(front-.22),.078,.38,i%2?.29:.52,trim);
        }
      }
      roof(x,5.05,-.04,w+.35,d+.06,1.90);
      // Entry porch, recessed wooden door and stone steps.
      solid([[-.65,0],[.65,0],[.65,1.13],[0,1.63],[-.65,1.13]],.12,trim,-.62,.32,front+.03);
      solid([[-.49,0],[.49,0],[.49,1.04],[0,1.40],[-.49,1.04]],.16,wood,-.62,.37,front+.04);
      for(let i=0;i<3;i++)cube(-.62,.09+i*.11,front+.34-i*.105,1.45,.16,.34,trim);
      for(const y of [2.14,3.79]){
        for(const x of [-1.62,-.60,.56,1.63])window(x,y,front+.045,.55,.91);
        for(const side of [-1,1])for(const z of [-1.58,-.27,1.25])window(side*2.45,y,z,.48,.87,side*Math.PI/2);
      }
      for(const z of [-1.75,-.6,.55,1.72])window(-2.52,.84,z,.28,.79,-Math.PI/2);
      cube(-1.65,5.65,-1.59,.44,1.82,.48,'#887668');
      cube(-1.65,6.61,-1.59,.64,.16,.63,trim);
      // Main stair tower and roof lift the hall above the roofs around it.
      tower(1.57,-1.73,1.0,7.66,true,'roof');
      flag(1.63,9.34,-1.71,.20,true);
      shield(-.62,1.74,front+.10);
      shield(1.57,5.65,-.77);
    },.87,.91);
  }
  const {pieces,gates}=districtLayout(points);
  pieces.forEach((p,i)=>{
    if(stage==='works'&&(i>Math.floor(pieces.length*.56)||p.type==='gatehouse'))return;
    if(p.type==='wall')wall(p,i);
    else if(p.type==='tower')sculpt(p,({tower,flag})=>{
      tower(0,0,p.width*.51,3.28+i%3*.38,p.round,i%3===0?'roof':'battles');
      if(i%3===1)flag(0,3.80,0,i*.25);
    });else gate(p,p.type==='gatehouse');
  });
  const landmarkStart=geometries.length;
  if(stage!=='works'){
    if(Object.hasOwn(landmarkArtists,landmark))sculpt(keep,landmarkArtists[landmark]);
    else greatHall();
  }
  const landmarkBox=new T.Box3();
  for(const g of geometries.slice(landmarkStart)){
    g.computeBoundingBox();
    landmarkBox.union(g.boundingBox);
  }
  const mesh=new T.Mesh(mergeGeometries(geometries),new T.MeshStandardMaterial({roughness:.96,vertexColors:true,side:T.DoubleSide}));
  mesh.name='Castle district concept';
  mesh.castShadow=true;mesh.receiveShadow=true;
  scene.add(mesh);geometries.forEach(g=>g.dispose());
  return {mesh,gates,landmarkBox};
}
