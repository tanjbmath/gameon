// Luxury personal mounts. The animated horse is our existing CC0 Quaternius
// kit (https://quaternius.com/packs/ultimateanimatedanimals.html).
// Original vehicle silhouettes reference upright step-through cycles
// (Electra Townie, https://electra.trekbikes.com/us/en_US/bikes/electra-bikes/townie/townie-7d-eq-step-thru/a/28073/),
// rounded vintage scooter proportions (Vespa 75th brochure, page 15), and
// the established Lumvee hover traffic art. No new third-party vehicle assets.
// All local models face +Z, footY is the world terrain baseline.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {assetObject} from '../view/models.js';

const heights={
  trailPony:[1.30,.68,2.10],medievalHorse:[1.49,.80,2.30],
  bicycle:[.89,.31,1.60],scooter:[.83,.24,1.65],hoverboard:[.20,.20,1.64],
};
export const residentMountSeatHeight=id=>heights[id]?.[0]??0;
export const residentMountRiderOffset=id=>heights[id]?.[1]??0;
export const residentMountEyeHeight=id=>heights[id]?.[2]??0;

function palette(){
  const m=new Map();
  function mat(color,metalness=0,emissive=false){
    const key=[color,metalness,emissive].join('/');
    if(!m.has(key))m.set(key,new T.MeshStandardMaterial({color,metalness,
      roughness:metalness?.46:.8,emissive:emissive?color:0,emissiveIntensity:.65}));
    return m.get(key);
  }
  return {mat,dispose:()=>m.forEach(x=>x.dispose())};
}
function mesh(g,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;
  o.userData.residentMountOwned=true;g.add(o);return o;
}
function box(g,m,x,y,z,w,h,d,r=.03){
  return mesh(g,new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.45,h*.45,d*.45)),m,x,y,z);
}
function ellipsoid(g,m,x,y,z,w,h,d){
  const o=mesh(g,new T.SphereGeometry(1,10,6),m,x,y,z);o.scale.set(w/2,h/2,d/2);return o;
}
function cylinder(g,m,x,y,z,r,depth,axis='z',n=12){
  const o=mesh(g,new T.CylinderGeometry(r,r,depth,n),m,x,y,z);
  if(axis==='x')o.rotation.z=Math.PI/2;else if(axis==='z')o.rotation.x=Math.PI/2;
  return o;
}
function beam(g,m,a,b,w){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p);
  const o=mesh(g,new T.CylinderGeometry(w/2,w/2,d.length(),8),m,...p.addScaledVector(d,.5).toArray());
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;
}
function torus(g,m,x,y,z,r,t,arc=Math.PI*2,angle=0){
  const o=mesh(g,new T.TorusGeometry(r,t,6,20,arc),m,x,y,z);
  o.rotation.set(0,Math.PI/2,angle);return o;
}
function bake(g){
  const buckets=new Map();
  for(const o of [...g.children])if(o.isMesh&&o.userData.residentMountOwned){
    o.updateMatrix();const p=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix);
    for(const k of Object.keys(p.attributes))if(k!=='position'&&k!=='normal')p.deleteAttribute(k);
    if(!buckets.has(o.material))buckets.set(o.material,[]);buckets.get(o.material).push(p);g.remove(o);o.geometry.dispose();
  }
  for(const [m,parts] of buckets){mesh(g,mergeGeometries(parts),m);parts.forEach(p=>p.dispose());}
}
function pivot(g,name,x=0,y=0,z=0){
  const o=new T.Group();o.name=name;o.position.set(x,y,z);g.add(o);return o;
}
function wheel(g,M,z,r,t,spoked){
  const p=pivot(g,'rolling wheel',0,r+t,z),rubber=M(0x293334),rim=M(0xd7ad73,.3),steel=M(0xb1c7c9,.35);
  torus(p,rubber,0,0,0,r,t);torus(p,rim,0,0,0,r-t*.75,t*.37);
  cylinder(p,steel,0,0,0,r*.16,t*2.5,'x');
  if(spoked)for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    beam(p,steel,[0,0,0],[0,Math.cos(a)*r*.89,Math.sin(a)*r*.89],.014);
  }
  else for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    beam(p,rim,[0,0,0],[0,Math.cos(a)*r*.9,Math.sin(a)*r*.9],.040);
  }
  bake(p);return {p,r:r+t};
}
function bicycle(g,M){
  const cream=M(0xf9e2b7),gold=M(0xd4a153,.20),green=M(0x3c8175),ink=M(0x293334),leather=M(0x84523a),lamp=M(0xffdf8b,.1,true);
  const wheels=[wheel(g,M,-.65,.30,.035,true),wheel(g,M,.67,.30,.035,true)];
  // Reinforced low entry frame, forks, seat stays, rear carrier and swept cockpit.
  beam(g,green,[0,.35,-.65],[0,.39,-.13],.058);beam(g,green,[0,.39,-.13],[0,.82,.48],.061);
  beam(g,green,[0,.39,-.13],[0,.76,-.25],.061);beam(g,green,[0,.76,-.25],[0,.35,-.65],.04);
  for(const s of [-1,1]){
    beam(g,green,[s*.065,.335,.67],[0,.84,.49],.035);
    beam(g,gold,[s*.18,.65,-.83],[s*.18,.65,-.46],.025);
    beam(g,ink,[s*.17,.65,-.82],[s*.04,.38,-.64],.023);
  }
  beam(g,ink,[0,.76,-.25],[0,.84,-.25],.034);
  box(g,leather,0,.87,-.27,.25,.08,.28,.04);
  beam(g,gold,[0,.79,.50],[0,1.04,.50],.042);
  beam(g,gold,[-.26,1.04,.40],[.26,1.04,.40],.030);
  for(const s of [-1,1]){
    beam(g,ink,[s*.19,1.04,.40],[s*.32,1.04,.35],.042);
    beam(g,cream,[s*.32,1.018,.35],[s*.25,.99,.48],.018);
  }
  box(g,cream,0,.70,-.70,.31,.09,.43,.026);
  // Tiny front light and fenders leave a visual gap from the spinning rims.
  cylinder(g,gold,0,.85,.58,.057,.09);
  cylinder(g,lamp,0,.85,.632,.044,.022);
  for(const z of [-.65,.67])torus(g,cream,0,.335,z,.367,.024,Math.PI*.86,Math.PI*.07);
  cylinder(g,ink,0,.39,-.10,.101,.04,'x');
  const pedals=pivot(g,'crank',0,.39,-.10);
  for(const s of [-1,1]){
    beam(pedals,gold,[s*.06,0,0],[s*.16,s*.11,s*.07],.026);
    box(pedals,ink,s*.17,s*.11,s*.07,.12,.025,.075);
  }
  bake(pedals);bake(g);
  return {wheels,pedals};
}
function scooter(g,M){
  const red=M(0xbd6055),cream=M(0xffe4b6),ink=M(0x353b41),steel=M(0xb9cdd0,.28),gold=M(0xe1a650,.18),
    lamp=M(0xffe4a5,.15,true),tail=M(0xc43d41,0,true);
  const wheels=[wheel(g,M,-.52,.22,.07,false),wheel(g,M,.57,.22,.06,false)];
  box(g,ink,0,.25,.0,.48,.12,.98,.06);
  box(g,cream,0,.31,.0,.53,.10,.63,.04);
  ellipsoid(g,red,0,.49,-.42,.54,.59,.8);
  box(g,red,0,.63,-.47,.41,.24,.72,.12);
  box(g,ink,0,.79,-.39,.39,.10,.65,.045);
  box(g,red,0,.77,.45,.48,.72,.24,.11);
  box(g,cream,0,.78,.585,.39,.54,.07,.035).rotation.x=-.04;
  box(g,red,0,1.11,.46,.38,.20,.25,.07);
  cylinder(g,steel,0,1.12,.608,.119,.085);
  cylinder(g,lamp,0,1.12,.661,.094,.025);
  cylinder(g,tail,0,.57,-.858,.067,.037);
  for(const s of [-1,1]){
    box(g,gold,s*.270,.55,-.44,.025,.038,.42,.01);
    beam(g,steel,[s*.14,1.07,.45],[s*.34,1.07,.40],.042);
    beam(g,ink,[s*.28,1.07,.40],[s*.39,1.07,.38],.06);
    beam(g,steel,[s*.22,1.09,.40],[s*.31,1.25,.45],.020);
    ellipsoid(g,steel,s*.32,1.26,.455,.15,.083,.035);
    ellipsoid(g,M(0x71919c,.15),s*.32,1.26,.432,.12,.063,.025);
  }
  torus(g,red,0,.28,.57,.313,.044,Math.PI*.85,Math.PI*.075);
  bake(g);return {wheels};
}
function hoverboard(g,M){
  const ivory=M(0xe4e8d7,.2),ink=M(0x354859,.2),gold=M(0xe9b16c,.2),mint=M(0x60ebda,.2,true);
  const body=pivot(g,'hover glide');
  box(body,ink,0,.105,0,.53,.13,1.64,.063);
  box(body,ivory,0,.175,0,.56,.065,1.51,.031);
  box(body,ink,0,.210,0,.40,.025,.94,.012);
  for(let i=0;i<6;i++)box(body,ivory,0,.225,-.35+i*.14,.29,.009,.018,.004);
  for(const s of [-1,1]){
    box(body,gold,s*.28,.125,-.04,.15,.16,1.28,.07);
    box(body,mint,s*.361,.107,-.04,.023,.053,1.13,.011);
    const fin=box(body,ivory,s*.17,.23,.7,.17,.12,.34,.05);fin.rotation.y=-s*.18;
    for(const z of [-.50,.51]){
      cylinder(body,ink,s*.22,.052,z,.128,.092,'y');
      cylinder(body,mint,s*.22,.012,z,.087,.027,'y');
    }
  }
  box(body,mint,0,.132,.828,.30,.043,.025,.01);bake(body);return {hover:body};
}
function tack(g,M,war,scale=1){
  const f=war?1:.87,cloth=M(war?0x9f4b55:0x397d62),gold=M(0xe5b65b,.15),leather=M(0x754934),ink=M(0x533e32);
  const saddle=pivot(g,'saddle and city crest',0,0,0);saddle.scale.setScalar(scale);
  box(saddle,cloth,0,1.34*f,-.23*f,.57*f,.10*f,.65*f,.04);
  box(saddle,leather,0,1.43*f,-.23*f,.43*f,.10*f,.46*f,.049);
  box(saddle,leather,0,1.48*f,-.46*f,.40*f,.13*f,.12*f,.05);
  box(saddle,gold,0,1.48*f,-.01*f,.27*f,.115*f,.15*f,.05);
  for(const s of [-1,1]){
    box(saddle,cloth,s*.27*f,1.20*f,-.23*f,.07*f,.30*f,.64*f,.033);
    box(saddle,gold,s*.306*f,1.13*f,-.23*f,.022*f,.057*f,.61*f,.01);
    beam(saddle,ink,[s*.30*f,1.41*f,-.17*f],[s*.35*f,.86*f,-.16*f],.038*f);
    box(saddle,gold,s*.35*f,.85*f,-.16*f,.14*f,.045*f,.13*f,.02);
    box(saddle,leather,s*.298*f,1.24*f,-.52*f,.20*f,.24*f,.25*f,.045);
  }
  bake(saddle);
  return saddle;
}
function horse(g,M,war,asset){
  const size=war?2.25:1.9575,f=war?1:.87;const legs=[];
  if(asset){
    const animal=assetObject(asset,size);g.add(animal);
    const decor=tack(g,M,war),body=animal.getObjectByName('Torso2');
    if(body){g.updateMatrixWorld(true);body.attach(decor);}
    const bridle=pivot(g,'gold bridle');
    const leather=M(0x674332),gold=M(0xcfac60,.2);
    for(const s of [-1,1]){
      beam(bridle,leather,[s*.13*f,1.7*f,.72*f],[s*.14*f,1.50*f,.97*f],.044*f);
      beam(bridle,gold,[s*.13*f,1.56*f,.92*f],[s*.14*f,1.57*f,.99*f],.041*f);
    }
    bake(bridle);const head=animal.getObjectByName('Head');
    if(head){g.updateMatrixWorld(true);head.attach(bridle);}
    const mixer=new T.AnimationMixer(animal);
    const find=(type)=>asset.animations?.find(x=>x.name==='AnimalArmature|'+type);
    const idle=find('Idle'),walk=find('Walk'),fast=find('Gallop')??walk;
    const actions=[idle,walk,fast].map(x=>x?mixer.clipAction(x):null);
    actions[0]?.play();
    return {mixer,actions,action:actions[0],animal};
  }
  // Lightweight fallback while the shared rig loads. Trot legs are hinged,
  // rather than making a frozen horse appear to slide along the lane.
  const coat=M(war?0x574b46:0xae7752),mane=M(war?0x343039:0x754432),hoof=M(0x353b41),white=M(0xfff1cf);
  const body=pivot(g,'pony rig');body.scale.setScalar(f);
  ellipsoid(body,coat,0,1.09,-.20,.52,.63,1.26);
  beam(body,coat,[0,1.16,.28],[0,1.64,.64],.37);
  ellipsoid(body,coat,0,1.65,.74,.38,.36,.58);
  ellipsoid(body,white,0,1.52,.94,.25,.22,.24);
  beam(body,mane,[0,1.67,.52],[0,1.29,.25],.21);
  for(const s of [-1,1]){
    const ear=ellipsoid(body,coat,s*.115,1.87,.66,.10,.22,.11);ear.rotation.z=-s*.15;
    ellipsoid(body,hoof,s*.185,1.68,.82,.033,.063,.052);
    for(const z of [-.60,.29]){
      const l=pivot(body,'trotting leg',s*.17,.94,z);
      beam(l,coat,[0,0,0],[0,-.48,.04],.15);
      beam(l,coat,[0,-.48,.04],[0,-.82,0],.085);
      box(l,hoof,0,-.88,.015,.13,.095,.16,.02);
      bake(l);legs.push({l,s,z});
    }
  }
  beam(body,mane,[0,1.12,-.77],[0,.58,-1.05],.17);
  bake(body);tack(g,M,war);return {legs};
}
function destroy(model){
  model.traverse(o=>{if(o.isMesh&&o.userData.residentMountOwned)o.geometry.dispose();});
  model.removeFromParent();
}

