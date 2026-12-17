// Build player hints from completed sites and the same gates as construction.
// Never call planSite here. Opening the panel must not affect the next draw.
import {sectors} from './definitions.js';
import {districtEras,districtEnteredEra,eraEntry,forestProgress,townSpaceProgress,
  districtIndustrialProgress,districtModernProgress,districtSpaceProgress} from './progression.js';
import {nextConversion} from './simulation.js';
import {battleEra,raidStyles} from './raid-catalog.js';
import {chapters} from './realm-idle.js';
import {resources} from './budget.js';
import {projectCost} from './realm.js';

const ids=Object.keys(sectors);
const title=era=>raidStyles[era].title;
const hours=t=>Math.floor(t/360)/10+'h';
const firstUnmet=goals=>goals.find(g=>g.current<g.target);
const count=g=>g.label+' · '+g.current+'/'+g.target;
const funded=(s,id)=>s.realm.budgets[id].weight>0;

export function townGoal(s){
  const era=battleEra(s),index=districtEras.indexOf(era);
  const next=districtEras[index+1],active=s.realm.clock.active;
  const entered=era==='forest'?0:ids.filter(id=>districtEnteredEra(s,id,era)).length;
  const forest=forestProgress(s);
  const label=era==='forest'?forest.stage.title:entered+' of '+ids.length+' districts';
  const progress={era,label,next};
  if(era==='forest'&&!forest.ready){
    const goal=firstUnmet(forest.goals);
    return {...progress,goal:forest.next.title,hint:count(goal)};
  }
  const still=era!=='forest'&&ids.find(id=>!districtEnteredEra(s,id,era)&&eraEntry(s,id,era).allowed);
  if(!next||(still&&active<chapters[next])){
    const target=still??ids.find(id=>districtSpaceProgress(s,id).first);
    return {...progress,goal:target?'Bring '+sectors[target].name+' into '+title(era):'Space town complete',
      hint:target?(funded(s,target)?'Crews rebuild older sites in place.':'Fund '+sectors[target].name+' in Districts.'):'Watch for new landmarks across town.'};
  }
  const goal='Open the '+title(next)+' epoch';
  if(next==='space'){
    const missing=firstUnmet(townSpaceProgress(s).goals);
    if(missing)return {...progress,goal,hint:count(missing)};
  }
  const waiting=s.jobs.some(j=>j.pose.sector==='education'&&j.pose.era===next);
  const hint=waiting?'Owlcrest is rebuilding its first '+title(next)+' site.':
    !funded(s,'education')?'Fund Owlcrest to start the next epoch.':
    active<chapters[next]?'Keep playing · '+hours(active)+' of '+hours(chapters[next])+' active':
    next==='industrial'&&s.districts.education.level<6?'Grow Owlcrest to level 6.':
    'Owlcrest leads the next rebuild. Keep it funded.';
  return {...progress,goal,hint};
}

export function eraHint(s,id){
  if(id==='watch')return title(battleEra(s))+' guard';
  const conversion=nextConversion(s,id);
  if(conversion&&s.realm.clock.active>=chapters[conversion[1]])return title(conversion[1])+' rebuild';
  const next=districtEras.find(era=>!districtEnteredEra(s,id,era));
  if(!next)return 'Space';
  if(next==='medieval'&&!forestProgress(s).ready){
    const n=s.districts[id].level-1;
    return n===1?'1 project finished':n+' projects finished';
  }
  if(s.realm.clock.active<chapters[next])return title(next)+' from '+hours(chapters[next]);
  const entry=eraEntry(s,id,next);
  if(!entry.allowed){
    const paths=entry.missing.map(group=>group.map(k=>sectors[k].name).join(' + '));
    return title(next)+' after '+paths.join(' or ');
  }
  if(next==='industrial'&&!districtIndustrialProgress(s,id).localReady)
    return s.districts[id].level<6?'Reach level 6':'Finish Medieval sites';
  if(next==='modern'&&!districtModernProgress(s,id).localReady)return 'Finish Industrial sites';
  if(next==='space'&&!districtSpaceProgress(s,id).localReady)return 'Finish Modern sites';
  return 'Growing toward '+title(next);
}

export function projectStatus(s,game,id){
  const b=s.realm.budgets[id],cost=projectCost(s,id);
  if(!b.weight)return 'Funding paused';
  const missing=resources.filter(k=>b.stock[k]<cost[k]);
  if(missing.length)return 'Needs '+missing.map(k=>Math.ceil(cost[k]-b.stock[k])+' '+k).join(', ');
  if(id!=='watch'){
    const change=nextConversion(s,id);
    if(game.noSite.has(id)&&(!change||s.realm.clock.active<chapters[change[1]]))return 'Saving for the next site';
    if(!game.crewSlots())return 'Builders away';
    if(s.jobs.length>=game.crewSlots())return 'Waiting for a free crew';
  }
  return 'Funded · awaiting selection';
}
