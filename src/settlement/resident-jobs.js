import {classRoundLength,classPassMark} from './resident-class.js';
import {sectors,workSites} from './definitions.js';
import {entrance} from './layout.js';

const step=(label,spot,anchor,tool)=>({label,spot,anchor,tool});
const job=(district,title,wage,steps)=>({district,title,wage,steps});
const preferred=['moss','briar','poppy','pip','clover','saffron','fern','sage'];
export const residentJobs=Object.freeze({
  chop:job('industry','Chop wood',8,Array.from({length:3},()=>step('Chop wood','the timber tree',[workSites.chop.x+1.65,workSites.chop.z],'tool'))),
  mine:job('industry','Mine stone',10,Array.from({length:3},()=>step('Mine stone','the stone outcrop',[workSites.mine.x+2.77,workSites.mine.z],'pickaxe'))),
  sweep:job('residential','Sweep the doorsteps',7,[
    step('Sweep doorstep','Greenroof Cottage','home-east','shovel'),step('Sweep doorstep','Rowan Cottage','home-west','shovel')]),
  harvest:job('agriculture','Bring in the barley',9,[
    step('Gather barley','the barley field','barley','sack'),step('Stack barley','the farm drop-off',[-7.8,5.9],'sack')]),
  decorate:job('entertainment','Set up for the fair',8,[
    step('Pick up bunting','the fair supplies',[13.3,4.0],'crate'),step('Hang bunting','the pavilion','green')]),
  books:job('education','Sort the schoolbooks',9,[
    step('Collect schoolbooks','the Owlcrest schoolhouse','owlcrest-school','crate'),step('Sort the books','the reading drop-off',[15.8,-29.8],'crate')]),
  classwork:job('education','Attend arithmetic class · Hard',12,[step('Sit at a classroom desk','the Owlcrest schoolhouse','owlcrest-school')]),
  stock:job('commerce','Restock the market',10,[
    step('Pick up a crate','the delivery crates',[workSites.tradeCrates.x,workSites.tradeCrates.z+1.25],'crate'),step('Drop off the crate','Coppercross Market','coppercross-market','crate')]),
  water:job('environment','Water the saplings',8,[
    step('Fill the watering bucket','the nursery','fernbank-nursery','bucket'),step('Water the saplings','the young trees',[workSites.saplings.x+1.7,workSites.saplings.z],'bucket')]),
  care:job('healthcare','Prepare care supplies',9,[
    step('Collect clean supplies','Willowrest Clinic','willowrest-clinic','crate'),step('Set out the supplies','the care drop-off',[15.8,32.8],'crate')]),
  patrol:job('watch','Walk the bridge patrol',10,[
    step('Check the west post','the Westwatch trail marker',[-35.3,-.9]),step('Check the bridge','the bridge approach',[-31,-.55])]),
});
export const jobsInDistrict=district=>Object.keys(residentJobs).filter(id=>residentJobs[id].district===district);
export function residentLead(state,district){
  // Keep named starter leads while they still work there; if they change jobs,
  // the next available resident takes the role.
  const roster=Object.entries(state.realm.people).filter(([,p])=>p.sector===district&&p.role!=='Builder');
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
  if(!saved||!safeInt(saved.gold)||(saved.job!==null&&!(Object.hasOwn(residentJobs,saved.job?.id)&&safeInt(saved.job.index)&&saved.job.index<residentJobs[saved.job.id].steps.length)))
    saved=state.realm.residentWork={gold:0,job:null,skills:{}};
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
  if(!Object.hasOwn(residentJobs,id)||lead!==residentLead(state,job.district)||!lead)return false;
  const work=residentWork(state);
  if(work.job)return false;
  work.job={id,index:0};return true;
}
export function abandonResidentJob(state){
  const work=residentWork(state);
  if(!work.job)return false;
  work.job=null;return true;
}
const approaches=new WeakMap();
export function residentJobTarget(state,nav){
  const active=residentWork(state).job;
  if(!active||!nav)return null;
  const job=residentJobs[active.id],current=job.steps[active.index];
  const site=typeof current.anchor==='string'?state.buildings.find(p=>p.id===current.anchor):null;
  const fallback=sectors[job.district]?.supply??sectors[job.district]?.badge??[-38,0];
  const [x,z]=Array.isArray(current.anchor)?current.anchor:fallback;
  const raw=site?entrance(site,1.30):{x,z};
  let cache=approaches.get(nav);
  if(!cache){cache=new Map();approaches.set(nav,cache);}
  const key=active.id+':'+active.index+':'+raw.x+':'+raw.z;
  if(!cache.has(key))cache.set(key,nav.clear(raw)?raw:nav.project(raw));
  const stand=cache.get(key);
  const focus=current.tool==='tool'?workSites.chop:current.tool==='pickaxe'?workSites.mine:
    site?entrance(site,.7):stand;
  return {...current,id:active.id,index:active.index,total:job.steps.length,title:job.title,stand,focus};
}
export function finishResidentStep(state,target,eye,nav){
  const current=residentJobTarget(state,nav);
  if(!current||current.id==='classwork'||!target||!eye||target.id!==current.id||target.index!==current.index||
    Math.hypot(eye.x-current.stand.x,eye.z-current.stand.z)>1.75||!nav.lineClear(eye,current.stand))return null;
  const work=residentWork(state),job=residentJobs[current.id];
  if(work.job.index+1<job.steps.length){work.job.index++;return {tool:current.tool,wage:0};}
  return payResidentJob(state,current.id);
}
export function finishResidentClass(state,result){
  if(result?.type!=='complete'||result.tier!=='hard'||result.answered!==classRoundLength||!Number.isInteger(result.score)||result.score%5!==0||!(result.score>=classPassMark&&result.score<=100)||residentWork(state).job?.id!=='classwork')return null;
  return payResidentJob(state,'classwork');
}
function payResidentJob(state,id){
  const work=residentWork(state),job=residentJobs[id];
  const skill=residentSkill(state,job.district);
  const wage=residentWage(state,id);
  work.gold=Math.min(Number.MAX_SAFE_INTEGER,work.gold+wage);work.job=null;
  work.skills[job.district]=Math.min(maxSkillJobs,skill.jobs+1);
  const next=residentSkill(state,job.district);
  return {tool:job.steps.at(-1).tool,wage,title:job.title,levelUp:next.level>skill.level?next:null};
}
