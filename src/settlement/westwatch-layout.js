import {elevation} from './landscape.js';
// Frontier buildings are authored independently of the district build grid.
export const westwatchBuildings=Object.freeze([
  {name:'SmallSquareTower',rank:1,size:6,x:-39,z:-3.9,w:2.55,d:2.55},
  {name:'Stable',rank:2,size:5.5,x:-34.6,z:-4.4,w:5.5,d:3.95},
  {name:'PointyTower',rank:3,size:7.7,x:-43.6,z:-4.3,w:2.2,d:2.2},
]);
export function westwatchObstacles(state){
  const {watch,training}=state.realm;
  return westwatchBuildings.filter(b=>watch>=b.rank||(training&&watch===b.rank-1))
    .map(b=>({x:b.x,z:b.z,axes:[[1,0],[0,1]],half:[b.w/2,b.d/2]}));
}

// A real, bracketed open-air watch deck beside the crenellations (never the
// sloping spire). It is exterior to the tower's solid footprint.
export function westwatchLadders(state,nav){
  return westwatchBuildings.filter(b=>b.name!=='Stable'&&state.realm.watch>=b.rank).flatMap(b=>{
    const y=elevation(b.x,b.z),front=b.z+b.d/2;
    const top=y+(b.rank===1?5.52:5.38),deck={x:b.x+(b.rank===1?-.82:0),z:front+.84,w:1.95,d:1.64,bottom:top-.19,top,look:'watch-deck'};
    const ladder={x:deck.x,z:deck.z+deck.d/2+.035,top,name:b.rank===1?'Guard tower':'Pointed tower',tower:b.name,towerX:b.x,towerWidth:b.w,deck};
    const ground=elevation(ladder.x,ladder.z);
    const feet={x:ladder.x,z:ladder.z+.48};
    const landing={x:deck.x,z:deck.z+.10};
    // Keep ladders usable without shifting a saved layout; skip any occupied
    // approach or deck path rather than spawning it through other scenery.
    if(!nav.clear(feet)||!nav.clear(landing)||!nav.lineClear(feet,landing))return [];
    const rails=[-1,1].map(side=>({x:deck.x+side*(deck.w/2-.055),z:deck.z,w:.11,d:deck.d,bottom:top,top:top+.83,look:'watch-rail'}));
    // Front rail is interrupted only at the ladder opening.
    for(const side of [-1,1])rails.push({x:deck.x+side*.73,z:deck.z+deck.d/2-.06,w:.49,d:.10,bottom:top,top:top+.83,look:'watch-rail'});
    return [{...ladder,bottom:ground,blocks:[deck,...rails]}];
  });
}
