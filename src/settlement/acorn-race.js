import {showDuration} from './town-shows.js';

export const acornRaceId='acorn-roll';
const lanes=[-.49,.49], start=-.77, finish=.88, board=.077;
const lines=[
  [[4,0],[8,.31],[12,.59],[15,.73],[18.35,.90],[20.2,1]],
  [[4.65,0],[8,.15],[12,.39],[15,.60],[18.35,1],[20.2,1]],
];
const turnTimes=[20.2,18.35];
const radius=.226;
const ease=u=>u*u*(3-2*u);
const ratio=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));

// Monotone bounded Hermite interpolation: each lane accelerates without
// stopping at every story beat, rewinding, or overshooting the finish.
function progress(index,age){
  const line=lines[index];
  if(age<=line[0][0])return 0;
  const slopes=line.slice(1).map(([t,p],i)=>(p-line[i][1])/(t-line[i][0]));
  const tangent=i=>i===0||i===line.length-1||slopes[i]===0?0:
    2*slopes[i-1]*slopes[i]/(slopes[i-1]+slopes[i]);
  for(let i=0;i<line.length-1;i++){
    const [t0,p0]=line[i], [t1,p1]=line[i+1];
    if(age>t1)continue;
    const u=(age-t0)/(t1-t0), q=u*u, c=q*u;
    return (2*c-3*q+1)*p0+(c-2*q+u)*(t1-t0)*tangent(i)
      +(-2*c+3*q)*p1+(c-q)*(t1-t0)*tangent(i+1);
  }
  return 1;
}
export function acornRacePose(index,age,still){
  if(still)age=11.2;
  const p=progress(index,age);
  return {x:lanes[index],z:start+(finish-start)*p,
    roll:(finish-start)*p/radius,arrived:age>=turnTimes[index],board};
}
export function acornRacer(index,age,still){
  if(still)age=11.2;
  if(index===2){
    const t=ease(ratio(age,1.7,3.9)), leave=ease(ratio(age,24,27.2));
    return {x:1.37+.19*(1-t+leave),z:-.91+.18*(1-t)-.10*leave,facing:-1.04-.41*t+1.5*leave,visible:age>=1.7&&age<27.2,
      action:still?'idle':t<1||leave>0?'walk':age>=18.35&&age<22.55?'cheer':'idle',time:still?.45:age>=18.35&&age<22.55?age-18.35:age,press:null};
  }
  const race=acornRacePose(index,age,still);
  const sign=index?1:-1, entry=.3+index*.57;
  const t=ease(ratio(age,entry,entry+1.92)), leave=ease(ratio(age,24.4-index*.55,27.16-index*.42));
  const release=ease(ratio(age,turnTimes[index]-.08,turnTimes[index]+.5));
  const racing=age>lines[index][0][0]&&age<turnTimes[index];
  const celebrate=age>=turnTimes[index]+.36&&age<23.65;
  return {
    x:race.x+sign*(.44+.31*(1-t+leave)),
    z:race.z-.16-.25*(1-t)+.34*leave,
    facing:-sign*(.32+.59*t)*(1-release)+sign*1.25*leave,
    action:still?'idle':t<1||leave>0?'walk':celebrate?'cheer':racing?'walk':'idle',
    time:still?.45:celebrate?age-(turnTimes[index]+.36):racing?age*(index?.67:.60):age,
    visible:age>=entry&&age<Math.min(showDuration,27.48-index*.40),
    press:t===1&&release<1?{x:race.x+sign*.15,z:race.z-.08,reach:1-release,hand:index?'r':'l'}:null,
  };
}

export function dressAcornRace({stage,set,track,roll}){
  const wood='#996243', plank='#bc8050', deep='#553939', cream='#fff3ce', red='#de785a', green='#64a48d', gold='#efbc64';
  stage(p=>{
    for(const [i,x] of lanes.entries()){
      p.box(wood,x,.026,.04,.40,.052,2.34);
      for(let j=0;j<11;j++)p.box(j%2?'#d6a674':plank,x,.061,(j-5)*.207+.073,.36,.027,.201);
      for(const s of [-1,1]){
        p.beam(i?green:red,[x+s*.205,.085,-1.106],[x+s*.205,.085,1.172],.025);
        for(const z of [-1.08,1.14])p.ball(cream,x+s*.205,.088,z,.030);
      }
      for(let j=0;j<4;j++)for(let r=0;r<2;r++)
        p.box((r+j)%2?deep:cream,x+(j-1.5)*.079,.075,finish+(r-.5)*.073,.079,.005,.072);
    }
    // The thin finish line and airy bunting leave the acorns and racers visible.
    for(const x of [-.77,.77]){
      p.cup(wood,x,.45,1.24,.034,.055,.9,8);p.ball(gold,x,.93,1.24,.063);
    }
    p.beam(wood,[-.79,.87,1.24],[.79,.87,1.24],.016);
    for(let i=0;i<7;i++){
      const x=(i-3)*.209;
      p.face([red,cream,green][i%3],[x-.087,.87,1.239],[x+.087,.87,1.239],[x+.042,.69,1.241]);
    }
  });
  for(const [i,x] of lanes.entries()){
    const nut=set(x,0,0,p=>{
      p.ball(i?'#cc8642':'#ab633d',0,.012,0,.181,.211,.170);
      p.ball(i?'#e7a650':'#cb8954',0,-.050,.031,.169,.154,.149);
      p.ball(plank,0,-.171,0,.061,.058,.066);
      p.cup(i?'#695246':'#7d4838',0,.155,0,.167,.200,.121,12);
      p.ball(i?'#8e7456':'#a86742',0,.208,0,.159,.050,.159);
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5;
        p.ball(i?'#ad8d67':'#b97b51',.175*Math.cos(a),.172,.175*Math.sin(a),.030,.036,.031);
      }
      p.beam(wood,[0,.231,0],[.041,.303,.02],.028);
    });
    roll(nut,i);
    for(let n=0;n<3;n++){
      const flag=set(x,0,1.10,p=>{
        p.face(n===1?cream:gold,[-.047,0,0],[.043,.017,0],[.004,.112,.008]);
      });
      track(flag,(m,t,age,still)=>{
        const q=(age-turnTimes[i])/.92;
        m.visible=!still&&q>=0&&q<1;
        if(m.visible){
          m.position.set(x+(n-1)*q*.33,.36+q*.73,1.11+q*.11);
          m.rotation.z=(n-1)*q*1.2;m.scale.setScalar(Math.sin(q*Math.PI)*1.8);
        }
      });
    }
  }
}
