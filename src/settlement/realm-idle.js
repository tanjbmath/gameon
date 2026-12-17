// Chapter floors are real foreground seconds, not the boosted animation clock.
// The regular town goals, district dependencies and construction still apply.
export const chapters=Object.freeze({medieval:6*3600,industrial:18*3600,modern:32*3600,space:56*3600});
export const idleRate=.15;
const hour=3600000, dailyLimit=8*hour;
export const newClock=(active=0)=>({active,stamp:null,used:0});

export function restoreClock(s){
  const r=s.realm;
  // Old saves only tracked simulated seconds. Preserve earned epochs, including
  // an unfinished rebuild, but never guess an offline interval from town time.
  r.clock??=newClock(Math.max(s.time,...[...s.buildings,...s.jobs.map(j=>j.pose)].map(p=>chapters[p.era]??0)));
  const {active,stamp,used}=r.clock;
  if(!Number.isFinite(active)||active<0||!Number.isInteger(used)||used<0||used>dailyLimit||
      !(stamp===null||Number.isSafeInteger(stamp)&&stamp>=0&&stamp<8.64e15-hour*48))
    throw Error('Invalid town clock');
}

export function chapterHint(clock){
  const next=Object.entries(chapters).find(([,floor])=>clock.active<floor);
  const text=next?next[0][0].toUpperCase()+next[0].slice(1)+' · '+Math.floor(clock.active/360)/10+' / '+next[1]/3600+
    ' active hours, plus town goals. ':'All chapter hours met. ';
  return text+'Away: 15% of work income, up to 8h per local day. '+Math.floor(clock.used/hour*10)/10+'h used today.';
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
