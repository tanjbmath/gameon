import * as THREE from 'three';
import {assetObject,prepareAsset} from '../view/models.js';
import {gardenSlots,homeFlowerBeds,homeCottage,homeDecor,homeRoomSlots,personalLand} from './resident-home.js';

export function createResidentHomeArt(scene,state,assets,ground,loadFlower,invalidate){
  let plot=null,decor=null,taken='',looks='';
  const fenceMat=new THREE.MeshStandardMaterial({color:'#886143',roughness:.94});
  const postGeo=new THREE.BoxGeometry(.135,.86,.14),railGeo=new THREE.BoxGeometry(1,.12,.10);
  const planterRim=new THREE.CylinderGeometry(.65,.57,.18,12),planterSoil=new THREE.CylinderGeometry(.52,.48,.066,12);
  const rimMaterial=new THREE.MeshStandardMaterial({color:'#a57750',roughness:.95});
  const soilMaterial=new THREE.MeshStandardMaterial({color:'#64523e',roughness:1});
  function addArt(parent,key,size,x,z,y,angle=0){
    if(!assets[key])return;
    const piece=assetObject(assets[key],size);
    piece.position.set(x,y,z);piece.rotation.y=angle;parent.add(piece);
  }
  function fence(parent,x0,z0,x1,z1){
    const steps=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/1.1));
    const points=Array.from({length:steps+1},(_,i)=>{
      const x=x0+(x1-x0)*i/steps,z=z0+(z1-z0)*i/steps;
      const base=ground(x,z),post=new THREE.Mesh(postGeo,fenceMat);
      post.position.set(x,base+.40,z);post.castShadow=true;parent.add(post);
      return new THREE.Vector3(x,base,z);
    });
    points.slice(1).forEach((next,i)=>{
      const prev=points[i],dir=next.clone().sub(prev);
      for(const y of [.31,.61]){
        const rail=new THREE.Mesh(railGeo,fenceMat);
        rail.position.copy(prev).addScaledVector(dir,.5);rail.position.y+=y;
        rail.scale.x=dir.length();rail.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),dir.clone().normalize());
        parent.add(rail);
      }
    });
  }
  function sync(){
    const home=personalLand(state);
    if(!home){plot?.removeFromParent();plot=null;taken=looks='';return;}
    const key=home.x+','+home.z,{x,z}=home;
    if(key!==taken){
      plot?.removeFromParent();plot=new THREE.Group();scene.add(plot);
      taken=key;looks='';
      const house=homeCottage(state);
      addArt(plot,'cottageBlue',4.65,house.x,house.z,ground(house.x,house.z));
      fence(plot,x-5,z-5,x+5,z-5);fence(plot,x-5,z-5,x-5,z+5);fence(plot,x+5,z-5,x+5,z+5);
      fence(plot,x-5,z+5,x-1.28,z+5);fence(plot,x+1.28,z+5,x+5,z+5);
      for(let i=0;i<8;i++){
        const p=z+1.25+i*.56;
        addArt(plot,'flint',.39,x+(i%2?.11:-.10),p,ground(x,p)+.025,1.2*i);
      }
      for(const bed of Object.keys(homeFlowerBeds)){
        const [dx,dz]=gardenSlots[bed],bx=x+dx,bz=z+dz,by=ground(bx,bz);
        const rim=new THREE.Mesh(planterRim,rimMaterial),soil=new THREE.Mesh(planterSoil,soilMaterial);
        rim.position.set(bx,by+.09,bz);soil.position.set(bx,by+.173,bz);
        rim.castShadow=true;rim.receiveShadow=true;soil.receiveShadow=true;
        plot.add(rim,soil);
      }
      decorativeGroup();
    }
    const now=homeDecor(state,'garden'),ids=now.map(p=>p.slot+':'+p.id).join('/');
    if(looks===ids)return;
    looks=ids;decor.clear();
    for(const item of now){
      const [a,b]=gardenSlots[item.slot],xx=x+a,zz=z+b,yy=ground(xx,zz);
      if(!item.flower){addArt(decor,item.asset,item.size,xx,zz,yy);continue;}
      const target=decor;
      loadFlower(item.flower).then(model=>{
        if(!model||decor!==target||looks!==ids||taken!==key)return;
        const bloom=assetObject(prepareAsset({scene:model}),item.size);
        bloom.position.set(xx,yy+.208,zz);
        bloom.rotation.y=.38;target.add(bloom);invalidate();
      });
    }
  }
  function decorativeGroup(){decor=new THREE.Group();plot.add(decor);}
  return {sync};
}

export function dressResidentRoom(room,state,assets){
  const art=new THREE.Group();let style='';
  room.scene.add(art);
  function clear(){
    for(const child of [...art.children]){
      if(child.userData.homeRunner){child.geometry.dispose();child.material.dispose();}
      child.removeFromParent();
    }
  }
  return {scene:room.scene,step(eye,dt,reduced){
    room.step(eye,dt,reduced);
    const props=homeDecor(state,'interior'),key=props.map(p=>p.id).join('/');
    if(key===style)return;
    style=key;clear();
    for(const item of props){
      const [x,y,z]=homeRoomSlots[item.slot];
      if(item.paint){
        const rug=new THREE.Mesh(new THREE.BoxGeometry(1.37,.012,2.06),new THREE.MeshStandardMaterial({color:item.paint,roughness:1}));
        rug.position.set(x,y+.014,z);rug.userData.homeRunner=true;art.add(rug);
      }else if(assets[item.asset]){
        const obj=assetObject(assets[item.asset],item.size);
        obj.position.set(x,y,z);art.add(obj);
      }
    }
  },dispose(){clear();art.removeFromParent();room.dispose();}};
}
