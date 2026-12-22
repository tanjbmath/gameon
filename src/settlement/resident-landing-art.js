import * as THREE from 'three';
import {landingPhase,landingPoint,landingPropPositions} from './resident-landing.js';

// Reuse the town's assets; only the paving and small lanterns are new geometry.
export function makeLandingArt(scene,object,height){
  const root=new THREE.Group();root.name='Riverside Landing';scene.add(root);
  const unit=new THREE.BoxGeometry(1,1,1);
  const mats=new Map();
  const mat=(color,glow=false)=>{
    const key=color+glow;
    if(!mats.has(key))mats.set(key,new THREE.MeshStandardMaterial({color,roughness:.88,
      ...(glow?{emissive:'#ff9a42',emissiveIntensity:.65}:{})}));
    return mats.get(key);
  };
  let stamp='';
  function block(x,z,y,w,h,d,color,glow=false){
    const m=new THREE.Mesh(unit,mat(color,glow));
    m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=h>.07;m.receiveShadow=true;root.add(m);
    return m;
  }
  function prop(name,size,p,angle=0){object(name,size,root,p.x,p.z,height(p.x,p.z),angle);}
  function lamp(p){
    const {x,z}=p,y=height(x,z);
    block(x,z,y+.56,.15,1.12,.15,'#584336');
    block(x,z,y+1.14,.24,.09,.24,'#684a36');
    block(x,z,y+1.32,.19,.29,.19,'#ffc373',true);
    block(x,z,y+1.52,.26,.09,.26,'#684a36');
  }
  function seat(p){
    const {x,z}=p,y=height(x,z);
    for(const dz of [-.63,.63]){
      block(x-.20,z+dz,y+.23,.12,.46,.14,'#6b4532');
      block(x+.22,z+dz,y+.39,.12,.78,.14,'#6b4532');
    }
    for(const dx of [-.18,0,.18])block(x+dx,z,y+.45,.155,.08,1.70,'#a37249');
    for(const dy of [.66,.82])block(x+.225,z,y+dy,.08,.115,1.70,'#a37249');
  }
  return state=>{
    const d=state.realm.landing,phase=landingPhase(state);
    const key=d?d.z+':'+phase+':'+(d.helped?d.path:''):'none';
    if(key===stamp)return false;
    stamp=key;root.clear();
    if(!d)return true;
    const site=landingPoint(state),p=landingPropPositions(d.z);
    const shades=['#aa967b','#c2ac8e','#b6a38c','#938c7d'];
    // Paving sits on the dry bank, leaving a flat casting area by the water.
    for(let j=-3;j<=3;j++) for(let i=0;i<4;i++){
      if(phase===1&&(j!==-3&&j!==3)||phase===2&&j>1)continue;
      if((Math.abs(j)===3)&&(i===0||i===3))continue;
      const x=site.x-.56+i*.52+(Math.abs(j)%2)*.09,z=site.z+j*.52;
      const tile=block(x,z,height(x,z)+.012,.498,.092,.50,shades[(((j+4)*3+i)%4)]);
      tile.rotation.y=(i-j)*.042;
    }
    if(phase>=2&&phase<3)prop('crate',.52,p.market);
    if(phase>=3){
      seat(p.bench);
      lamp(p.northLamp);lamp(p.southLamp);
      prop('flowers',.57,{x:p.northLamp.x+.28,z:p.northLamp.z-.43});
    }
    if(d.helped&&d.path==='flowers'){
      prop('flowers',.82,p.flowers);prop('flowers',.63,{x:p.flowers.x,z:p.flowers.z+.56},1.1);
    }else if(d.helped&&d.path==='timber'){
      const {x,z}=p.timber,y=height(x,z);
      for(const [a,b] of [[-.19,0],[.03,0],[-.08,.16]])block(x+a,z,y+.14+b,.19,.19,.77,'#976940');
    }else if(d.helped&&d.path==='market')prop('crate',.70,p.market,.23);
    return true;
  };
}
