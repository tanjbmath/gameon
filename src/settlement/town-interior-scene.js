import {dressLaterRoom} from './later-interior-art.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {assetObject} from '../view/models.js';
import {dressMedievalRoom,medievalInteriorPalette,medievalRoomHeight} from './medieval-interior-art.js';
import {allTownInteriors,authoredTownInteriors} from './town-interiors.js';

const palettes={
  cabin:['#eed5a5','#a57049','#648562'],
  workshop:['#d9bb8d','#986845','#748385'],
  school:['#eedcbc','#bf8b5a','#487985'],
  clinic:['#f3e7cf','#bb997b','#609c8a'],
  mill:['#e1d1b4','#a98966','#8e866a'],
  weighHouse:['#e9dfc6','#ab7750','#3c7974'],
  lodge:['#e4c9ae','#8f624d','#934f57'],
  rangersLodge:['#dce3bf','#a87851','#567554'],
  medCabin:['#dcccb0','#a27654','#577258'],
  medSchool:['#c9c0ac','#946a4a','#625d93'],
  medClinic:['#e0d9c0','#96765d','#598c81'],
  medLodge:['#d5bd9e','#875b42','#9a464a'],

};
export function makeTownInterior(kind,assets,unscaled=false){
  const layout=unscaled?null:allTownInteriors[kind];
  const {width:w,depth:d,fixtures:f,dress,era}=authoredTownInteriors[kind],medieval=kind.startsWith('med')||dress==='medCathedral',h=layout?.height??(medieval?medievalRoomHeight(kind):era==='industrial'?4.2:era==='modern'?3.45:3.25);
  const eraPalettes={industrial:['#e4d2b5','#9d7856','#637c78'],modern:['#ecedd8','#b99872','#529090'],space:['#e1eee5','#b7b9a1','#518887']};
  const [wall,timber,accent]=eraPalettes[era]??palettes[dress??kind]??medievalInteriorPalette(dress??kind);
  if(dress)kind=dress;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(wall);
  scene.add(new THREE.HemisphereLight('#fff5dd','#a9948a',2.1));
  const daylight=new THREE.DirectionalLight('#ffe0ac',2.4);
  daylight.position.set(-3,6,3);scene.add(daylight);
  const paints=new Map(),batches=new Map(),shared=new Set();
  let elapsed=0;
  function mesh(shape,c,x,y,z,rx=0,ry=0,rz=0){
    let material=paints.get(c);
    if(!material){material=new THREE.MeshStandardMaterial({color:c,roughness:.9});paints.set(c,material);}
    const m=new THREE.Mesh(shape,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);
    const list=batches.get(material)??[];list.push(m);batches.set(material,list);
    return m;
  }
  const box=(a,b,c,x,y,z,p)=>mesh(new THREE.BoxGeometry(a,b,c),p,x,y,z);
  const oval=(r,x,y,z,p)=>mesh(new THREE.SphereGeometry(r,9,6),p,x,y,z);
  function prop(key,size,x,y,z,ry=0){
    if(!assets[key])return;
    const o=assetObject(assets[key],size);o.position.set(x,y,z);o.rotation.y=ry;shared.add(o);scene.add(o);
  }
  const oak='#765035',cream='#fff0c9',iron='#485154',brass='#d5ae58';
  if(era==='industrial'||era==='modern'||era==='space'){dressLaterRoom(era,{w,d,h,f,box,mesh,oval});return finish();}
  box(w,.14,d,0,-.08,0,oak);
  for(let i=0;i<Math.ceil(w/.28);i++){
    const count=Math.ceil(w/.28),lane=w/count,x=-w/2+(i+.5)*lane;
    const split=d*(.32+(i%4)*.09),paint=[timber,'#ad8158','#b68d63',timber,'#a27450'][i%5];
    box(lane-.009,.02,split-.01,x,-.01,-d/2+split/2,paint);
    box(lane-.009,.02,d-split-.01,x,-.01,split/2,paint);
  }
  for(const z of [-d/2,d/2]){
    box(w+.18,h,.18,0,h/2,z+Math.sign(z)*.09,wall);
    box(w,.2,.065,0,.10,z-Math.sign(z)*.04,oak);
    box(w,.11,.09,0,1.01,z-Math.sign(z)*.04,accent);
  }
  for(const x of [-w/2,w/2]){
    box(.18,h,d,x+Math.sign(x)*.09,h/2,0,wall);
    box(.065,.2,d,x-Math.sign(x)*.04,.10,0,oak);
    box(.09,.11,d,x-Math.sign(x)*.04,1.01,0,accent);
    for(const z of [-1.5,1.4]){
      const edge=x-Math.sign(x)*.055;
      box(.15,1.11,1.12,edge,2.12,z,oak);
      box(.05,.91,.93,edge-Math.sign(x)*.087,2.12,z,'#92c9cb');
      box(.08,.08,.99,edge-Math.sign(x)*.106,2.12,z,cream);
      box(.08,.95,.075,edge-Math.sign(x)*.106,2.12,z,cream);
      box(.27,.10,1.2,edge-Math.sign(x)*.075,1.57,z,timber);
    }
  }
  for(const x of [-w/2+.10,w/2-.10])for(const z of [-d/2+.10,d/2-.10])box(.20,h,.21,x,h/2,z,oak);
  box(w,.15,d,0,h,0,timber);
  for(let z=-d/2+.65;z<d/2;z+=1.32)box(w,.23,.17,0,h-.14,z,oak);
  box(1.28,2.27,.10,0,1.13,d/2-.064,oak);
  for(let i=0;i<6;i++)box(.158,2.08,.04,(i-2.5)*.17,1.04,d/2-.126,i%2?timber:oak);
  for(const y of [.48,1.68])box(1.04,.12,.079,0,y,d/2-.15,oak);
  oval(.061,.40,1.13,d/2-.21,brass);

  function table(b,y=.74,paint=timber){
    for(const x of [-1,1])for(const z of [-1,1])box(.104,y-.07,.104,b.x+x*(b.w/2-.09),(y-.07)/2,b.z+z*(b.d/2-.09),oak);
    box(b.w,.11,b.d,b.x,y,b.z,paint);
  }
  function mattress(b,cloth){
    table(b,.39,oak);
    box(b.w-.07,.13,b.d-.08,b.x,.51,b.z,cream);
    box(b.w-.02,.08,b.d*.61,b.x,.61,b.z+b.d*.16,cloth);
    for(const z of [-.10,.08,.26])box(b.w-.02,.012,.03,b.x,.656,b.z+b.d*z,'#bad2ae');
    box(b.w*.69,.105,.33,b.x,.635,b.z-b.d*.32,'#fff6dc');
    box(b.w+.02,.58,.11,b.x,.51,b.z-b.d/2,oak);
  }
  function shelf(b,y=.9){
    for(const x of [-1,1])box(.09,y,.41,b.x+x*b.w/2,y/2,b.z,oak);
    for(const lift of [.26,.57,.85])box(b.w,.08,.44,b.x,y*lift,b.z,timber);
  }
  function rug(w,d,x,z,paint){
    box(w,.02,d,x,.017,z,paint);box(w-.11,.015,d-.11,x,.024,z,cream);box(w-.22,.017,d-.22,x,.028,z,paint);
    for(const dx of [-1,1])for(let i=0;i<8;i++)box(.075,.02,.037,x+dx*(w/2+.012),.021,z+(i-3.5)*d/9,cream);
  }

  if(medieval){
    // Use the same geometry batches as Forest rooms; stone courses and
    // arches are shallow shading details, not individual render calls.
    const rear=-d/2+.025, stone=['#b8ab96','#c1b39b','#aea08e'];
    for(let row=0;row<6;row++){
      for(let j=-Math.ceil(w/.95);j<=Math.ceil(w/.95);j++){
        const a=Math.max(-w/2,j*.9+(row%2)*.45),b=Math.min(w/2,j*.9+(row%2)*.45+.87);
        if(b>a)box(b-a,.218,.058,(a+b)/2,.14+row*.252,rear,stone[(j+row+27)%3]);
      }
    }
    function arch(x,y,z,paint){
      function pane(width,height,curve,depth,offset,colour){
        const outline=new THREE.Shape();
        outline.moveTo(-width/2,-height);
        outline.lineTo(width/2,-height);
        outline.lineTo(width/2,0);
        outline.absellipse(0,0,width/2,curve,0,Math.PI,false);
        outline.closePath();
        mesh(new THREE.ExtrudeGeometry(outline,{depth,curveSegments:8,bevelEnabled:false}),colour,x,y+.20,z+offset);
      }
      pane(1.19,.91,.46,.08,0,oak);
      pane(.97,.81,.37,.032,.086,paint);
      box(1.19,.084,.16,x,y-.71,z+.091,oak);
      for(let j=0;j<=10;j++){
        const a=Math.PI*j/10;
        box(.146,.26,.13,x+.62*Math.cos(a),y+.20+.47*Math.sin(a),z+.035,stone[j%3]).rotation.z=a-Math.PI/2;
      }
      box(.08,1.18,.032,x,y-.03,z+.13,cream);
      box(.95,.08,.08,x,y-.24,z+.125,cream);
    }
    function banner(x,y,z,paint){
      box(.78,1.02,.034,x,y,z,paint);
      box(.17,.17,.044,x,y+.08,z+.021,brass).rotation.z=Math.PI/4;
      box(.94,.073,.077,x,y+.54,z,oak);
    }
    function fire(b){
      box(b.w,.16,b.d,b.x,.08,b.z,stone[2]);
      box(b.w*.68,1.27,.18,b.x,.76,b.z-.24,iron);
      for(const dx of [-1,1]){
        box(.35,1.72,b.d*.75,b.x+dx*b.w*.38,.89,b.z,stone[0]);
        box(.43,.14,b.d*.9,b.x+dx*b.w*.38,1.70,b.z,stone[1]);
      }
      box(b.w,.23,b.d,b.x,1.62,b.z+.013,stone[2]);
      box(b.w*.79,1.35,.30,b.x,2.38,b.z-.25,stone[1]);
      for(const dx of [-.24,.24]){
        const ember=oval(.18,b.x+dx,.38,b.z+.12,'#ffb653');ember.scale.set(.73,1.58,.55);
      }
      prop('wood',.74,b.x,.16,b.z+.16);
    }
    if(dressMedievalRoom(kind,{box,oval,mesh,prop,table,shelf,rug,arch,banner,fire,mattress,f,w,d,accent,cream,oak,brass,iron,rear}))return finish();
    if(kind==='medCabin'){
      fire(f.hearth);mattress(f.bed,accent);arch(1.56,2.50,rear,'#b9d5c1');
      rug(1.48,2.87,0,.12,accent);
      const l=f.loom;
      for(const dx of [-1,1]){
        box(.12,1.63,.109,l.x+dx*.54,.82,l.z,oak);
        box(.43,.10,.83,l.x+dx*.46,.05,l.z,oak);
      }
      box(1.18,.09,.09,l.x,1.50,l.z,oak);
      box(1.12,.08,.12,l.x,.63,l.z,oak);
      box(.81,.69,.058,l.x,1.05,l.z+.02,accent);
      for(let j=0;j<16;j++)box(.012,.77,.062,l.x+(j-7.5)*.054,1.06,l.z+.042,cream);
      for(let j=0;j<4;j++)box(.82,.077,.07,l.x,1.01-j*.14,l.z+.052,j%2?accent:brass);
      prop('crate',1.04,f.chest.x,0,f.chest.z,.1);
      banner(1.93,2.24,rear+.077,accent);
    }
    if(kind==='medSchool'){
      const b=f.lectern;
      table(b,1.00);
      prop('openJournal',.86,b.x,1.065,b.z,.4);
      const library=f.library;shelf(library,2.04);
      for(const y of [.65,1.29,1.86])for(let i=0;i<12;i++){
        const bookHeight=.18+(i%4)*.079;
        box(.104,bookHeight,.25,library.x+(i-5.5)*.156,y+bookHeight/2-.064,library.z,[accent,'#a9584c','#68805f',oak][i%4]);
      }
      for(const [i,desk] of [f.deskA,f.deskB,f.deskC].entries()){
        table(desk,.76);prop('openJournal',.56,desk.x,.825,desk.z,.23-i*.31);
        box(.23,.023,.29,desk.x+.54,.84,desk.z-.2,cream);
        box(.019,.019,.27,desk.x+.54,.87,desk.z-.20,brass).rotation.y=.44;
      }
      arch(-.28,2.68,rear,'#9ebdcd');banner(-1.67,2.74,rear+.085,accent);rug(1.36,3.15,0,.44,accent);
    }
    if(kind==='medClinic'){
      mattress(f.bed,accent);table(f.mortar,.83);table(f.bench,.40);shelf(f.cabinet,1.75);
      const b=f.mortar;
      oval(.235,b.x,.96,b.z,stone[0]).scale.y=.54;
      box(.12,.4,.102,b.x+.10,1.103,b.z,oak).rotation.z=-.53;
      for(let i=0;i<8;i++){
        const x=f.cabinet.x+(i-3.5)*.245,z=f.cabinet.z;
        box(.13,.23+(i%2)*.06,.118,x,1.23,z,i%2?accent:cream);
        box(.097,.054,.08,x,1.39+(i%2)*.028,z,oak);
      }
      const screen=f.screen;
      for(const sign of [-1,1])box(.085,1.62,.098,screen.x+sign*.89,.82,screen.z,oak);
      for(let j=0;j<12;j++)box(.143,1.29,.054,screen.x+(j-5.5)*.144,.91,screen.z+(j%2)*.058,j%2?cream:'#d6d7b8');
      box(1.94,.064,.064,screen.x,1.59,screen.z,oak);
      prop('flowers',.56,b.x,.90,b.z+.54);
      arch(-.31,2.58,rear,'#a9cbcd');rug(1.2,1.93,0,.18,accent);
    }
    if(kind==='medLodge'){
      fire(f.hearth);banner(.12,2.72,rear+.085,accent);
      const bar=f.bar;
      box(bar.w,.95,bar.d,bar.x,.48,bar.z,oak);
      box(bar.w+.13,.113,bar.d+.15,bar.x,.99,bar.z,timber);
      for(let j=0;j<9;j++)box(.294,.72,.051,bar.x+(j-4)*.313,.51,bar.z+bar.d/2,stone[j%3]);
      prop('barrel',1.02,2.62,0,-3.46);prop('mug',.41,2.04,1.06,-2.82);prop('mug',.41,2.63,1.06,-2.72);
      for(const b of [f.tableA,f.tableB]){
        table(b,.77);prop('mug',.36,b.x-.46,.83,b.z);prop('mug',.36,b.x+.45,.83,b.z-.21);
        box(.51,.024,.71,b.x,.83,b.z,accent);
      }
      table(f.settle,.45);
      box(f.settle.w,.92,.128,f.settle.x,.65,f.settle.z-.43,oak);
      arch(2.05,2.73,rear,'#dbb680');arch(3.44,2.73,rear,'#dbb680');
      rug(1.6,3.60,0,.17,accent);
    }
    return finish();
  }

  if(kind==='cabin'){
    mattress(f.bed,accent);rug(1.38,2.05,0,.43,'#957043');
    const hearth=f.hearth;
    box(1.62,.14,.75,hearth.x,.07,hearth.z,'#af8c6a');
    for(let row=0;row<5;row++)for(let col=0;col<5;col++){
      if(row<3&&col>0&&col<4)continue;
      box(.27,.202,.256,hearth.x+(col-2)*.275+(row%2)*.042,.22+row*.211,hearth.z+.04,['#b59372','#9b775e','#bda07e'][(row+col)%3]);
    }
    box(1.57,.12,.42,hearth.x,1.23,hearth.z,timber);
    box(.8,.67,.03,hearth.x,.49,hearth.z-.11,'#473735');
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.17,.34,6),new THREE.MeshStandardMaterial({color:'#ffbf55',emissive:'#f67c21',emissiveIntensity:.65}));
    flame.position.set(hearth.x,.34,hearth.z+.19);scene.add(flame);
    prop('wood',.44,hearth.x,.15,hearth.z+.14);
    const firelight=new THREE.PointLight('#ffac57',3.4,4,2);
    firelight.position.set(hearth.x,.76,hearth.z+.6);scene.add(firelight);
    table(f.seedBench);
    prop('berryBasket',.53,2.18,.80,-1.68);prop('sapling',.48,2.20,.8,-.91);prop('mug',.2,2.18,.8,-.35);
    shelf(f.rack,1.76);
    for(let i=0;i<4;i++)prop(i%2?'sack':'flowers',.27,1.07+i*.28,1.56,-2.88,i*.7);
    // A drying line and a small green shutter distinguish the cottage from civic rooms.
    box(1.96,.061,.08,1.27,2.41,-3.13,oak);
    for(const x of [.61,1.04,1.53,1.91]){
      box(.033,.24,.031,x,2.30,-3.07,oak);
      for(const sign of [-1,1]){
        const leaf=box(.14,.21,.04,x+.055*sign,2.17,-3.03,sign<0?accent:'#bad2ae');
        leaf.rotation.z=sign*.38;
      }
    }
    return finish({step(eye,dt,reduced){flame.scale.y=reduced?1:.92+Math.sin((elapsed+=dt)*5)*.14;}});
  }
  if(kind==='workshop'){
    table(f.logBench,.8);table(f.toolBench,.86);
    prop('handSaw',.77,2.82,.93,-.05,.3);prop('mallet',.47,2.90,.92,.64,-.5);
    prop('wood',.78,-2.30,.86,-.48,1.0);prop('wood',.88,-2.34,.86,-2.11,-.2);
    prop('crate',.75,-2.55,0,1.75,.18);
    const b=f.plankStack;
    for(let level=0;level<5;level++)for(let i=-1;i<=1;i++){
      box(.257,.094,1.32,b.x+i*.34,.053+level*.104,b.z+(i%2)*.08,level%2?timber:'#caa076');
    }
    box(.86,.05,1.43,b.x,.567,b.z,'#d9b58d');
    // A wall rack makes the workshop readable from the doorway.
    box(2.75,1.36,.11,0,1.92,-d/2+.085,timber);
    for(const y of [1.34,2.40])box(2.86,.11,.15,0,y,-d/2+.15,oak);
    for(let i=0;i<6;i++){
      const x=-1.06+i*.40;
      box(.052,.078,.155,x,2.13,-d/2+.24,iron);
      const handle=box(.071,.52,.08,x,1.88,-d/2+.218,oak);
      handle.rotation.z=(i%2 ? .16 : -.16);
      box(i%2?.21:.16,i%2?.14:.23,.092,x+(i%2?.04:-.04),1.68,-d/2+.24,i%2?iron:brass);
    }
    // Decorative saw behind a workbench. Its animation has no economy effects.
    box(.70,.19,.75,-2.37,.92,-1.31,oak);
    const blade=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.03,20),new THREE.MeshStandardMaterial({color:'#84959b',metalness:.42,roughness:.54}));
    blade.rotation.x=Math.PI/2;blade.position.set(-2.35,1.12,-1.31);scene.add(blade);
    const rail=new THREE.Mesh(new THREE.BoxGeometry(.35,.13,.57),new THREE.MeshStandardMaterial({color:'#d9ad6c',roughness:.9}));
    rail.position.set(-1.91,.93,-.79);scene.add(rail);
    // Low-tech safety guard separates the working surface from the central aisle.
    box(.075,.48,1.49,-1.50,1.06,-1.33,'#99663f');
    for(const z of [-1.95,-.68])box(.105,.63,.115,-1.49,1.09,z,oak);
    return finish({step(eye,dt,reduced){
      if(reduced){blade.rotation.y=0;rail.position.z=-.79;return;}
      elapsed+=dt;blade.rotation.y=elapsed*4;
      rail.position.z=-.79-.56*(.5-.5*Math.cos(elapsed*1.8));
    }});
  }
  if(kind==='school'){
    table(f.teacher,.79);prop('openJournal',.43,-2.03,.86,-2.78,.2);
    shelf(f.bookcase,1.79);rug(1.00,3.75,0,.56,accent);
    for(const key of ['deskA','deskB','deskC','deskD']){
      const b=f[key];
      table({...b,z:b.z-.19,d:.58,w:b.w-.09},.73);
      table({...b,z:b.z+.36,d:.30,w:b.w-.19},.39);
      prop('openJournal',.35,b.x-.17,.793,b.z-.22,(key==='deskD'?.42:-.2)+Math.PI);
    }
    for(let i=0;i<7;i++)box(.09,.22+(i%3)*.05,.2,1.80+i*.165,.63,-3.29,[accent,'#ad634e',cream,timber][i%4]);
    box(2.80,1.39,.17,.06,1.98,-d/2+.14,timber);
    box(2.61,1.21,.05,.06,1.98,-d/2+.25,'#375953');
    const chalkZ=-d/2+.283;
    function stroke(x,y,length,angle){const line=box(length,.017,.01,x,y,chalkZ,'#f4e7bc');line.rotation.z=angle;}
    const numeral=(x,segments)=>{
      const bars=[[0,.21,.20,0],[.11,.105,.18,Math.PI/2],[.11,-.105,.18,Math.PI/2],
        [0,-.21,.20,0],[-.11,-.105,.18,Math.PI/2],[-.11,.105,.18,Math.PI/2],[0,0,.20,0]];
      for(const i of segments){const [dx,dy,len,turn]=bars[i];stroke(x+dx,1.98+dy,len,turn);}
    };
    numeral(-.85,[0,1,6,4,3]);numeral(.0,[1,2]);numeral(.89,[0,1,6,2,3]);
    stroke(-.46,1.98,.17,0);stroke(-.46,1.98,.17,Math.PI/2);
    for(const y of [1.935,2.025])stroke(.47,y,.18,0);
    box(1.25,.076,.19,.06,1.31,chalkZ,timber);
    box(.12,.038,.035,.31,1.36,chalkZ,'#faf1cc');
    return finish();
  }
  if(f.hopper||f.balance||f.gathering||f.map)return workingTown();
  const b=f.sofa;
  table(b,.43,oak);box(b.w,.17,b.d,b.x,.55,b.z,accent);
  box(.16,.62,b.d,b.x-b.w/2+.078,.66,b.z,'#75aa90');
  for(const z of [b.z-.61,b.z+.61])box(.32,.21,.48,b.x-.16,.73,z,cream);
  table(f.counter,.91,cream);prop('openJournal',.36,-2.53,.975,-.98,.2);
  prop('mug',.19,-2.8,.971,-1.40);
  mattress(f.bed,'#75a695');rug(1.10,1.97,0,.8,accent);
  const s=f.screen;box(s.w,1.51,.075,s.x,.99,s.z,'#9cc7b4');
  for(const x of [-1,1])box(.078,1.88,.083,s.x+x*(s.w/2-.06),.94,s.z,oak);
  for(let i=0;i<11;i++)box(.027,1.46,.09,s.x+(i-5)*.156,.99,s.z,accent);
  for(const y of [.32,1.74])box(s.w,.057,.106,s.x,y,s.z,timber);
  shelf(f.shelf,1.73);
  for(let i=0;i<4;i++){
    const x=-2.73+i*.30,z=-3.08;
    const c=['#93b082','#6b969a','#be934e','#a87878'][i];
    mesh(new THREE.CylinderGeometry(.097,.103,.174,9),c,x,1.10,z);
    mesh(new THREE.CylinderGeometry(.073,.073,.043,9),timber,x,1.21,z);
  }
  box(.96,.96,.092,.16,2.07,-d/2+.081,oak);
  box(.83,.83,.026,.16,2.07,-d/2+.143,cream);
  box(.54,.17,.031,.16,2.07,-d/2+.17,accent);
  box(.17,.54,.031,.16,2.07,-d/2+.17,accent);
  prop('flowers',.47,2.72,0,1.63);prop('flowers',.30,-2.57,1.52,-3.15);
  return finish();

  function workingTown(){
    const rear=-d/2+.10;
    function cylinder(r1,r2,len,c,x,y,z,rx=0,rz=0){
      return mesh(new THREE.CylinderGeometry(r1,r2,len,12),c,x,y,z,rx,0,rz);
    }
    function framed(width,height,x,y,fill){
      box(width+.14,height+.14,.13,x,y,rear,oak);
      box(width,height,.034,x,y,rear+.079,fill);
    }
    function hanging(x,y,z){
      box(.027,.39,.027,x,y+.32,z,oak);
      box(.21,.25,.21,x,y,z,'#ffce79');
      box(.28,.07,.28,x,y+.15,z,oak);
      box(.27,.06,.27,x,y-.15,z,oak);
      for(const dx of [-1,1])for(const dz of [-1,1])box(.024,.31,.024,x+dx*.093,y,z+dz*.093,oak);
    }
    function stonework(width,height,x,z){
      for(let i=0;i<7;i++)for(let j=0;j<6;j++){
        box(width/6-.014,height/7-.012,.14,x+(j-2.5)*width/6+((i%2)*.06),.10+(i+.5)*height/7,z,
          [accent,wall,timber][(i*2+j)%3]);
      }
    }
    if(kind==='mill'){
      stonework(5.2,1.24,0,rear);
      table(f.hopper,.58,oak);
      cylinder(.54,.23,.62,timber,-2.16,1.37,-2.05);
      cylinder(.59,.57,.07,oak,-2.16,1.72,-2.05);
      cylinder(.47,.47,.03,'#d3ae65',-2.16,1.76,-2.05);
      box(.22,.72,.22,-2.16,.91,-2.05,oak);
      box(.33,.09,.92,-2.09,.68,-1.67,timber).rotation.x=-.17;
      cylinder(.27,.28,.32,cream,-2.10,.77,-1.25);
      prop('sack',.63,1.65,0,-2.98);prop('sack',.64,2.28,0,-2.85,.16);
      prop('sack',.67,2.64,0,-2.31,-.4);
      shelf({...f.flour,w:.95,d:.45},1.36);
      prop('mug',.24,2.59,1.20,.40);
      const wheel=new THREE.Group();wheel.position.set(-1.92,1.81,rear+.39);
      const wood=new THREE.MeshStandardMaterial({color:oak,roughness:.9});
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.61,.095,6,14),wood));
      for(let i=0;i<4;i++){
        const slat=new THREE.Mesh(new THREE.BoxGeometry(1.25,.092,.085),wood);
        slat.rotation.z=i*Math.PI/4;wheel.add(slat);
      }
      scene.add(wheel);
      cylinder(.135,.135,.38,timber,-1.92,1.81,rear+.39,Math.PI/2);
      framed(1.42,.82,1.47,2.04,cream);
      for(const x of [1.12,1.45,1.78]){
        box(.025,.43,.035,x,2.05,rear+.107,oak);
        for(const sign of [-1,1]){
          oval(.072,x+sign*.054,2.18,rear+.118,brass).scale.set(.65,1.47,.60);
        }
      }
      return finish({step(eye,dt,reduced){wheel.rotation.z=reduced?0:(elapsed+=dt)*.64;}});
    }
    if(kind==='weighHouse'){
      table(f.balance,.67,oak);table(f.register,.87,timber);
      const x=f.balance.x,z=f.balance.z;
      cylinder(.27,.32,.093,iron,x,.778,z);
      cylinder(.065,.089,.85,iron,x,1.23,z);
      oval(.12,x,1.69,z,brass);
      const group=new THREE.Group();group.position.set(x,1.62,z);
      const metal=new THREE.MeshStandardMaterial({color:brass,metalness:.22,roughness:.61});
      const line=new THREE.Mesh(new THREE.BoxGeometry(1.44,.075,.089),metal);group.add(line);
      for(const side of [-1,1]){
        const tray=new THREE.Mesh(new THREE.CylinderGeometry(.26,.17,.095,10),metal);
        tray.position.set(side*.63,-.43,0);group.add(tray);
        for(const k of [-1,1]){
          const cord=new THREE.Mesh(new THREE.BoxGeometry(.018,.43,.018),metal);
          cord.position.set(side*.63+k*.09,-.209,0);cord.rotation.z=k*.46;group.add(cord);
        }
      }
      scene.add(group);
      prop('crate',.84,-2.60,0,1.21);prop('crate',.56,-2.07,0,1.43,.15);
      prop('openJournal',.46,2.42,.962,-1.17,.25);prop('mug',.24,2.53,.934,-.57);
      shelf(f.shelves,1.68);
      for(let i=0;i<4;i++){
        box(.25,.23,.28,1.79+i*.33,.63,rear+.35,i%2?iron:accent);
        box(.21,.065,.018,1.79+i*.33,.66,rear+.50,cream);
      }
      framed(2.06,1.02,-.72,2.17,accent);
      // Pictograph of a stationary balance; no shop or ledger interaction.
      box(1.3,.056,.035,-.72,2.36,rear+.112,cream);
      box(.051,.58,.035,-.72,2.11,rear+.112,cream);
      box(.49,.058,.035,-.72,1.87,rear+.112,cream);
      for(const x of [-1.23,-.21]){
        box(.036,.31,.035,x,2.18,rear+.112,cream);
        box(.32,.077,.035,x,2.02,rear+.112,cream);
      }
      return finish({step(eye,dt,reduced){group.rotation.z=reduced?0:Math.sin((elapsed+=dt)*.93)*.047;}});
    }
    if(kind==='lodge'){
      const a=f.hearth;
      box(2.22,.17,.92,a.x,.08,a.z,oak);
      for(let i=0;i<6;i++)for(let j=0;j<7;j++){
        if(i<3&&j>0&&j<6)continue;
        box(.283,.226,.23,a.x+(j-3)*.288+(i%2)*.023,.20+i*.24,a.z+.12,
          [timber,'#b59073','#a66e5e'][(i+j)%3]);
      }
      box(1.57,.74,.047,a.x,.51,a.z+.031,'#503b32');
      box(2.22,.145,.39,a.x,1.63,a.z+.095,oak);
      prop('wood',.66,a.x,.187,a.z+.26);
      const flame=new THREE.Mesh(new THREE.ConeGeometry(.23,.43,6),new THREE.MeshStandardMaterial({color:'#ffcf72',emissive:'#e8832a',emissiveIntensity:.72}));
      flame.position.set(a.x,.48,a.z+.30);scene.add(flame);
      const warm=new THREE.PointLight('#ffad62',4.8,5,2);warm.position.set(a.x,.83,a.z+.82);scene.add(warm);
      table(f.gathering,.72);prop('mug',.23,-2.66,.79,-.31);prop('berryBasket',.50,-2.25,.785,.35,.4);
      table(f.seat,.43,oak);
      box(f.seat.w,.11,f.seat.d,f.seat.x,.51,f.seat.z,accent);
      const st=f.stage;
      box(st.w,.21,st.d,st.x,.115,st.z,oak);
      for(let i=0;i<8;i++)box(st.w/8-.009,.036,st.d-.01,st.x+(i-3.5)*st.w/8,.234,st.z,timber);
      for(const x of [1.17,3.42]){
        box(.09,2.03,.1,x,1.25,rear+.11,oak);
        for(let j=0;j<6;j++)box(.069,1.68,.056,x+Math.sign(x-st.x)*(.025+j*.045),1.28,rear+.20+(j%2)*.024,accent);
      }
      box(2.49,.12,.11,2.28,2.24,rear+.11,accent);
      cylinder(.26,.24,.29,'#cfab72',2.50,.405,-2.82);
      cylinder(.29,.29,.069,cream,2.50,.577,-2.82);
      hanging(.10,2.38,-1.15);hanging(2.74,2.46,-2.5);
      rug(1.40,2.65,0,.66,accent);
      return finish({step(eye,dt,reduced){flame.scale.y=reduced?1:.93+Math.sin((elapsed+=dt)*5.2)*.13;}});
    }
    table(f.map,.79,oak);table(f.seeds,.74);
    prop('openJournal',.54,-1.71,.868,-1.82,.27);
    prop('wood',.42,2.31,.80,-.56,.1);prop('flowers',.45,2.40,.81,-1.88);
    prop('berryBasket',.56,2.33,.80,-2.09);
    prop('crate',.92,-2.35,0,1.06,.18);
    table(f.boots,.34,oak);
    prop('bucket',.47,2.50,.405,1.06,-1.0);prop('sapling',.62,2.40,.40,.74,.4);
    framed(2.75,1.46,-.37,2.05,'#c9ca88');
    const mapZ=rear+.108;
    const water=[[-1.48,2.43],[-.98,2.35],[-.55,1.94],[-.13,2.05],[.27,1.74],[.82,1.66]];
    const trail=[[-1.44,1.79],[-.92,1.66],[-.75,1.91],[-.08,2.38],[.32,2.47],[.79,2.25]];
    function draw(points,c,thick){
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[a,b]=points[i];
        box(Math.hypot(a-x,b-y)+.016,thick,.025,(x+a)/2,(y+b)/2,mapZ,c).rotation.z=Math.atan2(b-y,a-x);
      }
    }
    draw(water,'#73a7a4',.12);draw(trail,oak,.047);
    for(let i=0;i<8;i++){
      const x=-1.39+(i%4)*.51,y=1.60+Math.floor(i/4)*.77;
      const dots=oval(.070,x,y,mapZ+.029,accent);dots.scale.set(1,.76,.33);
    }
    for(const x of [-1.42,.77])oval(.059,x,x<0?1.77:2.25,mapZ+.029,brass);
    const pennant=box(.58,.84,.07,1.87,2.02,rear+.018,accent);
    pennant.rotation.z=-.025;
    box(.66,.055,.12,1.87,2.46,rear+.04,oak);
    return finish();
  }

  function finish({step=()=>{}}={}){
    for(const [material,parts] of batches){
      const geometries=parts.map(m=>{
        m.updateMatrix();
        const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrix);m.geometry.dispose();
        return g;
      });
      scene.add(new THREE.Mesh(mergeGeometries(geometries),material));
      geometries.forEach(g=>g.dispose());
    }
    let artRoot=null;
    if(layout?.layoutScale){
      artRoot=new THREE.Group();
      for(const part of [...scene.children])artRoot.add(part);
      artRoot.scale.set(layout.layoutScale.x,1,layout.layoutScale.z);scene.add(artRoot);
    }
    return {scene,step,dispose(){
      const geometries=new Set(),materials=new Set();
      for(const root of artRoot?.children??scene.children){
        if(shared.has(root))continue;
        root.traverse(part=>{
          if(!part.isMesh)return;
          geometries.add(part.geometry);
          for(const material of [part.material].flat())materials.add(material);
        });
      }
      for(const geometry of geometries)geometry.dispose();
      for(const material of materials)material.dispose();
      scene.clear();
    }};
  }
}
