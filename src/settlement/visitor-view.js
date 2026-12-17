import {Mesh,MeshBasicMaterial,RingGeometry} from 'three';
import {assetObject} from '../view/models.js';
import {visitors,visitLength} from './visitors.js';

const unit=t=>Math.min(1,Math.max(0,t));
const smooth=t=>unit(t)**2*(3-2*unit(t));

export function createVisitorView(scene,assets,walkingHeight,reduced) {
  const cache=new Map();
  const halo=new Mesh(new RingGeometry(.45,.52,22).rotateX(-Math.PI/2),
    new MeshBasicMaterial({color:'#b3ffed',transparent:true,depthWrite:false}));
  halo.name='Nursery beacon halo';
  halo.visible=false;
  scene.add(halo);
  function model(kind) {
    const v=visitors[kind];
    const body=assetObject(assets['visitor-'+kind],v.size);
    const item=assetObject(assets['visitor-'+v.item],.72);
    const joints={};
    body.traverse(node=>{if(node.name)joints[node.name]=node;});
    scene.add(body,item);
    const data={body,item,joints,scale:body.scale.x,itemScale:item.scale.x};
    cache.set(kind,data);
    return data;
  }
  let current;
  return s=>{
    const visit=s.realm.visitor;
    if(current)current.body.visible=current.item.visible=false;
    halo.visible=false;
    if(!visit)return;
    const {kind,start}=visit,v=visitors[kind];
    current=cache.get(kind)??model(kind);
    const {body,item,joints,scale,itemScale}=current;
    const t=s.time-start,still=reduced.matches;
    const arrival=smooth(t/8),exit=smooth((t-15)/7);
    const show=still?1:Math.min(smooth(t),smooth(visitLength-t));
    const travel=still?0:1-arrival+exit;
    const lean=still?0:smooth((t-9)/2)-smooth((t-12)/2);
    const x=v.x-.67-4.65*travel,z=v.z*(1-.72*travel);
    const turn=still?0:smooth((t-13)/2);
    body.visible=true;
    body.rotation.y=1.26-.74*arrival+turn*(-1.96);
    body.rotation.x=lean*.32-(kind==='scrapGolem'?0:.16)*arrival*(1-exit);
    body.scale.setScalar(scale*show);
    let height=0;
    const clock=still?0:t;
    if(kind==='mossHopper') {
      const phase=clock%1;
      const jump=4*phase*(1-phase)*(travel>0?.53:.075);
      height=jump;
      body.scale.y*=1+.17*jump;
      for(const side of ['L','R']) {
        joints['Foot'+side].rotation.x=.91*jump;
        joints['Frond'+side].rotation.x=Math.sin(clock*6.28)*.16-.66*jump;
      }
    } else if(kind==='scrapGolem') {
      joints.WheelR.rotation.x=still?0:(arrival+exit)*12;
      body.rotation.z=.065*Math.sin(clock*3.1);
      joints.ArmL.rotation.x=-lean*.95+.16*Math.sin(clock*3);
      joints.ArmR.rotation.x=-lean*.95-.16*Math.sin(clock*3);
    } else {
      height=.73+.16*Math.sin(clock*2.2)-lean*.37+exit*3.2;
      for(const side of ['L','R']) {
        const d=side==='L'?-1:1;
        joints['Fin'+side].rotation.z=d*.42*Math.sin(clock*3);
        joints['Tendril'+side].rotation.x=.37*Math.sin(clock*2.5);
        joints['Ribbon'+side].rotation.x=.55*Math.sin(clock*2.5+.7);
      }
    }
    body.position.set(x,walkingHeight(x,z)+height,z);
    const collect=kind==='sporeFloater'?0:smooth((t-11)/1.4);
    item.visible=collect<1;
    item.scale.setScalar(itemScale*show*(1-collect));
    item.position.set(v.x+.26-.43*collect,walkingHeight(v.x,v.z)+.43*collect,v.z+.28);
    if(kind==='sporeFloater'){
      item.rotation.y=clock*2;
      const pulse=still?.6:.5-.5*Math.cos(clock*4.6);
      halo.visible=show>.04;
      halo.position.copy(item.position);
      halo.position.y+=.065;
      halo.material.opacity=show*(.32+.36*pulse);
      halo.scale.setScalar(.96+.35*pulse);
    }
  };
}
