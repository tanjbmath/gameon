import * as T from 'three';
import {medievalRoomStyle,medievalPurposeGroup} from './medieval-room-catalog.js';

const kits={
  work:['#c8b295','#8d6044','#9e5f49'],
  home:['#ddd0b4','#a37b55','#6a835d'],
  mill:['#dfceaa','#9d7451','#a8945b'],
  study:['#d2c6b1','#987153','#5f7d91'],
  commerce:['#dacbb2','#9e7655','#52796b'],
  care:['#dfd8bd','#a28061','#6c9488'],
};
const landmarks={
  medGreatHall:['#aea996','#85624a','#984853'],
  medManor:['#d2b398','#9a6d50','#6f527b'],
  medCathedral:['#c8c6bc','#9b8b78','#677b9a'],
  medBelfry:['#c2b6a2','#886347','#517c70'],
};
// Individual sites that share carpentry still read differently at the door.
const dye={medRowan:'#994f49',medBluebell:'#5b7e9a',medRosehip:'#975e75',medHoneyroof:'#9b7a41',
  medRedroof:'#8c5452',medStargazers:'#676192',medMapmakers:'#647f69',medBirchReading:'#8c705e',medRangers:'#677d59',
  medCloverMill:'#687d55',medBrassForge:'#9b7450',medFireside:'#9e5c49',medRecovery:'#796591'};
export function medievalInteriorPalette(id){
  if(landmarks[id])return landmarks[id];
  const entry=medievalRoomStyle[id],kit=kits[medievalPurposeGroup[entry?.purpose]];
  return kit&&[kit[0],kit[1],dye[id]??kit[2]];
}
const isCivic=id=>Object.hasOwn(landmarks,id);
export const medievalRoomHeight=id=>id==='medCathedral'?9.1:id==='medGreatHall'||id==='medManor'?7.2:isCivic(id)?5.15:3.85;

