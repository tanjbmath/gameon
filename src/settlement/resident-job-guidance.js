const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function jobStageLift(t){return t.handoff?1.42:t.weedId?.9:t.classSeat?t.indoor?.9:1.45:t.tool==='tool'?1.05:t.tool==='pickaxe'?.82:t.tool==='handSaw'?.82:.95;}
export function jobStageArt(t){
  if(!t)return '';
  if(t.handoff)return !t.recipient||t.recipient.startsWith('visitor-desk-')?'handoff':'';
  if(t.classSeat)return '';
  if(t.weedId||t.tool==='tool'||t.tool==='pickaxe')return '';
  if(t.tool==='handSaw')return 'saw';if(t.station==='report')return 'report';
  if(t.id==='sweep')return t.index<2?'leaves':'leafBasket';
  if(t.district==='industry')return t.id==='mine'?'stoneCrate':'timber';
  if(t.district==='residential')return 'boards';
  if(t.district==='agriculture')return t.label==='Gather barley'||t.label==='Choose ripe heads'?'barley':'sacks';
  if(t.district==='entertainment')return /Hang|Raise|Check/.test(t.label)?'flag':'bunting';
  if(t.district==='education')return 'books';
  if(t.district==='commerce')return 'crate';
  if(t.district==='environment')return /Fill|Water/.test(t.label)?'bucket':/Check|Dig/.test(t.label)?'soil':'seedlings';
  if(t.district==='healthcare')return 'supplies';
  if(t.district==='watch')return 'post';return 'report';
}
export function jobMarkerLabel(t){
  if(t.handoff)return t.recipient?'Hand in here':'Meet the lead';
  if(t.weedId)return 'Weed '+(t.index+1)+'/3';
  if(t.classSeat)return t.indoor?'Sit here':'School door';
  if(t.id==='sweep')return t.index<2?'Sweep here':'Leaf basket';
  if(t.id==='chop'&&t.index<3)return 'Chop '+(t.index+1)+'/3';
  if(t.id==='mine'&&t.index<3)return 'Mine '+(t.index+1)+'/3';
  return ({saw:'Saw here',stoneCrate:'Pack stone',barley:'Barley',sacks:'Farm sacks',flag:'Fair flag',bunting:'Fair supplies',books:'Books',crate:'Delivery crate',bucket:'Water bucket',soil:'Soil patch',seedlings:'Seedlings',supplies:'Care supplies',post:'Patrol post',boards:'Boards',timber:'Timber',report:'Write report'})[jobStageArt(t)]??'Work here';
}
export function jobFocusProjection(t,eye,project){
  if(!t||!eye||!project)return null;const p=t.focus;
  if(gap(p,eye)<.15)return null;
  if((p.x-eye.x)*Math.sin(eye.yaw)+(p.z-eye.z)*Math.cos(eye.yaw)<=.08)return null;
  const a=project(p.x,p.z,jobStageLift(t));return a?.visible?a:null;
}
export function jobActionCandidate(t,eye,project){
 const at=jobFocusProjection(t,eye,project);
 return at&&Math.hypot(at.nx,at.ny)<=.88?{point:t.focus,lift:jobStageLift(t),at}:null;
}
export function makeJobRoute(){
 let key='',last=-Infinity,navRef=null,path=null;
 return (t,eye,nav,now=performance.now())=>{
  if(!t||!eye||!nav){key='';path=null;return null;}
  const stamp=t.id+':'+t.index+':'+(t.indoor?1:0)+':'+Math.round(t.stand.x*4)+':'+Math.round(t.stand.z*4);
  if(stamp!==key||nav!==navRef||now-last>=600){key=stamp;navRef=nav;last=now;path=gap(eye,t.stand)>1.1&&!nav.lineClear(eye,t.stand)?nav.route?.(eye,t.stand)??null:null;}
  return path?.find(p=>gap(p,eye)>1.15)??t.stand;
 };
}
export function jobGuideText(t,eye,next,ready){
 const progress=(t.index+1)+'/'+t.total,dist=gap(eye,t.stand);
 const point=dist<=1.55?t.focus:next??t.stand;
 const theta=Math.atan2(point.x-eye.x,point.z-eye.z)-eye.yaw;
 const arrow=['↑','↗','→','↘','↓','↙','←','↖'][((Math.round(theta/(Math.PI/4))%8)+8)%8];
 if(t.handoff&&!t.recipient&&dist<=1.75)return progress+' · Wait for the lead';
 if(t.classSeat&&!t.indoor&&dist<=1.75)return progress+' · '+arrow+' Open school door';
 if(ready)return progress+' · '+t.label;
 return progress+' · '+arrow+' '+(dist<=1.55?'Look at marker':jobMarkerLabel(t)+' · '+Math.ceil(dist)+' m');
}
export function paintJobMarker(pin,t,eye,nav,project,next,guide){
 if(!pin)return;
 const direct=t&&eye&&nav&&nav.lineClear(eye,t.stand);
 let at=direct&&gap(eye,t.focus)<25?jobFocusProjection(t,eye,project):null;
 let label=t?jobMarkerLabel(t):'';
 if(!at&&t&&next&&eye&&gap(eye,next)>1.2&&gap(eye,next)<25&&nav.lineClear(eye,next)){
   const a=project(next.x,next.z,.7);if(a?.visible){at=a;label='This way';}
 }
 if(!at?.visible){pin.hidden=true;return;}
 const bottom=guide?.getBoundingClientRect().bottom??0;
 const root=pin.parentElement?.getBoundingClientRect();
 const okay=at?.visible&&at.y>bottom-(root?.top??0)+26&&at.y<(root?.height??Infinity)-65&&at.x>40&&at.x<(root?.width??Infinity)-40;
 pin.hidden=!okay;if(!okay)return;
 if(pin.textContent!==label)pin.textContent=label;
 pin.style.translate=Math.round(at.x)+'px '+Math.round(at.y)+'px';
}
