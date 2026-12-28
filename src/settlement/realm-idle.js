// Chapter floors are real foreground seconds, not the boosted animation clock.
// The regular town goals, district dependencies and construction still apply.
// JB approved 20% shorter cumulative thresholds. Keep exact integer seconds.
export const chapters=Object.freeze({medieval:9*3600*4/5,industrial:18*3600*4/5,modern:32*3600*4/5,space:56*3600*4/5});
export const idleRate=.15;
const hour=3600000, dailyLimit=8*hour;
export const newClock=(active=0)=>({active,stamp:null,used:0});

export function restoreClock(s){
  const r=s.realm;
  // Old saves only tracked simulated seconds. Preserve earned epochs, including
  // an unfinished rebuild, but never guess an offline interval from town time.
  if(r.clock==null){
    // Infer the hours used by the original save format, even after retuning.
    const oldFloors={medieval:6*3600,industrial:18*3600,modern:32*3600,space:56*3600};
    const sites=[...s.buildings,...s.jobs.map(j=>j.pose)];
    r.clock=newClock(Math.max(s.time,...sites.map(p=>oldFloors[p.era]??0)));
  }
  const {active,stamp,used}=r.clock;
  if(!Number.isFinite(active)||active<0||!Number.isInteger(used)||used<0||used>dailyLimit||
      !(stamp===null||Number.isSafeInteger(stamp)&&stamp>=0&&stamp<8.64e15-hour*48))
    throw Error('Invalid town clock');
}

// Older saves may have started a rebuild under a shorter chapter clock.
// Keep those eras available without adding hours toward the next one.
// District prerequisites and research still require completed buildings.
export function chapterTimeMet(s,era){
  const floor=chapters[era];
  return s.realm.clock.active>=floor || s.buildings.some(p=>chapters[p.era]>=floor)
    || s.jobs.some(j=>chapters[j.pose.era]>=floor);
}

export function chapterHint(s){
  const clock=s.realm.clock;
  const next=Object.entries(chapters).find(([era])=>!chapterTimeMet(s,era));
  const text=next?next[0][0].toUpperCase()+next[0].slice(1)+' '+Math.floor(clock.active/360)/10+'/'+next[1]/3600+
    'h + town goals':'Chapter hours met';
  return text+' · Away: 15%, '+Math.floor(clock.used/hour*10)/10+'/8h today';
}

// Visible heartbeats move the watermark without awarding resources. Hidden tabs
// never move it. Walk civil midnights rather than assuming every day has 24h.
export function checkpoint(clock,now,away=false){
  let start=clock.stamp;
  if(start===null){clock.stamp=now;return 0;}
  if(now<=start)return 0;
  clock.stamp=now;
  // Limit extreme forward jumps to the most recent month of absences.
  if(now-start>31*24*hour){start=now-31*24*hour;clock.used=0;}
  let paid=0;
  while(start<now){
    const midnight=new Date(start).setHours(24,0,0,0);
    const end=Math.min(midnight,now);
    const credit=away?Math.min(dailyLimit-clock.used,end-start):0;
    paid+=credit;
    clock.used=end===midnight?0:clock.used+credit;
    start=end;
  }
  return paid/1000;
}
