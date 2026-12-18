import {decodeRealm,townLife} from '../../src/settlement/realm.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {frontier} from '../../src/settlement/realm-view.js';
import {layoutReview} from './layout.js';
import {placeCastleDistrict} from './art.js';
import state from './fixture.json?raw';

const q=new URLSearchParams(location.search),mode=q.get('mode')??'town';
const s=decodeRealm(state);
delete s.realm.castle;
s.time=25;s.season='summer';s.jobs=[];
s.citizens=[];
const g=townLife(s,()=>.42);
for(let i=0;i<75;i++)g.village.step(.2);
const outer=frontier(s);
let metrics={},world;
const extension={
  ...outer,
  clear(item){return outer.clear(item);},
  async create(args){
    world=args.renderer;
    const layer=await outer.create(args);
    if(mode!=='before'){
      const {mesh}=placeCastleDistrict(args.scene,args.walkingHeight);
      metrics={vertices:mesh.geometry.attributes.position.count,triangles:mesh.geometry.attributes.position.count/3};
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
for(let i=0;i<7;i++){view.invalidate();view.render(0);await new Promise(r=>setTimeout(r,100));}
window.metrics={...metrics,layout:layoutReview(s),calls:world.info.render.calls};
document.title='READY';
