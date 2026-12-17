// All pivots are authored in KayKit's bind pose. The headwear origin is
// the crown, the chest origin is the centre of the model at ground level.
import {joint,round,ball,block,star,brass,copper,night,mint,ivory,ice,glow,sides,pi,exportModel} from './rigid-parts.mjs';
const leaf='#72ac39',pine='#246847',navy='#2b4367',wine='#913d49',cream='#ffdfa3',hide='#784734';
const orange='#f18127',steel='#517084',plum='#674398',aqua='#118793',white='#f6f1dc';
function part(name) {
  const p=joint(name,1,0,0,0);
  p.name=name;
  return p;
}
const brim=(p,c,r,y,h=.062)=>round(p,c,0,y,0,r-.012,r,h,14);
const disc=(p,c,x,y,z,r,h=.04)=>round(p,c,x,y,z,r,r,h).rotateX(pi/2);
const save=name=>exportModel(name,'workwear');
const fields=['Grove','Forge','Hall','Stage','Clinic','Market'];
const colors=[pine,orange,navy,plum,aqua,wine];
const spaceShell=['#438c47','#e19b30','#4576b5','#9153ab','#31a99f','#b8544e'];
for(const era of ['forest','medieval','industrial','modern','space']) {
  const vest=part('Coat');
  if(era==='forest') {
    for(const d of sides) {
      block(vest,hide,.173*d,.944,.36,.086,.462,.044).rotation.z=-d*.184;
      block(vest,brass,.172*d,.96,.397,.111,.081,.032);
    }
    round(vest,hide,0,.694,0,.397,.413,.088).scale.z=1.06;
    block(vest,copper,.16,.659,.393,.202,.186,.108);
    block(vest,brass,.16,.684,.454,.044,.052,.025);
  } else if(era==='medieval') {
    round(vest,wine,0,1.107,0,.318,.443,.195,12);
    round(vest,brass,0,1.023,0,.421,.451,.051,12);
    ball(vest,wine,0,.867,-.36,.402,.506,.153);
    disc(vest,brass,0,1.065,.455,.104);
    disc(vest,'#55c8c0',0,1.065,.485,.058);
  } else if(era==='industrial') {
    block(vest,navy,0,.866,.354,.483,.402,.101);
    for(const d of sides){
      block(vest,navy,.182*d,1.083,.338,.115,.265,.078).rotation.z=d*-.249;
      disc(vest,brass,.169*d,1.007,.405,.042);
    }
    block(vest,steel,0,.83,.414,.279,.173,.039);
    block(vest,cream,0,.892,.439,.272,.024,.012);
    block(vest,hide,0,.869,-.34,.527,.41,.193);
    round(vest,brass,0,1.115,-.393,.105,.113,.582).rotation.z=pi/2;
  } else if(era==='modern') {
    for(const d of sides){
      block(vest,orange,.16*d,.939,.365,.19,.532,.085).rotation.z=d*-.08;
      block(vest,white,.155*d,.895,.417,.183,.078,.025);
      block(vest,navy,.15*d,.756,.418,.148,.118,.049);
    }
    block(vest,steel,0,.96,-.4,.486,.563,.243);
    block(vest,orange,0,.969,-.541,.414,.211,.059);
    block(vest,white,0,.966,-.575,.375,.058,.019);
  } else {
    round(vest,white,0,.961,0,.403,.388,.514,12).scale.z=1.09;
    round(vest,navy,0,.721,0,.42,.42,.1,12);
    block(vest,navy,0,.946,.418,.378,.241,.074);
    for(const d of sides){
      block(vest,ice,.098*d,.946,.461,.124,.06,.02);
      round(vest,steel,.157*d,.924,-.451,.123,.123,.557);
      round(vest,mint,.157*d,.964,-.451,.129,.129,.094);
    }
  }
  for(const [i,field] of fields.entries()) {
    const p=part(field),cloth=colors[i];
    if(era==='forest'){
      if(i===0){
        round(p,'#e3ae4e',0,-.092,0,.326,.716,.127,16);
        round(p,'#f8cf6e',0,.063,0,.216,.443,.28,14);
        brim(p,pine,.449,-.035,.086);
      }else if(i===1){
        ball(p,copper,0,0,-.07,.489,.272,.505);
        brim(p,hide,.49,-.098,.117);
        for(const d of sides)ball(p,cream,d*.393,-.166,.217,.117,.151,.139);
      }else{
        ball(p,cloth,0,-.054,0,.497,.219,.481);
        brim(p,i===4?white:cream,.471,-.1,.097);
        for(let a=0;a<3;a++)ball(p,i===3?'#eb83bd':leaf,.338,.088+a*.035,.167,.064,.193,.071).rotation.z=.43-a*.52;
      }
    }else if(era==='medieval'){
      if(i===0){
        round(p,hide,0,-.09,0,.417,.613,.104);
        round(p,pine,0,.046,0,.15,.483,.255);
        ball(p,pine,-.137,.151,-.059,.245,.127,.178);
      }else if(i===2){
        brim(p,navy,.426,-.002,.212);
        block(p,navy,0,.117,0,.8,.071,.8).rotation.y=pi/4;
        round(p,brass,.553,-.022,0,.018,.018,.285);
        ball(p,cream,.553,-.164,0,.044,.102,.045);
      }else {
        ball(p,i===1?hide:cloth,-.09,.035,0,.555,.232,.469);
        ball(p,i===1?copper:cloth,-.278,.09,-.05,.313,.205,.351);
        brim(p,brass,.473,-.095,.089);
      }
      if(i!==2)ball(p,cream,.37,.237,0,.079,.301,.086).rotation.z=-.432;
    }else if(era==='industrial'){
      if(i===0||i===5){
        ball(p,cloth,0,-.035,.046,.504,.225,.546);
        ball(p,hide,0,-.121,.362,.353,.061,.264);
      }else {
        round(p,i===1?hide:cloth,0,.091,0,.441,.41,.415,14);
        brim(p,brass,.456,.289);
        brim(p,hide,.562,-.11);
        brim(p,copper,.443,.03,.114);
      }
      if(i===1||i===2)for(const d of sides){
        disc(p,brass,d*.188,.036,.413,.148,.129);
        disc(p,night,d*.188,.036,.489,.109);
        disc(p,'#74bcd7',d*.188,.036,.522,.068);
      }
    }else if(era==='modern'){
      const hard=i===1;
      ball(p,hard?orange:cloth,0,-.035,0,.503,.264,.493,1);
      if(hard){
        brim(p,orange,.562,-.11);
        block(p,'#ffbb4c',0,.129,0,.121,.248,.685);
        brim(p,white,.507,-.062,.047);
      }else if(i===0){
        round(p,cloth,0,-.12,0,.513,.683,.119,16);
        brim(p,cream,.506,-.03);
      }else{
        ball(p,i===4?white:navy,0,-.116,.41,.398,.048,.304);
        for(const d of sides)block(p,white,d*.323,.014,0,.053,.199,.581);
      }
    }else{
      // Colour the whole crown: side pins are too small at town zoom.
      ball(p,spaceShell[i],0,.005,-.06,.558,.312,.551,1);
      // Keep large class details on top rather than adding height in front of faces.
      if(i===1)ball(p,'#ffdc82',0,.28,-.06,.112,.104,.43);
      if(i===2)ball(p,white,0,.27,-.065,.28,.072,.135);
      if(i===3)star(p,0,.322,-.06,.167,glow).rotation.x=-pi/2;
      if(i===4)for(const d of sides)block(p,white,0,.309,-.065,.35,.055,.105).rotation.y=d*pi/4;
      if(i===5)for(const d of sides)ball(p,'#ffd0a2',.255*d,.218,-.015,.074,.071,.34);
      brim(p,cloth,.566,-.057,.103);
      ball(p,navy,0,-.076,.388,.448,.148,.225);
      ball(p,ice,0,-.084,.511,.395,.069,.114);
      for(const d of sides){
        round(p,white,d*.524,-.215,0,.197,.197,.168).rotation.z=pi/2;
        round(p,cloth,d*.613,-.215,0,.153,.153,.04).rotation.z=pi/2;
        round(p,ice,d*.642,-.215,0,.085,.085,.035).rotation.z=pi/2;
      }
    }
    if(i===3)star(p,0,.044,.49,.142,glow);
    if(i===4){
      disc(p,white,0,.04,.457,.159);
      for(const d of sides)ball(p,aqua,0,.044,.491,.038,.128,.027).rotation.z=.77*d;
    }
  }
  await save(era+'Wear');
}

