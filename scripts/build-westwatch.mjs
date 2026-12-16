import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { writeFile } from 'node:fs/promises';
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend();}
};
const pi=Math.PI;
let root=new T.Group();
function form(parent,geometry,color,x,y,z){
  const obj=new T.Mesh(geometry,new T.MeshBasicMaterial({color}));
  obj.position.set(x,y,z);
  parent.add(obj);
  return obj;
}
function block(p,c,x,y,z,w,h,d){return form(p,new T.BoxGeometry(w,h,d),c,x,y,z)}
function round(p,c,x,y,z,r,b,h,s=10){return form(p,new T.CylinderGeometry(r,b,h,s),c,x,y,z)}
function ball(p,c,x,y,z,w,h,d,detail=0){
  const mesh=form(p,new T.DodecahedronGeometry(1,detail),c,x,y,z);
  mesh.scale.set(w,h,d);
  return mesh;
}
function cut(p,c,points,z,depth,bevel=.015){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  return form(p,new T.ExtrudeGeometry(shape,{depth,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel}),c,0,0,z);
}
const brass='#edac49', copper='#a4592f', night='#143349',mint='#67ffda',glow='#ffdf72', ivory='#fff1bc',moss='#649948';
function star(p,x,y,z,r,c=glow){
  cut(p,c,Array.from({length:8},(_,i)=>{
    const angle=pi*i/4,size=i%2?r*.3:r;
    return [x+size*.76*Math.cos(angle),y+size*Math.sin(angle)]
  }),z,.02,.003);
}

// Keep pivots as named groups. Merge each rigid part into at most two draw calls.
const dark='#252530',berry='#ec4857',jade='#21a885',violet='#8758cb',pink='#ff72ea',ice='#66e8ff';
const sides=[-1,1];
const luminous=new Set([mint,glow,ivory,pink,ice]);
function joint(name,side,x,y,z) {
  const g=new T.Group();
  g.name=name+(side<0?'L':'R');
  g.position.set(x*side,y,z);
  root.add(g);
  return g;
}
function eye(p,x,y,z,r,c=glow) {
  ball(p,dark,x,y,z,r*1.38,r*1.38,r*.73);
  ball(p,c,x,y,z+r*.39,r,r,r*.62);
  ball(p,ivory,x-r*.23,y+r*.32,z+r,.025,.027,.015);
}
function band(p,c,y,r,h=.06) { round(p,c,0,y,0,r,r,h,12); }
function spike(p,c,x,y,z,r,h) {return round(p,c,x,y,z,.009,r,h,6);}
async function save(name) {
  const scene=new T.Group();
  scene.name=name;
  for(const part of [root,...root.children.filter(n=>n.isGroup)]) {
    const dest=part===root?scene:new T.Group();
    if(part!==root) {
      dest.name=part.name;
      dest.position.copy(part.position);
      scene.add(dest);
    }
    const layers=[[],[]];
    for(const m of part.children.filter(n=>n.isMesh)) {
      m.updateMatrix();
      const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix);
      g.deleteAttribute('uv');
      g.computeVertexNormals();
      const color=m.material.color;
      const a=new Float32Array(g.attributes.position.count*3);
      for(let i=0;i<a.length;i+=3)color.toArray(a,i);
      g.setAttribute('color',new T.BufferAttribute(a,3));
      layers[Number(luminous.has('#'+color.getHexString()))].push(g);
    }
    layers.forEach((list,i)=>{
      if(!list.length)return;
      const geo=mergeVertices(mergeGeometries(list));
      const mat=i?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
      dest.add(new T.Mesh(geo,mat));
    });
  }
  const bytes=await new GLTFExporter().parseAsync(scene,{binary:true});
  await writeFile('src/assets/westwatch/'+name+'.glb',new Uint8Array(bytes));
  console.log(name,bytes.byteLength);
  root=new T.Group();
}

