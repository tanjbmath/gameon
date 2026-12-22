import * as THREE from 'three';

// Original Alderbrook timber lookout. The tops of each mesh are the exact
// height of the gameplay solids; no hidden platform above the pictured roof.
export function makeTraversalScene(scene){
  const group=new THREE.Group();group.name='Climbable town lookout routes';scene.add(group);
  const cube=new THREE.BoxGeometry(1,1,1);
  const colors={stone:0x777f70,trim:0xc3b08a,base:0x7d492d,wood:0xa76c3b,edge:0x69422f,roof:0x548b73,rung:0xddae67,shade:0x342d24};
  const materials=Object.fromEntries(Object.entries(colors).map(([k,color])=>[k,new THREE.MeshLambertMaterial({color})]));
  function box(color,x,y,z,w,h,d){
    const m=new THREE.Mesh(cube,materials[color]);m.position.set(x,y,z);m.scale.set(w,h,d);
    m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
  }
  let key='';
  return route=>{
    const next=route?route.x+':'+route.z+':'+(route.towers??[]).map(t=>t.tower).join(','):'';
    if(next===key)return;
    key=next;group.clear();
    if(!route)return;
    for(const b of route.blocks){
      const {x,z,w,d,bottom,top,look}=b;
      const isRoof=look==='roof',isShed=look==='shed';
      box(look==='stone'?'stone':look==='step'?'wood':'base',x,(top+bottom)/2,z,w,top-bottom,d);
      if(look==='stone'){
        box('trim',x,top-.062,z,w,.124,d);
        for(const [dx,dz] of [[-.32,.42],[.27,-.43]])box('stone',x+dx,top-.008,z+dz,.26,.016,.45);
      }else if(isRoof||isShed){
        box('edge',x,top-.15,z,w,.20,d);
        for(let i=0;i<Math.ceil(w/.21);i++){
          const n=Math.ceil(w/.21),dw=w/n;
          box(isRoof?'roof':'wood',x-w/2+(i+.5)*dw,top-.04,z,dw-.012,.08,d);
        }
        for(const sx of [-1,1])for(const sz of [-1,1])box('edge',x+sx*(w/2-.09),(bottom+top-.13)/2,z+sz*(d/2-.09),.18,top-bottom-.13,.18);
        const front=z+d/2;
        if(isShed){
          box('edge',x,top-.66,front-.021,.56,.92,.07);
          box('wood',x,top-.67,front+.018,.41,.82,.026);
          box('rung',x+.125,top-.67,front+.036,.05,.075,.04);
        }else{
          for(const side of [-1,1]){
            box('wood',x+side*.75,top-.73,front-.026,.45,1.21,.072);
            box('edge',x+side*.75,top-.60,front+.020,.30,.24,.033);
            box('rung',x+side*.75,top-.746,front+.026,.39,.045,.041);
          }
        }
        if(isRoof){
          for(const side of [-1,1]){
            box('shade',x+side*.63,bottom+.68,z-d/2+.014,.33,.50,.032);
            box('rung',x+side*.63,bottom+.43,z-d/2+.004,.44,.07,.05);
          }
        }
      }else{
        box('rung',x,top-.044,z,w,.088,d);
      }
    }
    function drawLadder({x,z,top},bottom){
      for(const dx of [-.37,.37])box('edge',x+dx,(bottom+top+.26)/2,z,.11,top+.26-bottom,.14);
      for(let y=bottom+.23;y<top+.13;y+=.275)box('rung',x,y,z,.80,.075,.12);
    }
    if(route.ladder)drawLadder(route.ladder,route.y-.06);
    for(const t of route.towers??[]){
      const b=t.deck,{x,z,w,d,top,bottom}=b;
      box('edge',x,(top+bottom)/2,z,w,top-bottom,d);
      const count=Math.ceil(w/.18);
      for(let i=0;i<count;i++)box('wood',x-w/2+(i+.5)*w/count,top-.041,z,w/count-.009,.082,d);
      // Visibly attach the balcony to the stone wall with angled timber braces.
      for(const side of [-1,1]){
        const anchorX=Math.max(t.towerX-t.towerWidth/2+.09,Math.min(t.towerX+t.towerWidth/2-.09,x+side*.66));
        const start=new THREE.Vector3(anchorX,top-1.15,z-d/2-.02);
        const end=new THREE.Vector3(x+side*.66,top-.16,z+d/2-.12);
        const delta=end.clone().sub(start);
        const beam=box('edge',0,0,0,.13,delta.length(),.15);
        beam.position.copy(start).add(end).multiplyScalar(.5);
        beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
      }
      for(const rail of t.blocks.slice(1)){
        const rx=rail.x,rz=rail.z,along=rail.d>rail.w;
        box('wood',rx,rail.top-.055,rz,rail.w,.11,rail.d);
        box('edge',rx,rail.bottom+.34,rz,rail.w,.085,rail.d);
        for(const end of [-1,1])box('edge',rx+(along?0:end*(rail.w/2-.035)),rail.bottom+.40,rz+(along?end*(rail.d/2-.04):0),.10,.80,.10);
      }
      drawLadder(t,t.bottom-.045);
    }
  };
}
