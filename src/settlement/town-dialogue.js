// First-person chatter is plain text and session-only. Lines describe how
// people live and work; they never spend resources or trigger a town event.
const voices={
  poppy:["Look! The barley is growing.","Oat pulled the wrong weeds. Don’t tell him I told you!"],
  ash:["Hold that board steady. There, it fits!","I said please. The nail still won’t go in!"],
  briar:["I swept the step. The wind put the leaves back!","Hear that rattle? That’s my window."],
  saffron:["I count the boxes twice. I always miss one!","Guess what’s in this little box. No peeking!"],
  fern:["See how the little trees lean toward the sun?","Look closely. The garden is full of busy bugs!"],
  mira:["Come in! I’m making tea. Watch the rug!","Oops, the rug moved again!","Hear that little pop? That’s the fire warming up."],
};
const duties={
  Lumberjack:["I leave the little trees alone. They need time to grow.","Tap dry wood and it sounds like a drum."],
  Miner:["See that crack? The stone can split right there.","Turn the stone in the light. See it sparkle?"],
  Farmer:["Feel that barley. It’s soft like a little brush.","I leave flowers by the field for the bees."],
  Housekeeper:["Open the windows first. Then sweep the floor.","That step creaks. I can hear when someone comes home!"],
  Entertainer:["I’m learning a happy tune. I keep missing the last note.","You can hum along if you like!"],
  Storyteller:["My story needs a funny ending. I’m still thinking.","Someone borrowed my book. I hope they like it!"],
  Teacher:["A quiet kid asked a great question today.","It’s okay to get it wrong. Try again!"],
  Researcher:["I found one answer. Now I have two new questions!","I write down things that surprise me."],
  Merchant:["Careful! That stack of boxes likes to wobble.","Take a look around. You might find something nice."],
  Gardener:["Water the dirt. That’s where the roots drink.","This little pot dries out fast. I check it first."],
  Ranger:["Look in the mud. Can you spot any animal tracks?","The birds went quiet. I wonder what they saw."],
  Builder:["I keep my tools close so I can reach them.","I check the board twice before I cut it."],
  Carpenter:["See those lines in the wood? I cut along them.","I smooth the bench so it won’t catch your sleeve."],
  Artisan:["This piece fits! I’ll make another one just like it.","I go slowly when I work on tiny parts."],
  Healer:["Take a rest. You don’t have to hurry.","A drink of water helps after a long walk."],
  Herbalist:["I put names on the jars so I don’t mix them up.","This leaf smells sweet. That one smells like grass."],
  Soldier:["I keep the bridge safe so everyone can get home.","On my early walk, I hear the river before I see it."],
  'Trail scout':["Look beside the road. That’s where I find the good stuff."],
  Warden:["I watch the road while the town sleeps."],
  'Star mage':["Turn off the lantern. Now look at the stars!"],
};
const eras={
  medieval:{industry:"We put the big stones at the bottom so the wall stays up.",residential:"The new roof keeps the rain out. Listen to it tap!",watch:"Keep the gate clear. The carts need room."},
  industrial:{industry:"Hear that clank? I’d better check the machines.",commerce:"The train is late. My boxes are ready, though!"},
  modern:{industry:"It’s brighter in the new shop. I can find my pencil!",environment:"People walk a little slower by the flowers.",commerce:"People hurry past. Then they stop to chat at my shop."},
  space:{agriculture:"Our plants can grow up here. They still need light.",environment:"I name the new plants, even up here!",education:"We still use pencils up here. Mine keeps rolling away."},
};
const winter="My fingers are cold. Time for a warm drink!";
const smallTalk=[
  "Take the long way home. You might see something new.",
  "Hi! I’m glad you stopped to talk.",
  "Look at the roofs when the sun goes down. They turn gold!",
];

export const parcelOfferLine="Can you take this parcel to Coppercross Market?";
export const parcelThanksLine="Thanks! Follow the arrow to the market.";

function activityLine({phase,tool,role}){
  if(phase==='carry'||phase==='exportCarry'||phase==='barrowLoaded')
    return role==='Farmer'?"Watch the bag. It’s full of food from the field.":"I’d wave, but my hands are full!";
  if(tool==='shovel'||phase==='treeDig')return "I just dug here. Please step around the soft dirt.";
  if(phase==='smithStrike')return "I need to finish this while it’s hot. Back in a bit!";
  if(phase==='rest'||phase==='strollLook')return "I’m taking a break. You can sit with me.";
  return null;
}

export function dialogueLines({id,role,sector,phase,tool,era='forest',season,gathering}={}){
  const event=gathering==='market'&&sector==='commerce'?"Lots of people at the market today! Come say hi.":null;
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
