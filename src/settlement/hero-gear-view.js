import * as THREE from 'three';
import {gearItems,starterWeapons} from './hero-gear.js';

// Sculpted relief pieces in the shared rig's bind space. One draw per socket,
// no skin replacement and no new textures. Reuse across recruits and scenes.
const surfaces=new Map();
const finish=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.64,side:THREE.DoubleSide});
const gold='#ffbd48',rim='#fff4bc',ink='#3a244a';
const accents={vale:'#00dca5',orla:'#ff495c',rune:'#af73ff'};
function carve(key,draw) {
  if(!surfaces.has(key)){
    const points=[],colors=[];
    function jewel(x,y,z,w,h,d,tint,tilt=0,lean=0) {
      // A tapered, slanted gem with a raised spine; asymmetric for feathers.
      const outline=[[x,y-h,z],[x+w,y-h*.17,z],[x+tilt,y+h,z+lean],[x-w,y-h*.17,z]];
      for(const side of [1,-1])for(let i=0;i<4;i++){
        const c=new THREE.Color(tint).multiplyScalar([.66,1.13,1,.78][i]);
        points.push(...outline[i],...outline[(i+1)%4],x,y,z+d*side);
        for(let v=0;v<3;v++)colors.push(c.r,c.g,c.b);
      }
    }
    draw(jewel);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    surfaces.set(key,geometry);
  }
  const mesh=new THREE.Mesh(surfaces.get(key),finish);
  mesh.name='Regalia';
  return mesh;
}

function crest(id) {
  const tint=accents[id];
  return carve('crest-'+id,j=>{
    if(id==='vale'){
      // Two long kingfisher quills swept back above the scout's hood.
      j(.39,.84,.23,.11,.35,.085,tint,.25,-.59);
      j(.36,.94,.24,.084,.47,.069,gold,.09,-.78);
      j(.37,.7,.34,.13,.15,.07,gold);
      j(.37,.7,.4,.072,.096,.05,tint);
    }else if(id==='orla'){
      // A ruby fan and winged helmet guards.
      for(let k=-1;k<=1;k++)j(0,1.22,k*.14,.13,.39,.17,tint,0,k*.25-.24);
      for(let k of [-1,1])j(k*.52,.67,.24,.11,.32,.12,gold,k*.26,-.38);
    }else{
      // Orbiting star points above the broad mage brim.
      for(let k of [-1,1]){
        j(.66*k,.79,.32,.08,.25,.09,gold,.045*k);
        j(.66*k,.79,.32,.21,.067,.08,rim);
      }
      j(0,.76,.56,.17,.22,.075,gold);
      j(0,.76,.63,.1,.14,.06,tint);
    }
  });
}
function mantle(armor) {
  return carve(armor,j=>{
    for(const k of [-1,1]){
      const x=k*.34;
      j(x,.07,.04,.23,.24,.35,gold,.05*k);
      j(x,.085,.085,.2,.2,.34,gearItems[armor].color,.05*k);
      j(x*.7,-.22,-.4,.29,.59,.105,gearItems[armor].color,-.13*k,.15);
      j(x*.7,-.55,-.47,.105,.18,.04,gold);
    }
    j(0,.01,.395,.15,.16,.08,gold);
    j(0,.01,.46,.08,.1,.04,gearItems[armor].color);
  });
}
function heldWeapon(weapon,heroId) {
  const info=gearItems[weapon]??starterWeapons[heroId],{color:tint,weaponClass:family}=info;
  const rare=!!weapon;
  const mesh=carve('held-'+(weapon??heroId),j=>{
    // Shared bind-space grip; the head above it makes the weapon class clear.
    j(0,.17,0,.056,.46,.062,ink);
    j(0,-.27,0,.079,.102,.081,gold);
    if(family==='sword'){
      for(const d of [-1,1])j(.16*d,.34,0,.16,.083,.083,gold,.09*d);
      j(0,.41,0,.13,.116,.08,gold);
      j(0,.77,0,.15,.52,.067,rim,.10);
      j(.026,.80,.035,.073,.40,.037,tint,.092);
      if(rare)j(.008,.40,.086,.086,.105,.035,'#ffb64b');
    }else if(family==='staff'){
      j(0,.49,0,.052,.75,.058,'#774d58',.04);
      j(.045,.89,0,.12,.21,.108,gold);
      for(const d of [-1,1]){
        j(d*.16,1.01,0,.071,.30,.109,rare?'#62a66f':gold,d*.075);
        j(d*.22,1.08,.03,.074,.15,.078,tint,d*.051);
      }
      j(.018,1.15,.04,.108,.22,.096,tint);
      j(.012,1.13,.112,.048,.104,.04,rim);
    }else if(rare){
      j(0,.44,0,.049,.70,.058,'#315d70');
      j(0,.84,0,.13,.19,.087,gold);
      j(0,1.11,0,.13,.40,.106,tint);
      for(const d of [-1,1])j(d*.193,1.08,0,.065,.30,.067,tint,d*.055);
      j(0,1.15,.069,.049,.32,.047,rim);
    }else{
      j(0,.49,0,.057,.66,.065,'#704849');
      // The solid horizontal bell-head reads differently from the spear tip.
      j(0,.98,0,.29,.16,.17,'#8c584b');
      for(const d of [-1,1])j(d*.26,1.001,0,.106,.188,.185,gold);
      j(0,1.01,.12,.16,.17,.09,tint);
      j(0,1.01,.19,.077,.087,.04,rim);
    }
  });
  mesh.userData.strikeEdge=family==='sword'?[[0,.42,0],[.10,1.22,0]]:
    family==='polearm'?[[0,.58,0],[rare?0:.28,rare?1.39:1.03,0]]:null;
  mesh.userData.chargePoint=mesh.userData.strikeEdge?.[1]??[.03,1.16,.08];
  return mesh;
}
export function fitHeroGear(body,p,id) {
  if(!Object.hasOwn(accents,id))return;
  const {weapon,armor}=p?.gear??{};
  const key=[id,weapon,armor].join('/');
  if(body.userData.regalia===key)return;
  body.userData.regalia=key;
  let hand;
  body.traverse(n=>{
    if(/^handslot[._]?r$/i.test(n.name))hand=n;
    if(/^(Knife|1H_Sword|2H_Staff)/.test(n.name))n.visible=false;
  });
  const head=body.getObjectByName('head'),chest=body.getObjectByName('chest');
  for(const socket of [hand,head,chest])socket?.children.find(n=>n.name==='Regalia')?.removeFromParent();
  head?.add(crest(id));
  if(armor)chest?.add(mantle(armor));
  hand?.add(heldWeapon(weapon,id));
}

export {heldWeapon as firstPersonHeldWeapon};
