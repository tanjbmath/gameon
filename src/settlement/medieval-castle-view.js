import * as T from 'three';
import {castleMesh} from './castle-art.js';
import {assetObject} from '../view/models.js';
import {castleJob,standingCastle,castleLayout} from './medieval-castle.js';
const clamp=T.MathUtils.clamp;
export function createCastleView(scene,assets,height){
  const root=new T.Group(), finished=new T.Group(), building=new T.Group();
  root.name='Medieval Castle';
  root.add(finished,building);scene.add(root);
  let signature=null,workId=null,workStep=-1,scaffolding=null;
  const demolitions=new Map();
  function clear(group){
    for(const obj of [...group.children]){group.remove(obj);if(obj.isMesh)obj.geometry.dispose();}
  }
  function fill(group,items,landmark,ceiling=Infinity){
    const mesh=castleMesh(height,items,landmark,ceiling);
    if(mesh)group.add(mesh);
  }
  return state=>{
    if(!state.realm?.castle)return;
    const standing=standingCastle(state);
    const key=standing.map(p=>p.id).join(',');
    if(key!==signature){signature=key;clear(finished);fill(finished,standing,state.realm.castle.landmark);}
    const active=new Set();
    for(const job of state.jobs){
      if(!job.castleClearance||job.elapsed/job.duration>=.20)continue;
      for(const id of job.castleClearance){
        const key=job.id+':'+id;
        active.add(key);
        const piece=castleLayout(state.realm.castle).find(p=>p.id===id);
        if(!piece)continue;
        if(!demolitions.has(key)){
          const group=new T.Group();
          root.add(group);fill(group,[piece]);
          demolitions.set(key,group);
        }
        const group=demolitions.get(key);
        group.scale.y=Math.max(.01,1-job.elapsed/(job.duration*.20));
        group.position.y=(height(piece.x,piece.z)+.045)*(1-group.scale.y);
      }
    }
    for(const [key,group] of demolitions){
      if(active.has(key))continue;
      clear(group);group.removeFromParent();demolitions.delete(key);
    }
    const work=castleJob(state);
    const p=work?.wall;
    const id=work?.id;
    if(id!==workId){
      workId=id;workStep=-1;
      clear(building);
      scaffolding?.removeFromParent();scaffolding=null;
      if(p){
        if(assets.scaffold){
          scaffolding=assetObject(assets.scaffold,p.type==='landmark'?2.2:p.type==='tower'?1.65:1.36);
          const {x,z}=work.workPoint;
          scaffolding.position.set(x+Math.cos(p.angle)*.65,height(x,z),z-Math.sin(p.angle)*.65);
          scaffolding.rotation.y=p.angle;
          root.add(scaffolding);
        }
      }
    }
    if(p){
      const progress=clamp(work.elapsed/work.duration,0,1);
      const step=work.supplied?Math.floor(progress*8):-1;
      if(step!==workStep){
        workStep=step;clear(building);
        const top=p.type==='wall'?2.43:p.type==='landmark'?10.25:p.type==='gatehouse'?7.20:5.80;
        if(step>=0)fill(building,[p],state.realm.castle.landmark,.47+(top-.47)*(step/8));
      }
      if(scaffolding)scaffolding.visible=work.supplied;
    }
  };
}
