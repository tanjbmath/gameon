import {laterStories} from './resident-later-stories.js';
const spot=(x,z)=>({x,z});
const choice=(name,act,asset,job,source=null,carry=null)=>({name,act,asset,job,source,carry});
const delivery=(name,act,asset,job,x,z,carry='crate')=>choice(name,act,asset,job,spot(x,z),carry);
const withChoices=(wood,crate,flowers)=>({wood,crate,flowers});
const chapter=(era,title,place,lead,setup,open,reward,site,unlock,choices,gift='openJournal')=>({
  era,title,place,lead,setup,open,reward,site,unlock,choices,gift,seconds:90,
});
const forest=(...a)=>chapter('Forest',...a), medieval=(...a)=>chapter('Medieval',...a);
export const residentStoryCatalog=Object.freeze({
  firstHearth:forest('First Hearth','Greenroof Cottage','residential','The cottages are getting ready for guests.','The cottages are ready for guests.','Hearth welcome basket',spot(12.7,-3.3),{at:180,sites:11},withChoices(
    delivery('Carry firewood','Stack the firewood','wood','stock',-14,-7.2,'wood'),
    choice('Sweep the step','Sweep the step','berryBasket','sweep'),
    choice('Set out flowers','Set out flowers','flowers','water')),'berryBasket'),
  fair:{
    era:'Forest',title:'Forest Harvest Fair',place:'Lantern Green',lead:'entertainment',
    setup:'The town is getting the fair ready.',open:'The fair is ready!',reward:'Fair day mug',prop:'flagYellow',gift:'mug',
    site:spot(12.4,4.2),seconds:110,unlock:{at:480},
    choices:{
      wood:choice('Stack barley','Set down the barley','hayBale','harvest',spot(-7.8,5.9),'sack'),
      crate:choice('Hang bunting','Hang bunting','flagRed','decorate'),
      flowers:choice('Set out flowers','Set out flowers','flowers','water'),
    },
  },
  seedlings:forest('Fernbank Seedlings','Fernbank nursery','environment','Fern is making room for new trees.','The new plants are settling in.','Seed keeper’s mug',spot(36.5,13.4),{at:840,sites:20},withChoices(
    delivery('Fetch water','Water the young trees','bucket','water',41.2,5.8,'bucket'),
    choice('Mark the bed','Mark the new bed','flagGreen','patrol'),
    choice('Mulch the trees','Spread the mulch','berryBasket','harvest')),'mug'),
  firstFlour:forest('First Sack of Flour','Windwhistle Mill','agriculture','The mill needs grain to turn into flour.','Fresh flour is ready.','Miller’s mug',spot(-8.7,10.2),{at:1680,sites:26},withChoices(
    delivery('Bring barley','Unload the barley','hayBale','harvest',-12,5.2,'sack'),
    choice('Stack sacks','Stack the flour sacks','sack','harvest'),
    choice('Mark pickup spot','Mark the pickup spot','flagYellow','patrol')),'mug'),
  owlBooks:forest('Books for Owlcrest','Owlcrest Schoolhouse','education','The school needs books for class.','The books are ready to read.','Owlcrest reading book',spot(15.2,-28.8),{at:2700,sites:29},withChoices(
    delivery('Bring schoolbooks','Set down the schoolbooks','openJournal','books',17,-24.6),
    choice('Sort the books','Sort the books','openJournal','books'),
    choice('Set out a mug','Set out the desk mug','mug','stock'))),
  careBasket:forest('Willowrest Care Basket','Willowrest Clinic','healthcare','The clinic is getting a room ready.','The clinic is ready to help.','Willowrest basket',spot(14.6,31.3),{at:4500,sites:33},withChoices(
    delivery('Bring a basket','Set down the care basket','berryBasket','care',10.1,28.6,'berryBasket'),
    choice('Sort supplies','Sort the supplies','crate','care'),
    choice('Set out flowers','Set out flowers','flowers','water')),'berryBasket'),
  bridgeLight:forest('A Light for the Bridge','Westwatch bridge','watch','The bridge needs a light for tonight.','The bridge is marked for travellers.','Bridge watcher’s log',spot(-34.0,2.1),{at:7200,sites:37},withChoices(
    delivery('Bring a lantern','Set the lantern by the path','flame','decorate',-36.9,3.1,'mug'),
    choice('Check the post','Check the bridge post','waystone','patrol'),
    choice('Raise a flag','Raise the bridge flag','flagBlue','decorate'))),
  timberBench:forest('Timberworks Rest Bench','Woodcutters’ Shop','industry','The woodcutters are making a place to rest.','The bench is ready for a break.','Woodcutter’s mug',spot(-9.7,-6.4),{at:13500,sites:45},withChoices(
    delivery('Carry offcuts','Set down the wood','wood','stock',-15.4,-9.2,'wood'),
    choice('Fit a rail','Fit the bench rail','bench','books'),
    choice('Set out a mug','Set out the resting mug','mug','stock')),'mug'),
  villageSendoff:forest('Village Send-off','Lantern Green square','entertainment','The neighbours are sharing gifts before the town grows.','The gifts are ready to share.','Village gift basket',spot(15.3,3.1),{at:22800,sites:53},withChoices(
    delivery('Carry a basket','Put out the gift basket','berryBasket','stock',32.9,-3,'berryBasket'),
    choice('Hang a flag','Hang the send-off flag','flagRed','decorate'),
    choice('Set out mugs','Set out the mugs','mug','stock')),'berryBasket'),
  market:{
    era:'Medieval',title:'Medieval Market Day',place:'Coppercross Market',lead:'commerce',
    setup:'The traders are setting up their stalls.',open:'The market is open!',reward:'Market day basket',prop:'flagBlue',gift:'berryBasket',
    site:spot(42,-5.1),seconds:125,unlock:{med:1,at:32400},
    choices:{
      wood:choice('Deliver a crate','Set down the crate','crate','stock',spot(32.9,-3),'crate'),
      crate:choice('Hang a flag','Hang the market flag','flagGreen','decorate'),
      flowers:choice('Set out baskets','Set out baskets','berryBasket','stock'),
    },
  },
  masonMark:medieval('The Mason’s Mark','Timberworks road','industry','The masons are laying a stone path.','The new path is ready.','Mason’s work book',spot(-10.5,-3.9),{med:2,at:34200},withChoices(
    delivery('Carry cut stone','Set down the cut stone','crate','stock',-13,-4.1),
    choice('Sort stones','Sort the paving stones','flint','books'),
    choice('Mark the path','Mark the new path','waystone','patrol'))),
  scriptorium:medieval('Light at Owlcrest','Owlcrest reading steps','education','The scribes are ready to share their books.','The reading shelves are ready.','Scribe’s keepsake book',spot(16,-26.7),{med:4,at:36000},withChoices(
    delivery('Bring ink supplies','Put the ink by the books','crate','books',12.1,-25.1),
    choice('Sort the books','Sort the copied books','openJournal','books'),
    choice('Set out a lamp','Place the reading lamp','flame','stock'))),
  innGuests:medieval('Lantern Green Guests','Lantern Green square','entertainment','The town is getting ready for visitors.','The welcome table is ready.','Traveller’s mug',spot(12,3.5),{med:6,at:39600},withChoices(
    delivery('Carry supplies','Set down the guest supplies','crate','care',9.8,-2.2),
    choice('Set out mugs','Set out the welcome mugs','mug','stock'),
    choice('Hang a banner','Hang the guests’ banner','flagRed','decorate')),'mug'),
  weighHouse:medieval('A Fair Measure','Coppercross weighing spot','commerce','The traders are checking their deliveries.','The delivery tally is ready.','Trader’s tally book',spot(39,-5),{med:8,at:43200},withChoices(
    delivery('Bring a crate','Weigh the crate','crate','stock',32.9,-3),
    choice('Sort the baskets','Sort the trade baskets','berryBasket','books'),
    choice('Mark the tally','Write the delivery tally','openJournal','patrol'))),
  infirmary:medieval('Clean Supplies','Willowrest clinic steps','healthcare','The healers need clean supplies.','The supplies are ready to use.','Healer’s basket',spot(16.9,30.9),{med:11,at:46800},withChoices(
    delivery('Bring clean water','Set down clean water','bucket','water',12.5,25.9,'bucket'),
    choice('Fold the linens','Sort the clean linens','crate','care'),
    choice('Set out baskets','Set out care baskets','berryBasket','stock')),'berryBasket'),
  loomRoom:medieval('Hearthside Weavers','Greenroof Cottage','residential','The weavers are getting cloth ready.','The cloth bundles are ready.','Weaver’s basket',spot(11.1,-4.2),{med:14,at:51000},withChoices(
    delivery('Carry a bundle','Deliver the cloth bundle','crate','stock',8.4,-2.3),
    choice('Sort the cloth','Sort the finished cloth','crate','books'),
    choice('Set out a basket','Set out the supply basket','berryBasket','stock')),'berryBasket'),
  castle:{
    era:'Medieval',title:'Castle Welcome',place:'Castle gate',lead:'watch',
    setup:'The town is preparing to welcome visitors.',open:'Visitors are welcome at the castle!',reward:'Castle welcome book',prop:'flagBlue',gift:'openJournal',
    seconds:140,unlock:{castle:true},
    choices:{
      wood:choice('Bring supplies','Set down the supplies','crate','care',spot(4.6,.8),'crate'),
      crate:choice('Raise a banner','Raise the castle banner','flagRed','decorate'),
      flowers:choice('Set out flowers','Set out flowers','flowers','water'),
    },
  },
  gateRound:medieval('Gatekeeper’s Round','Westwatch road','watch','The gatekeeper is checking the road.','The road is ready for travellers.','Gatekeeper’s log',spot(-37.4,2.2),{med:17,at:57000},withChoices(
    delivery('Bring a lantern','Set a lantern by the road','flame','decorate',-34,2,'mug'),
    choice('Check the marker','Check the road marker','waystone','patrol'),
    choice('Raise a flag','Raise the road flag','flagGreen','decorate'))),
  courtyard:medieval('Castle Courtyard Fair','Castle gate','entertainment','The town is preparing a fair by the castle.','The courtyard fair is ready.','Courtyard fair mug',null,{castle:true,med:18,at:60000},withChoices(
    delivery('Bring a basket','Set out the market basket','berryBasket','stock',5.9,2,'berryBasket'),
    choice('Raise bunting','Raise the fair bunting','flagYellow','decorate'),
    choice('Arrange flowers','Arrange the flowers','flowers','water')),'mug'),
  ...laterStories,
});
export const residentStoryRewards=Object.freeze(Object.fromEntries(Object.entries(residentStoryCatalog).map(([id,c])=>{
  const gift=c.gift??'openJournal';
  return ['chapter-'+id,{name:c.reward,side:'interior',slot:gift==='berryBasket'?'hearth':'shelf',
    asset:gift,size:gift==='berryBasket'?.66:gift==='mug'?.36:.63,storyReward:true}];
})));
