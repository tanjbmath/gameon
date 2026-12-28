import {restaurantLayout,restaurantPublic} from './resident-restaurant.js';
import {roomSeats,publicSeats,homeSeats} from './resident-seating.js';
import {residentLookDefaults} from './resident-profile.js';
import {nickname,readVisitName,saveVisitName} from './realm-coop-name.js';
import {resolveSharedRoom} from './realm-coop-rooms.js';
import {heroGround,heroLayoutKey} from './hero-pov.js';
import {createRealmCoop} from './realm-coop-network.js';
import {acceptedGuestPose,guestDoorTransition,guestHero,playerPose,readWalkPose,returnGuestToStreet,sharedTownFrame,spawnWalkGuest} from './realm-coop-protocol.js';

export function mountRealmCoopHost({button,additionalButtons=[],dialog,statusNote,marker,view,state,restaurant,village,hostEye,hostHero,isRunning}){
  const el=id=>dialog.querySelector('#'+id),buttons=[button,...additionalButtons];
  let remote=null,guest=null,nav=null,lastGuest=0,lastCorrect=0,lastHost='',lastHostSent=0;
  let hostName=readVisitName(),guestName='',guestLook=residentLookDefaults;
  const guestAvatar=pose=>({...pose,hero:guest,...(guest==='resident'?{look:guestLook}:{})});
  el('coop-host-name').value=hostName;
  let street=null,lastDoor=-Infinity,guestRoom=null;
  let layout='',lastNavCheck=0,message='',lastWaiter=-Infinity,waiterToken='';
  function navigate(now){
    if(nav&&now-lastNavCheck<300)return nav;
    lastNavCheck=now;
    const signature=heroLayoutKey(state);
    if(!nav||layout!==signature){layout=signature;nav=heroGround(state);}
    return nav;
  }
  function refresh(){
    const {stage,code}=session.status();
    const texts={idle:message||'Invite one friend to walk around your town.',connecting:'Opening a private room…',
      'connecting-guest':'Connecting a guest…',handshake:'Connecting a guest…',declining:'Declining the request…',
      hosting:message||'Share this code with a friend.',approval:guestName?guestName+' wants to visit.':'A friend wants to visit.',
      connected:(guestName||'Your guest')+' is visiting. Choose Walk in first person to join them.'};
    el('coop-state').textContent=texts[stage]??'';
    el('coop-code').textContent=stage==='hosting'||stage==='approval'||stage==='connected'?code:'';
    el('coop-code').hidden=!el('coop-code').textContent;
    el('coop-name-field').hidden=stage!=='idle';
    el('coop-host-start').hidden=stage!=='idle';
    el('coop-host-stop').hidden=stage==='idle';
    el('coop-join').hidden=stage!=='idle';
    el('coop-copy').hidden=el('coop-code').hidden;
    el('coop-approve').hidden=stage!=='approval';
    for(const control of buttons){
      control.classList.toggle('coop-pending',stage==='approval');
      control.setAttribute('aria-label',stage==='approval'?'Co-op: visit request waiting':'Co-op');
      control.title=stage==='approval'?'A friend wants to visit':'Co-op';
    }
    statusNote.textContent=stage==='approval'?'A friend wants to visit':stage==='connected'?'Guest visiting':'';
    statusNote.hidden=!statusNote.textContent;
  }
  const session=createRealmCoop({
    status:refresh,
    requested(name,look){guestName=name;guestLook=look??residentLookDefaults;marker.textContent=guestName||'Guest';},
    ended(role,reason){
      guestName='';marker.textContent='Guest';
      restaurant?.leaveWaiter(state.time);remote=guest=street=guestRoom=null;view.setCoopAvatar(null);marker.hidden=true;message=reason||'';refresh();
    },
    admit(){
      const path=navigate(performance.now());
      waiterToken=crypto.randomUUID();lastWaiter=-Infinity;
      guest=guestHero(hostHero());
      remote=spawnWalkGuest(path);lastGuest=performance.now();lastCorrect=0;lastDoor=-Infinity;
      lastHost='';lastHostSent=0;
      view.setCoopAvatar(guestAvatar(remote));
      return {guest,spawn:remote,...(hostName?{name:hostName}:{})};
    },
    scene:()=>({...sharedTownFrame(state,village,isRunning(),navigate(performance.now())),...(restaurant?{restaurant:restaurantPublic(restaurant)}:{})}),
    tick(now){
      const path=navigate(now);
      const k=restaurantLayout(state)?.kitchen;if(restaurant?.waiter&&(!k||!remote||remote.space||Math.hypot(remote.x-k.x,remote.z-k.z)>12))restaurant.leaveWaiter(state.time);
      if(remote?.space){
        const shared=resolveSharedRoom(state,remote.space),site=shared?.site;
        if(!site||!guestRoom||!shared.nav.clear(remote)||site.x!==guestRoom.x||site.z!==guestRoom.z||site.angle!==guestRoom.angle){
          ({pose:remote,street}=returnGuestToStreet(street,path));guestRoom=null;lastGuest=now;
          view.setCoopAvatar(guestAvatar(remote));session.adjust({pose:remote});
        }
      }
      if(remote&&!remote.space&&!path.clear(remote)){
        const old=remote;
        remote={...old,...path.project(old),moving:false};delete remote.footY;delete remote.grounded;delete remote.climbing;
        view.setCoopAvatar(guestAvatar(remote));session.adjust({pose:remote});
      }
      if(remote?.seat){
        const room=remote.space?resolveSharedRoom(state,remote.space):null;
        const seats=room?room.space==='host-home'?homeSeats(state,'interior'):roomSeats(room.room,room.space==='cottage'?'rowan':room.key):publicSeats(state).concat(homeSeats(state,'garden'),view.nearbyPublicSeats(remote));
        if(!seats.some(p=>Math.hypot(p.x-remote.seat.x,p.z-remote.seat.z)<.05&&Math.abs(p.h-remote.seat.h)<.06)){
          remote={...remote,moving:false};delete remote.seat;lastGuest=now;view.setCoopAvatar(guestAvatar(remote));session.adjust({pose:remote});
        }
      }
      const pose=hostEye();
      const clean=playerPose(pose,pose?.moving,pose?.space);
      const data=clean?{...clean,hero:pose.id,...(pose.look?{look:pose.look}:{})}:null;
      const json=JSON.stringify(data);
      if((json!==lastHost||now-lastHostSent>1700)&&session.pose({avatar:data})){lastHost=json;lastHostSent=now;}
    },
    pose(payload,now){
      const packet=readWalkPose(payload.avatar),path=navigate(now);
      if(!packet||!guest||!remote)return;
      const localRoom=remote.space?resolveSharedRoom(state,remote.space):null;
      const seats=packet.seat?(localRoom?localRoom.space==='host-home'?homeSeats(state,'interior'):roomSeats(localRoom.room,localRoom.space==='cottage'?'rowan':localRoom.key):publicSeats(state).concat(homeSeats(state,'garden'),view.nearbyPublicSeats(remote))):[];
      const next=acceptedGuestPose(packet,remote,(now-lastGuest)/1000,localRoom?.nav??path,seats);
      if(!next){
        if(now-lastCorrect>400){lastCorrect=now;session.adjust({pose:remote});}
        return;
      }
      remote=next;lastGuest=now;view.setCoopAvatar(guestAvatar(remote));
    },
    restaurant(payload,now){
      if(!restaurant||!guest||!remote||now-lastWaiter<300||!Number.isSafeInteger(payload.request)||payload.request<1||!['waiter-join','waiter-pickup','waiter-deliver','waiter-leave'].includes(payload.action))return;
      lastWaiter=now;
      const result=restaurant.waiterAction(payload.action,state.time,remote,navigate(now));
      session.restaurantResult({request:payload.request,message:result?.message??'Move closer to the right station.',frame:restaurantPublic(restaurant),...(result?.wage?{receipt:waiterToken+':'+result.order}:{})});
      view.invalidate();
    },
    door(payload,now){
      if(!guest||!remote||!Number.isSafeInteger(payload.request)||payload.request<1)return;
      const next=now-lastDoor>350?guestDoorTransition(state,remote,navigate(now),street,payload,view.hasTownDoor):null;
      lastDoor=now;
      if(next){
        ({pose:remote,street}=next);lastGuest=now;
        guestRoom=remote.space?{...resolveSharedRoom(state,remote.space)?.site}:null;
        view.setCoopAvatar(guestAvatar(remote));
      }
      session.adjust({pose:remote,request:payload.request,opened:!!next});
    },
  });
  for(const control of buttons)control.addEventListener('click',()=>{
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
    visitActive:()=>session.status().stage==='connected',
    draw(eye){
      const point=view.coopPoint();
      const near=remote&&eye&&point&&Math.hypot(eye.x-point.x,eye.z-point.z)<18&&eye.space===point.space&&(eye.space?resolveSharedRoom(state,eye.space)?.nav:navigate(performance.now()))?.lineClear(eye,point);
      const at=near?view.projectPOV(point.x,point.z,2.02+(Number.isFinite(point.footY)&&!point.space?point.footY-view.homeTerrainHeight(point.x,point.z):0)):null;
      marker.hidden=!at?.visible;
      if(!marker.hidden)marker.style.translate='calc('+Math.round(at.x)+'px - 50%) '+Math.round(at.y)+'px';
    }
  };
}
