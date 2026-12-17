import * as THREE from 'three';
import {gearItems} from './hero-gear.js';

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
function relic(weapon) {
  const tint=gearItems[weapon].color;
  return carve(weapon,j=>{
    j(0,.22,0,.062,.72,.06,ink);
    j(0,-.38,0,.095,.13,.095,gold);
    j(0,.36,0,.1,.125,.1,gold);
    if(weapon==='ember'){
      for(let i of [-1,1])j(i*.15,.78,0,.14,.35,.12,gold,i*.16);
      j(0,.93,0,.22,.4,.18,tint);
      j(0,.92,0,.135,.26,.2,rim);
    }else if(weapon==='briar'){
      j(0,.81,0,.09,.52,.09,gold,.21);
      for(let i=0;i<4;i++){
        const k=i%2?1:-1;
        j(k*.09,.54+.15*i,0,.11,.21,.09,tint,k*.24);
      }
      j(.16,1.25,0,.085,.18,.085,rim,.1);
    }else{
      for(let k of [-1,1]){
        j(.14*k,.51,0,.14,.2,.08,gold,.09*k);
        j(.225*k,.81,0,.074,.32,.065,tint,.07*k);
      }
      j(0,.91,0,.103,.49,.086,tint);
      j(0,1.2,0,.08,.22,.09,rim);
    }
  });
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
    if(/^(Knife|1H_Sword|2H_Staff)/.test(n.name))n.visible=!weapon;
  });
  const head=body.getObjectByName('head'),chest=body.getObjectByName('chest');
  for(const socket of [hand,head,chest])socket?.children.find(n=>n.name==='Regalia')?.removeFromParent();
  head?.add(crest(id));
  if(armor)chest?.add(mantle(armor));
  if(weapon)hand?.add(relic(weapon));
}
