const spot=(x,z)=>({x,z});
const choice=(name,act,asset,job,source=null,carry=null)=>({name,act,asset,job,source,carry});
export const residentStoryCatalog=Object.freeze({
  fair:{
    era:'Forest',title:'Forest Harvest Fair',place:'Lantern Green',lead:'entertainment',
    setup:'The town is getting the fair ready.',open:'The fair is ready!',reward:'Fair day mug',prop:'flagYellow',
    site:spot(12.4,4.2),seconds:110,
    choices:{
      wood:choice('Stack barley','Set down the barley','hayBale','harvest',spot(-7.8,5.9),'sack'),
      crate:choice('Hang bunting','Hang bunting','flagRed','decorate'),
      flowers:choice('Set out flowers','Set out flowers','flowers','water'),
    },
  },
  market:{
    era:'Medieval',title:'Medieval Market Day',place:'Coppercross Market',lead:'commerce',
    setup:'The traders are setting up their stalls.',open:'The market is open!',reward:'Market day basket',prop:'flagBlue',
    site:spot(42,-5.1),seconds:125,
    choices:{
      wood:choice('Deliver a crate','Set down the crate','crate','stock',spot(32.9,-3),'crate'),
      crate:choice('Hang a flag','Hang the market flag','flagGreen','decorate'),
      flowers:choice('Set out baskets','Set out baskets','berryBasket','stock'),
    },
  },
  castle:{
    era:'Medieval',title:'Castle Welcome',place:'Castle gate',lead:'watch',
    setup:'The town is preparing to welcome visitors.',open:'Visitors are welcome at the castle!',reward:'Castle welcome book',prop:'flagBlue',
    seconds:140,
    choices:{
      wood:choice('Bring supplies','Set down the supplies','crate','care',spot(4.6,.8),'crate'),
      crate:choice('Raise a banner','Raise the castle banner','flagRed','decorate'),
      flowers:choice('Set out flowers','Set out flowers','flowers','water'),
    },
  },
});
export const residentStoryRewards=Object.freeze({
  'chapter-fair':{name:residentStoryCatalog.fair.reward,side:'interior',slot:'shelf',asset:'mug',size:.36,storyReward:true},
  'chapter-market':{name:residentStoryCatalog.market.reward,side:'interior',slot:'hearth',asset:'berryBasket',size:.66,storyReward:true},
  'chapter-castle':{name:residentStoryCatalog.castle.reward,side:'interior',slot:'shelf',asset:'openJournal',size:.63,storyReward:true},
});
