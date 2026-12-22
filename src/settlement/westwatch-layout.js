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
