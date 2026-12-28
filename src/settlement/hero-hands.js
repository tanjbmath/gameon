import {avatarGoods} from './avatar-profile.js';
import {wardrobeDye} from './avatar-visual.js';
import {assetObject} from '../view/models.js';
import * as THREE from 'three';
import {firstPersonHeldWeapon} from './hero-gear-view.js';
import {raidHandPose} from './raid-spectator.js';

const fullStride=2.35;
const tau=2*Math.PI;

export function stepHandSwing(gait,travel,dt,reduced){
  const frame=Number.isFinite(dt)?Math.max(0,Math.min(dt,.075)):0;
  if(reduced){gait.phase=0;gait.amount=0;return gait;}
  const distance=Number.isFinite(travel)?Math.max(0,travel):0;
  if(distance>.00001)gait.phase=(gait.phase+tau*distance/fullStride)%tau;
  const target=frame?Math.min(1,distance/(frame*2.7)):0;
  gait.amount+=(target-gait.amount)*(1-Math.exp(-frame*(target>gait.amount?14:19)));
  if(gait.amount<.001&&target===0)gait.amount=0;
  return gait;
}

export function heroHandFraming(aspect,fov){
  const halfHeight=Math.tan(THREE.MathUtils.degToRad(fov*.5));
  const halfWidth=halfHeight*aspect;
  const inward=THREE.MathUtils.clamp(halfWidth*.29,.08,.34);
  // Aim the wrist into the outer 15% of the frame. Offset the shoulder
  // for the inward wrist angle, so it stays cropped by the screen edge.
  return {halfHeight,inward,sideOffset:halfWidth*.64+.34*Math.sin(inward)};
}

