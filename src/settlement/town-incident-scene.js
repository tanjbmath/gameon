import * as THREE from 'three';
import {makeCareStation, makeFieldCareGround, makeSkep, makeWorkshopRecovery} from './incident-props.js';
import { seasonVisual } from './seasonal-canopy.js';
import { elevation, randomSource } from './landscape.js';
import { activeTownIncident, incidentTiming } from './town-incidents.js';
import { localLaneNetwork } from './local-lanes.js';
import { riverAt, riverHalfWidth, sectors, settlementBounds } from './definitions.js';
import { incidentWorkerPose, planIncidentWorkers, recoveryWorkerPose } from './town-incident-workers.js';
import {repairProgress,workshopOpenAt} from './incident-recovery.js';
import {entrance} from './layout.js';

export const effects = {
  fire: { color:'#5d544b', count:24, spread:1.25, height:4.8, drift:2.15, cycle:3.5 },
  drought: { color:'#b17b3f', count:28, spread:4.8, height:1.05, drift:4, cycle:3.4, opacity:.68 },
  storm: { color:'#a7d9ff', count:46, spread:5.6, height:5.4, drift:.9, cycle:.91, falling:true, flake:.082, opacity:.77 },
  // Snow falls, slowly, and the flakes are opaque: a translucent flake on grass is
  // a tint, not a shape.
  coldSnap: { color:'#f4f8fb', count:44, spread:7.4, height:4.2, drift:.7, cycle:6.2, falling:true, solid:true },
  // The flurry: more flakes than the cold snap, bigger, faster and spread wider,
  // because what has to read here is snow coming down rather than the dusting
  // getting denser.
  snowfall: { color:'#fbfdff', count:60, spread:13, height:9, drift:1.2, cycle:2.4, falling:true, solid:true, flake:.4 },
};
export const props = {
  outbreak: [],
  drought: [['bucket',.66,0,0,0],['bucket',.51,.75,.16,0]],
  fire: [['bucket',.64,-.7,.36,0],['bucket',.56,.85,-.18,.16]],
  accident: [['crate',.8,0,0,.9],['crate',.66,-.96,.35,-.66],
    ['crate',.65,.83,.26,.48],['sack',.65,.47,-.77,.56]],
  bees: [],
  // Sacks by the door: what people actually do when the cold comes.
  coldSnap: [['sack',.62,0,0,0],['sack',.54,.92,.34,.24],['sack',.5,-.86,.3,-.3]],
  // Nothing stands at the site of a snowfall: the weather is the event, and a prop
  // beside a school in a blizzard reads as clutter.
  snowfall: [],
};

// Where an incident stands relative to its own building. A kind without an entry
// throws inside the render loop, which blanks the whole view rather than one
// incident, so every kind needs one and a test says so.
export const incidentPlacements = {
  outbreak:[.45,3.15], drought:[.4,3.2], fire:[1.35,2.9], storm:[0,0], accident:[.7,2.65],
  bees:[.37,1.45],
  coldSnap:[0,0], snowfall:[0,0],
};

// Snow lands as patches, not as specks, and it lands across the town rather than
// around one building: snow lying on a town is a town-wide event, which is also why
// the cold tint works. The patches are derived from the town's own extent, with the
// same rejections as before: off the lanes, clear of the buildings, off the water.
// Nothing is placed by hand, so a different layout gets its own snow.
const snowLanding = Object.freeze({
  step:2.4, laneGap:.75, buildingGap:.9, waterGap:1.6, most:300,
  // A dusting is mostly small. The radius is drawn from a curve that favours the
  // small end, so the biggest patch is about three and a half times the smallest
  // and there are far more small ones than big ones.
  radius:[.42,1.45], gap:[.8,2.6],
});

function distanceToSegment(x,z,a,b) {
  const dx=b.x-a.x, dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-(a.x+dx*t),z-(a.z+dz*t));
}