for(const cap of [false,true]){
  const bark='#7d4834',leaf='#8fc149';
  ball(root,cap?'#ffe1a4':bark,0,.72,0,.55,.59,.47);
  ball(root,cap?copper:night,0,.82,.32,.45,.34,.21);
  for(const d of sides) {
    const foot=joint('Foot',d,.24,.34,0);
    ball(foot,bark,0,-.135,.055,.217,.21,.27);
    const arm=joint('Arm',d,.45,.76,0);
    ball(arm,cap?'#f5cc8e':bark,.095*d,-.12,.04,.17,.29,.18).rotation.z=d*.34;
    ball(arm,cap?berry:moss,.15*d,-.25,.1,.195,.188,.22);
    eye(root,d*.16,.845,.493,.075,cap?glow:mint);
    if(!cap) {
      ball(root,moss,d*.435,1.05,0,.246,.24,.34);
      ball(root,leaf,d*.27,1.38,.07,.19,.37,.125).rotation.z=-.95*d;
      spike(root,ivory,d*.33,.69,.415,.067,.21).rotation.z=-d*.32;
    }
  }
  if(cap) {
    band(root,'#ffe1a4',1.108,.69,.115);
    round(root,'#a23240',0,1.22,0,.62,.77,.185,12);
    round(root,berry,0,1.417,0,.28,.64,.27,12);
    ball(root,berry,0,1.535,0,.344,.101,.34);
    for(let i=0;i<8;i++)ball(root,ivory,Math.sin(i*pi/4)*.51,1.393,Math.cos(i*pi/4)*.51,.086,.07,.095);
    ball(root,ivory,-.04,1.625,0,.14,.04,.119);
  } else {
    ball(root,moss,0,1.195,0,.56,.268,.53);
    ball(root,leaf,-.12,1.33,.19,.38,.137,.277);
    ball(root,berry,.29,1.34,.27,.118,.132,.11);
    star(root,0,.57,.494,.093);
  }
  await save(cap?'redcap':'mossback');
}

for(const beetle of [true,false]) {
  const shell=beetle?copper:'#408092';
  ball(root,dark,0,.65,0,.565,.428,.51);
  ball(root,shell,0,.83,-.11,.625,.439,.546);
  band(root,brass,.65,.54,.075);
  for(const d of sides) {
    eye(root,d*.16,.72,.438,.104);
    const leg=joint('Foot',d,.42,.45,0);
    for(const z of [-.32,0,.32]) {
      block(leg,copper,d*.139,-.107,z,.128,.344,.12).rotation.z=d*.81;
      spike(leg,dark,d*.278,-.307,z,.107,.296).rotation.z=pi+d*.2;
    }
    const arm=joint('Arm',d,.47,.81,.12);
    if(beetle) {
      ball(arm,brass,d*.075,.04,-.21,.158,.296,.459).rotation.x=-.22;
      for(const z of [-.36,-.16,.04])ball(arm,night,d*.212,.038,z,.046,.048,.045);
      round(root,dark,d*.227,1.27,-.24,.123,.131,.371,8);
      round(root,brass,d*.227,1.466,-.24,.153,.14,.09,8);
      round(root,glow,d*.227,1.513,-.24,.105,.11,.012,8);
    } else {
      block(arm,night,d*.135,-.032,.11,.25,.14,.42).rotation.y=d*.63;
      ball(arm,berry,d*.274,.018,.31,.22,.19,.22);
      for(const k of sides)spike(arm,brass,d*.28,.018+k*.11,.492,.117,.343).rotation.x=pi/2+k*.25;
    }
  }
  if(!beetle) {
    band(root,brass,1.152,.35,.095);
    for(let i=0;i<8;i++)block(root,brass,.35*Math.sin(i*pi/4),1.158,.35*Math.cos(i*pi/4),.125,.134,.133).rotation.y=i*pi/4;
    band(root,glow,1.226,.19);
  }
  await save(beetle?'boiler':'cogcrab');
}

