// First-person chatter is plain text and session-only. Lines describe how
// people live and work; they never spend resources or trigger a town event.
const voices={
  poppy:["Look here, two barley shoots from the same seed. One’s always in a hurry.","If you spot Oat, ask who weeded the wrong row. I won’t name names."],
  ash:["The first beam always takes the longest. It tells the rest where to go.","If you hear me talking to the scaffolding, it’s because the nails won’t listen."],
  briar:["I swept the step this morning. The wind’s taking another turn now.","If the shutters rattle, give them a little push. This house likes to have the last word."],
  saffron:["I remember the good bargains. My ledger remembers the bad ones.","You can tell a lot about a journey from what somebody packs in their smallest crate."],
  fern:["The little saplings lean toward the light. Give them room on that side.","A garden looks quiet until you stop long enough to notice it moving."],
  mira:["Come in! Mind the rug. I just put the kettle on.","That rug’s crooked again. Every visitor gives it the same little nudge.","The hearth starts talking before the kettle does. Listen for the first little pop."],
};
const duties={
  Lumberjack:["I’m leaving the young trees alone. I’d like to have a forest next year, too.","Dry wood taps like a drum. Wet wood just says thunk."],
  Miner:["I look for clean breaks in the stone. Saves the hammer a lot of arguing.","Some stones don’t look like much until you turn them toward the light."],
  Farmer:["You can brush the barley with your palm. It feels like a little broom.","I leave the field edges messy. The bees know exactly what to do with them."],
  Housekeeper:["Fresh air first, sweeping second. Otherwise the dust gets a tour of the whole house.","A creaky step is useful. You always know when someone’s come home."],
  Entertainer:["I’m practising the cheerful bit. The sad bit already sounds convincing.","If the tune gets stuck in your head, you’re welcome to keep it."],
  Storyteller:["Every good story needs one thing nobody can explain. Mine has three.","I’ll tell you the ending when I work out who borrowed it."],
  Teacher:["The best question today came from the person who hadn’t spoken all morning.","I tell my pupils that getting something wrong is how you find out where to look."],
  Researcher:["I had three questions this morning. I answered one and somehow have five now.","Write down what surprised you. That’s usually the interesting part."],
  Merchant:["If the crates are stacked neatly, no one notices how long it took.","Take a loop round the market before you buy. You’ll see something you missed."],
  Gardener:["Water the earth, not the leaves. The roots are the thirsty ones.","The small pots dry out first. I check those before anything else."],
  Ranger:["I look for tracks where the ground stays soft. The path itself doesn’t tell you much.","I make a note when the birds go quiet. It’s usually worth looking up."],
  Builder:["Put the heavy tools where you can reach them without climbing down.","Measure twice. Then check you’re measuring the right plank."],
  Carpenter:["The grain tells you which way to plane. Best not to argue with it.","I smooth the edges first. A good bench shouldn’t catch your sleeve."],
  Artisan:["If the first piece fits, make the second to match it. Trust the piece, not your memory.","The fine work goes quicker if you stop trying to do it quickly."],
  Healer:["A proper rest does more good than a quick nap followed by more work.","I keep a clean cup ready. It’s often the first thing a visitor needs."],
  Herbalist:["The jars look alike, so I label the lids as well as the sides.","A little of the right herb is worth a handful of the wrong one."],
  Soldier:["We keep the bridge clear so everyone gets home, even the ones who walk too slowly.","I take the early watch. You hear the river before you see it."],
  'Trail scout':["If the road looks empty, check the edges. That’s where the interesting things are."],
  Warden:["A good watch is the one nobody at home has to think about."],
  'Star mage':["The stars are easier to read when people stop waving lanterns at them."],
};
const eras={
  medieval:{industry:"Stone first, timber after. I’d rather the new walls didn’t lean.",residential:"The new roofs sound different in the rain. A little louder, but drier.",watch:"Keep the arch clear. The watch still has to let the market carts through."},
  industrial:{industry:"The machines can do the heavy work. You still have to listen for the one that sounds wrong.",commerce:"The freight timetable looks tidy on paper. The wagons have their own ideas."},
  modern:{industry:"The new workshop is brighter. I’ve stopped losing my pencil in the shadows.",environment:"Funny how many people take the long way home when there’s a garden on the way.",commerce:"Everyone moves faster now. They still stop for a chat at the counter."},
  space:{agriculture:"The crops don’t care what’s outside the window, so long as they get light.",environment:"I still give each new seedling a name. Doesn’t matter where it’s growing.",education:"We still write things down by hand sometimes. Not everything needs a screen."},
};
const winter="Cold hands make clumsy work. A warm cup helps more than rushing.";
const smallTalk=[
  "I like this part of town. There’s always something to see if you take the long way.",
  "Good to see you out for a walk. Most people hurry straight past this spot.",
  "There’s a lovely view across the roofs when the light starts to fade.",
];

export const parcelOfferLine="Could you take a parcel to Coppercross Market for me?";
export const parcelThanksLine="Thanks! Just hand it over when you reach the market.";

function activityLine({phase,tool,role}){
  if(phase==='carry'||phase==='exportCarry'||phase==='barrowLoaded')
    return role==='Farmer'?"Mind the sack. I’ve just brought this in from the field.":"I’ll put this down first. I tried waving with both hands full once.";
  if(tool==='shovel'||phase==='treeDig')return "I’ve only just turned this soil. Give it a little room as you go past.";
  if(phase==='smithStrike')return "Hold that thought. I want to finish this piece while it’s still hot.";
  if(phase==='rest'||phase==='strollLook')return "I’m having a quiet minute. You’re welcome to stay a while.";
  return null;
}

export function dialogueLines({id,role,sector,phase,tool,era='forest',season,gathering}={}){
  const event=gathering==='market'&&sector==='commerce'?"The market’s busy today. I’ll keep the good spots clear for people to stop and talk.":null;
  return [...new Set([activityLine({phase,tool,role}),event,...(voices[id]??[]),
    eras[era]?.[sector],...(duties[role]??[]),season==='winter'?winter:null,...smallTalk].filter(Boolean))];
}

export function createTownTalk(){
  const heard=new Map(),offers=new Map();
  return {
    readyForFavor(id){
      const count=heard.get(id)?.count??0,last=offers.get(id);
      return last===undefined?count===1:count>=last+3;
    },
    madeOffer(id){offers.set(id,heard.get(id)?.count??0);},
    next(context){
      const {id}=context;
      const pool=dialogueLines(context);
      const old=heard.get(id)??{cursor:0,count:0,last:''};
      let cursor=old.cursor;
      if(pool.length>1&&pool[cursor%pool.length]===old.last)cursor++;
      const line=pool[cursor%pool.length];
      heard.set(id,{cursor:cursor+1,count:old.count+1,last:line});
      return line;
    },
  };
}