export function createResidentMountArt(scene,{ground=()=>0,extras,wantExtra,firstPerson=false}={}){
  const group=new T.Group();group.name='resident luxury mount';group.visible=false;scene.add(group);
  const pal=palette();let id=null,asset=null,model=null,parts=null,last=null,phase=0,requested=false,disposed=false;
  function clear(){
    if(parts?.mixer){parts.mixer.stopAllAction();parts.mixer.uncacheRoot(parts.animal);}
    if(model)destroy(model);model=null;parts=null;last=null;phase=0;
  }
  function sync(next,pose,dt=0,moving=false,reducedMotion=false){
    if(disposed)return;
    if(!Object.hasOwn(heights,next)||!pose||!Number.isFinite(pose.x)||!Number.isFinite(pose.z)){
      group.visible=false;last=null;
      if(next!==id){clear();id=null;asset=null;}
      return;
    }
    const {x,z}=pose,yaw=Number.isFinite(pose.yaw)?pose.yaw:0;
    const groundY=Number.isFinite(pose.footY)?pose.footY:ground(x,z);
    if(!Number.isFinite(groundY)){group.visible=false;last=null;return;}
    const isHorse=next==='trailPony'||next==='medievalHorse';
    const loaded=isHorse?extras?.get('horse')??null:null;
    if(isHorse&&!loaded&&!requested&&wantExtra){requested=true;wantExtra('horse');}
    // Swap in a loaded rig just once, with a stationary fallback while pending.
    if(next!==id||!model||loaded!==asset){
      clear();id=next;asset=loaded;model=pivot(group,next);
      parts=isHorse?horse(model,pal.mat,next==='medievalHorse',asset):
        next==='bicycle'?bicycle(model,pal.mat):next==='scooter'?scooter(model,pal.mat):hoverboard(model,pal.mat);
      if(firstPerson&&next!=='hoverboard'){
        const hands=pivot(model,'Mounted hands and reins'),skin=pal.mat(0xe6b99a),sleeve=pal.mat(0x47778d),rein=pal.mat(0x744a33);
        const y=isHorse?(next==='trailPony'?1.53:1.70):next==='bicycle'?1.04:1.08,
          x=isHorse?.19:next==='bicycle'?.30:.35,z=isHorse?.48:next==='bicycle'?.36:.38;
        for(const s of [-1,1]){
          beam(hands,sleeve,[s*(x+.13),y-.15,-.36],[s*x,y,z-.08],.16);
          ellipsoid(hands,skin,s*x,y+.02,z,.15,.13,.17);
          if(isHorse)beam(hands,rein,[s*x,y,z],[s*.14,y+.06,.91],.025);
        }
        bake(hands);
      }
    }
    group.position.set(x,groundY,z);group.rotation.set(0,yaw,0);group.visible=true;
    const elapsed=Number.isFinite(dt)?Math.max(0,Math.min(dt,.1)):0;
    const distance=last?Math.hypot(x-last.x,z-last.z):0;
    const stride=distance<4?distance:0;last={x,z};
    const speed=elapsed>0?Math.min(10,stride/elapsed):0;
    const active=!!moving&&!reducedMotion;
    if(!reducedMotion){
      phase+=elapsed;
      if(parts.wheels)for(const {p,r} of parts.wheels)p.rotation.x=(p.rotation.x+stride/r)%(2*Math.PI);
      if(parts.pedals)parts.pedals.rotation.x=(parts.pedals.rotation.x+stride*4.4)%(2*Math.PI);
    }else{
      if(parts.wheels)for(const {p} of parts.wheels)p.rotation.x=0;
      if(parts.pedals)parts.pedals.rotation.x=0;
    }
    if(parts.hover){
      parts.hover.position.y=reducedMotion?0:.018*Math.sin(phase*3.4);
      parts.hover.rotation.x=active?.025:0;
      parts.hover.rotation.z=active?.016*Math.sin(phase*3):0;
    }
    if(parts.legs)for(const {l,s,z} of parts.legs){
      l.rotation.x=active?.33*Math.sin(phase*Math.max(6,speed*2.2)+(s>0!==(z>0)?Math.PI:0)):0;
    }
    if(parts.mixer){
      const action=parts.actions[active?(speed>3.8?2:1):0]??parts.actions[0];
      if(action&&action!==parts.action){
        action.reset().play();if(parts.action)action.crossFadeFrom(parts.action,.12,false);parts.action=action;
      }
      parts.mixer.update(reducedMotion?0:elapsed);
    }
  }
  return {group,sync,dispose(){if(disposed)return;disposed=true;clear();group.removeFromParent();pal.dispose();}};
}
