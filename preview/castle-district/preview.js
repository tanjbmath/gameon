import {decodeRealm,townLife} from '../../src/settlement/realm.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {frontier} from '../../src/settlement/realm-view.js';
import {keep,layoutReview} from './layout.js';
import {placeCastleDistrict} from './art.js';
import {landmarks} from './landmarks.js';
import state from './fixture.json?raw';

const q=new URLSearchParams(location.search),mode=q.get('mode')??'town';
const id=q.get('landmark')??'hall';
const landmark=Object.hasOwn(landmarks,id)?id:'hall';
for(const [key,name] of Object.entries(landmarks)){
  const link=document.createElement('a');
  link.textContent=name;
  link.href='?'+new URLSearchParams({mode,landmark:key});
  if(landmark===key)link.setAttribute('aria-current','true');
  document.querySelector('#landmarks').append(link);
}
for(const key of ['town','keep']){
  const link=document.querySelector('#'+key);
  link.href='?'+new URLSearchParams({mode:key,landmark});
  if(mode===key)link.setAttribute('aria-current','true');
}
if(q.has('clean'))document.querySelector('nav').hidden=true;
const s=decodeRealm(state);
delete s.realm.castle;
s.time=25;s.season='summer';s.jobs=[];
s.citizens=[];
const g=townLife(s,()=>.42);
for(let i=0;i<25;i++)g.village.step(.2);
const outer=frontier(s);
let metrics={},world;
const extension={
  ...outer,
  clear(item){return outer.clear(item);},
  async create(args){
    world=args.renderer;
    const layer=await outer.create(args);
    if(mode!=='before'){
      const {mesh,landmarkBox}=placeCastleDistrict(args.scene,args.walkingHeight,undefined,'finished',landmark);
      metrics={vertices:mesh.geometry.attributes.position.count,triangles:mesh.geometry.attributes.position.count/3, landmark, fits:landmarkBox.min.x>=keep.x-keep.width/2&&landmarkBox.max.x<=keep.x+keep.width/2&&landmarkBox.min.z>=keep.z-keep.depth/2&&landmarkBox.max.z<=keep.z+keep.depth/2};
    }
    return layer;
  }
};
const view=await createSettlementView(document.querySelector('#world'),s,g.village,{showPlayerAvatar:false,keepFrame:true,extension,cameraHeadroom:62});
if(mode==='gate'){
 view.lookAt(-19,-1,24,1.8);view.orbit(176,7);
}else if(mode==='keep'){
 view.lookAt(15.7,-17,20,3.5);view.orbit(-50,-10);
}else{
 view.lookAt(1.7,-4.1,innerWidth>innerHeight?56:64,1);view.orbit(-64,24);
}
for(let i=0;i<2;i++){view.invalidate();view.render(0);await new Promise(r=>setTimeout(r,100));}
window.metrics={...metrics,layout:layoutReview(s),calls:world.info.render.calls};
document.title='READY';
