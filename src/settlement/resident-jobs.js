import {fernWeeds,fernWeedById,forageInReach,forageStage,readyFernWeeds,takeForageAction} from './resident-forage.js';
import {districtMeetingPost} from './resident-posts.js';
import {classRoundLength,classPassMark} from './resident-class.js';
import {sectors,workSites} from './definitions.js';
import {entrance} from './layout.js';
import {townDoorPoint} from './town-interiors.js';

const step=(label,spot,anchor,tool,carry=null)=>({label,spot,anchor,tool,carry});
const pass=(label,spot,anchor)=>({...step(label,spot,anchor),classSeat:true});
const job=(district,title,wage,deliverable,proof,steps)=>({district,title,wage,
  steps:[...steps,{handoff:true,deliverable,carry:proof}]});
const preferred=['moss','briar','poppy','pip','clover','saffron','fern','sage'];
const starterJobs=Object.freeze({
  chop:job('industry','Chop wood',8,'planks','woodPlankStack',[
    ...Array.from({length:3},()=>step('Chop wood','the timber tree',[workSites.chop.x+1.65,workSites.chop.z],'tool')),
    step('Saw logs into planks','the Woodcutters’ Shop','shop','handSaw','wood'),
  ]),
  mine:job('industry','Mine stone',10,'stone crate','crate',[
    ...Array.from({length:3},()=>step('Mine stone','the stone outcrop',[workSites.mine.x+2.77,workSites.mine.z],'pickaxe')),
    step('Sort and pack the stone','the stone sorting spot',[-11,-4.15],'crate','flint'),
  ]),
  sweep:job('residential','Sweep the doorsteps',7,'sweep report','openJournal',[
    step('Sweep doorstep','Greenroof Cottage','home-east','shovel'),step('Sweep doorstep','Rowan Cottage','home-west','shovel'),
    step('Gather the leaves','the leaf basket',[8,-4.05],'berryBasket'),
  ]),
  harvest:job('agriculture','Bring in the barley',9,'barley tally','openJournal',[
    step('Gather barley','the barley field','barley','sack'),step('Stack barley','the farm drop-off',[-7.8,5.9],'sack','sack'),
    step('Count the barley sacks','the farm drop-off',[-7.8,5.9],'openJournal'),
  ]),
  decorate:job('entertainment','Set up for the fair',8,'fair checklist','openJournal',[
    step('Pick up bunting','the fair supplies',[13.3,4.0],'crate'),
    step('Hang bunting','the pavilion','green','flagRed','crate'),
    step('Check the bunting','the pavilion','green','openJournal'),
  ]),
  books:job('education','Sort the schoolbooks',9,'sorted books','openJournal',[
    step('Collect schoolbooks','the Owlcrest schoolhouse','owlcrest-school','crate'),
    step('Sort the books','the reading drop-off',[15.8,-29.8],'crate','crate'),
    step('Tie the book bundle','the reading drop-off',[15.8,-29.8],'openJournal'),
  ]),
  classwork:job('education','Attend arithmetic class · Hard',12,'class sheet','openJournal',[
    pass('Sit at a classroom desk','the Owlcrest schoolhouse','owlcrest-school'),
  ]),
  stock:job('commerce','Restock the market',10,'stock tally','openJournal',[
    step('Pick up a crate','the delivery crates',[workSites.tradeCrates.x,workSites.tradeCrates.z+1.25],'crate'),
    step('Unpack the crate','Coppercross Market','coppercross-market','crate','crate'),
    step('Count the new stock','Coppercross Market','coppercross-market','openJournal'),
  ]),
  water:job('environment','Water the saplings',8,'garden report','openJournal',[
    step('Fill the watering bucket','the nursery','fernbank-nursery','bucket'),
    step('Water the saplings','the young trees',[workSites.saplings.x+1.7,workSites.saplings.z],'bucket','bucket'),
    step('Check the soil','the young trees',[workSites.saplings.x+1.2,workSites.saplings.z+1],'openJournal','bucket'),
  ]),
  weeding:{...job('environment','Pull weeds at Fernbank',8,'weed report','openJournal',[
    ...fernWeeds.map((n,i)=>({...step('Pull weed '+(i+1)+'/3','Fernbank weed patch',[n.x,n.z],null),weedId:n.id})),
    {...step('Write the weed report','the report bench',[40.6,1.15],'openJournal'),station:'report'},
  ]),solo:true},
  care:job('healthcare','Prepare care supplies',9,'care bundle','crate',[
    step('Collect clean supplies','Willowrest Clinic','willowrest-clinic','crate'),
    step('Sort the supplies','the care drop-off',[15.8,32.8],'crate','crate'),
    step('Pack the care bundle','the care drop-off',[15.8,32.8],'crate'),
  ]),
  patrol:job('watch','Walk the bridge patrol',10,'patrol report','openJournal',[
    step('Check the west post','the Westwatch trail marker',[-35.3,-.9]),
    step('Check the bridge','the bridge approach',[-31,-.55]),
    step('Log the bridge check','the bridge approach',[-31,-.55],'openJournal'),
  ]),
});
// Mastery commissions supplement starter jobs; old job IDs/indices stay fixed.
const commission=(level,district,title,wage,deliverable,proof,steps)=>({...job(district,title,wage,deliverable,proof,steps),level});
export const masteryJobs=Object.freeze({
  joineryOrder:commission(3,'industry','Fit a timber frame',24,'fitted frame','woodPlankStack',[
    step('Collect seasoned timber','the workshop','shop','wood','wood'),
    step('Saw the frame pieces','the workshop',[-11,-4.15],'handSaw','wood'),
    step('Fit the joints','the workbench',[-11,-4.15],'mallet','woodPlankStack'),
  ]),
  porchRepair:commission(3,'residential','Repair a porch',21,'repair checklist','openJournal',[
    step('Collect spare boards','Rowan Cottage','home-west','woodPlankStack','woodPlankStack'),
    step('Tap the boards into place','Greenroof Cottage','home-east','mallet','woodPlankStack'),
    step('Check the step','Greenroof Cottage','home-east','openJournal'),
  ]),
  seedReserve:commission(3,'agriculture','Save next season’s seed',23,'seed sacks','sack',[
    step('Choose ripe heads','the barley field','barley','sack','sack'),
    step('Sift the seed','the farm drop-off',[-7.8,5.9],'berryBasket','sack'),
    step('Tie the sacks','the farm drop-off',[-7.8,5.9],'sack','sack'),
  ]),
  stageShow:commission(3,'entertainment','Set a stage for the show',22,'stage checklist','openJournal',[
    step('Bring the stage props','the fair supplies',[13.3,4],'crate','crate'),
    step('Set the stage props','the pavilion','green','crate'),
    step('Raise the show flag','the pavilion','green','flagRed'),
  ]),
  readingKit:commission(3,'education','Build a reading kit',24,'reading kit','crate',[
    step('Collect books and labels','the schoolhouse','owlcrest-school','openJournal','crate'),
    step('Group the books by topic','the reading drop-off',[15.8,-29.8],'openJournal','crate'),
    step('Stamp the kit list','the reading drop-off',[15.8,-29.8],'openJournal','crate'),
  ]),
  tradeParcel:commission(3,'commerce','Prepare a trade shipment',25,'trade parcel','crate',[
    step('Collect the market order','Coppercross Market','coppercross-market','openJournal'),
    step('Pack the ordered goods','the delivery crates',[workSites.tradeCrates.x,workSites.tradeCrates.z+1.25],'crate','crate'),
    step('Seal the parcel','Coppercross Market','coppercross-market','mallet','crate'),
  ]),
  nurseryBeds:commission(3,'environment','Prepare a nursery bed',22,'seedling report','openJournal',[
    step('Bring the seedling tray','the nursery','fernbank-nursery','berryBasket','berryBasket'),
    step('Dig planting pockets','the young trees',[workSites.saplings.x+1.7,workSites.saplings.z],'shovel'),
    step('Water the planted bed','the young trees',[workSites.saplings.x+1.7,workSites.saplings.z],'bucket'),
  ]),
  clinicKits:commission(3,'healthcare','Assemble clinic kits',23,'clinic kits','crate',[
    step('Read the clinic list','Willowrest Clinic','willowrest-clinic','openJournal'),
    step('Pair up the clean supplies','the care drop-off',[15.8,32.8],'crate','crate'),
    step('Label the finished kits','the care drop-off',[15.8,32.8],'openJournal','crate'),
  ]),
  trailCheck:commission(3,'watch','Mark the safe trail',24,'trail chart','openJournal',[
    step('Collect trail flags','the Westwatch trail marker',[-35.3,-.9],'flagRed','flagRed'),
    step('Set the bridge flag','the bridge approach',[-31,-.55],'flagRed'),
    step('Record the clear route','the Westwatch trail marker',[-35.3,-.9],'openJournal'),
  ]),
});
// Higher commissions reuse familiar stations but add a distinct planning,
// quality or delivery step. Every completed commission still earns one credit.
const masteryTiers={
  joineryOrder:[
    ['Square a door frame','Mark the cut lines','Check the frame corners','Tie the finished frame'],
    ['Build a market stall frame','Read the stall plan','Check all four joints','Bundle the numbered frame'],
    ['Prepare festival timber frames','Lay out the frame plan','Check the matching braces','Bundle the two frame sets']],
  porchRepair:[
    ['Mend a garden gate','Read the hinge list','Test the gate swing','Pack the spare hinge'],
    ['Restore a cottage entrance','Mark the spare boards','Check the step is level','Label the leftover boards'],
    ['Restore the cottage porches','Inspect the porch plan','Check the rails and steps','Pack the care instructions']],
  seedReserve:[
    ['Sort next season’s seed','Read the seed chart','Check the dry seed sacks','Label the sowing dates'],
    ['Prepare a village seed swap','Plan the seed bundles','Compare the seed samples','Label the seed-swap sacks'],
    ['Stock the town seed reserve','Draw up the reserve plan','Check the batches for damp','Pack the labelled reserve']],
  stageShow:[
    ['Prepare the music stage','Read the show list','Check the stage props','Set out the cue flag'],
    ['Set up a lantern show','Mark the lantern positions','Check the display is ready','Pack the spare fittings'],
    ['Run the grand fair setup','Plan the fair stages','Check the signs and signals','Pack the opening banner']],
  readingKit:[
    ['Prepare a reading lesson','Read the lesson plan','Check the cards in order','Tie the teaching kit'],
    ['Organize the schoolbooks','Read the shelf map','Check the book labels','Pack the archive guide'],
    ['Prepare the town learning fair','Sketch the learning stations','Check the activity cards','Bundle the fair materials']],
  tradeParcel:[
    ['Fill a market delivery order','Read the order ticket','Check the packed goods','Tag the parcel for delivery'],
    ['Prepare a double trade order','Compare the two order slips','Check the weights match','Pack the labelled shipment'],
    ['Prepare the fair’s trade shipment','Plan the loading order','Check the batch tallies','Label the final shipment']],
  nurseryBeds:[
    ['Plant the herb garden','Mark the planting row','Check the soil moisture','Pack the spare seed'],
    ['Replant the nursery beds','Draw the new bed layout','Check the drainage grooves','Label the seed trays'],
    ['Prepare a town planting day','Read the planting schedule','Check the seedlings by bed','Bundle the garden kits']],
  clinicKits:[
    ['Stock the travelling care bag','Read the travel checklist','Check the contents are clean','Secure the care bag'],
    ['Prepare the clinic’s first-aid sets','Plan the clinic restock','Check the paired kits','Label the spare packs'],
    ['Plan the town health day','Read the health-day list','Check the marked care bundles','Pack the full health-day sets']],
  trailCheck:[
    ['Check the west trail route','Read the trail chart','Check the bridge signal','Set the safe-turn flag'],
    ['Chart the lantern patrol','Note the lantern points','Check the dusk markers','Raise the return signal'],
    ['Prepare the festival patrol','Mark the busy route','Check the west crossing route','Raise the safe-route pennant']],
};
export const skilledCommissions=Object.freeze(Object.fromEntries(Object.entries(masteryTiers).flatMap(([id,tiers])=>{
  const source=masteryJobs[id], original=source.steps.slice(0,-1),worksite=original[0],finish=original.at(-1),receipt=source.steps.at(-1);
  return tiers.map(([title,plan,check,pack],i)=>{
    const level=5+2*i;
    const steps=[
      ...(i>0?[step(plan,worksite.spot,worksite.anchor,'openJournal')]:[]),
      ...original,
      step(check,finish.spot,finish.anchor,'openJournal',receipt.carry),
      ...(i===2?[step(pack,worksite.spot,worksite.anchor,source.district==='watch'?'flagGreen':source.district==='industry'?'mallet':receipt.carry,receipt.carry)]:[]),
    ];
    return [id+'Lv'+level,commission(level,source.district,title,source.wage+[7,15,25][i],receipt.deliverable,receipt.carry,steps)];
  });
})));
export const residentJobs=Object.freeze({...starterJobs,...masteryJobs,...skilledCommissions});
export const residentJobUnlocked=(state,id)=>Object.hasOwn(residentJobs,id)&&residentSkill(state,residentJobs[id].district).level>=(residentJobs[id].level??1);
export const jobsInDistrict=district=>Object.keys(residentJobs).filter(id=>residentJobs[id].district===district);
export function residentJobChoices(state,district){
  const choices=jobsInDistrict(district);
  const firstLocked=choices.find(id=>!residentJobUnlocked(state,id));
  return choices.filter(id=>id===firstLocked||residentJobUnlocked(state,id));
}
export function residentLead(state,district){
  // Keep named starter leads while they still work there; if they change jobs,
  // the next available resident takes the role.
  const roster=Object.entries(state.realm.people??{}).filter(([,p])=>p.sector===district&&p.role!=='Builder');
  return roster.find(([id])=>preferred.includes(id))?.[0]??roster[0]?.[0];
}
export const residentDistrictName=id=>sectors[id]?.name??'Westwatch';
export const residentSkills=Object.freeze({
  industry:'Craft',residential:'Homekeeping',agriculture:'Farming',entertainment:'Performance',
  education:'Knowledge',commerce:'Trade',environment:'Stewardship',healthcare:'Care',watch:'Watchkeeping',
});
const jobsPerSkillLevel=10, maxSkillJobs=jobsPerSkillLevel*9;
const safeInt=n=>Number.isSafeInteger(n)&&n>=0;
export function residentWork(state){
  let saved=state.realm.residentWork;
  if(!saved||typeof saved!=='object'||Array.isArray(saved))
    saved=state.realm.residentWork={gold:0,job:null,skills:{}};
  if(!safeInt(saved.gold))saved.gold=0;
  // Old in-progress indices still name the original work steps. Invalid
  // progress is discarded without touching completed wages or skill credit.
  if(saved.job!==null&&!(Object.hasOwn(residentJobs,saved.job?.id)&&safeInt(saved.job.index)&&
    saved.job.index<residentJobs[saved.job.id].steps.length))saved.job=null;
  if(!saved.skills||typeof saved.skills!=='object'||Array.isArray(saved.skills))saved.skills={};
  return saved;
}
export function residentSkill(state,district){
  const n=Object.hasOwn(residentSkills,district)?residentWork(state).skills[district]:0;
  const jobs=safeInt(n)?Math.min(maxSkillJobs,n):0;
  return {name:residentSkills[district],jobs,level:1+Math.floor(jobs/jobsPerSkillLevel),toNext:jobs<maxSkillJobs?jobsPerSkillLevel-jobs%jobsPerSkillLevel:0};
}
// The shop tracks the lowest of the nine skills, not their average.
export function residentShopRank(state){
  return Math.min(...Object.keys(residentSkills).map(district=>residentSkill(state,district).level));
}
export function residentWage(state,id){
  if(!Object.hasOwn(residentJobs,id))return 0;
  const job=residentJobs[id],level=residentSkill(state,job.district).level;
  return Math.round(job.wage*(1+(level-1)*.20));
}
export function startResidentJob(state,id,lead){
  const job=residentJobs[id];
  if(!residentJobUnlocked(state,id)||lead!==residentLead(state,job.district)||!lead)return false;
  const work=residentWork(state);
  if(work.job)return false;
  if(id==='weeding')readyFernWeeds(state);
  work.job={id,index:0};return true;
}
export function abandonResidentJob(state){
  const work=residentWork(state);
  if(!work.job)return false;
  work.job=null;return true;
}
const approaches=new WeakMap();
const workPoint=(nav,raw)=>nav.clear(raw)?raw:nav.project(raw);
export function jobRecipient(state,district,locals,watch=[],visible=()=>true){
  const people=state.realm.people??{};
  const lead=residentLead({realm:{people}},district);
  const list=(district==='watch'?watch:locals).filter(p=>{
    const info=people[p.id]??p;
    return !p.away&&(district==='watch'||info.sector===district)&&!['Builder','builder'].includes(info.role)&&
      Number.isFinite(p.x)&&Number.isFinite(p.z)&&visible(p);
  });
  const p=list.find(p=>p.id===lead)??list.find(p=>preferred.includes(p.id))??list[0];
  const info=p&&people[p.id];
  return p?{id:p.id,x:p.x,z:p.z,name:info?.name??p.name??'the district lead'}:null;
}
// The recipient is supplied only from the visible, on-duty simulation or the
// guest's read-only rendered roster. No hand-in while a lead is indoors.
export function residentJobTarget(state,nav,recipient=null){
  const active=residentWork(state).job;
  if(!active||!nav)return null;
  const job=residentJobs[active.id],current=job.steps[active.index];
  const base={...current,id:active.id,index:active.index,total:job.steps.length,title:job.title,district:job.district};
  const fallback=sectors[job.district]?.supply??sectors[job.district]?.badge??[-38,0];
  if(current.handoff){
    const post=recipient?null:districtMeetingPost(state,job.district,nav);
    const raw=recipient??post?.point??post??{x:fallback[0],z:fallback[1]};
    const stand=recipient?([{x:raw.x,z:raw.z-.95},{x:raw.x+.95,z:raw.z},{x:raw.x,z:raw.z+.95},{x:raw.x-.95,z:raw.z}].find(p=>nav.clear(p)&&nav.lineClear(p,raw))??workPoint(nav,raw)):workPoint(nav,raw);
    const name=recipient?.name??'the '+residentDistrictName(job.district)+' lead';
    return {...base,recipient:recipient?.id??null,stand,focus:recipient??stand,
      label:'Hand in '+current.deliverable,spot:recipient?'Find '+name+' · '+current.deliverable:'Find '+name};
  }
  const site=typeof current.anchor==='string'?state.buildings.find(p=>p.id===current.anchor):null;
  const [x,z]=Array.isArray(current.anchor)?current.anchor:fallback;
  const raw=current.classSeat&&site?townDoorPoint(site,1.02):site?entrance(site,1.30):{x,z};
  const weed=current.weedId&&fernWeedById(current.weedId);
  const safeNear=(p,preferred)=>{const choices=[preferred,...[0,Math.PI/2,Math.PI,Math.PI*1.5,Math.PI/4,Math.PI*3/4,Math.PI*5/4,Math.PI*7/4].map(a=>({x:p.x+Math.cos(a)*.95,z:p.z+Math.sin(a)*.95}))].filter(Boolean);return choices.find(q=>Math.hypot(q.x-p.x,q.z-p.z)>.3&&nav.clear(q)&&nav.lineClear(q,p))??workPoint(nav,p);};
  let cache=approaches.get(nav);
  if(!cache){cache=new Map();approaches.set(nav,cache);}
  const key=active.id+':'+active.index+':'+raw.x+':'+raw.z;
  if(!cache.has(key)){
    const initial=workPoint(nav,raw);
    cache.set(key,weed?safeNear(weed,{x:weed.x,z:weed.z-.95}):!site&&current.tool!=='tool'&&current.tool!=='pickaxe'&&current.tool!=='handSaw'?safeNear(initial,{x:initial.x,z:initial.z+.95}):initial);
  }
  const stand=cache.get(key);
  const focus=weed??(current.classSeat&&site?townDoorPoint(site,0):current.tool==='tool'?workSites.chop:current.tool==='pickaxe'?workSites.mine:
    current.tool==='handSaw'?{x:stand.x+.55,z:stand.z+.2}:site?entrance(site,.7):Array.isArray(current.anchor)&&x===workSites.tradeCrates.x&&z===workSites.tradeCrates.z+1.25?workSites.tradeCrates:
    Array.isArray(current.anchor)&&x===workSites.saplings.x+1.7&&z===workSites.saplings.z?workSites.saplings:workPoint(nav,raw));
  return {...base,stand,focus,weed:weed??null};
}
export function canUseJobTarget(target,eye,nav,state=null){
  if(!target||!eye||!nav||target.classSeat||target.handoff&&!target.recipient)return false;
  if(target.weedId){
    const weed=target.weed??fernWeedById(target.weedId);
    if(!weed||!Number.isFinite(eye.yaw))return false;
    const dx=weed.x-eye.x,dz=weed.z-eye.z,d=Math.hypot(dx,dz);
    return state?forageInReach(state,weed,eye,nav)&&!forageStage(state,weed).cleared:
      d>.15&&d<=2.7&&dx*Math.sin(eye.yaw)+dz*Math.cos(eye.yaw)>d*.56&&nav.clear(weed)&&nav.lineClear(eye,weed);
  }
  const point=target.handoff?target.focus:target.stand;
  return Math.hypot(eye.x-point.x,eye.z-point.z)<=(target.handoff?2.05:1.75)&&nav.lineClear(eye,point);
}
export function finishResidentStep(state,target,eye,nav,recipient=null){
  const current=residentJobTarget(state,nav,recipient);
  if(!canUseJobTarget(current,eye,nav,state)||!target||target.id!==current.id||target.index!==current.index||
      current.handoff&&target.recipient!==current.recipient)return null;
  if(current.handoff)return payResidentJob(state,current.id);
  if(current.weedId){
    const weed=fernWeedById(current.weedId);
    if(!forageInReach(state,weed,eye,nav)||takeForageAction(state,weed,eye,nav)?.kind!=='pull')return null;
  }
  residentWork(state).job.index++;return {tool:current.tool,wage:0};
}
export function finishResidentClass(state,result){
  const work=residentWork(state);
  if(result?.type!=='complete'||result.tier!=='hard'||result.answered!==classRoundLength||!Number.isInteger(result.score)||
    result.score%5!==0||!(result.score>=classPassMark&&result.score<=100)||work.job?.id!=='classwork'||work.job.index!==0)return null;
  work.job.index=1;
  return {ready:true,wage:0};
}
export const residentJobCarry=job=>residentJobs[job?.id]?.steps[job?.index]?.carry??null;
function payResidentJob(state,id){
  const work=residentWork(state),job=residentJobs[id];
  const skill=residentSkill(state,job.district);
  const wage=residentWage(state,id);
  work.gold=Math.min(Number.MAX_SAFE_INTEGER,work.gold+wage);work.job=null;
  work.skills[job.district]=Math.min(maxSkillJobs,skill.jobs+1);
  const next=residentSkill(state,job.district);
  return {tool:job.steps.at(-1).tool,wage,title:job.title,levelUp:next.level>skill.level?next:null};
}
