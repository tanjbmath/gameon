import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {assetObject} from '../view/models.js';
import {townInteriors} from './town-interiors.js';

const palettes={
  cabin:['#eed5a5','#a57049','#648562'],
  workshop:['#d9bb8d','#986845','#748385'],
  school:['#eedcbc','#bf8b5a','#487985'],
  clinic:['#f3e7cf','#bb997b','#609c8a'],
};
export function makeTownInterior(kind,assets){
  const {width:w,depth:d,fixtures:f}=townInteriors[kind],h=3.25;
  const [wall,timber,accent]=palettes[kind];
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(wall);
  scene.add(new THREE.HemisphereLight('#fff5dd','#a9948a',2.1));
  const daylight=new THREE.DirectionalLight('#ffe0ac',2.4);
  daylight.position.set(-3,6,3);scene.add(daylight);
  const paints=new Map(),batches=new Map();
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
    const o=assetObject(assets[key],size);o.position.set(x,y,z);o.rotation.y=ry;scene.add(o);
  }
  const oak='#765035',cream='#fff0c9',iron='#485154',brass='#d5ae58';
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

  function finish({step=()=>{}}={}){
    for(const [material,parts] of batches){
      const geometries=parts.map(m=>{
        m.updateMatrix();
        const g=m.geometry.toNonIndexed();g.applyMatrix4(m.matrix);m.geometry.dispose();
        return g;
      });
      scene.add(new THREE.Mesh(mergeGeometries(geometries),material));
      geometries.forEach(g=>g.dispose());
    }
    return {scene,step};
  }
}
