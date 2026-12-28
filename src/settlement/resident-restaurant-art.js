import * as THREE from 'three';
import {cropPhase,foodSave,menu,restaurantLayout,diningPoint} from './resident-restaurant.js';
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
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));m.position.set(x,y,z);g.add(m);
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
  const rawFood=[ball(pan,'#e8c485',-.16,.08,-.08,.095,.055,.08),ball(pan,'#ed8b31',.13,.08,.08,.08,.055,.075),ball(pan,'#f6e6bf',.06,.075,-.13,.08,.05,.07)];
  const badge=document.createElement('canvas');badge.width=badge.height=128;const bc=badge.getContext('2d');
  bc.beginPath();bc.arc(64,64,52,0,2*Math.PI);bc.fillStyle='#25a754';bc.fill();bc.strokeStyle='#e6ffe1';bc.lineWidth=7;bc.stroke();
  bc.strokeStyle='white';bc.lineWidth=13;bc.lineCap='round';bc.lineJoin='round';bc.beginPath();bc.moveTo(37,65);bc.lineTo(55,82);bc.lineTo(91,46);bc.stroke();
  const checkTexture=new THREE.CanvasTexture(badge);checkTexture.colorSpace=THREE.SRGBColorSpace;
  const check=new THREE.Sprite(new THREE.SpriteMaterial({map:checkTexture,depthTest:false}));check.renderOrder=30;check.scale.set(.32,.32,1);check.position.set(0,1.78,-1.48);kitchen.add(check);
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
  const steam=Array.from({length:4},(_,i)=>ball(kitchen,'#e7e3c9',0,1.5+i*.1,-1.55,.04,.06,.04));
  const diningTables=[],tableMeals=[];
  for(let i=0;i<2;i++){const table=new THREE.Group();dining.add(table);diningTables.push(table);
    for(const x of [-.4,.4])for(const z of [-.31,.31])b(table,dark,x,.36,z,.1,.72,.1);
    b(table,wood,0,.75,0,1.05,.10,.85);b(table,cream,0,.81,0,.85,.035,.62);
    b(table,dark,0,.27,.64,.86,.10,.32);for(const x of [-.35,.35])b(table,dark,x,.12,.64,.09,.24,.25);
  }
  for(let i=0;i<3;i++){const meal=new THREE.Group();dining.add(meal);cyl(meal,'#fff4d4',0,0,0,.17,.035,.16);ball(meal,'#e7a74b',0,.055,0,.12,.055,.10);tableMeals.push(meal);}
  const waiterTray=new THREE.Group();dining.add(waiterTray);cyl(waiterTray,'#f5ead3',0,0,0,.25,.04,.23);ball(waiterTray,'#dda647',0,.08,0,.15,.06,.13);
  // Small produce garden and nesting coop. Food grows in this player's
  // saved beds; the autonomous town crops and harvest remain independent.
  b(farm,'#957454',0,.04,0,5.0,.07,3.15);
  const crops={};
  for(const [i,id] of ['grain','carrot'].entries()){
    const x=-1.5+i*1.5;b(farm,wood,x,.14,-.7,1.28,.28,1.27);b(farm,'#5f4935',x,.30,-.7,1.09,.072,1.06);
    const shoots=new THREE.Group(),ripe=new THREE.Group();farm.add(shoots,ripe);
    for(let j=0;j<6;j++){
      const px=x-.32+(j%3)*.31,pz=-.93+Math.floor(j/3)*.44;
      mesh(shoots,coneGeo,'#72ac54',px,.46,pz,.08,.29,.08);
      if(id==='grain'){
        b(ripe,'#b8a149',px,.56,pz,.04,.52,.045);
        ball(ripe,'#e2b951',px,.84,pz,.086,.21,.08);
      }else{
        mesh(ripe,coneGeo,'#e98a33',px,.38,pz,.10,.19,.1).rotation.x=Math.PI;
        for(let l=0;l<3;l++)mesh(ripe,coneGeo,'#56924d',px+(l-1)*.06,.57,pz,.08,.24,.07).rotation.z=(l-1)*.35;
      }
    }crops[id]={shoots,ripe};
  }
  const hx=1.65;b(farm,wood,hx,.37,-.8,1.13,.68,.91);
  b(farm,cream,hx,.73,-.8,1.22,.12,1.06).rotation.x=.18;
  const nest=cyl(farm,'#bba263',hx,.45,-.33,.36,.13,.32);
  const eggs=[-.15,.13].map(x=>ball(farm,'#f5e7c8',hx+x,.59,-.33,.10,.14,.1));
  // Local hen with distinct feather/body shapes; no animation assets needed.
  const hen=new THREE.Group();farm.add(hen);hen.position.set(1.72,.17,-.45);
  ball(hen,'#f4e6ca',0,.24,0,.26,.24,.38);ball(hen,'#fff4df',0,.44,.23,.16,.17,.16);
  ball(hen,red,0,.6,.25,.065,.09,.07);mesh(hen,coneGeo,'#e6a442',0,.42,.39,.08,.16,.08).rotation.x=Math.PI/2;
  for(const x of [-.105,.105]){b(hen,'#dbaa58',x,.03,0,.035,.19,.035);ball(hen,'#382d28',x,.48,.31,.024,.025,.024);}
  const mill=new THREE.Group();mill.position.set(.25,.05,1.13);farm.add(mill);
  b(mill,wood,0,.38,0,.82,.68,.55);cyl(mill,stone,0,.77,0,.36,.19,.36);
  const handle=b(mill,dark,.18,.91,0,.39,.07,.07);
  txt(farm,'SUNMEADOW PRODUCE',0,1.36,-1.58,2.9,.48);
  for(const x of [-1.32,1.32])b(farm,dark,x,.7,-1.59,.10,1.35,.12);
  // Four reusable KayKit actors: a resident chef and at most three visitors.
  let cookActor=null,waiterActor=null;const patrons=[];
  function actor(index){
    if(index===-2)return waiterActor??=actorFactory({id:'hearthside-waiter',model:'keeper',role:'home',facing:0,tint:'#cee8a7'});
    if(index===-1){return cookActor??=actorFactory({id:'hearthside-chef',model:'keeper',role:'home',facing:0,tint:'#ffe2c1'});}
    return patrons[index]??=actorFactory({id:'restaurant-customer-'+index,model:['hero','guardian','keeper'][index],role:'home',facing:0,tint:['#c8e8ce','#d1dcf4','#f5d4c1'][index]});
  }
  function place(a,x,z,yaw,clip,dt){
    if(!a)return;const p=a.group;p.visible=true;p.position.set(x,ground(x,z),z);p.rotation.y=yaw;
    const action=a.clips[clip]??a.clips.idle;
    if(action!==a.running){a.running?.stop();action.reset().play();a.running=action;}
    a.mixer.update(dt);
  }
  let stamp='';
  return function draw(controller,dt,still=false){
    const l=restaurantLayout(state);root.visible=!!l;
    if(!l){if(waiterActor)waiterActor.group.visible=false;if(cookActor)cookActor.group.visible=false;for(const a of patrons)if(a)a.group.visible=false;return;}
    const {kitchen:k,farm:f}=l;
    kitchen.position.set(k.x,ground(k.x,k.z),k.z);farm.position.set(f.x,ground(f.x,f.z),f.z);
    const chef=actor(-1),waiter=actor(-2),now=state.time,orders=controller?.orders??[],phase=controller?.phase;
    const pending=orders.find(o=>o.service==='waiting'),autoCooking=!controller?.chef&&!!pending;
    place(chef,k.x+(controller?.chef?2.65:0),k.z+(controller?.chef?-1.1:-.70),controller?.chef?-.9:Math.PI,autoCooking?'talk':'idle',dt);
    const cooking=autoCooking||phase?.stage==='cooking',panFood=phase?.stage==='cooking'||phase?.stage==='ready'?phase.food:autoCooking?pending.food:null;
    dough.visible=false;glow.visible=cooking;pan.rotation.z=cooking&&!still?Math.sin(now*4)*.025:0;
    panBread.visible=panFood==='flatbread';panSoup.visible=panFood==='soup';panEgg.visible=panYolk.visible=panFood==='eggToast';
    rawFood.forEach((m,i)=>m.visible=phase?.stage==='loading'&&i<(phase.loaded?Object.values(phase.loaded).reduce((a,b)=>a+b,0):2));
    check.visible=phase?.stage==='ready';check.position.y=1.78+(still?0:Math.sin(now*5)*.025);
    for(let i=0;i<steam.length;i++){const p=steam[i];p.visible=cooking;p.position.x=Math.sin(now*2+i)*.12;p.position.y=1.52+((now*.32+i*.22)%1)*.55;p.scale.setScalar(.04+((now*.32+i*.22)%1)*.065);}
    const food=orders.find(o=>o.service==='pass')?.food??null;
    served.visible=!!food;bread.visible=food==='flatbread'||food==='eggToast';soup.visible=food==='soup';egg.visible=yolk.visible=food==='eggToast';
    for(let i=0;i<2;i++){const t=l.dining[i];diningTables[i].visible=!l.compact;diningTables[i].position.set(t.x,ground(t.x,t.z),t.z);}
    for(let i=0;i<3;i++){
      const o=orders.find(o=>o.slot===i);const meal=tableMeals[i];meal.visible=o?.service==='eating';
      if(!o){if(patrons[i])patrons[i].group.visible=false;continue;}
      const t=l.dining[i===2?1:0],x=l.compact?t.x+(i===2?-.95:.95):t.x+(i===1?.28:-.30),z=l.compact?t.z+(i===1?.4:-.4):t.z+.63;
      meal.position.set(l.compact?t.x:x,ground(t.x,t.z)+(l.compact?1.02:.86),t.z);
      const a=actor(i),progress=Math.min(1,Math.max(0,(now-o.arrives)/2.5));
      place(a,x+(1-progress)*.65,z+(1-progress)*1.6,progress<1?Math.PI:Math.PI,progress<1?'walk':l.compact?'idle':'sit',dt);
      if(progress>=1&&!l.compact)a.group.position.y+=.25;
    }
    const delivery=orders.find(o=>o.service==='npc');waiterTray.visible=!!delivery;
    if(delivery){const end=diningPoint(l,delivery.slot),p=Math.min(1,Math.max(0,(now-delivery.serviceAt)/3)),start={x:k.x+1.42,z:k.z-.60},mid={x:k.x,z:k.z+1.4};
      const a=p<.45?start:mid,b=p<.45?mid:end,f=p<.45?p/.45:(p-.45)/.55;
      const x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f,yaw=Math.atan2(b.x-a.x,b.z-a.z);
      place(waiter,x,z,yaw,'walk',dt);waiterTray.position.set(x+Math.sin(yaw)*.35,ground(x,z)+1.1,z+Math.cos(yaw)*.35);
    }else place(waiter,k.x+2.65,k.z+.25,-Math.PI/2,'idle',dt);
    if(controller?.waiter&&!delivery)waiter.group.visible=false;
    if(state.realm.residentCreated){
      const data=foodSave(state);for(const [id,v]of Object.entries(crops)){const p=cropPhase(state,id);v.shoots.visible=p==='growing';v.ripe.visible=p==='ripe';}
      for(const e of eggs)e.visible=now>=data.eggAt;
    }else{for(const v of Object.values(crops)){v.shoots.visible=false;v.ripe.visible=true;}for(const e of eggs)e.visible=true;}
    mill.visible=!l.hasMill;
    hen.rotation.y=still?.65:Math.sin(now*.75)*.8;hen.position.y=.17+(still?0:Math.sin(now*3)*.022);
    const next=JSON.stringify([k,f,l.hasMill,controller?.chef,controller?.waiter,orders.map(o=>[o.id,o.service]),phase?.stage]);const changed=stamp!==next;stamp=next;return changed;
  };
}