for(const wasp of [true,false]) {
  const paint=wasp?'#ffb735':'#dce2eb';
  ball(root,night,0,.56,0,.458,.422,.51);
  ball(root,paint,0,.703,-.018,.474,.33,.48);
  ball(root,dark,0,.562,.35,.422,.214,.225);
  if(wasp) {
    ball(root,dark,0,.467,-.545,.347,.33,.512);
    for(const z of [-.45,-.73])round(root,paint,0,.472,z,.32,.32,.134).rotation.x=pi/2;
  } else {
    eye(root,0,.58,.531,.147,pink);
    block(root,night,0,.24,0,.343,.23,.343);
    band(root,ice,.122,.223);
  }
  for(const d of sides) {
    if(wasp) {
      eye(root,d*.156,.574,.536,.096,ice);
      spike(root,night,d*.18,.974,.15,.067,.38).rotation.z=-.58*d;
      const wing=joint('Wing',d,.27,.83,0);
      for(const k of sides)ball(wing,k<0?'#659ebb':ice,d*.41,.01,k*.171-.1,.513,.048,.164).rotation.y=-d*k*.37;
      const foot=joint('Foot',d,.217,.305,.08);
      block(foot,dark,d*.051,-.063,0,.085,.237,.084).rotation.z=.63*d;
      ball(foot,paint,d*.13,-.149,0,.071,.093,.117);
    } else {
      block(root,night,d*.535,.612,0,.465,.133,.17);
      const fan=joint('Rotor',d,.754,.69,0);
      form(root,new T.TorusGeometry(.328,.049,5,12),paint,d*.754,.68,0).rotation.x=pi/2;
      for(let i=0;i<3;i++)block(fan,jade,0,0,0,.545,.025,.083).rotation.y=i*pi/3;
      round(fan,ice,0,.011,0,.087,.12,.101);
    }
  }
  await save(wasp?'voltwasp':'drone');
}
for(const ray of [true,false]) {
  ball(root,night,0,.76,0,.51,.423,.483);
  ball(root,violet,0,.966,-.06,.559,.42,.55);
  for(const d of sides) {
    eye(root,d*.17,.812,.415,.097,ray?mint:pink);
    const wing=joint(ray?'Wing':'Arm',d,.374,.773,0);
    if(ray) {
      const fin=dir=>dir.map(([x,y])=>[d*x,y]);
      cut(wing,'#6851c6',fin([[0,.27],[.32,.31],[.931,.02],[.753,-.11],[.534,-.462],[.26,-.2],[0,-.3]]),-.04,.079).rotation.x=pi/2;
      cut(wing,ice,fin([[0,.266],[.31,.331],[.926,.02],[.4,.116],[0,.154]]),-.065,.041).rotation.x=pi/2;
      spike(root,pink,d*.245,1.252,-.023,.107,.36).rotation.z=-.39*d;
    }else{
      ball(wing,'#6052be',d*.115,-.137,0,.137,.331,.152).rotation.z=d*.456;
      ball(wing,pink,d*.219,-.39,0,.076,.118,.076);
    }
    const tail=joint('Tail',d,.212,.49,-.122);
    for(const k of sides) {
      const dx=d*(.082+k*.11);
      ball(tail,violet,dx,-.237,k*.063,.082,.36,.1).rotation.z=dx;
      ball(tail,ray?ice:pink,dx*1.33,-.51,k*.063,.062,.115,.062);
    }
  }
  if(!ray) {
    round(root,'#6340b1',0,1.173,0,.438,.666,.356,12);
    band(root,pink,1,.668,.065);
    ball(root,'#b980f0',0,1.324,0,.461,.29,.429);
    for(let i=0;i<10;i++)ball(root,ice,.54*Math.sin(i*pi/5),1.2,.54*Math.cos(i*pi/5),.046,.071,.054);
  }
  star(root,0,ray?1.113:1.269,ray ? .43 : .526,.126,ivory);
  await save(ray?'novaray':'jelly');
}

