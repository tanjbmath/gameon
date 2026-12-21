import {nickname,readVisitName,saveVisitName} from './realm-coop-name.js';
import {availableCottage,cottageNavigation} from './cottage-visit.js';
import {heroGround} from './hero-pov.js';
import {createRealmCoop} from './realm-coop-network.js';
import {acceptedGuestPose,guestDoorTransition,guestHero,playerPose,readWalkPose,sharedTownFrame,spawnWalkGuest} from './realm-coop-protocol.js';

export function mountRealmCoopHost({button,dialog,statusNote,marker,view,state,village,hostEye,hostHero,isRunning}){
  const el=id=>dialog.querySelector('#'+id);
  let remote=null,guest=null,nav=null,lastGuest=0,lastCorrect=0,lastHost='',lastHostSent=0;
  let hostName=readVisitName(),guestName='';
  el('coop-host-name').value=hostName;
  let street=null,lastDoor=-Infinity;
  let layout='',lastNavCheck=0,message='';
  function navigate(now){
    if(nav&&now-lastNavCheck<300)return nav;
    lastNavCheck=now;
    const signature=JSON.stringify([state.ownedPlots,state.buildings.map(p=>[p.id,p.kind,p.x,p.z,p.angle]),
      state.jobs.filter(j=>!j.upgrade).map(j=>j.pose),state.realm.castle?.cursor,state.realm.castle?.openings]);
    if(!nav||layout!==signature){layout=signature;nav=heroGround(state);}
    return nav;
  }
  function refresh(){
    const {stage,code}=session.status();
    const texts={idle:message||'Invite one friend to walk around your town.',connecting:'Opening a private room…',
      'connecting-guest':'Connecting a guest…',handshake:'Connecting a guest…',declining:'Declining the request…',
      hosting:message||'Share this code with a friend.',approval:guestName?guestName+' wants to visit.':'A friend wants to visit.',
      connected:(guestName||'Your guest')+' is visiting. Open Heroes to walk together.'};
    el('coop-state').textContent=texts[stage]??'';
    el('coop-code').textContent=stage==='hosting'||stage==='approval'||stage==='connected'?code:'';
    el('coop-code').hidden=!el('coop-code').textContent;
    el('coop-name-field').hidden=stage!=='idle';
    el('coop-host-start').hidden=stage!=='idle';
    el('coop-host-stop').hidden=stage==='idle';
    el('coop-join').hidden=stage!=='idle';
    el('coop-copy').hidden=el('coop-code').hidden;
    el('coop-approve').hidden=stage!=='approval';
    button.classList.toggle('coop-pending',stage==='approval');
    button.setAttribute('aria-label',stage==='approval'?'Co-op: visit request waiting':'Co-op');
    button.title=stage==='approval'?'A friend wants to visit':'Co-op';
    statusNote.textContent=stage==='approval'?'A friend wants to visit':stage==='connected'?'Guest visiting':'';
    statusNote.hidden=!statusNote.textContent;
  }
  const session=createRealmCoop({
    status:refresh,
    requested(name){guestName=name;marker.textContent=guestName||'Guest';},
    ended(role,reason){
      guestName='';marker.textContent='Guest';
      remote=guest=street=null;view.setCoopAvatar(null);marker.hidden=true;message=reason||'';refresh();
    },
    admit(){
      const path=navigate(performance.now());
      guest=guestHero(hostHero());
      remote=spawnWalkGuest(path);lastGuest=performance.now();lastCorrect=0;lastDoor=-Infinity;
      lastHost='';lastHostSent=0;
      view.setCoopAvatar({...remote,hero:guest});
      return {guest,spawn:remote,...(hostName?{name:hostName}:{})};
    },
    scene:()=>sharedTownFrame(state,village,isRunning()),
    tick(now){
      const path=navigate(now);
      if(remote?.space==='cottage'&&!availableCottage(state)){
        remote=street?{...street,...path.project(street),moving:false}:spawnWalkGuest(path);street=null;
        view.setCoopAvatar({...remote,hero:guest});session.adjust({pose:remote});
      }
      if(remote&&!remote.space&&!path.clear(remote)){
        const old=remote;
        remote={...old,...path.project(old),moving:false};
        view.setCoopAvatar({...remote,hero:guest});session.adjust({pose:remote});
      }
      const pose=hostEye();
      const clean=playerPose(pose,pose?.moving,pose?.space);
      const data=clean?{...clean,hero:pose.id}:null;
      const json=JSON.stringify(data);
      if((json!==lastHost||now-lastHostSent>1700)&&session.pose({avatar:data})){lastHost=json;lastHostSent=now;}
    },
    pose(payload,now){
      const packet=readWalkPose(payload.avatar),path=navigate(now);
      if(!packet||!guest||!remote)return;
      const next=acceptedGuestPose(packet,remote,(now-lastGuest)/1000,remote.space==='cottage'?cottageNavigation:path);
      if(!next){
        if(now-lastCorrect>400){lastCorrect=now;session.adjust({pose:remote});}
        return;
      }
      remote=next;lastGuest=now;view.setCoopAvatar({...remote,hero:guest});
    },
    door(payload,now){
      if(!guest||!remote||!Number.isSafeInteger(payload.request)||payload.request<1)return;
      const next=now-lastDoor>350?guestDoorTransition(state,remote,navigate(now),street,payload):null;
      lastDoor=now;
      if(next){
        ({pose:remote,street}=next);lastGuest=now;
        view.setCoopAvatar({...remote,hero:guest});
      }
      session.adjust({pose:remote,request:payload.request,opened:!!next});
    },
  });
  button.addEventListener('click',()=>{
    if(!dialog.open)dialog.showModal();
    refresh();
  });
  el('coop-close').onclick=()=>dialog.close();
  el('coop-host-start').onclick=()=>{
    hostName=saveVisitName(el('coop-host-name').value);el('coop-host-name').value=hostName;
    message='';void session.host();
  };
  el('coop-host-stop').onclick=()=>session.stop('The visit is closed.');
  el('coop-accept').onclick=()=>{if(session.approve(true))dialog.close();};
  el('coop-decline').onclick=()=>session.approve(false);
  el('coop-join').onclick=()=>{
    const url=new URL(location.href);
    url.search='';url.hash='';url.searchParams.set('coop','visit');location.assign(url);
  };
  el('coop-copy').onclick=async()=>{
    const code=session.status().code;
    if(!code)return;
    const url=new URL(location.href);
    url.search='';url.hash='';url.searchParams.set('coop','visit');url.searchParams.set('room',code);
    try{await navigator.clipboard.writeText(url.href);el('coop-state').textContent='Invite link copied.';}
    catch{el('coop-state').textContent='Share the room code shown above.';}
  };
  window.addEventListener('pagehide',()=>session.stop());
  refresh();
  return {
    draw(eye){
      const point=view.coopPoint();
      const near=remote&&eye&&point&&Math.hypot(eye.x-point.x,eye.z-point.z)<18&&eye.space===point.space&&(eye.space==='cottage'?cottageNavigation:navigate(performance.now())).lineClear(eye,point);
      const at=near?view.projectPOV(point.x,point.z,2.02):null;
      marker.hidden=!at?.visible;
      if(!marker.hidden)marker.style.translate='calc('+Math.round(at.x)+'px - 50%) '+Math.round(at.y)+'px';
    }
  };
}
