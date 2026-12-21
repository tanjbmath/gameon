import {canHandOver,parcelResident,parcelStop} from './town-favor.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value;};

export function createParcelHUD({state,village,hero,view,$,take,deliver}){
  const guide=$('#parcel-guide'), label=$('#parcel-guide-text'), arrow=$('#parcel-arrow'),
    pin=$('#parcel-pin'), action=$('#parcel-action'), line=$('#parcel-line'), button=action.querySelector('button');
  let navUsed=null,route=null,nextRefresh=0,nextScan=0,nearby=null,finishedUntil=0,hintUntil=0;
  function reset(){
    navUsed=null;route=null;nextRefresh=0;nextScan=0;nearby=null;finishedUntil=0;hintUntil=0;
    guide.hidden=pin.hidden=action.hidden=true;
  }
  function present(value,caption,verb){
    guide.hidden=!value;
    text(label,value||'');
    action.hidden=!verb;
    if(verb){text(line,caption);text(button,verb);}
  }
  function mark(eye,nav,point,lift){
    pin.hidden=true;
    if(!point)return;
    const dx=point.x-eye.x,dz=point.z-eye.z;
    if(dx*Math.sin(eye.yaw)+dz*Math.cos(eye.yaw)<=0||distance(eye,point)>16||!nav.lineClear(eye,point))return;
    const projected=view.project(point.x,point.z,lift);
    if(!projected?.visible)return;
    pin.hidden=false;
    pin.style.transform=`translate(${Math.round(projected.x)}px,${Math.round(projected.y)}px) translate(-50%,-50%)`;
  }
  function sync(now=performance.now(),quiet=false){
    const eye=hero.pose,nav=hero.navigation;
    if(!eye||!nav)return;
    const stage=state.realm.parcelFavor?.stage;
    arrow.hidden=true;
    if(stage==='done'){
      present(now<finishedUntil?'Parcel delivered. Thank you!':'');
      pin.hidden=true;return;
    }
    if(stage==='carrying'){
      if(nav!==navUsed||now>=nextRefresh){
        navUsed=nav;nextRefresh=now+650;
        route=parcelStop(state,eye,nav);
      }
      if(!route){
        present('Market path blocked. Try again after the road clears.');
        pin.hidden=true;return;
      }
      const at=route.point,close=canHandOver(eye,at,nav);
      mark(eye,nav,at,1.7);
      present('Parcel → Coppercross Market','You’ve reached the market.',close?'Hand over parcel':null);
      if(!close){
        const ahead=route.path.find(p=>distance(eye,p)>1.25)??at;
        arrow.hidden=false;
        arrow.style.rotate=(eye.yaw-Math.atan2(ahead.x-eye.x,ahead.z-eye.z))+'rad';
      }
      return;
    }
    if(now>=nextScan){
      nextScan=now+130;
      nearby=parcelResident({state,village,eye,nav,range:11});
    }
    const close=nearby&&distance(eye,nearby)<2.45&&nav.lineClear(eye,nearby);
    mark(eye,nav,close ? null : nearby,1.72);
    present(now<hintUntil?'No clear path to the market yet.':'',
      close?`${state.realm.people[nearby.id]?.name??nearby.name}: Could you take this to the market?`:'',
      close&&!quiet?'Take parcel':null);
  }
  function interact(){
    const eye=hero.pose,nav=hero.navigation;
    if(!eye||!nav)return;
    if(state.realm.parcelFavor?.stage==='carrying'){
      const current=parcelStop(state,eye,nav);
      if(canHandOver(eye,current?.point,nav)&&deliver(current.point)){
        finishedUntil=performance.now()+3500;
      }
    }else{
      // Re-check on the press: a resident may have moved or gone inside.
      const resident=parcelResident({state,village,eye,nav});
      if(resident&&resident.id===nearby?.id){
        if(parcelStop(state,eye,nav))take(resident.id);
        else hintUntil=performance.now()+3000;
      }
    }
    nextRefresh=0;nextScan=0;sync();
  }
  return {reset,sync,interact};
}
