import * as THREE from 'three';
import {cropPhase,foodSave,menu,restaurantLayout,diningPoint,growthSeconds} from './resident-restaurant.js';
// Reference-first (JB 2026-12-28):
// - https://www.team17.com/games/overcooked : readable prep/cook/serve station sequence,
//   distinct ingredient silhouettes and a clear handoff, not its art, code or timer rules.
// - https://animalcrossing.nintendo.com/new-horizons/create/ : recognizable vegetable
//   growth and cozy finished dishes, not character/crop models or footage.
// Original procedurally authored geometry/animation, using existing licensed KayKit
// characters and clips. No new textures, downloads, or externally sourced frames.
// Animation checklist: anticipation→delivery→recovery; eased arcs and overlapping
// steam/ingredient particles; proportional squash of soft food/hen only; rigid utensils
// remain rigid. Distinct silhouettes, staged cues, consistent ground contacts, volume,
// timing and secondary animation; intentional exaggeration at ordinary/mobile scale.
const clamp01=n=>Math.max(0,Math.min(1,n));
const ease=n=>{const t=clamp01(n);return t*t*(3-2*t);};
function mix(a,b,t){return a+(b-a)*t;}
function along(points,t){
  const n=points.length-1,a=Math.min(n-1,Math.floor(clamp01(t)*n)),u=clamp01(t*n-a);
  const p=points[a],q=points[a+1];
  return {x:mix(p.x,q.x,u),z:mix(p.z,q.z,u),yaw:Math.atan2(q.x-p.x,q.z-p.z)};
}
// Lightweight, original geometry; shared materials, no new texture downloads.
export function makeRestaurantArt(scene,state,ground,actorFactory,prop){
  const root=new THREE.Group();root.name='Hearthside open restaurant';scene.add(root);
  const kitchen=new THREE.Group(),farm=new THREE.Group(),dining=new THREE.Group();root.add(kitchen,farm,dining);
  const mats=new Map(),mat=(c)=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.88}));return mats.get(c);};
  const wood='#966040',dark='#6b4739',cream='#f7dfab',red='#b95440',green='#508b6b',metal='#535c60',stone='#9e998b';
  const boxGeo=new THREE.BoxGeometry(1,1,1),ballGeo=new THREE.SphereGeometry(1,10,7),cylGeo=new THREE.CylinderGeometry(1,1,1,12),coneGeo=new THREE.ConeGeometry(1,1,8);
  function mesh(g,geo,c,x,y,z,w,h,d){const m=new THREE.Mesh(geo,mat(c));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
  const b=(g,c,x,y,z,w,h,d)=>mesh(g,boxGeo,c,x,y,z,w,h,d),ball=(g,c,x,y,z,w,h,d)=>mesh(g,ballGeo,c,x,y,z,w,h,d),cyl=(g,c,x,y,z,w,h,d)=>mesh(g,cylGeo,c,x,y,z,w,h,d);
  const txt=(g,label,x,y,z,w,h)=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#315a45';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#efc684';ctx.lineWidth=10;ctx.strokeRect(6,6,500,116);ctx.font='bold 56px sans-serif';ctx.fillStyle='#fff1cf';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,67,480);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));m.position.set(x,y,z);g.add(m);return m;
  };
  // Open timber pavilion; no walls between the player and the working stations.
  b(kitchen,'#c7a276',0,.035,0,5.4,.07,4.12);
  for(const x of [-2.55,2.55])for(const z of [-1.94,1.94]){b(kitchen,dark,x,1.2,z,.17,2.4,.17);b(kitchen,cream,x,.1,z,.25,.2,.25);}
  for(let i=0;i<8;i++){const x=-2.47+i*.70;b(kitchen,i%2?cream:red,x,2.55,-.55,.68,.1,3.20).rotation.x=.08;}
  b(kitchen,dark,0,2.36,-1.94,5.25,.13,.15);b(kitchen,dark,0,2.36,1.1,5.25,.13,.15);
  txt(kitchen,'HEARTHSIDE KITCHEN',0,2.42,1.14,3.3,.31);
  for(const x of [-1.55,0,1.55]){
    b(kitchen,wood,x,.45,-1.52,1.47,.9,.73);
    b(kitchen,cream,x,.96,-1.52,1.49,.13,.82);
  }
  // Chopping board, ingredients, stove and plates.
  b(kitchen,'#cb914f',-1.53,1.055,-1.49,.74,.07,.49);
  ball(kitchen,'#e68e35',-1.66,1.16,-1.49,.21,.095,.08);
  ball(kitchen,'#ede0bd',-1.35,1.12,-1.50,.13,.08,.115);
  b(kitchen,stone,0,1.11,-1.54,1.25,.32,.67);
  b(kitchen,metal,0,1.31,-1.53,1.18,.09,.65);
  const glow=cyl(kitchen,'#ed7c32',0,1.37,-1.54,.34,.035,.34);
  txt(kitchen,'PREP',-1.55,1.01,-1.102,.72,.17);txt(kitchen,'STOVE',0,1.0,-1.10,.74,.17);txt(kitchen,'SERVE',1.55,1.0,-1.10,.78,.17);
  const dough=ball(kitchen,'#e6c898',-1.55,1.14,-1.48,.23,.065,.18);dough.visible=false;
  // Open frying pan. The ingredients are visible inside during cooking.
  const pan=new THREE.Group();pan.position.set(0,1.43,-1.48);kitchen.add(pan);
  cyl(pan,'#272e32',0,0,0,.43,.10,.43);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.40,.027,8,24),mat('#6c7879'));rim.rotation.x=Math.PI/2;rim.position.y=.065;pan.add(rim);
  b(pan,'#34322e',.60,.03,0,.44,.08,.105);b(pan,wood,.81,.03,0,.22,.095,.125);
  const panBread=ball(pan,'#e5ad53',0,.09,0,.29,.05,.24),panSoup=cyl(pan,'#e29738',0,.08,0,.33,.035,.33);
  const panEgg=ball(pan,'#fff3da',0,.10,0,.28,.04,.22),panYolk=ball(pan,'#ffca35',0,.13,0,.10,.055,.10);
  const rawFood={
    flour:[ball(pan,'#f5e8cc',-.14,.09,-.08,.17,.045,.15)],
    water:[cyl(pan,'#91d5dd',0,.062,0,.3,.018,.3)],
    carrot:[ball(pan,'#ed8b31',-.12,.09,.08,.10,.045,.10),ball(pan,'#ed8b31',.13,.09,-.08,.10,.045,.10)],
    egg:[ball(pan,'#fff4d2',.08,.09,.04,.18,.04,.14),ball(pan,'#ffca35',.08,.13,.04,.075,.04,.075)]
  };
  // One reusable pour vessel, two egg-shell halves and a handful of ingredient
  // particles. The actual gameplay state, not an animation, decides what is in the pan.
  const pouring=new THREE.Group();pouring.name='Cooking ingredient animation';kitchen.add(pouring);
  const jug=new THREE.Group();pouring.add(jug);
  cyl(jug,'#aabdc6',0,0,0,.115,.23,.115);
  cyl(jug,'#d9e9ef',0,.13,0,.102,.035,.102);
  const lip=b(jug,'#aabdc6',.115,.10,0,.13,.045,.13);
  const jugHandle=new THREE.Mesh(new THREE.TorusGeometry(.09,.017,6,12),mat('#758d98'));jugHandle.position.set(-.12,0,0);jugHandle.rotation.y=Math.PI/2;jug.add(jugHandle);
  const sack=new THREE.Group();pouring.add(sack);
  ball(sack,'#e9d8b6',0,0,0,.16,.18,.13);cyl(sack,'#ae8f66',0,.15,0,.075,.04,.075);b(sack,'#c9985d',0,.19,0,.18,.06,.13);
  const bowl=new THREE.Group();pouring.add(bowl);ball(bowl,'#b56c43',0,0,0,.16,.09,.16);cyl(bowl,'#eedbb6',0,.035,0,.145,.035,.145);ball(bowl,'#f69639',0,.07,0,.10,.05,.10);
  const eggShells=Array.from({length:2},(_,i)=>{const h=new THREE.Mesh(new THREE.SphereGeometry(.10,10,6,0,Math.PI*2,0,Math.PI/2),mat('#f7e6c4'));h.scale.set(.9,1.3,1);h.rotation.z=i?Math.PI:0;pouring.add(h);return h;});
  const drops=Array.from({length:8},()=>{const d=ball(kitchen,'#fff5dc',0,0,0,.05,.05,.05);d.castShadow=false;d.receiveShadow=false;return d;});
  const spoonPivot=new THREE.Group();spoonPivot.name='Stir the cooking pan';spoonPivot.position.set(0,1.52,-1.48);kitchen.add(spoonPivot);
  ball(spoonPivot,'#a56838',0,.01,.02,.09,.025,.12);const spoonHandle=b(spoonPivot,'#ad7547',0,.22,.07,.05,.46,.055);spoonHandle.rotation.x=.24;
  spoonPivot.visible=pouring.visible=false;
  const badge=document.createElement('canvas');badge.width=badge.height=128;const bc=badge.getContext('2d');
  bc.beginPath();bc.arc(64,64,52,0,2*Math.PI);bc.fillStyle='#25a754';bc.fill();bc.strokeStyle='#e6ffe1';bc.lineWidth=7;bc.stroke();
  bc.strokeStyle='white';bc.lineWidth=13;bc.lineCap='round';bc.lineJoin='round';bc.beginPath();bc.moveTo(37,65);bc.lineTo(55,82);bc.lineTo(91,46);bc.stroke();
  const checkTexture=new THREE.CanvasTexture(badge);checkTexture.colorSpace=THREE.SRGBColorSpace;
  const check=new THREE.Sprite(new THREE.SpriteMaterial({map:checkTexture,depthTest:false}));check.name='Meal ready';check.renderOrder=30;check.scale.set(.32,.32,1);check.position.set(0,1.78,-1.48);kitchen.add(check);
  b(kitchen,stone,.65,1.95,-1.84,.26,1.06,.28);
  for(let i=0;i<3;i++)cyl(kitchen,'#e7ece0',1.22+i*.28,1.06,-1.46,.14,.045,.14);
  // Low side counters and a water urn, also using the designated walk-safe layout.
  for(const x of [-2.15,2.15]){
    b(kitchen,wood,x,.42,.44,.61,.84,1.48);b(kitchen,cream,x,.91,.44,.72,.14,1.58);
  }
  cyl(kitchen,'#759393',-2.15,1.12,.45,.25,.3,.25);cyl(kitchen,'#a6dae4',-2.15,1.29,.45,.21,.025,.21);
  b(kitchen,wood,1.99,.96,.55,.51,.06,.67);
  // Food visual placed only when ready or NPC serving.
  const served=new THREE.Group();served.position.set(1.55,1.08,-1.47);kitchen.add(served);
  cyl(served,'#f6edcf',0,0,0,.32,.05,.28);
  const bread=ball(served,'#e5ad53',0,.12,0,.22,.10,.15);
  const soup=cyl(served,'#d99138',0,.11,0,.23,.12,.23);
  const egg=ball(served,'#fff5dc',0,.12,0,.22,.045,.15),yolk=ball(served,'#ffcb37',0,.165,0,.085,.055,.085);
  const steamMat=new THREE.MeshBasicMaterial({color:'#f7efdc',transparent:true,opacity:.22,depthWrite:false});
  const steam=Array.from({length:5},(_,i)=>{const p=new THREE.Mesh(ballGeo,steamMat);p.position.set(0,1.52+i*.1,-1.55);p.castShadow=p.receiveShadow=false;kitchen.add(p);return p;});
  const sizzle=Array.from({length:5},()=>{const p=ball(pan,'#ffe8a6',0,.12,0,.025,.025,.025);p.castShadow=p.receiveShadow=false;return p;});
  const sparks=Array.from({length:4},(_,i)=>{const p=mesh(kitchen,coneGeo,'#ffe5a2',0,1.8,-1.48,.045,.12,.045);p.castShadow=p.receiveShadow=false;p.rotation.z=i*Math.PI/4;return p;});
  const diningTables=[],tableMeals=[];
  // Fixed, local serving signs replace the removed navigation trail.
  const diningLabels=[1,2].map(i=>txt(dining,String(i),0,0,0,.32,.22));
  for(let i=0;i<2;i++){const table=new THREE.Group();dining.add(table);diningTables.push(table);
    for(const x of [-.4,.4])for(const z of [-.31,.31])b(table,dark,x,.36,z,.1,.72,.1);
    b(table,wood,0,.75,0,1.05,.10,.85);b(table,cream,0,.81,0,.85,.035,.62);
    b(table,dark,0,.27,.64,.86,.10,.32);for(const x of [-.35,.35])b(table,dark,x,.12,.64,.09,.24,.25);
  }
  function miniMeal(){const group=new THREE.Group();group.name='Dining meal';dining.add(group);cyl(group,'#fff4d4',0,0,0,.24,.035,.23);
    const crust=ball(group,'#bc7c43',0,.065,0,.16,.065,.13),soupBowl=ball(group,'#f8e6bc',0,.055,0,.15,.055,.15),soupFill=cyl(group,'#e69b45',0,.084,0,.13,.025,.13),eggWhite=ball(group,'#fff5dc',0,.12,0,.12,.028,.09),eggYolk=ball(group,'#ffd351',0,.15,0,.053,.025,.053);
    const garnish=ball(group,'#699949',.08,.115,.04,.04,.018,.035);
    return {group,show(kind,fraction=1){crust.visible=kind==='flatbread'||kind==='eggToast';soupBowl.visible=soupFill.visible=kind==='soup';eggWhite.visible=eggYolk.visible=kind==='eggToast';garnish.visible=kind==='soup'||kind==='eggToast';const q=Math.max(.08,fraction);for(const m of [crust,soupFill,eggWhite,eggYolk,garnish]){m.visible=m.visible&&fraction>.04;}
      crust.scale.set(.16*q,.065,.13*q);soupFill.position.y=.05+.034*q;eggWhite.scale.set(.12*q,.028,.09*q);eggYolk.scale.set(.053*q,.025,.053*q);}};
  }
  for(let i=0;i<3;i++)tableMeals.push(miniMeal());
  const waiterMeal=miniMeal(),waiterTray=waiterMeal.group;waiterTray.name='Waiter meal';
  const armPos=new THREE.Vector3();
  // Small produce garden and nesting coop. Food grows in this player's
  // saved beds; the autonomous town crops and harvest remain independent.
  b(farm,'#957454',0,.04,0,5.0,.07,3.15);
  const crops={};
  for(const [i,id] of ['grain','carrot'].entries()){
    const x=-1.5+i*1.5;b(farm,wood,x,.14,-.7,1.28,.28,1.27);b(farm,'#5f4935',x,.30,-.7,1.09,.072,1.06);
    const shoots=new THREE.Group(),ripe=new THREE.Group();shoots.name=id+' shoots';ripe.name=id+' mature';shoots.position.set(x,.31,-.7);ripe.position.copy(shoots.position);farm.add(shoots,ripe);
    for(let j=0;j<6;j++){
      const px=-.32+(j%3)*.31,pz=-.23+Math.floor(j/3)*.44;
      mesh(shoots,coneGeo,'#72ac54',px,.15,pz,.08,.29,.08);
      if(id==='grain'){
        b(ripe,'#b8a149',px,.25,pz,.04,.52,.045);
        ball(ripe,'#e2b951',px,.53,pz,.086,.21,.08);
      }else{
        mesh(ripe,coneGeo,'#e98a33',px,.07,pz,.10,.19,.1).rotation.x=Math.PI;
        for(let l=0;l<3;l++)mesh(ripe,coneGeo,'#56924d',px+(l-1)*.06,.26,pz,.08,.24,.07).rotation.z=(l-1)*.35;
      }
    }const ready=new THREE.Sprite(new THREE.SpriteMaterial({map:checkTexture,depthTest:true,transparent:true}));ready.name=id+' harvest ready';ready.scale.set(.19,.19,1);ready.position.set(x,1.11,-.28);ready.visible=false;farm.add(ready);crops[id]={shoots,ripe,ready};
  }
  const hx=1.65;b(farm,wood,hx,.37,-.8,1.13,.68,.91);
  b(farm,cream,hx,.73,-.8,1.22,.12,1.06).rotation.x=.18;
  const nest=cyl(farm,'#bba263',hx,.45,-.33,.36,.13,.32);
  const eggs=[-.15,.13].map(x=>ball(farm,'#f5e7c8',hx+x,.59,-.33,.10,.14,.1));
  // Local hen with distinct feather/body shapes; no animation assets needed.
  const hen=new THREE.Group();farm.add(hen);hen.position.set(1.72,.17,-.45);
  const henBody=ball(hen,'#f4e6ca',0,.24,0,.26,.24,.38);
  const henHead=new THREE.Group();henHead.position.set(0,.36,.17);hen.add(henHead);
  ball(henHead,'#fff4df',0,.08,.06,.16,.17,.16);
  ball(henHead,red,0,.24,.08,.065,.09,.07);mesh(henHead,coneGeo,'#e6a442',0,.06,.22,.08,.16,.08).rotation.x=Math.PI/2;
  const wings=[],feet=[];
  for(const x of [-.105,.105]){feet.push(b(hen,'#dbaa58',x,.03,0,.035,.19,.035));ball(henHead,'#382d28',x,.12,.14,.024,.025,.024);const wing=ball(hen,'#e2d0b5',x*1.8,.26,-.04,.11,.15,.24);wings.push(wing);}
  const eggReady=new THREE.Sprite(new THREE.SpriteMaterial({map:checkTexture,depthTest:true,transparent:true}));eggReady.name='Eggs ready';eggReady.position.set(hx,1.08,-.35);eggReady.scale.set(.19,.19,1);farm.add(eggReady);
  const mill=new THREE.Group();mill.position.set(.25,.05,1.13);farm.add(mill);
  b(mill,wood,0,.38,0,.82,.68,.55);cyl(mill,stone,0,.71,0,.36,.11,.36);
  const grindingStone=new THREE.Group();grindingStone.name='Hand grinder';grindingStone.position.set(0,.80,0);mill.add(grindingStone);
  cyl(grindingStone,'#aaa49b',0,0,0,.34,.13,.34);cyl(grindingStone,stone,0,.07,0,.075,.025,.075);
  b(grindingStone,dark,.16,.09,0,.31,.06,.06);cyl(grindingStone,wood,.29,.16,0,.045,.17,.045);
  // A visible flour catch cup and falling flour dust distinguish the hand mill from furniture.
  const flourCup=cyl(mill,'#be8c58',.24,.48,.29,.11,.13,.11);
  const millDust=Array.from({length:4},()=>{const m=ball(mill,'#f5e7ce',0,0,0,.035,.035,.035);m.castShadow=false;return m;});
  txt(mill,'FLOUR',0,.38,.287,.59,.14);
  txt(farm,'SUNMEADOW PRODUCE',0,1.36,-1.58,2.9,.48);
  for(const x of [-1.32,1.32])b(farm,dark,x,.7,-1.59,.10,1.35,.12);
  // Four reusable KayKit actors: a resident chef and at most three visitors.
  let cookActor=null,waiterActor=null;const patrons=[];
  function actor(index){
    if(index===-2)return waiterActor??=actorFactory({id:'hearthside-waiter',model:'keeper',role:'home',facing:0,tint:'#cee8a7'});
    if(index===-1){return cookActor??=actorFactory({id:'hearthside-chef',model:'keeper',role:'home',facing:0,tint:'#ffe2c1'});}
    return patrons[index]??=actorFactory({id:'restaurant-customer-'+index,model:['hero','guardian','keeper'][index],role:'home',facing:0,tint:['#c8e8ce','#d1dcf4','#f5d4c1'][index]});
  }
  function place(a,x,z,yaw,clip,dt,height=0){
    if(!a)return;const p=a.group;p.visible=true;p.position.set(x,ground(x,z)+height,z);p.rotation.y=yaw;
    const action=a.clips[clip]??a.clips.idle;
    if(action!==a.running){
      // Motion transitions blend for a few frames: do not snap a walking body
      // to a seated pose at the exact frame its path ends.
      if(a.running){a.running.fadeOut?.(.12);if(!a.running.fadeOut)a.running.stop();}
      action.reset();action.fadeIn?.(.12);action.play();a.running=action;
    }
    a.mixer.update(dt);
  }
  const foodDuration=kind=>menu[kind]?.seconds??6;
  let stamp='',lastPhase=null,lastReady=-Infinity,lastGesture='',insertFx=null,millAt=-Infinity,previousFlour;
  let previousLoaded={},previousPhaseId,waiterReturn=null,waiterLast=null,activeDelivery=null;
  return function draw(controller,dt,still=false){
    const l=restaurantLayout(state);root.visible=!!l;
    if(!l){if(waiterActor)waiterActor.group.visible=false;if(cookActor)cookActor.group.visible=false;for(const a of patrons)if(a)a.group.visible=false;return;}
    const {kitchen:k,farm:f}=l;
    kitchen.position.set(k.x,ground(k.x,k.z),k.z);farm.position.set(f.x,ground(f.x,f.z),f.z);
    const chef=actor(-1),waiter=actor(-2),now=state.time,orders=controller?.orders??[],phase=controller?.phase,gesture=controller?.gesture;
    // Receive authoritative presentation events on solo/host; infer successful
    // ingredients if running with an older host or no optional event.
    const gKey=gesture?`${gesture.kind}:${gesture.ingredient}:${gesture.at}`:'';
    if(gKey&&gKey!==lastGesture){
      lastGesture=gKey;
      if(gesture.kind==='insert'&&rawFood[gesture.ingredient])insertFx={kind:gesture.ingredient,at:gesture.at};
      if(gesture.kind==='mill')millAt=gesture.at;
    }
    const loaded=phase?.loaded??{};
    const changed=Object.keys(loaded).find(key=>(loaded[key]??0)>(phase?.id===previousPhaseId?previousLoaded[key]??0:0));
    if(changed&&rawFood[changed]&&!(gesture?.kind==='insert'&&gesture.ingredient===changed&&now-gesture.at<1))insertFx={kind:changed,at:now};
    previousLoaded=loaded;previousPhaseId=phase?.id;
    if(phase?.stage==='ready'&&lastPhase!=='ready')lastReady=now;
    lastPhase=phase?.stage;
    const pending=orders.find(o=>o.service==='waiting'),autoCooking=!controller?.chef&&!!pending;
    const chefWorking=autoCooking?(Math.floor(now/2)%2?'talk':'pour'):'idle';
    place(chef,k.x+(controller?.chef?2.65:0),k.z+(controller?.chef?-1.1:-.70),controller?.chef?-.9:Math.PI,chefWorking,dt);
    const cooking=autoCooking||phase?.stage==='cooking',panFood=phase?.stage==='cooking'||phase?.stage==='ready'?phase.food:autoCooking?pending.food:null;
    const progress=phase?.stage==='cooking'?clamp01(1-(phase.readyAt-now)/foodDuration(phase.food)):phase?.stage==='ready'?1:autoCooking?clamp01((now-pending.arrives)%6/6):0;
    glow.visible=cooking;pan.rotation.z=cooking&&!still?Math.sin(now*4)*.018:0;
    dough.visible=false;panBread.visible=panFood==='flatbread';panSoup.visible=panFood==='soup';panEgg.visible=panYolk.visible=panFood==='eggToast';
    panBread.scale.set(mix(.25,.31,ease(progress)),mix(.028,.064,ease(progress)),mix(.22,.25,ease(progress)));
    panYolk.scale.set(.1,.055,.1);panSoup.scale.set(.33,.035,.33);panEgg.scale.set(.28,.04,.22);
    for(const [key,meshes] of Object.entries(rawFood))meshes.forEach((m,i)=>m.visible=phase?.stage==='loading'&&(loaded[key]??0)>=(key==='carrot'?i+1:1));
    // Ingredient-specific anticipation, tilt, contact and recovery. No props are
    // created per frame; each emission reuses the fixed pool.
    const fxAge=insertFx?now-insertFx.at:Infinity,fx=insertFx?.kind,activeFx=!still&&fxAge>=0&&fxAge<.85;
    pouring.visible=activeFx;const fxs=ease(Math.min(fxAge/.18,(.85-fxAge)/.20,1));
    if(activeFx){
      pouring.position.set(mix(.35,.04,fxs),mix(2.08,1.93,fxs),-1.42);pouring.rotation.set(0,0,-fxs*.77);
      jug.visible=fx==='water';sack.visible=fx==='flour';bowl.visible=fx==='carrot';eggShells.forEach((shell,i)=>{
        shell.visible=fx==='egg';const split=ease((fxAge-.14)/.25);shell.position.x=(i?1:-1)*(.015+.15*split);shell.rotation.z=(i?Math.PI:0)+(i?1:-1)*split*.55;
      });
    }
    for(let i=0;i<drops.length;i++){
      const d=drops[i],t=(fxAge-.14-i*.035)/.43;d.visible=activeFx&&t>=0&&t<=1&&(fx!=='egg'||i<3);if(!d.visible)continue;
      d.material=mat(fx==='water'?'#9bdef4':fx==='carrot'?'#ed8b31':fx==='egg'?(i===0?'#ffd04a':'#fff4da'):'#f7efd3');
      const angle=i*2.4;
      d.position.set(mix(.11,Math.cos(angle)*.19,t),1.98-.43*t*t,-1.48+Math.sin(angle)*.16*t);
      const size=fx==='egg'&&i===0?.060:fx==='carrot'?.037:fx==='water'?.023:.029;d.scale.set(size,fx==='water'?1.5*size:size,size);
      d.rotation.z=t*2;
    }
    // Stirring is visually grounded in the pan (spoon end inside), not attached
    // to the camera. Keep subdued while a distinct ingredient action is playing.
    spoonPivot.visible=cooking&&!activeFx;
    const stir=still?0:now*3.5;
    spoonPivot.position.set(Math.cos(stir)*.17,1.53,-1.48+Math.sin(stir)*.17);
    spoonPivot.rotation.set(Math.sin(stir)*.13,-stir,Math.cos(stir)*.22);
    check.visible=phase?.stage==='ready';const readyAge=now-lastReady,tickPop=still?1:1+.24*Math.sin(Math.PI*clamp01(readyAge/.38));
    check.position.y=1.84+(still?0:Math.sin(now*5)*.035);check.scale.set(.35*tickPop,.35*tickPop,1);
    for(let i=0;i<sparks.length;i++){const p=sparks[i],u=clamp01(readyAge/.65),angle=i*Math.PI/2+Math.PI/4;p.visible=check.visible&&!still&&readyAge>=0&&readyAge<.65;
      if(p.visible){const r=mix(.11,.44,ease(u));p.position.set(Math.cos(angle)*r,1.84+Math.sin(angle)*r,-1.47);p.scale.set(.045*(1-u),.12*(1-u),.045*(1-u));}}
    for(let i=0;i<steam.length;i++){const p=steam[i],t=still?.45:((now*.54+i*.21)%1);p.visible=cooking;p.position.set(Math.sin(now*2+i)*.12,1.56+t*.44,-1.55+.08*Math.cos(now*2+i));p.scale.set(.022+t*.041,.033+t*.053,.022+t*.041);}
    for(let i=0;i<sizzle.length;i++){const p=sizzle[i],u=(now*1.9+i*.19)%1,a=i*1.89;p.visible=cooking&&!still&&u<.6;p.position.set(Math.cos(a)*.25,.07+Math.sin(Math.PI*u)*.17,Math.sin(a)*.25);p.scale.setScalar(.023+.018*Math.sin(Math.PI*u));}
    const food=orders.find(o=>o.service==='pass')?.food??null;
    served.visible=!!food;bread.visible=food==='flatbread'||food==='eggToast';soup.visible=food==='soup';egg.visible=yolk.visible=food==='eggToast';
    for(let i=0;i<2;i++){const t=l.dining[i],y=ground(t.x,t.z);diningTables[i].visible=!l.compact;diningTables[i].position.set(t.x,y,t.z);diningLabels[i].position.set(t.x,y+.98,t.z-.23);}
    for(let i=0;i<3;i++){
      const o=orders.find(o=>o.slot===i),meal=tableMeals[i];
      meal.group.visible=false;
      if(!o){if(patrons[i])patrons[i].group.visible=false;continue;}
      const t=l.dining[i===2?1:0],x=l.compact?t.x+(i===2?-.95:.95):t.x+(i===1?.28:-.30),z=l.compact?t.z+(i===1?.4:-.4):t.z+.63;
      const seatedYaw=l.compact?(i===2?Math.PI/2:-Math.PI/2):Math.PI;
      // Stagger approach through the south edge rather than walking through a
      // dining table. Reverse the same short approach after an eating hold.
      const entry=l.compact?{x:k.x+(i===1?.7:-.4),z:k.z+1.82}:{x:x+(i===2?.12:-.12),z:z+.45};
      const mid=l.compact?{x:x,z:k.z+1.5}:{x:x,z:z+.30};
      const end={x,z},age=Math.max(0,now-o.arrives),eatingAge=o.service==='eating'?Math.max(0,now-o.serviceAt):0;
      const leaving=o.service==='leaving'||o.service==='eating'&&eatingAge>=5,departure=o.service==='leaving'?Math.max(0,now-o.serviceAt):Math.max(0,eatingAge-5);
      const a=actor(i),arrive=clamp01(age/1.8);
      let pos=end,angle=seatedYaw,clip=l.compact?'idle':'sit',lift=l.compact?0:.25;
      if(leaving){
        if(!l.compact&&departure<.55){clip='wake';lift=0;}
        else{const t=ease(clamp01((departure-(l.compact?0:.55))/(l.compact?3:2.45)));pos=along([end,mid,entry],t);angle=pos.yaw;clip='walk';lift=0;}
      }else if(arrive<1){pos=along([entry,mid,end],arrive);angle=pos.yaw;clip='walk';lift=0;}
      else if(!l.compact&&age<2.45){clip='sitDown';lift=.25;}
      place(a,pos.x,pos.z,angle,clip,dt,lift);
      if(o.service==='eating'&&!leaving){
        meal.group.visible=true;meal.show(o.food,clamp01(1-eatingAge/5));
        meal.group.position.set(l.compact?t.x:x,ground(t.x,t.z)+(l.compact?1.02:.86),t.z);
        // Animated eating beats, using the existing seated model pose. Hand
        // lift and expressive head nod read as bites without adding new rigs.
        if(!still&&dt&&clip!=='walk'){
          const bite=ease(clamp01(Math.sin(eatingAge*3.3)*1.1)),lower=a.grips?.[0]?.joints?.[0];lower?.rotateX(-.55*bite);
        }
      }
    }
    const delivery=orders.find(o=>o.service==='npc');waiterTray.visible=!!delivery;
    const idlePos={x:k.x+1.42,z:k.z+.40};
    if(delivery){
      const end=diningPoint(l,delivery.slot),p=clamp01((now-delivery.serviceAt)/3),start={x:k.x+1.42,z:k.z-.60},mid={x:k.x,z:k.z+1.4};
      if(activeDelivery!==delivery.id){activeDelivery=delivery.id;waiterReturn=null;}
      const approaching=p<.16,placing=p>.77;
      const pos=approaching?along([idlePos,start],ease(p/.16)):placing?{...end,yaw:Math.atan2(l.dining[delivery.slot===2?1:0].x-end.x,l.dining[delivery.slot===2?1:0].z-end.z)}:along([start,mid,end],clamp01((p-.16)/.61));
      place(waiter,pos.x,pos.z,pos.yaw,approaching||!placing?'walk':'drop',dt);
      waiterLast={...pos};
      waiterMeal.show(delivery.food);waiterTray.visible=!approaching&&p<.97;
      if(waiterTray.visible){
        // Tray stays level; use the hand anchor during the carry, then settle
        // visibly onto the correct table during the delivery reach.
        if(!still&&dt&&!placing)waiter.lockCarry?.();
        waiter.group.updateMatrixWorld(true);
        const hand=waiter.hand??waiter.grips?.[0]?.slot;
        if(hand){hand.getWorldPosition(armPos);armPos.y=Math.max(ground(pos.x,pos.z)+.82,Math.min(ground(pos.x,pos.z)+1.32,armPos.y));}
        else armPos.set(pos.x+Math.sin(pos.yaw)*.36,ground(pos.x,pos.z)+1.1,pos.z+Math.cos(pos.yaw)*.36);
        const table=l.dining[delivery.slot===2?1:0],tableX=l.compact?table.x:table.x+(delivery.slot===1?.28:-.30),handoff=placing?ease((p-.77)/.20):0;
        waiterTray.position.set(mix(armPos.x,tableX,handoff),mix(armPos.y,ground(table.x,table.z)+(l.compact?1.02:.86),handoff),mix(armPos.z,table.z,handoff));
      }
    }else{
      if(activeDelivery!=null){waiterReturn={from:waiterLast??idlePos,at:now};activeDelivery=null;}
      if(waiterReturn&&now-waiterReturn.at<1.8){const u=ease((now-waiterReturn.at)/1.8),pos=along([waiterReturn.from,{x:k.x,z:k.z+1.4},idlePos],u);place(waiter,pos.x,pos.z,pos.yaw,'walk',dt);}
      else{waiterReturn=null;place(waiter,idlePos.x,idlePos.z,-Math.PI/2,'idle',dt);}
    }
    if(controller?.waiter&&!delivery)waiter.group.visible=false;
    const data=state.realm.residentCreated?foodSave(state):null;
    if(data){
      for(const [id,v] of Object.entries(crops)){
        const p=cropPhase(state,id),growth=p==='growing'?clamp01(1-(data.crops[id]-now)/growthSeconds):p==='ripe'?1:0;
        // Models scale from bed level, so the roots never float. A gradual
        // shoot→mature transition makes the growth timer physically apparent.
        v.shoots.visible=p==='growing'&&growth<.63;v.ripe.visible=p==='ripe'||p==='growing'&&growth>=.63;
        const shoot=ease(growth/.63);v.shoots.scale.set(mix(.65,1,shoot),mix(.18,1.12,shoot),mix(.65,1,shoot));
        const ripe=ease((growth-.63)/.37);v.ripe.scale.set(mix(.80,1,ripe),mix(.60,1,ripe),mix(.80,1,ripe));
        v.ready.visible=p==='ripe';v.ready.position.y=1.11+(still?0:Math.sin(now*3)*.035);
      }
      const eggAvailable=now>=data.eggAt;
      for(const e of eggs)e.visible=eggAvailable;eggReady.visible=eggAvailable;eggReady.position.y=1.08+(still?0:Math.sin(now*3+.9)*.035);
      const currentFlour=data.bag.flour??0;
      if(previousFlour!==undefined&&currentFlour>previousFlour&&now-millAt>1)millAt=now;
      previousFlour=currentFlour;
    }else{for(const v of Object.values(crops)){v.shoots.visible=false;v.ripe.visible=true;v.ripe.scale.setScalar(1);v.ready.visible=false;}for(const e of eggs)e.visible=true;eggReady.visible=false;}
    mill.visible=true;
    const grindAge=now-millAt,grinding=grindAge>=0&&grindAge<1.4;
    grindingStone.rotation.y=grinding&&!still?ease(grindAge/1.4)*Math.PI*6:0;
    for(let i=0;i<millDust.length;i++){const d=millDust[i],u=(grindAge*2.8+i*.23)%1;d.visible=grinding&&!still;d.position.set(.23+Math.sin(i*2)*.05,.77-u*.23,.25);}
    // Local hen alternates a quiet head turn and pecking at the ground, with
    // tucked wing follow-through. It stays inside the nest area and never
    // collides with a player or alters egg availability.
    const henT=still?0:now,peckPhase=(henT+1.7)%5.1,peck=still||peckPhase>1.12?0:Math.pow(Math.max(0,Math.sin(peckPhase/1.12*Math.PI*2)),2);
    hen.rotation.y=.15+Math.sin(henT*.75)*.7;hen.position.y=.17;
    henBody.scale.set(.26*(1+peck*.06),.24*(1-peck*.08),.38);henHead.rotation.x=.82*peck;henHead.position.y=.36-.10*peck;
    wings.forEach((w,i)=>{w.rotation.z=(i?1:-1)*(.13+.14*Math.sin(henT*3+i)*peck);});
    feet.forEach((foot,i)=>{foot.rotation.x=still?0:.10*Math.sin(henT*2+i*Math.PI)*(1-peck);});
    const next=JSON.stringify([k,f,l.hasMill,controller?.chef,controller?.waiter,orders.map(o=>[o.id,o.service]),phase?.stage, data?.eggAt, data?.crops]);const changedStamp=stamp!==next;stamp=next;return changedStamp;
  };
}
