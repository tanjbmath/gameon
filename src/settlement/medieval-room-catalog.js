// Closed Medieval district shells. Door offsets are fractions of the fitted
// shell's width: Sawmill and Blacksmith have off-centre doors, not shed entries.
// Stable sheds, gates, stalls, gazebos and the kiln chimney are open scenery.
export const medievalDistrictRooms=Object.freeze({
  workshop:['medWoodShop','Sawmill','joiner',-.19],
  sawmill:['medSawmill','Sawmill','sawyer',-.19],
  joinery:['medJoinery','Sawmill','cabinetmaker',-.19],
  forge:['medForge','Blacksmith','smith',.15],
  brassForge:['medBrassForge','Blacksmith','brass',.15],
  cottageRed:['medRowan','House_2','rowan',0,.405],
  cottageBlue:['medBluebell','House_3','home'],
  roseCottage:['medRosehip','House_4','home'],
  guestHouse:['medHoneyroof','Inn','guest'],
  mill:['medWindmill','Mill','grain'],
  cloverMill:['medCloverMill','Mill','flour'],
  hearthHall:['medFireside','House_2','hearth',0,.405],
  studyTower:['medStargazers','PointyTower','stars',0,.44],
  weatherStation:['medWeather','PointyTower','weather',0,.44],
  readingRoom:['medBirchReading','House_3','reading'],
  owlArchive:['medRedroof','House_4','archive'],
  mapmakersTower:['medMapmakers','Bell_Tower','maps'],
  tradersHall:['medTravellers','Inn','trade'],
  weighHouse:['medWeigh','House_4','scale'],
  countingHouse:['medCounting','House_4','ledger'],
  rangersLodge:['medRangers','House_1','trail'],
  apothecary:['medHerbalist','House_3','herbs'],
  birchInfirmary:['medBirchCare','House_4','care'],
  recoveryLodge:['medRecovery','Inn','recover'],
  firstAid:['medAid','House_1','firstAid'],
  washhouse:['medWashhouse','House_3','laundry'],
});

export const medievalRoomStyle=Object.freeze(Object.fromEntries(
  Object.entries(medievalDistrictRooms).map(([kind,[id,,purpose]])=>[id,{kind,purpose}])));

export const medievalPurposeGroup=Object.freeze({
  joiner:'work',sawyer:'work',cabinetmaker:'work',smith:'work',brass:'work',
  rowan:'home',home:'home',guest:'home',hearth:'home',
  grain:'mill',flour:'mill',
  stars:'study',weather:'study',reading:'study',archive:'study',maps:'study',trail:'study',
  trade:'commerce',scale:'commerce',ledger:'commerce',
  herbs:'care',care:'care',recover:'care',firstAid:'care',laundry:'care',
});

export function districtRoomFixtures(group,f){
  if(group==='work')return {
    station:f(-2.45,-2.45,1.71,2.60),bench:f(2.67,-1.95,1.38,2.52),
    stock:f(-2.79,.97,1.28,1.51),rack:f(2.72,-3.57,1.60,.65),
  };
  if(group==='home')return {
    bed:f(-2.31,-1.51,1.45,2.18),hearth:f(-1.43,-3.36,1.9,.85),
    table:f(2.27,-1.31,1.42,1.91),chest:f(2.41,1.28,1.25,1.30),
  };
  if(group==='mill')return {
    hopper:f(-2.27,-2.49,1.87,2.41),wheel:f(-2.25,-3.68,2.14,.54),
    bag:f(2.32,-1.62,1.53,2.38),bench:f(2.49,1.05,1.09,1.08),
  };
  if(group==='study')return {
    desk:f(-2.08,-1.18,1.55,2.12),shelves:f(2.09,-3.42,2.07,.62),
    instrument:f(2.18,-1.59,1.25,1.24),chest:f(2.19,1.24,1.05,1.02),
  };
  if(group==='commerce')return {
    counter:f(-2.47,-1.73,1.61,2.81),stock:f(2.68,-3.51,1.88,.73),
    table:f(2.60,-1.25,1.45,1.85),chest:f(2.67,1.68,1.34,1.26),
  };
  return {
    bed:f(-2.28,-1.66,1.37,2.12),counter:f(2.40,-1.39,1.57,2.33),
    shelves:f(2.14,-3.42,2.20,.61),bench:f(-2.36,1.19,1.31,1.32),
  };
}