// Deterministic jitter, so the same town gets the same snow every time it runs.
function scatter(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function snowPatches(site,lanes,buildings) {
  const segments=[];
  for(const points of Object.values(lanes??{})){
    if(!Array.isArray(points)||points.length<2)continue;
    for(let i=1;i<points.length;i++)segments.push([points[i-1],points[i]]);
  }
  const onLane=(x,z)=>segments.some(([a,b])=>distanceToSegment(x,z,a,b)<snowLanding.laneGap);
  const onBuilding=(x,z)=>(buildings??[]).some(pose=>Number.isFinite(pose?.x)
    && Math.hypot(pose.x-x,pose.z-z)<snowLanding.buildingGap+(pose.size??1.6)+.9);
  const onWater=(x,z)=>Math.abs(x-riverAt(z))<riverHalfWidth(z)+snowLanding.waterGap;
  // The town's own extent is the districts it is made of, not the bounding box of
  // every building, which reaches out to landmarks and forest.
  const boxes=Object.values(sectors).map(sector=>sector.bounds).filter(box=>Array.isArray(box)&&box.length===4);
  if(!boxes.length)return [];
  const minX=Math.min(...boxes.map(box=>box[0])), maxX=Math.max(...boxes.map(box=>box[1]));
  const minZ=Math.min(...boxes.map(box=>box[2])), maxZ=Math.max(...boxes.map(box=>box[3]));
  // Seeded from the town, not from the incident's site: winter's snow must be the
  // same snow whether or not something is happening, or the ground changes under a
  // passing incident.
  const random=scatter(17);
  const out=[];
  for(let x=minX;x<=maxX;x+=snowLanding.step){
    for(let z=minZ;z<=maxZ;z+=snowLanding.step){
      const px=x+(random()-.5)*snowLanding.step*1.4, pz=z+(random()-.5)*snowLanding.step*1.4;
      if(onLane(px,pz)||onBuilding(px,pz)||onWater(px,pz))continue;
      const small=random()**2.4;
      const radius=snowLanding.radius[0]+(snowLanding.radius[1]-snowLanding.radius[0])*small;
      // Snow drifts: some patches sit close enough to touch and others leave bare
      // ground between them, so the gap each patch demands is drawn, not fixed.
      const gap=snowLanding.gap[0]+(snowLanding.gap[1]-snowLanding.gap[0])*random();
      // About a third of the patches are allowed to land on one already there, so
      // two of them merge into a drift. A drift is the thing that stops a snowfall
      // reading as a pattern of dots.
      const merged=random()<.35;
      if(!merged&&out.some(p=>Math.hypot(p.x-px,p.z-pz)<gap))continue;
      out.push({x:+px.toFixed(2),z:+pz.toFixed(2),radius:+radius.toFixed(2),
        shade:+(.86+random()*.18).toFixed(3), turn:+(random()*Math.PI*2).toFixed(3)});
    }
  }
  // Thin by shuffling rather than by striding: an even stride is what made the
  // first version read as a pattern of white dots on a lawn.
  if(out.length<=snowLanding.most)return out;
  const shuffled=out.slice();
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  return shuffled.slice(0,snowLanding.most);
}

// How much of the town's own ground the snow covers, as a fraction of the box the
// town occupies. A number, so "snow across the town" can be argued about.
export function snowCoverage(patches,buildings) {
  const places=(buildings??[]).filter(pose=>Number.isFinite(pose?.x)&&Number.isFinite(pose?.z));
  if(!places.length)return 0;
  const width=Math.max(...places.map(p=>p.x))-Math.min(...places.map(p=>p.x));
  const depth=Math.max(...places.map(p=>p.z))-Math.min(...places.map(p=>p.z));
  const area=Math.max(1,width*depth);
  const covered=patches.reduce((sum,p)=>sum+Math.PI*p.radius*p.radius,0);
  return +(covered/area).toFixed(3);
}

function makeFlames(group) {
  const rings = [[0,.12,0],[.23,.27,-.05],[.52,.18,.07],[.77,.11,-.04],[1,.006,.13]];
  const vertices = [], faces = [];
  for (const [height,radius,bend] of rings) {
    for (let i=0;i<7;i++) {
      const angle = i*Math.PI*2/7;
      vertices.push(Math.cos(angle)*radius+bend,height,Math.sin(angle)*radius);
    }
  }
  for (let ring=0;ring<rings.length-1;ring++) {
    for (let i=0;i<7;i++) {
      const a=7*ring+i, b=7*ring+(i+1)%7;
      faces.push(a,a+7,b,b,a+7,b+7);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const outer = new THREE.MeshBasicMaterial({color:'#ff711e',toneMapped:false});
  const inner = new THREE.MeshBasicMaterial({color:'#ffdc65',toneMapped:false});
  return [[-.44,.06,1.12],[.03,-.18,1.42],[.49,.13,.74]].map(([x,z,height],i)=>{
    const flame = new THREE.Group();
    flame.position.set(x,.07,z);
    flame.rotation.y = i*1.2;
    flame.add(new THREE.Mesh(geometry,outer));
    const core = new THREE.Mesh(geometry,inner);
    core.position.z = .15;
    core.scale.set(.73,.67,.73);
    flame.add(core);
    group.add(flame);
    return {flame,height};
  });
}

function workerAlertMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const context = canvas.getContext('2d');
  context.lineJoin = 'round';
  context.lineWidth = 5;
  context.fillStyle = '#b24b26';
  context.strokeStyle = '#ffe6b2';
  context.beginPath();
  context.moveTo(48,8);
  context.lineTo(86,45);
  context.lineTo(48,87);
  context.lineTo(10,45);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = '#fff3d0';
  context.beginPath();
  context.roundRect(44,24,8,28,4);
  context.fill();
  context.beginPath();
  context.arc(48,63,4.5,0,Math.PI*2);
  context.fill();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({map,depthWrite:false,toneMapped:false});
}

function recoveryProgress(elapsed,duration) {
  return THREE.MathUtils.clamp(
    (elapsed-duration*incidentTiming.recoveryStart)/(Math.max(.001,duration)*(1-incidentTiming.recoveryStart)),0,1);
}

export function incidentWeatherStrength(elapsed,duration) {
  const progress = recoveryProgress(elapsed,duration);
  return 1 - THREE.MathUtils.smoothstep(progress,0,1);
}
export const particleHeight = (effect,phase) => .12 + (effect.falling ? 1-phase : phase)*effect.height;

// How much snow stands on the ground, as a multiple of the season's own dusting.
// A season with snow in it is 1, so winter never renders bare. A cold snap grows
// its own snow above the season and melts it back to that baseline. A snowfall fills the season's ground in
// while it runs and melts back to the season rather than to bare grass.
export function snowCoverScale({seasonSnow = false, kind = null, recovering = false, elapsed = 0, duration = 0} = {}) {
  const season = THREE.MathUtils.clamp(Number(seasonSnow),0,1);
  const span = Math.max(.001, duration);
  const melted = recoveryProgress(elapsed,span);
  if (kind === 'coldSnap') {
    const fresh = THREE.MathUtils.lerp(1,.09,season);
    return season + fresh * (recovering ? 1-melted : THREE.MathUtils.clamp(elapsed/(span*.34),0,1));
  }
  if (kind === 'snowfall') {
    const peak = season + .15;
    if (!recovering) return season + (peak - season) * Math.min(1, elapsed / (span * .5));
    return peak + (season - peak) * melted;
  }
  return season;
}

export function createTownIncidentScene(scene, object, makeWorker, dressWorker, reducedMotion, {terrainSnow=false}={}) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const placements = incidentPlacements;
  // Snow lies on the ground, in world space, because where it may land depends on
  // the town's own lanes and buildings rather than on the site's frame.
  const snowGroup = new THREE.Group();
  scene.add(snowGroup);
  // Four shades rather than one, and a seven-sided patch rather than a circle:
  // identical white ellipses at identical angles are what made the first version
  // read as decoration. The shape is still a disc of snow, just not a tidy one.
  const snowShades = ['#f6fafd','#eef4f8','#e4ecf2','#f9fcff'].map(color =>
    new THREE.MeshStandardMaterial({ color, roughness:.95, metalness:0 }));
  const snowGeometry = new THREE.CircleGeometry(1, 7);
  let snowSiteId = null;

  function dressSnow(site, state) {
    const id = site?.id ?? 'season';
    if (snowSiteId === id) return;
    snowSiteId = id;
    while (snowGroup.children.length) snowGroup.remove(snowGroup.children[0]);
    const lanes = localLaneNetwork(state).routes ?? {};
    for (const patch of snowPatches(site, lanes, state.buildings)) {
      const shade = snowShades[Math.min(snowShades.length - 1, Math.floor((patch.shade ?? 1) * 3.2))];
      const mesh = new THREE.Mesh(snowGeometry, shade);
      mesh.position.set(patch.x, elevation(patch.x, patch.z) + .045, patch.z);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = patch.turn ?? 0;
      mesh.userData.radius = patch.radius;
      mesh.scale.setScalar(.001);
      snowGroup.add(mesh);
    }
  }

  const items = Object.fromEntries(Object.entries(props).map(([kind,placements]) => {
    const holder = new THREE.Group();
    holder.visible = false;
    group.add(holder);
    const models = placements.map(([name,size,x,z,angle]) => object(name,size,holder,x,z,.05,angle));
    return [kind,{holder,models,placements}];
  }));
  const station = makeCareStation();
  station.position.set(-.18,.06,.12);
  station.scale.setScalar(1.12);
  items.outbreak.holder.add(station);
  object('mug',.26,station,-.07,.17,.67);
  const fieldCare = makeFieldCareGround();
  items.drought.holder.add(fieldCare.dry,fieldCare.wet);
  const rebuild=makeWorkshopRecovery();
  rebuild.group.position.set(-1.35,.01,-.35);
  rebuild.group.visible=false;
  items.fire.holder.add(rebuild.group);
  const skep = makeSkep();
  skep.position.set(-.18,.05,.19);
  skep.scale.setScalar(.95);
  items.bees.holder.add(skep);
  const flames = makeFlames(group);
  const fireGlow = new THREE.PointLight('#ff8b29',0,5.4,2);
  fireGlow.position.set(0,.9,0);
  group.add(fireGlow);
  const embers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshBasicMaterial({color:'#ffbc43',toneMapped:false}),15);
  embers.frustumCulled = false;
  embers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(embers);
  const stormCloud = new THREE.Group();
  const cloudGeometry = new THREE.IcosahedronGeometry(1,1);
  const cloudMaterial = new THREE.MeshStandardMaterial({color:'#738b9e',roughness:1});
  for (const [x,y,z,size] of [[-1.5,0,.0,1.1],[-.38,.2,-.14,1.35],[.75,.06,.15,1.27],[1.55,-.18,0,.94],[.2,.58,-.25,.93]]) {
    const puff = new THREE.Mesh(cloudGeometry,cloudMaterial);
    puff.position.set(x,y,z);
    puff.scale.set(size,size*.6,size*.82);
    stormCloud.add(puff);
  }
  group.add(stormCloud);
  // A swarm is the one incident whose subject is a moving cloud. Three rounds of
  // this: brown specks read as gravel, then amber read as a fireball, because
  // amber on grass separates on hue and not on value. Bees are dark. A dark mass
  // gives value contrast against grass and against the road, which is the read
  // that survives being seen at a hundred pixels. Many small bodies rather than a
  // few big ones, so the edge is textured instead of lobed, with a handful of warm
  // specks inside it for life. It sits in the scene's lighting like everything
  // else in this town: no unlit flat colour, nothing emissive enough to glow.
  const swarmCount = 32;
  const swarmBody = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({color:'#2b2119',roughness:.95}),swarmCount);
  swarmBody.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  swarmBody.frustumCulled = false;
  group.add(swarmBody);
  const swarmBands = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({color:'#edb044',roughness:.7}),swarmCount);
  swarmBands.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  swarmBands.frustumCulled = false;
  group.add(swarmBands);
  const swarmDummy = new THREE.Object3D();
  const puddles = new THREE.Group();
  const puddleGeometry = new THREE.CircleGeometry(1,14);
  const puddleMaterial = new THREE.MeshBasicMaterial({color:'#719dc0',transparent:true,opacity:.45,depthWrite:false});
  for (const [x,z,size] of [[-2.6,2.1,.65],[2.3,2.5,.83],[-2.2,-1.7,.53]]) {
    const puddle = new THREE.Mesh(puddleGeometry,puddleMaterial);
    puddle.rotation.x = -Math.PI/2;
    puddle.position.set(x,.06,z);
    puddle.scale.set(size,size*.63,1);
    puddles.add(puddle);
  }
  group.add(puddles);
  // Long enough for the busiest weather in the table, whatever that is: an
  // instance the pool never writes keeps its identity matrix and draws a unit
  // icosahedron at the site, which is a white blob over half the town.
  const seedCount = Math.max(42, ...Object.values(effects).map(effect => effect.count));
  const pool = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshBasicMaterial({transparent:true,opacity:.42,depthWrite:false}),seedCount);
  pool.count = 0;
  pool.frustumCulled = false;
  pool.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(pool);
  const random = randomSource(775);
  // A short array is a crash inside the render loop, which blanks the whole view.
  const seeds = Array.from({length:seedCount},()=>[random(),random(),random()]);
  // A flurry falls over the whole town, not over one building. The site-anchored
  // pool above puts an incident's weather at its own site, which for a snowfall is
  // a school off the north edge of the camera: the ground filled in and no flake
  // was ever in frame. This emitter covers the settlement's own bounds instead.
  const townFallCount = 700;
  const townFallSeeds = Array.from({length:townFallCount},()=>[random(),random(),random()]);
  const townFall = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshBasicMaterial({color:effects.snowfall.color,transparent:true,depthWrite:false}),townFallCount);
  townFall.frustumCulled = false;
  townFall.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  townFall.count = 0;
  scene.add(townFall);
  const dummy = new THREE.Object3D();
  const waterOrigin = new THREE.Vector3();
  const sprays = new THREE.InstancedMesh(embers.geometry,
    new THREE.MeshBasicMaterial({color:'#98eaff',toneMapped:false}),16);
  sprays.count = 0;
  sprays.frustumCulled = false;
  sprays.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(sprays);
  const crew = [];
  let badgeMaterial, lastPlans, lastIncident, lastLayout;
  let currentKind, currentEffect;

  function updateWorkers(incident, state, getPlacements, layout, medievalDistricts, dt) {
    // A blocked route can leave the first worker slot unallocated. Skipping
    // sparse slots keeps the next animation frame (and save) running.
    for (const actor of crew) if (actor) actor.group.visible = false;
    sprays.count = 0;
    if (!incident) return;
    if (incident.active !== lastIncident || lastLayout !== layout) {
      lastPlans = planIncidentWorkers(incident,getPlacements(),state.ownedPlots);
      lastIncident = incident.active;
      lastLayout = layout;
    }
    for (const plan of lastPlans) {
      const pose = recoveryWorkerPose(plan,incident,reducedMotion.matches) ?? incidentWorkerPose(plan,incident.elapsed,incident.recovering,reducedMotion.matches);
      if (!pose) continue;
      const actor = crew[plan.index] ??= makeWorker(plan.index);
      if (!actor.incidentBadge) {
        badgeMaterial ??= workerAlertMaterial();
        actor.incidentBadge = new THREE.Sprite(badgeMaterial);
        actor.incidentBadge.position.y = 2.16/actor.group.scale.y;
        actor.incidentBadge.scale.setScalar(.7/actor.group.scale.y);
        actor.group.add(actor.incidentBadge);
      }
      if (pose.tool==='skep' && !actor.tools.has('skep')) {
        const basket=makeSkep();
        basket.scale.setScalar(.6/actor.group.scale.x);
        basket.rotation.x=Math.PI/2;
        basket.position.y=-.31/actor.group.scale.x;
        actor.hand.add(basket);
        actor.tools.set('skep',basket);
      }
      actor.person.sector = incident.spec.sector;
      dressWorker(actor,medievalDistricts);
      actor.group.visible = true;
      actor.group.position.set(pose.x,elevation(pose.x,pose.z),pose.z);
      actor.group.rotation.y = pose.facing;
      actor.incidentBadge.visible = Boolean(pose.alert);
      for (const [tool,item] of actor.tools) item.visible = pose.tool === tool;
      const action = actor.clips[pose.motion];
      if (actor.running !== action) {
        actor.running?.fadeOut(.12);
        action.reset().fadeIn(.12).play();
        if (['water','pick','drop','pour'].includes(pose.motion)) action.setDuration(1.6);
        action.time = Math.min(pose.clipTime ?? 0, action.getClip().duration*.9);
        actor.running = action;
      }
      actor.mixer.update(dt);
      if (pose.tool && pose.motion==='walk') actor.lockCarry();
      if (pose.motion==='water' && pose.clipTime > .35) {
        actor.hand.getWorldPosition(waterOrigin);
        const fire = incident.active.kind==='fire';
        const toX = pose.waterTarget?.x ?? (fire ? group.position.x : pose.x+Math.sin(pose.facing)*1.35);
        const toZ = pose.waterTarget?.z ?? (fire ? group.position.z : pose.z+Math.cos(pose.facing)*1.35);
        const toY = elevation(toX,toZ)+.12;
        for (let i=0;i<8;i++) {
          const t = (pose.clipTime*2.7+i/8)%1;
          dummy.position.set(THREE.MathUtils.lerp(waterOrigin.x,toX,t),
            THREE.MathUtils.lerp(waterOrigin.y,toY,t)+Math.sin(t*Math.PI)*.23,
            THREE.MathUtils.lerp(waterOrigin.z,toZ,t)+(seeds[i][1]-.5)*t*.45);
          dummy.scale.setScalar((fire?1:1.42)*(.045+(1-t)*.033));
          dummy.updateMatrix();
          sprays.setMatrixAt(sprays.count++,dummy.matrix);
        }
      }
    }
    if (sprays.count) sprays.instanceMatrix.needsUpdate = true;
  }

  return (state, getPlacements, layout, medievalDistricts, dt,snowBaseline=seasonVisual(state).snow)=>{
    const incident = activeTownIncident(state);
    group.visible = Boolean(incident);
    // Snow belongs to the season as well as to the cold snap, so it is drawn
    // before the incident path returns: a winter with nothing happening is still
    // a winter with snow on the ground.
    const weatherKind = incident?.active?.kind ?? null;
    const strength = incident ? incidentWeatherStrength(incident.elapsed,incident.spec.duration) : 0;
    // The flurry across the town: the same flakes, placed by the settlement's own
    // bounds rather than by the incident's site.
    const townFlurry = weatherKind === 'snowfall' && strength > 0;
    townFall.visible = townFlurry;
    if (townFlurry) {
      const flurry = effects.snowfall;
      const fallMotion = reducedMotion.matches ? .8 : (incident?.elapsed ?? 0);
      const cx = (settlementBounds.left + settlementBounds.right) / 2;
      const cz = (settlementBounds.top + settlementBounds.bottom) / 2;
      const width = (settlementBounds.right - settlementBounds.left) * .8;
      const depth = (settlementBounds.bottom - settlementBounds.top) * .8;
      const count = Math.ceil(townFallCount*strength);
      townFall.material.opacity = .9*strength;
      for (let i = 0; i < count; i++) {
        const [rx, rz, offset] = townFallSeeds[i];
        const t = (fallMotion / flurry.cycle + offset) % 1;
        dummy.position.set(cx + (rx - .5) * width + t * flurry.drift,
          .2 + (1 - t) * flurry.height, cz + (rz - .5) * depth);
        const flake=(.21 + .24*rx) * (.7 + .30*strength);
        dummy.scale.set(flake,flake*.77,flake);
        dummy.rotation.z = -.22;
        dummy.updateMatrix();
        townFall.setMatrixAt(i, dummy.matrix);
      }
      townFall.instanceMatrix.needsUpdate = true;
      townFall.count = count;
    }
    const snowKind = weatherKind === 'coldSnap';
    const seasonSnow = snowBaseline;
    const grow = snowCoverScale({
      seasonSnow, kind: weatherKind,
      recovering: Boolean(incident?.recovering),
      elapsed: incident?.elapsed ?? 0,
      duration: incident?.spec?.duration ?? 0,
    });
    // Tiny patches at the very start/end aren't visible, so skip their draws.
    const snowing = !(terrainSnow && seasonSnow) && grow>.012;
    snowGroup.visible = snowing;
    if (snowing) {
      dressSnow(snowKind ? incident.site : null, state);
      for (const mesh of snowGroup.children) mesh.scale.setScalar(mesh.userData.radius * grow);
    }
    if (!incident) {
      updateWorkers(null,state,getPlacements,layout,medievalDistricts,dt);
      return;
    }
    const {active,site,spec,elapsed,recovering} = incident;
    const {kind} = active;
    const motion = reducedMotion.matches ? .8 : elapsed;
    const [dx,dz] = placements[kind];
    const x = site.x + dx*Math.cos(site.angle) + dz*Math.sin(site.angle);
    const z = site.z - dx*Math.sin(site.angle) + dz*Math.cos(site.angle);
    group.position.set(x,elevation(x,z),z);
    group.rotation.y = site.angle;
    updateWorkers(incident,state,getPlacements,layout,medievalDistricts,dt);
    if (kind !== currentKind) {
      for (const [id,{holder}] of Object.entries(items)) holder.visible = id === kind;
      currentKind = kind;
    }
    if (kind === 'drought') {
      fieldCare.dry.visible = !recovering;
      fieldCare.wet.visible = recovering;
    }
    if (kind === 'accident') {
      items.accident.models.forEach((model,i) => {
        const [, ,x,z] = items.accident.placements[i];
        model.position.set(recovering ? .6*i-.7 : x,.09,recovering ? .45 : z);
        model.rotation.z = recovering ? 0 : [.72,-.61,.3,-.21][i];
      });
    }
    if(kind==='fire'){
      const progress=repairProgress(incident);
      const isOpen=recovering&&(reducedMotion.matches||progress>=workshopOpenAt);
      rebuild.group.visible=recovering;
      if(recovering){
        // Anchor to the actual frontage, including rotated/relocated shops.
        const front=entrance(site,.61);
        const fy=elevation(front.x,front.z);
        rebuild.group.position.set(-dx,fy-group.position.y,Math.hypot(front.x-site.x,front.z-site.z)-dz);
      }
      rebuild.repairs.visible=recovering&&!isOpen;
      rebuild.open.visible=isOpen;
      rebuild.boards.forEach((board,i)=>{
        board.visible=isOpen||progress>=.05+i*.105;
        board.rotation.z=isOpen?0:(i%2?.18:-.14)*(1-THREE.MathUtils.smoothstep(progress,.12,workshopOpenAt));
      });
      rebuild.warm.intensity=isOpen?4.5+(reducedMotion.matches?0:.52*Math.sin(motion*2.5)):0;
    }
    const burning = kind==='fire' && !recovering;
    for (const [i,{flame,height}] of flames.entries()) {
      flame.visible = burning;
      flame.scale.set(1+.1*Math.sin(motion*4+i),height*(.84+.16*Math.sin(motion*5+i)),1);
    }
    fireGlow.intensity = burning ? 9.5+Math.sin(motion*4)*1.6 : 0;
    embers.count = burning ? 15 : 0;
    for (let i=0;i<embers.count;i++) {
      const [x,z,offset] = seeds[i];
      const life = (motion*.55+offset)%1;
      dummy.position.set((x-.5)*(1+life),.48+life*2.55,(z-.5)*.9);
      dummy.scale.setScalar((.032+x*.04)*(1-life*.72));
      dummy.rotation.z = life*4;
      dummy.updateMatrix();
      embers.setMatrixAt(i,dummy.matrix);
    }
    if (burning) embers.instanceMatrix.needsUpdate = true;
    const fade = recovering ? Math.max(.08,(1-elapsed/spec.duration)/.35) : 1;
    swarmBody.visible = swarmBands.visible = kind==='bees';
    if (swarmBody.visible) {
      // Guide fewer, distinct striped silhouettes into the basket mouth rather
      // than squeezing an opaque knot around it at full count.
      const settle=1-strength, pull=1-.74*settle;
      const count=Math.ceil(swarmCount*strength);
      swarmBands.count=swarmBody.count=count;
      for (let i=0;i<count;i++) {
        const spread=Math.sqrt((i+.5)/swarmCount)*1.46*pull;
        const angle=i*2.39996+motion*(.55+.9*(i%5)/5);
        const size=(.15+.035*Math.sin(i*2.3))*(1-.22*settle);
        swarmDummy.position.set(.84*(1-settle)-.18*settle+Math.cos(angle)*spread,
          1.67-1.35*settle+.41*pull*Math.sin(i*1.7+motion*1.05),
          .28+.41*settle+Math.sin(angle)*spread*.53);
        swarmDummy.scale.set(size*1.24,size*.83,size);
        swarmDummy.rotation.set(i*.7+motion*.8,i*1.1-motion*.6,i*.3);
        swarmDummy.updateMatrix();
        swarmBody.setMatrixAt(i,swarmDummy.matrix);
        swarmDummy.scale.x*=.51;
        swarmDummy.scale.y*=1.07;
        swarmDummy.scale.z*=1.09;
        swarmDummy.updateMatrix();
        swarmBands.setMatrixAt(i,swarmDummy.matrix);
      }
      swarmBody.instanceMatrix.needsUpdate = swarmBands.instanceMatrix.needsUpdate = true;
    }
    stormCloud.visible = kind==='storm';
    stormCloud.position.set(-.6+Math.sin(motion*.51)*.65,5.25,0);
    stormCloud.scale.setScalar(.72+fade*.28);
    puddles.visible = kind==='storm';
    if (puddles.visible) puddleMaterial.opacity = .45*fade;
    const effect = kind==='drought' && recovering ? null : effects[kind];
    if (effect !== currentEffect) {
      if (effect) pool.material.color.set(effect.color);
      currentEffect = effect;
    }
    pool.count = Math.min(effect?.count ?? 0, seeds.length);
    if (!effect) return;
    // A spec says whether its weather falls; the kind name is not the fact.
    const weatherFade=kind==='storm'||kind==='snowfall' ? strength : kind==='fire'&&recovering ? fade*(1-THREE.MathUtils.smoothstep(repairProgress(incident),.34,workshopOpenAt)) : fade;
    pool.count=Math.ceil(pool.count*(kind==='snowfall'?strength:1));
    for (let i=0;i<pool.count;i++) {
      const [rx,rz,offset] = seeds[i];
      const t = (motion/effect.cycle+offset)%1;
      dummy.position.set((rx-.5)*effect.spread + t*effect.drift,
        particleHeight(effect,t),(rz-.5)*effect.spread);
      const size=(effect.falling ? (effect.flake ?? .065) : .15+t*.34)*weatherFade;
      const length=kind==='storm' ? size*(3.4+rx*2.1) : size*.77;
      dummy.scale.set(size,length,size);
      if (kind === 'coldSnap') dummy.scale.setScalar(size * 1.7);
      dummy.rotation.z = effect.falling ? .16 : 0;
      dummy.updateMatrix();
      pool.setMatrixAt(i,dummy.matrix);
    }
    pool.instanceMatrix.needsUpdate = true;
    pool.material.opacity = (effect.solid ? 1 : effect.opacity ?? .48) * weatherFade;
  };
}
