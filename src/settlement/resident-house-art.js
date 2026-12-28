// Original, low-draw-call house shells. Existing cabin footprint/door and
// room fixtures from town-interiors.js remain the navigation authority.
// Reference: the game's existing cozy cabin, medieval stone & later-era
// interiors; emphasize readable silhouettes, proportion, appeal and staging.
// Housing/decoration references (gameplay and art direction only, no copied assets):
// https://animalcrossing.nintendo.com/new-horizons/create/
// https://www.ea.com/games/the-sims/the-sims-4/news/the-sims-4-life-and-death-creator-builds
// No external media: original procedural meshes follow the existing GameOn palette.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {houseSize,houseRoom} from './resident-home.js';

const themes={
  woodland:{wall:'#d9ba83',trim:'#714425',roof:'#315f43',detail:'#e7c07c',glass:'#8ac3b4',floor:'#a67c50',inside:'#f2dab0',cloth:'#548668'},
  manor:{wall:'#e3cbb2',trim:'#8d6862',roof:'#963f50',detail:'#e1b966',glass:'#93b5c8',floor:'#ad8774',inside:'#eaded0',cloth:'#95465c'},
  townhouse:{wall:'#af684c',trim:'#664841',roof:'#384d60',detail:'#d9b578',glass:'#9bcbd2',floor:'#8f6a54',inside:'#e3cbb8',cloth:'#46716f'},
  villa:{wall:'#efe7d5',trim:'#54787d',roof:'#98a6a0',detail:'#d5ab77',glass:'#72b7c7',floor:'#dac5a9',inside:'#eef1e7',cloth:'#328f92'},
  orbital:{wall:'#cfdce1',trim:'#526980',roof:'#526577',detail:'#77e0ef',glass:'#509ebc',floor:'#94aeb9',inside:'#e1ebf0',cloth:'#655eb0'},
};
function builder(){
  const batches=new Map();
  function mesh(g,color,x,y,z,rz=0,ry=0){
    const m=new THREE.Mesh(g);m.position.set(x,y,z);m.rotation.set(0,ry,rz);m.updateMatrix();
    const geo=g.index?g.toNonIndexed():g.clone();geo.applyMatrix4(m.matrix);g.dispose();
    if(!batches.has(color))batches.set(color,[]);batches.get(color).push(geo);
  }
  const box=(w,h,d,x,y,z,c)=>mesh(new THREE.BoxGeometry(w,h,d),c,x,y,z);
  function polygon(points,depth,x,y,z,c){
    const shape=new THREE.Shape();points.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));shape.closePath();
    mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:6}),c,x,y,z);
  }
  function cylinder(r,h,x,y,z,c,n=12){mesh(new THREE.CylinderGeometry(r,r,h,n),c,x,y,z);}
  function arch(x,y,z,w,h,c,depth=.03){
    const r=w/2,s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.closePath();
    mesh(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:8}),c,x,y,z);
  }
  function finish(single=false){
    const group=new THREE.Group();
    if(single){
      const pieces=[];
      for(const [color,list] of batches)for(const geo of list){
        const c=new THREE.Color(color),count=geo.attributes.position.count,values=new Float32Array(count*3);
        for(let i=0;i<count;i++)c.toArray(values,i*3);
        geo.setAttribute('color',new THREE.BufferAttribute(values,3));
        pieces.push(geo);
      }
      const geo=mergeGeometries(pieces);pieces.forEach(g=>g.dispose());
      const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86}));mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return group;
    }
    for(const [color,list] of batches){
      const geometry=mergeGeometries(list);list.forEach(g=>g.dispose());
      const material=new THREE.MeshStandardMaterial({color,roughness:.86});
      const m=new THREE.Mesh(geometry,material);m.castShadow=true;m.receiveShadow=true;group.add(m);
    }
    return group;
  }
  return {box,mesh,polygon,cylinder,arch,finish};
}
export function disposeHouseArt(group){
  if(!group)return;
  group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});group.removeFromParent();
}
export function makeLuxuryExterior(id){
  const p=themes[id];if(!p)return null;
  const {box,polygon,cylinder,arch,finish}=builder();
  const {wall,trim,roof,detail,glass}=p;
  // All shell details are inside x ±2.05, z ±2.15. The main door is centered on +z.
  const h=id==='townhouse'?3.3:id==='manor'?2.85:2.6;
  box(4,.15,4.18,0,.075,0,trim);
  box(3.88,h,4.04,0,h/2+.15,0,wall);
  box(3.98,.15,4.16,0,.2,0,trim);
  const front=2.027;
  function window(x,y,w=.76,height=.84,z=front){
    box(w+.12,height+.12,.075,x,y,z,trim);
    box(w,height,.035,x,y,z+.045,glass);
    box(.046,height,.025,x,y,z+.071,detail);
    box(w,.046,.025,x,y,z+.071,detail);
    box(w+.18,.095,.14,x,y-height/2-.04,z,detail);
  }
  function door(){
    if(id==='manor'){
      arch(0,.22,front,1.25,1.99,detail,.045);
      arch(0,.26,front+.048,1.03,1.83,trim,.035);
    }else{
      box(1.24,2.01,.09,0,1.18,front,trim);
      box(1.02,1.81,.055,0,1.10,front+.053,id==='orbital'?glass:roof);
    }
    box(.096,.10,.049,.30,1.00,front+.093,detail);
    box(1.38,.08,.18,0,.168,2.052,detail);
  }
  door();
  if(id==='woodland'||id==='manor'||id==='townhouse'){
    // Broad gables, colored ridges and seam rhythms read clearly in town view.
    const peak=id==='woodland'?1.37:id==='manor'?1.57:.76;
    polygon([[-2.03,0],[0,peak],[2.03,0],[2.03,.13],[0,peak+.15],[-2.03,.13]],4.26,0,h+.1,-2.13,roof);
    polygon([[-1.87,0],[0,peak-.06],[1.87,0]],4.03,0,h+.12,-2.02,wall);
    box(4.06,.12,4.25,0,h+.14,0,trim);
    box(.15,.12,4.26,0,h+peak+.18,0,detail);
    if(id==='woodland'){
      for(const x of [-1.81,1.81])box(.15,h,.11,x,h/2+.15,front,trim);
      for(const x of [-1.35,1.35])window(x,1.50,.72,.88);
      window(0,h+.50,.61,.54);
      for(const x of [-1.37,1.37])box(.93,.22,.18,x,.96,front,detail);
    }else if(id==='manor'){
      for(const x of [-1.34,1.34]){
        arch(x,.81,front,.90,1.44,trim,.04);arch(x,.91,front+.041,.70,1.22,glass,.03);
        box(.06,.91,.025,x,1.43,front+.075,detail);
        box(.80,.08,.075,x,.79,front+.06,detail);
        cylinder(.19,2.2,x*1.38,1.27,front-.10,trim,8);
      }
      window(0,h+.48,.58,.62);
    }else{
      for(const y of [1.35,2.61])for(const x of [-1.35,1.35])window(x,y,.65,.8);
      window(0,2.73,.75,.71);
      box(3.96,.13,4.10,0,2.22,0,detail);
      for(let row=0;row<7;row++)for(let col=0;col<7;col++){
        const x=-1.73+col*.57+(row%2)*.12,y=.36+row*.40;
        if(Math.abs(x)<.77&&y<2.25||Math.abs(Math.abs(x)-1.35)<.44&&(Math.abs(y-1.35)<.50||Math.abs(y-2.61)<.48))continue;
        box(.48,.031,.019,x,y,front+.014,trim);
      }
    }
  }else{
    box(4.08,.17,4.24,0,h+.14,0,roof);
    box(3.6,.25,3.62,0,h+.32,0,wall);
    box(3.66,.12,3.7,0,h+.48,0,detail);
    for(const x of [-1.30,1.30])window(x,1.56,1.06,1.53);
    for(const x of [-1.88,1.88])box(.14,h-.2,.15,x,h/2+.15,front,detail);
    if(id==='villa'){
      box(1.62,.16,.24,0,2.31,front,trim);
      for(const x of [-1.43,-.48,.48,1.43])box(.76,.05,1.0,x,h+.65,-.85,trim);
    }else{
      box(3.83,.09,.05,0,2.40,front+.04,detail);
      box(1.40,.085,.07,0,.22,front+.085,detail);
      cylinder(.39,.21,0,h+.65,0,glass);
      cylinder(.14,.27,0,h+.85,0,detail);
    }
  }
  for(const sign of [-1,1]){
    for(const z of [-1.15,.95]){
      box(.09,.99,1.10,sign*1.958,1.62,z,trim);
      box(.035,.78,.91,sign*2.005,1.62,z,glass);
      box(.03,.78,.045,sign*2.035,1.62,z,detail);
    }
    box(.12,.10,4.16,sign*1.98,.35,0,detail);
  }
  const g=finish(),[width,depth]=houseSize(id);
  // Expand the silhouette in both axes; height follows the upgraded shell,
  // while the real door still occupies the center of the front face.
  const scaleY={woodland:1.00,manor:1.08,townhouse:1.27,villa:1.76,orbital:1.72}[id];
  g.scale.set(width/4.10,scaleY,depth/4.30);
  return g;
}
export function makeLuxuryInterior(id){
  const p=themes[id];if(!p)return null;
  const {box,arch,cylinder,polygon,finish}=builder();
  const {width:w,depth:d,fixtures:f,height:h}=houseRoom(id),{trim,detail,glass,floor,inside,cloth,roof}=p;
  box(w,.14,d,0,-.07,0,floor);
  if(id==='villa'||id==='orbital'){
    for(let i=0;i<8;i++)box(.018,.009,d,-w/2+(i+.5)*w/8,.004,0,trim);
    for(let i=0;i<9;i++)box(w,.009,.018,0,.004,-d/2+(i+.5)*d/9,trim);
  }else if(id==='manor'){
    for(let i=0;i<10;i++)for(let j=0;j<10;j++)if((i+j)%2===0)box(w/10-.018,.008,d/10-.018,-w/2+(i+.5)*w/10,.004,-d/2+(j+.5)*d/10,'#c6a793');
  }else for(let i=0;i<14;i++)box(.012,.008,d,-w/2+(i+.5)*w/14,.004,0,trim);
  for(const sign of [-1,1]){
    box(.18,h,d,sign*(w/2+.09),h/2,0,inside);
    box(w+.18,h,.18,0,h/2,sign*(d/2+.09),inside);
    box(.08,.20,d,sign*(w/2-.04),.10,0,trim);
    box(w,.20,.08,0,.10,sign*(d/2-.04),trim);
    for(const z of [-d*.31,0,d*.31]){
      box(.12,1.26,1.24,sign*(w/2-.055),2.05,z,trim);
      box(.06,1.06,1.04,sign*(w/2-.155),2.05,z,glass);
      box(.055,.06,1.04,sign*(w/2-.205),2.05,z,detail);
      box(.055,1.06,.06,sign*(w/2-.205),2.05,z,detail);
    }
  }
  // Architecture and wall treatments distinguish the indoor identity at
  // eye level, while the central floor is intentionally left for decorating.
  if(id==='woodland'){
    for(const x of [-w*.34,w*.34]){
      box(.10,h-.25,.095,x,h/2,-d/2+.075,trim);
      box(.10,h-.25,.095,x,h/2,d/2-.075,trim);
    }
    box(w,.12,.12,0,1.12,-d/2+.08,detail);
  }else if(id==='manor'){
    for(const z of [-d*.40,-d*.15,d*.15,d*.40])for(const sign of [-1,1]){
      box(.12,2.4,.11,sign*(w/2-.07),1.26,z,detail);
      box(.14,.1,1.0,sign*(w/2-.095),1.16,z,trim);
    }
    for(const x of [-w*.27,w*.27]){
      box(.83,1.45,.04,x,2.31,-d/2+.042,cloth);
      box(.10,.1,.05,x,2.65,-d/2+.074,detail);
      box(.86,.095,.06,x,3.10,-d/2+.075,detail);
    }
  }else if(id==='townhouse'){
    for(let row=0;row<6;row++)for(let x=-w/2+.19;x<w/2-.16;x+=.66)
      box(.48,.025,.021,x+(row%2)*.11,.32+row*.27,-d/2+.025,trim);
    box(w,.11,.11,0,1.81,-d/2+.045,detail);
    box(w,.08,.11,0,1.93,-d/2+.045,trim);
  }else if(id==='villa'){
    for(const x of [-w*.33,w*.33]){
      box(1.85,1.7,.09,x,2.58,-d/2+.050,trim);
      box(1.72,1.57,.035,x,2.58,-d/2+.112,glass);
      box(.065,1.57,.02,x,2.58,-d/2+.145,detail);
    }
    box(w-.25,.06,.08,0,h-.36,-d/2+.10,detail);
  }else{
    for(const x of [-w*.38,-w*.22,w*.22,w*.38]){
      box(.95,2.04,.06,x,2.63,-d/2+.045,trim);
      box(.78,1.84,.03,x,2.63,-d/2+.09,glass);
      box(.68,.05,.024,x,3.06,-d/2+.118,detail);
      box(.68,.05,.024,x,2.26,-d/2+.118,detail);
    }
    for(const sign of [-1,1]){
      box(.06,.07,d-.2,sign*(w/2-.07),1.20,0,detail);
      box(.06,.07,d-.2,sign*(w/2-.07),h-.38,0,detail);
    }
  }
  box(w,.15,d,0,h,0,inside);
  for(const z of [-d*.34,-d*.12,d*.12,d*.34])box(w,.11,.12,0,h-.09,z,trim);
  box(1.28,2.27,.10,0,1.13,d/2-.064,trim);
  box(1.04,2.07,.025,0,1.12,d/2-.13,roof);
  cylinder(.055,.09,.4,1.13,d/2-.19,detail);
  // Same fixture positions and support heights as the original room.
  const bed=f.bed,desk=f.seedBench,rack=f.rack,hearth=f.hearth;
  function table(b,y,c){
    for(const a of [-1,1])for(const k of [-1,1])box(.10,y-.07,.10,b.x+a*(b.w/2-.08),(y-.07)/2,b.z+k*(b.d/2-.08),trim);
    box(b.w,.11,b.d,b.x,y,b.z,c);
  }
  table(bed,.39,trim);
  box(bed.w-.07,.13,bed.d-.08,bed.x,.51,bed.z,'#fff1d8');
  box(bed.w-.02,.08,bed.d*.61,bed.x,.61,bed.z+bed.d*.16,cloth);
  box(bed.w*.69,.105,.33,bed.x,.635,bed.z-bed.d*.32,'#f9f3e1');
  box(bed.w-.02,.57,.12,bed.x,.50,bed.z-bed.d/2+.063,trim);
  box(bed.w-.19,.30,.035,bed.x,.66,bed.z-bed.d/2+.13,detail);
  table(desk,.74,detail);
  for(const dx of [-1,1])box(.09,1.75,.41,rack.x+dx*(rack.w/2-.05),.875,rack.z,trim);
  for(const y of [.26,.56,.89,1.45,1.75])box(rack.w,.08,.42,rack.x,y,rack.z,floor);
  // Luxury fireplace, or integrated fireplace-like modern/space wall unit.
  box(hearth.w,.14,hearth.d,hearth.x,.07,hearth.z,trim);
  box(hearth.w,1.12,.58,hearth.x,.70,hearth.z,trim);
  box(hearth.w,.12,.69,hearth.x,1.24,hearth.z,detail);
  box(.87,.58,.036,hearth.x,.5,hearth.z+.30,'#34343e');
  for(const dx of [-.24,0,.24])box(.13,.22+(.24-Math.abs(dx)),.055,hearth.x+dx,.28,hearth.z+.33,id==='orbital'?'#79d9ef':'#e29b49');
  if(id==='manor'||id==='woodland'){
    arch(hearth.x,1.52,-d/2+.015,1.11,1.07,trim,.025);arch(hearth.x,1.62,-d/2+.044,.91,.89,glass,.025);
  }else{
    box(1.48,.73,.035,hearth.x,1.98,-d/2+.04,trim);
    box(1.30,.56,.026,hearth.x,1.98,-d/2+.073,glass);
  }
  // Signature furnishings: each is a separate matched obstacle in the room.
  function couch(b,color){box(b.w,.24,b.d,b.x,.37,b.z,color);box(.19,.66,b.d,b.x+b.w*.38,.65,b.z,color);for(const z of [-1,1])box(b.w,.39,.19,b.x,.55,b.z+z*(b.d/2-.10),color);for(const z of [-1,1])box(.45,.07,b.d*.42,b.x-.10,.53,b.z+z*b.d*.23,'#f5e2c8');}
  function bookcase(b){box(b.w,.11,b.d,b.x,.44,b.z,trim);for(let i=0;i<6;i++)box(.09,.30,.25,b.x-b.w*.34+i*.12,.65,b.z, i%2?cloth:detail);}
  if(id==='woodland'){
    // Low cozy reading chair and exposed timber rafters.
    couch(f.reading,'#77976a');
    for(const x of [-w*.24,w*.24])box(.15,.18,d,x,h-.16,0,trim);
    for(const x of [-1,1]){box(.18,.18,.5,x*.35,.37,hearth.z+.17,'#d29c62');}
    box(.65,.14,.40,f.reading.x,.76,f.reading.z+.17,detail);
  }else if(id==='manor'){
    // Noble banquet table, benches and a four-poster canopy over the bed.
    table(f.feast,.75,'#774e40');
    box(f.feast.w-.20,.025,f.feast.d-.13,f.feast.x,.815,f.feast.z,cloth);
    for(const z of [-.65,0,.65]){cylinder(.19,.035,f.feast.x,.85,f.feast.z+z,'#efe4cb');cylinder(.055,.11,f.feast.x+.23,.91,f.feast.z+z,detail);}
    for(const x of [-1,1])for(const z of [-1,1])box(.09,2.31,.09,bed.x+x*bed.w*.43,1.42,bed.z+z*bed.d*.43,detail);
    box(bed.w+.06,.15,bed.d+.05,bed.x,2.64,bed.z,cloth);
    for(const x of [-w*.34,w*.34])arch(x,.4,-d/2+.13,1.40,2.6,trim,.06);
  }else if(id==='townhouse'){
    // Brick workshop apartment, brass clock and drafting desk.
    table(f.factoryDesk,.76,trim);
    box(f.factoryDesk.w-.16,.045,f.factoryDesk.d-.14,f.factoryDesk.x,.84,f.factoryDesk.z,'#bfc4bb');
    box(.58,.045,.40,f.factoryDesk.x,.88,f.factoryDesk.z,'#f8e7b3');
    box(.10,.55,.10,f.factoryDesk.x+.54,1.08,f.factoryDesk.z-.30,detail);
    box(.32,.09,.32,f.factoryDesk.x+.54,1.39,f.factoryDesk.z-.30,detail);
    for(const x of [-w*.25,w*.25])box(.1,.12,d,x,h-.12,0,detail);
    box(.82,.82,.06,0,2.75,-d/2+.10,detail);box(.68,.68,.065,0,2.75,-d/2+.15,'#eee0bd');
    box(.045,.28,.025,0,2.84,-d/2+.20,trim);box(.23,.045,.025,.085,2.75,-d/2+.20,trim);
  }else if(id==='villa'){
    // Modern lounge with low sectional seating, coffee table and broad glazing.
    couch(f.sofa,'#7eaaaa');table(f.coffee,.41,'#ddc5a6');
    box(.34,.04,.24,f.coffee.x,.49,f.coffee.z,'#f1ede4');box(.20,.04,.30,f.coffee.x,.53,f.coffee.z+.30,cloth);
    box(2.1,1.16,.045,hearth.x,2.72,-d/2+.11,'#314b53');
    box(1.88,.92,.026,hearth.x,2.72,-d/2+.15,'#65919f');
    for(const sign of [-1,1])box(w*.30,.09,.13,sign*w*.33,h-.22,-d/2+.2,'#a2d2d3');
  }else{
    // A futuristic sleeping capsule, command console and bioluminescent garden.
    const c=f.command,b=f.bio;
    table(c,.74,'#718e9a');box(c.w,.12,c.d,c.x,.79,c.z,'#514f71');
    for(const dx of [-.55,0,.55]){box(.46,.55,.10,c.x+dx,1.09,c.z-.39,'#4e687d');box(.40,.43,.035,c.x+dx,1.10,c.z-.325,'#79e5ed');}
    box(b.w,.38,b.d,b.x,.20,b.z,'#526977');box(b.w-.12,.06,b.d-.12,b.x,.42,b.z,'#2c594d');
    for(const dz of [-.68,-.22,.22,.68]){cylinder(.10,.6,b.x,.73,b.z+dz,'#68ba8e');cylinder(.18,.19,b.x,.99,b.z+dz,'#82efe3',8);}
    for(const x of [-1,1]){box(.12,1.50,bed.d+.1,bed.x+x*bed.w*.49,1.13,bed.z,'#9cb6c2');box(.13,.09,bed.d+.05,bed.x+x*bed.w*.49,1.75,bed.z,detail);}
    box(bed.w+.09,.18,.30,bed.x,1.80,bed.z-bed.d*.45,detail);
    for(const x of [-w*.36,w*.36])box(.07,.07,d-.25,x,h-.16,0,detail);
    for(const x of [-w*.37,w*.37])cylinder(.21,.095,x,h-.40,0,detail);
  }
  const rw=Math.min(w*.38,4.2),rd=Math.min(d*.43,4.8);
  box(rw,.018,rd,0,.018,.43,cloth);box(rw-.14,.012,rd-.14,0,.03,.43,detail);box(rw-.25,.012,rd-.25,0,.037,.43,cloth);
  for(const x of [-w/2+.16,w/2-.16])for(const z of [-d/2+.16,d/2-.16])box(.19,h-.10,.19,x,h/2,z,trim);
  for(const x of [-w*.27,w*.27]){
    box(.95,.62,.04,x,2.55,d/2-.05,trim);
    box(.80,.47,.026,x,2.55,d/2-.085,cloth);
    box(.24,.24,.035,x,2.55,d/2-.106,detail);
  }
  for(const z of [-d*.25,d*.25]){
    cylinder(.035,.5,0,h-.25,z,trim);
    cylinder(.35,.14,0,h-.56,z,detail,10);
    cylinder(.24,.10,0,h-.64,z,'#fff0c8',10);
  }
  return finish(true);
}
export function luxuryRoomBackground(id){return themes[id]?.inside;}
