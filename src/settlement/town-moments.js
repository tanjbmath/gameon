import {buildings,distance,freightRail,riverAt,riverHalfWidth,sectors} from './definitions.js';
import {makeNavigation} from './layout.js';

export const townMoments=Object.freeze({
  fiddler:Object.freeze({window:50,scene:15}),
  star:Object.freeze({window:32,scene:4}),
  // Crossings are spectacle: nothing to tap, nothing to claim, nothing kept.
  carpet:Object.freeze({window:18,crossing:'carpet'}),
  ship:Object.freeze({window:18,crossing:'ship'}),
});
export const momentKinds=Object.freeze(Object.keys(townMoments));
// Both of these are read off the specs above rather than written out again, so a
// kind that gains, loses or renames a crossing cannot leave a stale list behind
// in the renderer or in the round.
export const crossingKinds=Object.freeze(momentKinds.filter(kind=>townMoments[kind].crossing));
export const startsTownMoment=kind=>Object.hasOwn(townMoments,kind);
export const isCrossingMoment=kind=>crossingKinds.includes(kind);
// A crossing clears the tallest thing on the paths it can take, measured rather
// than assumed. Walking the eight headings across a finished Space town against
// the rendered scene, the tallest obstruction the hull passes over is the Flint
// Forge with its installed district machinery: 10.75 world units on ground at
// -0.01, so the hull's own half height of 1.85 puts its underside at 12.6. The
// tallest building in the kit is nowhere near that; the district dressing on top
// is what sets the number, which is why ten was not enough and the ship flew
// through the forge roof on the 45-degree diagonal.
// 14.5 leaves about 1.9 of air over that roof. The margin is deliberate: the
// hull bobs .06 and a wide flat roof skimmed at a glance reads as a clip rather
// than a clearance. Height is also what makes the ground shadow read as height,
// and at the game's camera the gap between hull and shadow grows by cos(pitch)
// per metre; a Space-era town costs nothing extra in frame time at this height.
export const crossingClearance=14.5;
export const crossingSeconds=15;
export const owlcrestSky=Object.freeze({x:sectors.education.badge[0],z:sectors.education.badge[1]});
const mix=value=>{
  value=Math.imul(value^(value>>>16),0x45d9f3b);
  value=Math.imul(value^(value>>>16),0x45d9f3b);
  return (value^(value>>>16))>>>0;
};
const legacyCheckpointSpan=325;
const kindAt=ordinal=> ordinal%2 ? 'star' : 'fiddler';

export function restoreTownMoment(raw,time){
  if(!raw||!Number.isInteger(raw.ordinal)||raw.ordinal<0||raw.ordinal>1e7
    ||!Number.isFinite(raw.nextAt)||raw.nextAt<0||raw.nextAt>time+legacyCheckpointSpan)return null;
  const {ordinal,nextAt,startedAt,invitedAt}=raw;
  // Saves written before the crossings existed carry no kind; theirs is the
  // ordinal's kind, exactly as before.
  // A save taken during the old flying-car crossing carries that kind; the
  // crossing keeps nothing, so it resumes as the ship it became.
  const kind=raw.kind==null?kindAt(ordinal):raw.kind==='car'?'ship':raw.kind;
  if(!Object.hasOwn(townMoments,kind))return null;
  if(startedAt==null)return {kind,ordinal,nextAt,startedAt:null,invitedAt:null};
  if(!Number.isFinite(startedAt)||startedAt<nextAt||startedAt>time)return null;
  const {window}=townMoments[kind];
  if(invitedAt!=null&&(!Number.isFinite(invitedAt)||invitedAt<startedAt||invitedAt>time||invitedAt>=startedAt+window))return null;
  return {kind,ordinal,nextAt,startedAt,invitedAt:invitedAt??null};
}

export function activeTownMoment(state){
  const active=state.townMoment;
  if(active?.startedAt==null)return null;
  const kind=active.kind??kindAt(active.ordinal), spec=townMoments[kind];
  if(!spec)return null;
  const end=kind==='star'||active.invitedAt==null?active.startedAt+spec.window:active.invitedAt+spec.scene;
  return state.time<end ? {...active,kind} : null;
}

export function inviteTownMoment(state,kind,startedAt){
  const active=activeTownMoment(state);
  if(!active||active.kind!==kind||active.startedAt!==startedAt||active.invitedAt!=null)return false;
  state.townMoment={...state.townMoment,invitedAt:state.time};
  return true;
}

export function startTownMoment(state,kind,round){
  const ordinal=round*2+(kind==='star'?1:0);
  state.townMoment={kind,ordinal,nextAt:state.time,startedAt:state.time,invitedAt:null};
}

