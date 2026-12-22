// Each short card starts with the town's work, then gives three concrete,
 // optional ways to contribute. The coordinate pairs are nearby outdoor spots.
const portfolios={
Industrial:[
 ['boilerBell','The Boiler Bell','Timberworks','industry',-14.2,-6.2,'The steam crew needs a safe start.','The boiler passed its first check.','Mark the steam pipe','Sort spare fittings','Hang the warning flag'],
 ['firstFreight','First Freight Run','Coppercross','commerce',43.4,-4.1,'The freight crew is loading its first shipment.','The freight is ready to leave.','Bring a shipping crate','Check the freight tally','Flag the loading lane'],
 ['millGears','Tuning the Mill','Sunmeadow','agriculture',-8.2,8.5,'The mill gears need a tune-up.','The mill is turning steadily.','Bring a gear box','Check the grain sacks','Mark the safe path'],
 ['lampWorks','Street Lamp Workshop','Hearthside','residential',9.2,-5.3,'Workers are building lights for the road.','The new road lights are ready.','Carry lamp fittings','Set out spare parts','Mark a lamp spot'],
 ['clockShow','Clockwork Show','Lantern Green','entertainment',13.9,6.2,'The fair has a new clockwork display.','The clockwork show is open.','Carry display pieces','Arrange the exhibits','Raise the show flag'],
 ['workshopMaps','Workshop Maps','Owlcrest','education',12.3,-28.6,'Students are mapping the new machines.','The workshop maps are ready.','Bring the map case','Check the map labels','Mark the viewing point'],
 ['cleanIntake','Clean Water Intake','Fernbank','environment',37.1,8.3,'The nursery is checking a new water intake.','Clean water is flowing to the plants.','Carry filter material','Check the intake notes','Mark the inspection spot'],
 ['shiftClinic','Shift Change Clinic','Willowrest','healthcare',12.9,29.8,'The clinic is getting supplies ready for the work shift.','The clinic is ready for the next shift.','Bring a care box','Set out clean kits','Mark the waiting area'],
 ['railWatch','Rail Crossing Watch','Westwatch','watch',-33.2,2.7,'The watch is practising safe freight signals.','The crossing signals are ready.','Carry signal supplies','Check the route card','Raise a practice signal'],
 ['foundryOpen','Foundry Open Day','Timberworks','industry',-8.9,-3.3,'The foundry is setting up a visit for families.','The foundry visit is ready!','Bring the display pieces','Sort the sample metals','Raise the welcome flag'],
],
Modern:[
 ['parkOpening','A Park for Everyone','Fernbank','environment',37.5,11.6,'The park crew is making a place to rest.','The new park is open.','Bring a planter','Arrange a picnic spot','Mark the park entrance'],
 ['tramRoute','The First Town Tram','Coppercross','commerce',41.5,-2.8,'The town is testing a new transport route.','The tram route is ready.','Bring timetable cases','Check the route labels','Flag the pickup spot'],
 ['weatherLab','Weather Watch','Owlcrest','education',14.6,-26.5,'The weather team is setting up instruments.','The weather checks are running.','Carry instrument boxes','Compare weather notes','Mark the windy corner'],
 ['marketFair','The Neighbourhood Market','Coppercross','commerce',40.6,-4.8,'The market is preparing a local makers’ day.','The makers’ market is open.','Carry a stall box','Arrange craft samples','Raise the market sign'],
 ['streetArt','Colours on the Street','Hearthside','residential',6.3,-3.3,'The neighbourhood is planning a street art display.','The outdoor art is ready to see.','Bring a paint box','Arrange the colour samples','Mark the picture trail'],
 ['repairCafe','The Repair Café','Timberworks','industry',-12.7,-3.5,'Neighbours are bringing broken things to fix.','The repair tables are open.','Carry the spare parts','Sort the repair tools','Mark the repair table'],
 ['fieldSensor','Field Sensor Day','Sunmeadow','agriculture',-5.1,8.3,'The farmers want to measure the soil.','The soil checks are set up.','Bring a sensor case','Compare test notes','Flag the test row'],
 ['healthDay','Healthy Town Day','Willowrest','healthcare',15.2,30.4,'The clinic is getting its health fair ready.','The health fair is open.','Carry water supplies','Arrange the care kits','Mark the quiet area'],
 ['lightFestival','The Light Festival','Lantern Green','entertainment',11.8,6.8,'The pavilion is preparing a light show.','The festival is ready to shine.','Bring the lantern boxes','Arrange the light samples','Raise the festival banner'],
 ['safetyTrail','A Safer Way Home','Westwatch','watch',-34.7,3.6,'The watch is marking an easy path home.','The safer route is ready.','Bring spare reflectors','Check the path map','Raise the turn marker'],
],
Space:[
 ['skySignal','Hello, Orbit','Owlcrest','education',17.2,-27.8,'The signal team is sending its first hello.','The town has heard the reply.','Bring the antenna parts','Arrange the signal log','Mark the listening spot'],
 ['moonGarden','Seeds for the Moon','Fernbank','environment',35.9,9.5,'The nursery is testing seeds for a moon garden.','The moon seed trays are ready.','Carry the seed case','Sort the seed trays','Mark the light-test bed'],
 ['spaceRations','Food for the Flight','Sunmeadow','agriculture',-9.3,6.5,'The farmers are packing food for a flight.','The flight food is packed.','Bring a ration crate','Check the ration list','Flag the food station'],
 ['dockTrial','The Launch Dock Trial','Westwatch','watch',-37.7,2.3,'The watch is practising a launch-day drill.','The launch drill is complete.','Carry the drill kit','Check the safety chart','Raise the launch signal'],
 ['starlightFair','Starlight Fair','Lantern Green','entertainment',15.2,5.2,'The fair is sharing news from the night sky.','The starlight fair is open.','Bring the sky display','Arrange the star charts','Raise the starlight banner'],
 ['orbitTrade','Letters from Orbit','Coppercross','commerce',44.4,-3,'A shipment of mail has arrived from orbit.','The orbit mail is sorted.','Carry the mail crate','Check the delivery labels','Flag the mail pickup'],
 ['repairSuit','The Suit Workshop','Timberworks','industry',-13.6,-6.9,'The crew is repairing practice space suits.','The practice suits are ready.','Bring the seal kit','Sort the spare clips','Mark the suit test area'],
 ['quietHabitat','A Home Under the Stars','Hearthside','residential',10.2,-3.1,'Neighbours are trying a tiny space-home layout.','The model home is ready to visit.','Bring the home-model pieces','Sort the room samples','Mark the welcome step'],
 ['spaceClinic','Clinic in Orbit','Willowrest','healthcare',16,31.8,'The clinic is testing light supply packs.','The clinic’s space kits are ready.','Bring a medical pack','Arrange the clean kits','Mark the quiet practice area'],
 ['starArchive','A Map of Our Sky','Owlcrest','education',14.9,-30.1,'Students are building a map of their sky.','The town’s sky map is complete.','Bring the chart case','Sort the star records','Raise the sky trail marker'],
],
};
export const laterStories=Object.freeze(Object.fromEntries(Object.entries(portfolios).flatMap(([era,entries])=>
 entries.map(([id,title,place,lead,x,z,setup,open,fetch,arrange,mark],index)=>[id,{
  era,title,place,lead,setup,open,reward:title+' keepsake',site:{x,z},
  unlock:{later:index},seconds:90+index*8,gift:index%3===0?'mug':index%3===1?'openJournal':'berryBasket',
  choices:{
   wood:{name:fetch,act:'Deliver the supplies',asset:'crate',job:'stock',source:{x:x+(x<0?2:-2.3),z:z-1.5},carry:'crate'},
   crate:{name:arrange,act:arrange,asset:index%2?'openJournal':'berryBasket',job:'books'},
   flowers:{name:mark,act:mark,asset:['flagBlue','flagYellow','flagGreen'][index%3],job:'decorate'},
  },
 }])
)));