export function dressMedievalRoom(id,k){
  const {box,oval,mesh,prop,table,shelf,rug,arch,banner,fire,mattress,f,w,d,accent,cream,oak,brass,iron,rear}=k;
  const grey='#af9d89',stone='#c1b39d',lichen='#8d9d7f',gold='#d7ad66';
  const cylinder=(r1,r2,h,x,y,z,paint,rx=0)=>mesh(new T.CylinderGeometry(r1,r2,h,12),paint,x,y,z,rx);
  function disk(r,x,y,z,paint){
    return mesh(new T.CylinderGeometry(r,r,.075,18),paint,x,y,z,Math.PI/2);
  }
  function books(b,length=9){
    shelf(b,1.96);
    for(const row of [.57,1.17,1.70])for(let j=0;j<length;j++){
      const height=.15+(j%4)*.08;
      box(.103,height,.23,b.x+(j-(length-1)/2)*Math.min(.166,b.w/(length+1)),row+height/2,b.z,
        [accent,oak,'#8b5a4d',lichen,gold][(j+Math.round(row*4))%5]);
    }
  }
  function bottle(x,y,z,j){
    const shade=[accent,lichen,cream,gold][j%4],ht=.19+(j%3)*.035;
    cylinder(.083,.090,ht,x,y+ht/2,z,shade);
    cylinder(.037,.037,.057,x,y+ht+.021,z,oak);
  }
  function candle(x,y,z,j){
    const ht=.12+(j%3)*.055;
    cylinder(.040,.044,ht,x,y+ht/2,z,cream);
    oval(.026,x,y+ht+.047,z,'#f6bc65').scale.y=1.73;
  }
  function map(b,y,rich=false){
    box(b.w*.76,.029,b.d*.76,b.x,y,b.z,cream);
    for(let i=0;i<7;i++){
      box(.18,.019,b.d*.40,b.x+(i-3)*b.w*.093,y+.022,b.z+(i%3-1)*.12,i%2?lichen:accent).rotation.y=(i-2)*.14;
      box(.11,.038,.13,b.x+(i%4-1.5)*b.w*.15,y+.049,b.z+(i%2-.5)*b.d*.33,rich?brass:oak);
    }
  }
  function mortar(b){
    oval(.217,b.x,.95,b.z,grey).scale.y=.53;
    box(.092,.32,.09,b.x+.092,1.085,b.z,oak).rotation.z=-.53;
  }
  if(isCivic(id)){
    if(id!=='medBelfry'){
      const cathedral=id==='medCathedral',spring=cathedral?5.40:4.82;
      const span=w*.485,rise=cathedral?3.27:2.02;
      for(const zz of [-d*.36,-d*.12,d*.12,d*.36]){
        for(const side of [-1,1]){
          const x=side*(span-.22);
          box(.44,spring,.42,x,spring/2,zz,stone);
          box(.64,.21,.57,x,spring-.12,zz,grey);
          for(let i=0;i<7;i++){
            const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
            const x1=side*span*Math.cos(a),x2=side*span*Math.cos(b);
            const y1=spring+rise*Math.sin(a),y2=spring+rise*Math.sin(b);
            box(Math.hypot(x2-x1,y2-y1)+.10,.22,.29,(x1+x2)/2,(y1+y2)/2,zz,cathedral?stone:oak).rotation.z=Math.atan2(y2-y1,x2-x1);
          }
          if(cathedral){
            for(let j=0;j<3;j++)box(.045,.63,.25,side*(w/2-.06),5.8+j*.30,zz+.83+j*.24,[accent,'#b678a1',gold][j]);
          }
        }
      }
      for(const z of [-d*.26,d*.18]){
        const y=cathedral?4.1:3.75;
        cylinder(.042,.042,.92,w*.01,y+.68,z,iron);
        mesh(new T.TorusGeometry(cathedral?.65:.80,.045,6,12),iron,0,y,z,Math.PI/2);
        for(let j=0;j<6;j++)candle(.63*Math.cos(j*Math.PI/3),y,.63*Math.sin(j*Math.PI/3)+z,j);
      }
    }
    for(const side of [-1,1]){
      for(const z of [-d*.30,0,d*.30]){
        box(.30,4.95,.36,side*(w/2-.32),2.46,z,grey);
        box(.48,.17,.53,side*(w/2-.32),.09,z,stone);
        box(.49,.17,.53,side*(w/2-.32),id==='medCathedral'?4.72:4.45,z,stone);
      }
    }
    if(id==='medGreatHall'){
      for(const b of [f.feastA,f.feastB]){
        table(b,.79,oak);
        for(const x of [-1,1])box(.30,.095,b.d*.87,b.x+x*(b.w/2-.04),.49,b.z,grey);
        for(let i=0;i<5;i++){
          const z=b.z+(i-2)*b.d/5;
          disk(.12,b.x-.61,.865,z,stone).rotation.x=0;
          candle(b.x+.56,.858,z,i);
          if(i%2===0)prop('mug',.35,b.x+.18,.858,z+.25);
        }
      }
      fire(f.hearth);prop('crate',1.14,f.chest.x,0,f.chest.z);
      for(const x of [-3.49,0,3.49])banner(x,3.34,rear+.09,accent);
      arch(2.12,3.28,rear,'#a7bdc4');
      rug(1.91,5.73,0,.24,accent);
    }else if(id==='medManor'){
      table(f.mapTable,.85,oak);map(f.mapTable,.928,true);
      table(f.sideboard,.83);
      for(let j=0;j<5;j++)candle(f.sideboard.x+(j-2)*.24,.894,f.sideboard.z,j);
      table(f.settle,.48);
      box(.13,1.10,f.settle.d,f.settle.x-.71,.85,f.settle.z,oak);
      box(f.settle.w*.82,.11,f.settle.d*.84,f.settle.x,.59,f.settle.z,accent);
      const b=f.bannerStand;
      box(1.11,.22,.43,b.x,.15,b.z,grey);box(.10,2.82,.10,b.x,1.52,b.z,oak);
      banner(b.x,2.18,b.z+.13,accent);
      arch(-1.44,3.46,rear,'#b0c4cc'); arch(0,3.46,rear,'#b0c4cc');arch(1.44,3.46,rear,'#b0c4cc');
      rug(1.71,4.44,0,.15,accent);
    }else if(id==='medCathedral'){
      const cy=5.68,glass=['#6a8cb8','#b678a1','#67a9ad','#dab373'];
      disk(1.69,0,cy,rear+.10,grey);disk(1.49,0,cy,rear+.154,iron);
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        disk(.215,1.04*Math.cos(a),cy+1.04*Math.sin(a),rear+.204,glass[j%4]);
      }
      disk(.44,0,cy,rear+.205,accent);disk(.28,0,cy,rear+.249,glass[3]);
      for(const x of [-2.65,2.65])arch(x,3.42,rear,x>0?glass[1]:glass[2]);
      for(let i=0;i<6;i++)box(1.54,.0145,.54,0,.026,-5.43+i*.61,glass[i%4]);
      for(const b of [f.pewA,f.pewB])for(let j=0;j<4;j++){
        const z=b.z+(j-1.5)*1.33;
        box(b.w,.115,.39,b.x,.47,z,oak);
        box(b.w,.36,.081,b.x,.69,z+.19,oak);
        for(const dd of [-1,1])box(.12,.6,.48,b.x+dd*(b.w/2-.07),.33,z,grey);
      }
      for(const b of [f.candlesA,f.candlesB]){
        table(b,.81);
        for(let j=0;j<5;j++)candle(b.x+(j-2)*.2,.875,b.z,j);
      }
      table(f.lectern,.96,oak);prop('openJournal',.62,f.lectern.x,1.024,f.lectern.z);
    }else{
      const b=f.bellFrame;
      for(const side of [-1,1])box(.21,3.67,.27,b.x+side*.87,1.87,b.z,oak);
      box(2.08,.22,.30,b.x,3.56,b.z,oak);
      cylinder(.30,.38,.60,b.x,2.89,b.z,brass);
      cylinder(.38,.61,.34,b.x,2.46,b.z,brass);
      cylinder(.60,.61,.086,b.x,2.27,b.z,brass);
      cylinder(.032,.038,1.76,b.x+.17,1.31,b.z-.03,gold);
      oval(.087,b.x,2.15,b.z,iron);
      table(f.workbench,.83);
      const coil=(x,y,z,r)=>mesh(new T.TorusGeometry(r,.036,6,14),gold,x,y,z,Math.PI/2);
      for(let j=0;j<4;j++)coil(f.workbench.x,.92+j*.032,f.workbench.z,.19+j*.028);
      for(let j=0;j<6;j++)coil(f.coils.x,.07+j*.033,f.coils.z,.32+j*.022);
      for(let j=0;j<3;j++)box(f.steps.w,.19+j*.14,.53,f.steps.x,(.19+j*.14)/2,f.steps.z+.50-j*.52,grey);
      arch(.4,3.34,rear,'#b0cec1');banner(2.76,3.3,rear+.09,accent);
    }
    return true;
  }
  const entry=medievalRoomStyle[id];
  if(!entry)return false;
  const {purpose}=entry,group=medievalPurposeGroup[purpose];
  arch(0,2.69,rear,'#abc2ba');
  if(group==='work'){
    const b=f.station;
    if(purpose==='smith'||purpose==='brass'){
      fire(b);
      prop('anvil',.81,f.bench.x,.84,f.bench.z-.52);table(f.bench,.77);
      for(let i=0;i<4;i++)box(.19,.088,.33,f.bench.x-.45+i*.29,.84,f.bench.z+.43,purpose==='brass'?brass:iron);
      prop('flint',.55,f.stock.x,.035,f.stock.z);
    }else{
      table(b,.72,oak);table(f.bench,.82);
      for(let j=0;j<4;j++)box(.23,.14,1.79,b.x+(j-1.5)*.32,.86,b.z,timberFor(j));
      prop(purpose==='sawyer'?'wood':'woodPlankStack',1.22,f.stock.x,0,f.stock.z);
      const pull=purpose==='cabinetmaker'?3:2;
      for(let j=0;j<pull;j++)box(.058,.063,.76,f.bench.x+(j-1)*.29,.897,f.bench.z+.52,iron);
    }
    shelf(f.rack,1.41);
    prop('crate',.69,f.rack.x,.52,f.rack.z);
  }else if(group==='home'){
    if(purpose==='hearth'){
      fire(f.hearth);table(f.bed,.74);table(f.table,.74);
      prop('mug',.40,f.bed.x,.804,f.bed.z);
      prop('mug',.40,f.table.x,.804,f.table.z);
    }else{
      mattress(f.bed,accent);fire(f.hearth);table(f.table,.73);
      if(purpose==='guest')prop('mug',.40,f.table.x,.80,f.table.z);
      else prop('flowers',.51,f.table.x,.795,f.table.z);
      if(purpose==='rowan')prop('openJournal',.44,f.table.x-.31,.80,f.table.z+.62);
    }
    prop('crate',.88,f.chest.x,0,f.chest.z);
    rug(1.41,2.74,0,.52,accent);
    banner(1.85,2.60,rear+.09,accent);
  }else if(group==='mill'){
    const h=f.hopper,g=f.wheel;
    disk(.76,g.x,1.23,g.z,oak);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      const lever=box(.087,1.31,.094,g.x,1.23,g.z+.072,gold);lever.rotation.z=a;
      box(.15,.16,.19,g.x+.79*Math.cos(a),1.23+.79*Math.sin(a),g.z+.018,grey);
    }
    table(h,.57,oak);
    cylinder(.59,.20,.71,h.x,1.50,h.z,oak);
    cylinder(.51,.51,.04,h.x,1.86,h.z,purpose==='grain'?gold:cream);
    for(const x of [-1,1])for(let j=0;j<3;j++){
      prop('sack',.60,f.bag.x+x*.34,0,f.bag.z+(j-1)*.60);
    }
    table(f.bench,.72);
    prop('barrel',.76,f.bench.x,0,f.bench.z);
  }else if(group==='study'){
    table(f.desk,.82);books(f.shelves,purpose==='archive'?12:9);table(f.instrument,.77);
    if(['maps','trail'].includes(purpose))map(f.desk,.893);
    else prop('openJournal',.61,f.desk.x,.889,f.desk.z,.21);
    const b=f.instrument;
    if(purpose==='stars'||purpose==='weather'){
      cylinder(.075,.13,.48,b.x,1.06,b.z,oak);
      if(purpose==='stars'){
        mesh(new T.CylinderGeometry(.126,.075,.83,12),brass,b.x,1.34,b.z,Math.PI*.35);
        oval(.10,b.x,1.53,b.z+.36,iron);
      }else{
        box(.69,.049,.054,b.x,1.32,b.z,brass);
        box(.05,.05,.61,b.x,1.32,b.z,brass);
        for(const sign of [-1,1])oval(.077,b.x+sign*.32,1.40,b.z,accent);
      }
    }else if(purpose==='maps'||purpose==='trail'){
      map(b,.84,true);
      banner(-1.85,2.79,rear+.09,accent);
    }else{
      prop('openJournal',.50,b.x,.84,b.z);candle(b.x+.35,.84,b.z+.26,1);
    }
    prop('crate',.71,f.chest.x,0,f.chest.z);
    rug(1.20,2.25,0,.52,accent);
  }else if(group==='commerce'){
    table(f.counter,.91,oak);table(f.table,.75);shelf(f.stock,1.69);
    const b=f.counter;
    if(purpose==='scale'){
      cylinder(.055,.095,.49,b.x,1.22,b.z,brass);
      box(1.18,.065,.072,b.x,1.47,b.z,brass);
      for(const side of [-1,1]){
        cylinder(.022,.022,.27,b.x+side*.49,1.31,b.z,iron);
        cylinder(.20,.15,.063,b.x+side*.49,1.15,b.z,brass);
      }
    }else if(purpose==='ledger'){
      prop('openJournal',.61,b.x,.974,b.z);
      for(let j=0;j<3;j++)cylinder(.073,.073,.056,b.x-.22+j*.21,1.02,b.z+.51,brass);
    }else{
      prop('berryBasket',.63,b.x,.975,b.z+.31);
      prop('sack',.58,b.x,.975,b.z-.59);
    }
    for(let i=0;i<4;i++)prop(i%2?'crate':'sack',.46,f.stock.x+(i-1.5)*.39,.53,f.stock.z);
    prop('crate',.93,f.chest.x,0,f.chest.z);
    prop('openJournal',.47,f.table.x,.815,f.table.z);
  }else{
    const b=f.counter;
    table(b,.83);shelf(f.shelves,1.66);table(f.bench,.43);
    for(let j=0;j<8;j++)bottle(f.shelves.x+(j-3.5)*.22,1.47,f.shelves.z,j);
    if(purpose==='laundry'){
      table(f.bed,.39);
      cylinder(.51,.42,.40,f.bed.x,.66,f.bed.z,oak);
      cylinder(.46,.46,.031,f.bed.x,.87,f.bed.z,'#79a9aa');
      for(let j=0;j<3;j++)box(.41,.07,.51,b.x,.91+j*.060,b.z,[cream,lichen,accent][j]);
    }else if(purpose==='herbs'){
      table(f.bed,.74);
      prop('flowers',.64,f.bed.x,.805,f.bed.z);mortar(b);
      prop('berryBasket',.59,b.x,.89,b.z+.55);
    }else{
      mattress(f.bed,accent);mortar(b);
      prop('flowers',.50,b.x,.895,b.z+.52);
    }
  }
  return true;
}
const timberFor=j=>['#b48962','#ad8158','#ac7950','#c59b68'][j%4];