// The fiddler's usual ground, by Lantern Green. Tried first so a small town keeps
// the stage it has always had, but only as a preference: a grown town fills the
// green, and a fixed list of spots runs out as the catalogue does.
const danceGround=Object.freeze([[9.1,6.7],[11.1,7.5],[7,5.8],[14.2,6.5],[18.5,4.5],[22,8.5],[5.15,13.2],[12.2,17],[20,17.5],[23,19]]);
const danceHome=Object.freeze({x:14.2,z:10.6});
// Reserve clearance around the short stroll as well as the small dance pair.
const danceClearance=2.6;
// The order a placement search tries ground in: a building's four faces, then its corners.
const danceFaces=Object.freeze([[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]);
const danceSteps=Object.freeze([.3,.9,1.8,3,4.5,6.5]);
const dancePair=(x,z)=>({a:{x:x-.8,z:z-.7},b:{x:x+.75,z:z+.75}});

function dryGround(a,b){
  for(const point of [a,b]){
    if(Math.abs(point.x-riverAt(point.z))<=riverHalfWidth(point.z)+.7)return false;
    if(point.x>=freightRail.start-.5&&Math.abs(point.z-freightRail.z)<=1.4)return false;
  }
  return true;
}

export function fiddlerClearing(state){
  const placements=[...state.buildings,...state.jobs.filter(job=>!job.upgrade).map(job=>job.pose)];
  const nav=makeNavigation(placements,state.ownedPlots,danceClearance);
  const fits=pair=>dryGround(pair.a,pair.b)&&nav.lineClear(pair.a,pair.b);
  for(const [x,z] of danceGround){
    const pair=dancePair(x,z);
    if(fits(pair))return pair;
  }
  // No room on his old ground, so look where the town itself has room: the open
  // space around its own buildings, nearest to his usual stage first, the same
  // way building placement searches. Clearance is unchanged; only the list of
  // places to try now comes from the town instead of a fixed ten.
  const venues=state.buildings
    .filter(pose=>!pose.id?.startsWith('store-')&&Object.hasOwn(sectors,pose.sector)&&buildings[pose.kind])
    .sort((one,two)=>distance(one,danceHome)-distance(two,danceHome));
  for(const pose of venues){
    const {width,depth}=buildings[pose.kind];
    for(const step of danceSteps)for(const [u,v] of danceFaces){
      const pair=dancePair(pose.x+u*(width*.5+danceClearance+step),pose.z+v*(depth*.5+danceClearance+step));
      if(fits(pair))return pair;
    }
  }
  return null;
}

export function fiddlerPose(path,visit,time){
  if(!path||!visit)return null;
  const {a,b}=path, age=(visit.invitedAt??time)-visit.startedAt;
  const meters=distance(a,b), walking=meters/1.05, spacing=1.4, loop=2*(walking+spacing);
  const t=age%loop, fromA=t<walking+spacing;
  const legTime=fromA?t:t-walking-spacing;
  const moving=visit.invitedAt==null&&legTime<walking;
  const progress=Math.min(1,legTime/walking), amount=fromA?progress:1-progress;
  return {x:a.x+(b.x-a.x)*amount,z:a.z+(b.z-a.z)*amount,moving,
    facing:!moving?.43:Math.atan2(b.x-a.x,b.z-a.z)+(fromA?0:Math.PI)};
}

// A crossing is a straight line from outside one edge of the built town to
// outside the opposite edge. Direction, height and timing come from the moment
// itself, so a save always produces the same crossing and a test can assert it.
export function crossingFor(event,state){
  const spec=event&&townMoments[event.kind];
  if(!spec?.crossing)return null;
  const poses=state.buildings??[];
  if(!poses.length)return null;
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const pose of poses){
    if(!Number.isFinite(pose.x)||!Number.isFinite(pose.z))continue;
    left=Math.min(left,pose.x);right=Math.max(right,pose.x);
    top=Math.min(top,pose.z);bottom=Math.max(bottom,pose.z);
  }
  if(!Number.isFinite(left))return null;
  const centre={x:(left+right)/2,z:(top+bottom)/2};
  // The path runs a little past the town at each end, not far past it: the game's
  // own camera shows about 26 units across, so a much longer line spends most of
  // its run outside the frame.
  const span=Math.max(right-left,bottom-top,12)+6;
  const turn=mix((Math.round((event.startedAt??0)*1000)^Math.imul((event.ordinal??0)+1,0x9e3779b1))>>>0)%8;
  const angle=turn*Math.PI/4;
  const dx=Math.cos(angle),dz=Math.sin(angle);
  const half=span/2;
  return {
    kind:spec.crossing,
    from:{x:centre.x-dx*half,z:centre.z-dz*half},
    to:{x:centre.x+dx*half,z:centre.z+dz*half},
    angle:Math.atan2(dx,dz),
    clearance:crossingClearance,
    seconds:crossingSeconds,
  };
}