// Reuse only each hero model's two original arm meshes and materials. These
// are rigid first-person props; the raid view reuses the equipped weapon too.
export function createHeroHands(assets){
  const layer=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(55,1,.05,4);
  layer.add(new THREE.HemisphereLight('#fff3dd','#8e9eae',2.1));
  const key=new THREE.DirectionalLight('#fff5db',2.15);
  key.position.set(-2,4,1);
  layer.add(key);
  const models={vale:'hero',orla:'guardian',rune:'keeper',resident:'keeper'};
  const cache=new Map(),gait={phase:0,amount:0};
  let active=[],heroId=null,fov=55,ratio=1,framing=heroHandFraming(ratio,fov);
  let work=null,carrying=null,residentOutfit=null,decorativeHandheld=null;
  const meal=new THREE.Group();layer.add(meal);meal.visible=false;
  const plate=new THREE.Mesh(new THREE.CylinderGeometry(.17,.145,.025,24),new THREE.MeshStandardMaterial({color:'#f5ecd5',roughness:.65}));meal.add(plate);
  const food=new THREE.Mesh(new THREE.SphereGeometry(.12,16,10),new THREE.MeshStandardMaterial({color:'#deab53'}));food.scale.set(1,.38,.8);food.position.y=.045;meal.add(food);
  const yolk=new THREE.Mesh(new THREE.SphereGeometry(.043,12,8),new THREE.MeshStandardMaterial({color:'#ffc233'}));yolk.scale.y=.55;yolk.position.y=.09;meal.add(yolk);
  function swingWork(tool,motion){
    work={tool:assets[tool]?tool:null,motion,at:performance.now()};
  }
  function select(id,look){
    if(id==='resident'&&look?.outfit!==residentOutfit){
      residentOutfit=look?.outfit;
      for(const {pivot} of cache.get(id)??[]){
        pivot.removeFromParent();pivot.children[0]?.geometry.dispose();pivot.children[0]?.material.dispose();
      }
      cache.delete(id);
    }
    for(const {pivot} of active)pivot.visible=false;
    heroId=id;
    decorativeHandheld=id==='resident'?avatarGoods[look?.handheld]?.model??null:null;
    if(models[id]&&!cache.has(id)){
      const source=assets[models[id]].scene;
      const pair=[];
      for(const [index,side] of [-1,1].entries()){
        let arm;
        source.traverse(node=>{
          if(node.isMesh&&node.name.endsWith(index?'_ArmRight':'_ArmLeft'))arm=node;
        });
        if(!arm)continue;
        const pivot=new THREE.Group();
        // The GLB is in T pose. Move the shoulder to the local pivot and
        // aim the arm away from the viewer, leaving its original UVs intact.
        const geometry=arm.geometry.clone();
        geometry.deleteAttribute('skinIndex');
        geometry.deleteAttribute('skinWeight');
        geometry.translate(index ? .16 : -.16,-1.104,0);
        geometry.rotateY(index?-Math.PI/2:Math.PI/2);
        geometry.scale(.46,.46,.46);
        const material=id==='resident'?wardrobeDye(arm.material,avatarGoods[residentOutfit]?.color??'#397a9b'):arm.material;
        pivot.add(new THREE.Mesh(geometry,material));
        layer.add(pivot);
        pair.push({pivot,side});
      }
      cache.set(id,pair);
    }
    active=cache.get(id)??[];
    gait.phase=0;gait.amount=0;
    for(const {pivot} of active)pivot.visible=true;
  }
  function draw(renderer,viewportCamera,walk,reduced,raid=null){
    if(!active.length)return;
    if(ratio!==viewportCamera.aspect||fov!==viewportCamera.fov){
      ratio=camera.aspect=viewportCamera.aspect;
      fov=camera.fov=viewportCamera.fov;
      camera.updateProjectionMatrix();
      framing=heroHandFraming(ratio,fov);
    }
    stepHandSwing(gait,walk?.distance,walk?.dt,reduced);
    const {halfHeight,inward,sideOffset}=framing;
    const beat=idWork();
    const motion=work?.motion;
    const saw=motion==='saw'?Math.sin((performance.now()-work.at)/480*Math.PI*6)*beat:0;
    const carried=heroId==='resident'&&carrying;
    const styleProp=heroId==='resident'&&!work&&!carried&&assets[decorativeHandheld]?decorativeHandheld:null;
    const carryMeal=typeof carried==='string'&&carried.startsWith('meal:');
    meal.visible=carryMeal;
    if(carryMeal){const kind=carried.slice(5);food.material.color.set(kind==='eggToast'?'#fff1cd':kind==='soup'?'#c87531':'#dfa94a');yolk.visible=kind==='eggToast';meal.position.set(0,-halfHeight*.37,-.64);meal.rotation.x=.15; }
    const held=work?.tool??(carryMeal?null:carried)??styleProp;
    function idWork(){
      if(heroId!=='resident'||!work||reduced){work=null;return 0;}
      const fraction=(performance.now()-work.at)/480;
      if(fraction>=1){work=null;return 0;}
      return Math.sin(Math.PI*fraction);
    }
    for(const arm of active){
      const {pivot,side}=arm,right=side>0;
      const swing=side*Math.sin(gait.phase)*gait.amount;
      const rest=side<0 ? .78 : .74;
      const twoHands=['gather','set','fill','hoist'].includes(motion);
      const attack=right?(raid?raidHandPose(raid.strike,raid.weaponClass,reduced):beat):twoHands?beat*.83:0;
      const wide=motion==='write'?.13*Math.sin(beat*Math.PI*3):motion==='sweep'?.21*Math.sin(beat*Math.PI):0;
      const raising=motion==='hoist'?.48:motion==='dig'?-.38:motion==='write'?-.12:motion==='set'?-.20:motion==='gather'||motion==='signal'?.27:.11;
      const wield=right&&raid?.weaponClass;
      pivot.position.set(side*sideOffset+(wield?halfHeight*-.11:0)-side*(carried?halfHeight*.17:0)+attack*halfHeight*.20-wide,
        -halfHeight*(rest-swing*.04)+attack*halfHeight*raising+(carried?halfHeight*.09:0),-.52-swing*.03+attack*.10+(right?saw*.16:0));
      pivot.rotation.set(.11+swing*.20+attack*.22,side*inward+attack*.30,side*-.055+attack*(motion==='pour'?.68:.11));
      if(right&&held&&(beat||carried||styleProp)){
        if(arm.workKey!==held){
          arm.workTool?.removeFromParent();
          arm.workTool=assetObject(assets[held],.56);
          arm.workTool.position.set(-.012,.05,-.31);
          arm.workTool.rotation.set(-.5,.05,.56);
          arm.workKey=held;pivot.add(arm.workTool);
        }
        arm.workTool.visible=true;
      }else if(arm.workTool)arm.workTool.visible=false;
      if(wield){
        const slot=raid.weapon??heroId;
        if(arm.itemKey!==slot){
          arm.weapon?.removeFromParent();
          arm.weapon=firstPersonHeldWeapon(raid.weapon,heroId);
          arm.weapon.scale.setScalar(.40);
          pivot.add(arm.weapon);
          arm.itemKey=slot;
        }
        arm.weapon.visible=true;
        arm.weapon.position.set(-.022,.03,-.337);
        arm.weapon.rotation.set(-.32+attack*.42,.14,.54+attack*.75);
      }else if(arm.weapon)arm.weapon.visible=false;
    }

    const autoClear=renderer.autoClear;
    try{
      renderer.autoClear=false;
      renderer.clearDepth();
      renderer.render(layer,camera);
    }finally{renderer.autoClear=autoClear;}
  }
  return {select,draw,swingWork,setWorkCarry:tool=>{carrying=assets[tool]||typeof tool==='string'&&/^meal:(flatbread|soup|eggToast)$/.test(tool)?tool:null;},settling:()=>gait.amount>0||!!work};
}