// Bright storybook props. The origin follows the animated hand socket.
for(const name of ['brassSpark','sunPulse','prismRay']) {
  const steam=name==='brassSpark',space=name==='prismRay';
  const paint=steam?copper:space?'#8170c9':'#4472ab';
  const light=steam?glow:space?ice:ivory;
  ball(root,night,0,0,.236,.173,.163,.339);
  ball(root,paint,0,.034,.286,.171,.15,.312);
  for(const d of sides) {
    ball(root,light,.156*d,.032,.246,.035,.047,.167);
    if(space)ball(root,'#563ba4',d*.116,.067,.44,.056,.091,.274).rotation.y=d*.1;
  }
  if(steam) {
    for(let i=0;i<3;i++)round(root,brass,0,0,.288+.119*i,.181,.182,.041).rotation.x=pi/2;
    ball(root,brass,0,.161,.08,.092,.086,.092);
  } else if(!space) {
    block(root,night,0,.106,.268,.238,.157,.49);
    block(root,'#ffcb46',0,.192,.27,.166,.031,.293);
  }
  ball(root,light,0,0,.583,.104,.104,.129);
  await save(name);
}

// Uniforms use the KayKit rig's head and chest bind coordinates, so hats,
// collars and packs follow the wearer through every clip.
const green='#267553',lime='#9abf41',leather='#90472c',navy='#263857',steel='#477098',white='#f1f2ff';
for(const [era,cloth,trim] of [
  ['forest',green,leather],['medieval','#46568a',brass],['industrial','#714135',brass],
  ['modern',navy,'#168b9f'],['space',white,'#594ac0'],
]) {
  const head=joint('Hat',1,0,0,0), chest=joint('Coat',1,0,0,0);
  head.name='Headwear';chest.name='Uniform';
  round(chest,cloth,0,-.19,0,.36,.305,.784,10).scale.z=1.13;
  round(chest,trim,0,-.395,0,.341,.354,.122,10).scale.z=1.15;
  block(chest,brass,0,-.381,.386,.159,.113,.052);
  if(era==='forest') {
    ball(head,green,0,.697,-.09,.654,.589,.65,1);
    round(head,'#53893d',0,.687,0,.573,.741,.176,12);
    band(head,leather,.79,.6,.122);
    ball(head,brass,-.553,.812,.122,.081,.09,.095);
    ball(head,lime,-.542,1.109,-.05,.105,.417,.14).rotation.x=-.55;
    ball(head,'#eed550',-.535,1.028,.129,.091,.282,.117).rotation.x=.23;
    band(chest,'#e8a246',.169,.438,.156);
    ball(chest,'#ca793a',0,.058,.337,.283,.189,.136);
    block(chest,leather,.005,-.145,.412,.118,.727,.06).rotation.z=-.777;
    block(chest,leather,.016,-.159,-.409,.564,.51,.236);
    block(chest,'#b9703f',0,-.04,-.533,.594,.221,.062);
    round(chest,lime,0,.101,-.456,.117,.117,.756,8).rotation.z=pi/2;
  }
  if(era==='medieval') {
    band(head,brass,1.158,.274,.132);
    ball(head,'#ad253b',0,1.364,-.186,.115,.298,.427).rotation.x=.23;
    ball(head,berry,0,1.489,-.065,.132,.202,.421).rotation.x=.31;
    ball(head,berry,0,1.186,-.492,.087,.333,.126).rotation.x=.42;
    band(chest,brass,.146,.406,.085);
    block(chest,'#9a2b46',0,-.17,.384,.297,.444,.061);
    star(chest,0,-.101,.428,.126,brass);
  }
  if(era==='industrial') {
    band(head,leather,.748,.711,.096);
    round(head,'#693d35',0,1.032,0,.536,.578,.552,12);
    band(head,brass,1.294,.572,.089);
    band(head,copper,.889,.601,.19);
    for(const d of sides) {
      round(head,brass,d*.245,.93,.547,.225,.22,.146).rotation.x=pi/2;
      round(head,night,d*.245,.93,.635,.18,.18,.054).rotation.x=pi/2;
      round(head,'#298297',d*.245,.93,.671,.121,.121,.026).rotation.x=pi/2;
      ball(head,ivory,d*.245-.044,1.003,.692,.034,.035,.022);
      round(head,brass,d*.556,.535,0,.162,.156,.154).rotation.z=pi/2;
      block(chest,brass,d*.196,-.108,.349,.074,.603,.09);
      round(chest,brass,d*.211,-.121,-.474,.143,.135,.62);
      for(const y of [-.279,.071])round(chest,leather,d*.211,y,-.474,.158,.153,.093);
    }
    band(chest,'#e3833d',.126,.405,.153);
  }
  if(era==='modern') {
    ball(head,steel,0,.739,-.036,.655,.532,.633,1);
    band(head,navy,.644,.627,.188);
    block(head,navy,0,.731,.502,.975,.101,.431);
    ball(head,night,0,.507,.41,.593,.198,.241);
    ball(head,'#13aece',0,.545,.437,.536,.122,.239);
    for(const d of sides) {
      round(head,navy,d*.56,.417,-.015,.191,.186,.199).rotation.z=pi/2;
      round(head,'#e88c35',d*.656,.417,-.015,.114,.114,.046).rotation.z=pi/2;
      block(chest,steel,d*.169,-.172,.386,.222,.261,.152);
      block(chest,'#e59332',d*.169,-.086,.472,.202,.058,.028);
    }
    block(head,navy,-.584,.807,-.195,.055,.803,.051);
    ball(head,'#f49844',-.584,1.195,-.195,.057,.076,.066);
    block(chest,steel,0,-.133,-.39,.616,.604,.312);
    block(chest,navy,0,-.177,-.565,.494,.337,.119);
    band(chest,navy,.145,.407,.141);
  }
  if(era==='space') {
    ball(head,white,0,.57,-.054,.69,.722,.684,1);
    ball(head,night,0,.55,.272,.68,.573,.509,1);
    ball(head,'#383775',0,.569,.305,.65,.522,.514,1);
    ball(head,'#5950a9',0,.745,.323,.592,.325,.49,1);
    ball(head,ice,-.26,.878,.673,.152,.051,.052).rotation.z=.343;
    band(head,white,.089,.581,.136);
    band(head,ice,.031,.547,.053);
    for(const d of sides) {
      round(head,trim,d*.629,.559,-.065,.238,.232,.144).rotation.z=pi/2;
      round(head,ice,d*.701,.559,-.065,.157,.157,.045).rotation.z=pi/2;
      round(chest,white,d*.204,-.107,-.447,.139,.151,.632);
      for(const y of [-.342,.067])round(chest,trim,d*.204,y,-.447,.164,.152,.105);
      round(chest,ice,d*.204,-.442,-.447,.11,.09,.086);
    }
    band(chest,trim,.115,.414,.133);
    block(chest,trim,0,-.158,.369,.409,.314,.123);
    star(chest,0,-.144,.45,.139,ice);
  }
  for(const d of sides) {
    const shoulder=joint('Sleeve',d,0,0,0);
    const boot=joint('Boot',d,0,0,0);
    const edge=era==='space'?ice:era==='modern'?'#f19832':trim;
    const paint=era==='medieval'?'#828da9':cloth;
    round(shoulder,paint,0,.111,0,.177,.196,.265,9);
    ball(shoulder,paint,0,.027,0,.212,.144,.211);
    round(shoulder,edge,0,.191,0,.187,.192,.047,9);
    round(boot,paint,0,.066,0,.143,.142,.19,9);
    round(boot,edge,0,.014,0,.149,.149,.057,9);
  }
  await save(era+'Watch');
}

// The early watch carries a knotted walking bough with bound leaves.
round(root,leather,0,.32,0,.094,.056,1.15,8);
round(root,'#5a392c',0,.914,0,.164,.091,.56,8).rotation.z=-.13;
ball(root,'#98512e',.044,1.199,0,.197,.177,.182);
for(const y of [-.14,-.035,.092,.176,.76,.825])band(root,'#d19b54',y,y>.7 ? .128 : .082,.054);
round(root,leather,-.15,1.088,0,.07,.096,.444,7).rotation.z=.77;
ball(root,green,-.283,1.298,.011,.107,.25,.067).rotation.z=.73;
ball(root,lime,-.144,1.344,0,.103,.246,.073).rotation.z=-.33;
ball(root,'#c78643',.154,1.15,.085,.118,.093,.113);
await save('oakBough');