// Career pins fit on the wearer's right, above the temple. Distinct shapes
// survive costume changes and leave both hands available for task props.
for(const name of ['Lumberjack','Miner','Farmer','Housekeeper','Entertainer','Teacher','Merchant','Gardener','Builder','Healer','Storyteller','Carpenter','Artisan','Researcher','Ranger','Herbalist']){
  const p=part(name);
  if(['Farmer','Gardener','Herbalist','Ranger','Lumberjack'].includes(name)){
    const color={Farmer:brass,Gardener:leaf,Herbalist:'#cf7ef6',Ranger:pine,Lumberjack:'#db6547'}[name];
    for(const d of sides)ball(p,color,d*.07,.118,0,.069,.174,.063).rotation.z=-.66*d;
    ball(p,cream,0,0,.028,.081,.073,.043);
    if(name==='Farmer'||name==='Ranger')ball(p,color,0,.221,0,.068,.195,.077);
  }else if(['Teacher','Storyteller','Researcher'].includes(name)){
    block(p,cream,0,.011,0,.251,.17,.057);
    for(const d of sides)block(p,name==='Teacher'?plum:night,d*.07,.002,.029,.12,.185,.034).rotation.z=-d*.16;
  }else if(name==='Healer'||name==='Entertainer'||name==='Merchant'){
    star(p,0,.055,0,.152,name==='Healer'?mint:glow);
  }else if(name==='Miner'||name==='Artisan'){
    disc(p,brass,0,.049,0,.122,.071);
    disc(p,name==='Miner'?'#7cd9fc':copper,0,.049,.048,.083);
  }else{
    for(const d of sides)block(p,d===1?cream:brass,d*.051,.064,0,.073,.235,.06).rotation.z=-d*.35;
  }
}
await save('pins');
for(const [i,c] of ['#804027','#3d2937','#ba6037','#90462a','#674337','#864630'].entries()){
  const p=part('Locks'+i);
  for(const d of sides){
    ball(p,c,d*.468,-.281,.125,.105,.237,.153);
    if(i%3===0)ball(p,c,d*.507,-.388,-.072,.159,.189,.18);
    if(i%3===1)for(let j=0;j<3;j++)ball(p,c,d*(.475+.034*j),-.367-j*.104,-.077,.092,.106,.096);
  }
  for(let j=-1;j<2;j++)ball(p,c,j*.167,-.183,.403-Math.abs(j)*.023,.145,.117,.091).rotation.z=.416;
  if(i%3===2)ball(p,c,0,-.179,-.474,.256,.198,.239);
}
await save('hair');
