import * as THREE from 'three';
import {assetObject,prepareAsset} from '../view/models.js';
import {homeCottage,homeImprovementLevel,homeDecor,homeDecorPosition,personalLand,residentHouse} from './resident-home.js';

import {makeLuxuryExterior,makeLuxuryInterior,disposeHouseArt,luxuryRoomBackground} from './resident-house-art.js';

export function createResidentHomeArt(scene,state,assets,ground,loadFlower,invalidate){
  let plot=null,decor=null,luxury=null,taken='',looks='';
  const fenceMat=new THREE.MeshStandardMaterial({color:'#886143',roughness:.94});
  const postGeo=new THREE.BoxGeometry(.135,.86,.14),railGeo=new THREE.BoxGeometry(1,.12,.10);
  const planterRim=new THREE.CylinderGeometry(.65,.57,.18,12),planterSoil=new THREE.CylinderGeometry(.52,.48,.066,12);
  const rimMaterial=new THREE.MeshStandardMaterial({color:'#a57750',roughness:.95});
  const soilMaterial=new THREE.MeshStandardMaterial({color:'#64523e',roughness:1});
  function addArt(parent,key,size,x,z,y,angle=0){
    if(!assets[key])return null;
    const piece=assetObject(assets[key],size);
    piece.position.set(x,y,z);piece.rotation.y=angle;parent.add(piece);return piece;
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
    if(!home){disposeHouseArt(luxury);luxury=null;plot?.removeFromParent();plot=null;taken=looks='';return;}
    const cottage=homeImprovementLevel(state,'cottage'),garden=homeImprovementLevel(state,'garden');
    const houseStyle=residentHouse(state),key=[home.x,home.z,cottage,garden,houseStyle].join(','),{x,z}=home;
    if(key!==taken){
      disposeHouseArt(luxury);luxury=null;plot?.removeFromParent();plot=new THREE.Group();scene.add(plot);
      taken=key;looks='';
      const house=homeCottage(state);
      luxury=makeLuxuryExterior(houseStyle);
      if(luxury){luxury.position.set(house.x,ground(house.x,house.z),house.z);plot.add(luxury);}
      else addArt(plot,cottage%2?'cottageRed':'cottageBlue',4.65,house.x,house.z,ground(house.x,house.z));
      if(cottage>=2)addArt(plot,cottage===3?'flagYellow':'flagRed',1.6,x-2.5,z-.6,ground(x-2.5,z-.6));
      if(cottage===3)addArt(plot,'barrel',.69,x+2.4,z-.75,ground(x+2.4,z-.75));
      fenceMat.color.set(garden>=2?'#b99c72':'#886143');
      fence(plot,x-5,z-5,x+5,z-5);fence(plot,x-5,z-5,x-5,z+5);fence(plot,x+5,z-5,x+5,z+5);
      fence(plot,x-5,z+5,x-1.28,z+5);fence(plot,x+1.28,z+5,x+5,z+5);
      for(let i=0;i<8;i++){
        const p=z+1.25+i*.56;
        addArt(plot,'flint',garden?.65:.39,x+(i%2?.11:-.10),p,ground(x,p)+.025,1.2*i);
      }
      if(garden===3)for(const a of [-2.25,2.25])addArt(plot,'flagBlue',1.65,x+a,z+4.50,ground(x+a,z+4.50));
      decorativeGroup();
    }
    const now=homeDecor(state,'garden'),ids=JSON.stringify(now.map(p=>[p.id,p.slot,p.point]));
    if(looks===ids)return;
    looks=ids;decor.clear();
    for(const item of now){
      const pos=homeDecorPosition(state,item),xx=pos.x,zz=pos.z,yy=item.point?.surface?pos.y:ground(xx,zz);
      if(item.flower){
        const rim=new THREE.Mesh(planterRim,rimMaterial),soil=new THREE.Mesh(planterSoil,soilMaterial);
        if(item.point){rim.scale.set(.65,1,.65);soil.scale.set(.65,1,.65);}
        rim.position.set(xx,yy+.09,zz);soil.position.set(xx,yy+.173,zz);
        rim.userData.homeItem=soil.userData.homeItem=item.id;decor.add(rim,soil);
      }
      if(!item.flower){
        const prop=addArt(decor,item.asset,item.size,xx,zz,yy);
        if(prop){
          prop.userData.homeItem=item.id;
          if(item.slot==='seat')prop.userData.homeSupport=item.id;
        }
        continue;
      }
      const target=decor;
      loadFlower(item.flower).then(model=>{
        if(!model||decor!==target||looks!==ids||taken!==key)return;
        const bloom=assetObject(prepareAsset({scene:model}),item.size);
        bloom.position.set(xx,yy+.208,zz);
        bloom.rotation.y=.38;bloom.userData.homeItem=item.id;target.add(bloom);invalidate();
      });
    }
  }
  function decorativeGroup(){decor=new THREE.Group();plot.add(decor);}
  return {sync,placementRoot:()=>plot};
}

export function dressResidentRoom(room,state,assets){
  const art=new THREE.Group();let style='',houseStyle='',luxury=null;
  const original=room.scene.children.filter(o=>!o.isLight),background=room.scene.background;
  room.scene.add(art);
  function syncHouse(){
    const selected=residentHouse(state);if(selected===houseStyle)return;
    houseStyle=selected;
    disposeHouseArt(luxury);luxury=makeLuxuryInterior(selected);
    if(luxury){
      for(const part of original)part.removeFromParent();
      room.scene.background=new THREE.Color(luxuryRoomBackground(selected));
      room.scene.add(luxury);
    }else{
      for(const part of original)room.scene.add(part);
      room.scene.background=background;
    }
  }
  syncHouse();
  function clear(){
    for(const child of [...art.children]){
      if(child.userData.homeRunner){child.geometry.dispose();child.material.dispose();}
      child.removeFromParent();
    }
  }
  return {scene:room.scene,step(eye,dt,reduced){
    syncHouse();room.step(eye,dt,reduced);
    const props=homeDecor(state,'interior'),key=JSON.stringify(props.map(p=>[p.id,p.slot,p.point]));
    if(key===style)return;
    style=key;clear();
    for(const item of props){
      const {x,y,z}=homeDecorPosition(state,item);
      if(item.paint){
        const rug=new THREE.Mesh(new THREE.BoxGeometry(1.37,.012,2.06),new THREE.MeshStandardMaterial({color:item.paint,roughness:1}));
        rug.position.set(x,y+.014,z);rug.userData.homeRunner=true;rug.userData.homeItem=item.id;art.add(rug);
      }else if(assets[item.asset]){
        const obj=assetObject(assets[item.asset],item.size);
        obj.position.set(x,y,z);obj.userData.homeItem=item.id;if(item.support)obj.userData.cabinSupport=item.id;art.add(obj);
      }
    }
  },dispose(){clear();art.removeFromParent();disposeHouseArt(luxury);for(const part of original)room.scene.add(part);room.scene.background=background;room.dispose();}};
}
