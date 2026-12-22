import {sectors} from './definitions.js';
import {entrance} from './layout.js';

// Outdoor meeting places beside familiar starter buildings, not their doors.
const posts={
  industry:['shop',-2.5,'the Woodcutters’ Shop'],
  residential:['home-west',2.2,'Rowan Cottage'],
  agriculture:['barley',2.2,'the barley field'],
  entertainment:['green',-2.2,'the pavilion'],
  education:['owlcrest-school',-2.2,'the schoolhouse'],
  commerce:['coppercross-market',2.2,'the market'],
  environment:['fernbank-nursery',-2.2,'the nursery'],
  healthcare:['willowrest-clinic',2.5,'the clinic'],
};
export const postDistricts=Object.keys(posts);
export const watchMeetingPost={x:-36,z:1.2};
export const districtMeetingName=district=>posts[district]?.[2]??'the Westwatch post';

const pathCache=new WeakMap();
export function districtMeetingPost(state,district,nav){
  if(district==='watch')return watchMeetingPost;
  if(!Object.hasOwn(posts,district))return null;
  let cache=pathCache.get(nav);
  if(!cache)pathCache.set(nav,cache=new Map());
  if(cache.has(district))return cache.get(district);
  const [id,side]=posts[district], site=state.buildings.find(p=>p.id===id);
  const [x,z]=sectors[district].badge;
  const raw=site?entrance(site,1.75,side):{x,z};
  const candidates=site?[raw,entrance(site,2.8,side),entrance(site,2.4,-side),{x,z}]:[raw];
  const point=candidates.find(nav.clear)??nav.project(raw);
  const walk=[[0,2.3],[0,-2.3],[2.3,0],[-2.3,0]]
    .map(([dx,dz])=>({x:point.x+dx,z:point.z+dz})).filter(p=>nav.lineClear(point,p));
  const post={point,walk};
  cache.set(district,post);
  return post;
}

// Westwatch uses a separate actor renderer. Keep the same live raid override,
// but replace the lead's constant patrol with a brief out-and-back.
export function watchPostPose(time){
  const t=((time+17)%84+84)%84;
  const out=t>=73&&t<77;
  const back=t>=79&&t<83;
  const offset=t<73||t>=83?0:out?(t-73)*.58:back?(83-t)*.58:2.32;
  return {x:watchMeetingPost.x,z:watchMeetingPost.z+offset,moving:out||back,
    face:back?Math.PI:0};
}
