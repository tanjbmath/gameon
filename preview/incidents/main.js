// TWO TRAPS IN THIS HARNESS, both found the hard way.
//
// 1. Compact framing. The game's camera asks a media query, max-width 740 or a
//    coarse pointer, and picks a different span when it matches. A headless window
//    narrower than 740 is required for a phone frame to be framed the way a phone
//    frames it: with an 800-wide window the canvas can be pinned to 390 and the
//    camera will still use the desktop span, which showed about 36 units of town
//    where the game shows 41, and made a snowfall at the edge of the frame vanish
//    entirely. Capture a phone frame with a window no wider than 740.
//
// 2. A finished incident never ends in a preview. The game clears state.incidents
//    .active inside stepIncidents, which a preview never runs, so an incident set
//    by hand stays active for the view forever: the tint never lifts, the trees
//    never come back, and a frame with the incident switched off is pixel-identical
//    to one with it running. Clear state.incidents.active instead of backdating
//    startedAt. This one cost most of a morning of comparisons against itself.

import {incidentFixture} from './fixture.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {townIncidents, activeTownIncident} from '../../src/settlement/town-incidents.js';
import {industrialEra, medievalEra, modernEra, spaceEra} from '../../src/settlement/building-eras.js';
import {spaceSites} from '../../src/settlement/space-catalog.js';

const params = new URLSearchParams(location.search), capture = params.has('capture');
if (capture) document.documentElement.dataset.capture = '';

const kind = params.get('kind') ?? 'coldSnap';
const spec = townIncidents[kind];
if (!spec) throw Error('No incident called ' + kind);

// A phone frame is a fixed size, not whatever window the browser happens to give
// us: headless Chrome will not make a window narrower than about 500 px, so the
// page pins its own canvas and the capture is cropped to it.
const frameParam = params.get('frame');
if (frameParam) {
  const [width, height] = frameParam.split('x').map(Number);
  document.getElementById('world').style.cssText =
    `position:absolute;left:0;top:0;width:${width}px;height:${height}px`;
  if (capture) document.querySelector('header').style.display = 'none';
}

const {state, startedAt} = incidentFixture(kind, Number(params.get('elapsed') ?? 18));
// Any season in one page load, so four seasons can be reviewed without playing
// for a fortnight.
if (params.has('season')) state.season = params.get('season');
// Any era in one page load too, so a later era can be looked at in winter without
// playing to it. The era is a property of each building, and a kind with no model for
// the requested era keeps the model it had, which is what a town mid-transition looks
// like anyway.
const eraByName = {medieval: medievalEra, industrial: industrialEra, modern: modernEra, space: spaceEra};
const eraWanted = eraByName[params.get('era')];
if (eraWanted != null) for (const pose of state.buildings) pose.era = eraWanted;
// A space model is chosen by kind and sector together, and the fixture's buildings sit
// in their own sectors, so a space look test also has to move the kinds that have a
// space model into the sector that model belongs to.
if (eraWanted === spaceEra) for (const pose of state.buildings) {
  const site = spaceSites[pose.kind];
  if (site) pose.sector = site[0];
}
// The reserve fixture has none of the town's own planted trees, so blossom on that
// second tree system cannot be reviewed without planting some. Fully grown, so a
// review frame is not also a growth test.
if (params.has('trees')) {
  const spots=[[-4,4],[6,6],[-8,-2],[10,-4],[2,12],[-12,8],[14,2],[-2,-6]];
  const count=Number(params.get('trees'))||spots.length;
  state.townTrees=spots.slice(0,count).map(([x,z],i)=>({x,z,at:state.time-60,shape:i%3}));
}
// A comparison frame: same clock, same light, incident already over. Diffing this
// against the live frame isolates the incident's own pixels instead of measuring
// the day moving under it.
// The game clears a finished incident inside stepIncidents, which a preview never
// runs, so a preview that only backdates startedAt leaves the incident active as
// far as the view is concerned and the town never reverts. Clear it instead.
if (params.has('off')) state.incidents.active = null;
// Move the incident forward in its own timeline without moving the clock, so a
// difference between two frames is the incident's own motion and not the sun
// crossing the sky.
if (params.has('shift')) state.incidents.active.startedAt -= Number(params.get('shift'));
const site = state.buildings.find(pose => pose.id === spec.site) ?? {x:0, z:0};
const village = createCitizens(state, () => .27);
const view = await createSettlementView(document.getElementById('world'), state, village, {showReview:true, keepFrame:true});
view.resetCamera();
if (params.has('span')) view.lookAt(site.x, site.z, Number(params.get('span')));
function draw() { view.invalidate(); view.render(.08); }
draw();
await new Promise(resolve => setTimeout(resolve, 900));
// Point the camera at a flowering crown rather than at the incident's site, because the
// two blossom paths have to be judged separately and the belt is not where the site is.
// This runs after the first draws: the blossom plan is only built once the scenery
// exists, so asking for its crowns at construction time finds none.
if (params.has('look')) {
  const all = view.blossomCrowns?.() ?? [];
  // A crown inside the town rather than one on the map edge, where the camera would end
  // up inside the boundary terrain.
  const crowns = params.get('look') === 'town'
    ? all.filter(c => Math.hypot(c.x, c.z) < 30).sort((a, b) => b.radius - a.radius)
    : all;
  const crown = crowns[Number(params.get('look')) || 0];
  if (crown) view.lookAt(crown.x, crown.z, Number(params.get('span')) || 8, Number(params.get('lift')) || 2.4);
  document.documentElement.dataset.look = `${crowns.length} crowns, ${crown ? crown.x.toFixed(1)+','+crown.z.toFixed(1)+' r'+crown.radius.toFixed(2) : 'none'}`;
  draw();
}
for (let i = 0; i < 3; i++) { draw(); await new Promise(resolve => setTimeout(resolve, 100)); }

const frame = () => {
  const canvas = document.querySelector('#world canvas');
  return {width:canvas?.clientWidth ?? window.innerWidth, height:canvas?.clientHeight ?? window.innerHeight};
};
function survey() {
  const {width, height} = frame();
  const at = view.project(site.x, site.z, 0);
  const top = view.project(site.x, site.z, 2.6);
  const inside = point => point.x >= 0 && point.x <= width && point.y >= 0 && point.y <= height;
  return {
    frame:{width, height, phone:width <= 480}, kind, site:spec.site, sector:spec.sector,
    world:[+site.x.toFixed(2), +site.z.toFixed(2)],
    screen:[Math.round(at.x), Math.round(at.y)], inFrame:inside(at),
    heightPixels:Math.round(at.y - top.y), elapsed:state.time - startedAt,
    activeNow:Boolean(activeTownIncident(state)), specBare:activeTownIncident(state)?.spec?.bare ?? null,
    activeRaw:state.incidents?.active?.kind ?? null,
  };
}

const numbers = survey();
if (!params.has('measure')) document.getElementById('probe').textContent = JSON.stringify(numbers, null, 1);
document.querySelector('h1').textContent = spec.title;
document.querySelector('small').textContent =
  `${kind} · ${spec.site} · ${spec.sector} · ${spec.duration}s · ${(state.time - startedAt).toFixed(0)}s in`;
document.getElementById('status').textContent =
  `site ${numbers.screen} in-frame ${numbers.inFrame} · ${numbers.heightPixels}px tall · frame ${numbers.frame.width}x${numbers.frame.height}`;

if (capture && !params.has('measure')) {
  draw();
  const canvas = document.querySelector('#world canvas');
  const still = document.createElement('canvas');
  still.width = canvas.width; still.height = canvas.height;
  const context = still.getContext('2d');
  context.drawImage(canvas, 0, 0);
  // Mark where the probe says the site is, on the pixels themselves.
  const scale = still.width / frame().width;
  context.strokeStyle = '#ff00ff'; context.lineWidth = 2 * scale;
  context.beginPath();
  context.moveTo(numbers.screen[0] * scale - 10 * scale, numbers.screen[1] * scale);
  context.lineTo(numbers.screen[0] * scale + 10 * scale, numbers.screen[1] * scale);
  context.moveTo(numbers.screen[0] * scale, numbers.screen[1] * scale - 10 * scale);
  context.lineTo(numbers.screen[0] * scale, numbers.screen[1] * scale + 10 * scale);
  context.stroke();
  still.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
  document.getElementById('world').replaceWith(still);
  document.documentElement.dataset.frameReady = '1';
  window.frameReady = true;
}

// Measure the incident against the same town at the same clock, in one page
// load. Two captures from two runs cannot be trusted to differ: they have come
// back pixel-identical before, which turns a measurement into a zero that means
// nothing. Here the only thing that changes between the two frames is the
// incident itself.
if (params.has('measure')) {
  const grab = () => {
    const canvas = document.querySelector('#world canvas');
    const shot = document.createElement('canvas');
    shot.width = canvas.width; shot.height = canvas.height;
    const context = shot.getContext('2d');
    context.drawImage(canvas, 0, 0);
    return context.getImageData(0, 0, shot.width, shot.height).data;
  };
  const linear = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
  const luminance = (r, g, b) => .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);

  // Render both frames with no time step. A stepped render advances the whole
  // town between the two frames, and then the diff measures the town moving
  // rather than the incident.
  const still = () => { view.invalidate(); view.render(.0001); };
  still();
  const live = grab();
  const firstBare = Boolean(document.querySelector('#world canvas'));
  state.incidents.active.startedAt = state.time - spec.duration - 1;
  still();
  const quiet = grab();
  // Two states, two pictures. If they are identical the harness is broken, and it
  // has been: report the difference rather than a count that hides it.
  let identical = 0;
  for (let i = 0; i < live.length; i += 4) if (live[i] !== quiet[i] || live[i + 1] !== quiet[i + 1]) identical++;

  const changed = [];
  let grass = 0, samples = 0;
  for (let i = 0; i < live.length; i += 4) {
    const dr = Math.abs(live[i] - quiet[i]), dg = Math.abs(live[i + 1] - quiet[i + 1]), db = Math.abs(live[i + 2] - quiet[i + 2]);
    grass += luminance(quiet[i], quiet[i + 1], quiet[i + 2]);
    samples++;
    if (dr + dg + db > 45) {
      const width = Math.round(Math.sqrt((live.length / 4) / (frame().height / frame().width)));
      const index = i / 4;
      changed.push({l: luminance(live[i], live[i + 1], live[i + 2]), x: index % width, y: Math.floor(index / width)});
    }
  }
  changed.sort((a, b) => b.l - a.l);
  const grassL = grass / samples;
  const top = changed.slice(0, Math.max(1, Math.floor(changed.length / 10)));
  const frostL = top.reduce((sum, c) => sum + c.l, 0) / Math.max(1, top.length);
  const xs = changed.map(c => c.x), ys = changed.map(c => c.y);
  const canvas = document.querySelector('#world canvas');
  const result = {
    frame: frame(), kind,
    // What the device actually is, stated next to the number: a diff at ratio 1
    // answers a question about a phone that does not exist.
    viewport: {cssWidth: frame().width, cssHeight: frame().height,
      devicePixelRatio: window.devicePixelRatio,
      bufferWidth: canvas.width, bufferHeight: canvas.height,
      rendererPixelRatio: +(canvas.width / Math.max(1, canvas.clientWidth)).toFixed(2)},
    changedPixels: changed.length,
    box: changed.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null,
    boxSize: changed.length ? [Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1] : null,
    grassLuminance: +grassL.toFixed(3), frostLuminance: +frostL.toFixed(3),
    contrast: +(((Math.max(frostL, grassL) + .05) / (Math.min(frostL, grassL) + .05))).toFixed(2),
    differingPixels: identical,
  };
  document.getElementById('probe').textContent = JSON.stringify(result, null, 1);
  document.getElementById('status').textContent =
    `${result.changedPixels}px changed · ${result.boxSize?.[0]}x${result.boxSize?.[1]} · contrast ${result.contrast}:1`;
}

setTimeout(()=>{try{const a=view.blossomAudit?.();
  if(a)document.documentElement.dataset.blossom='clusters '+a.clusters+' orphans '+a.orphans+' trees '+a.trees+' undrawnTrees '+a.undrawn
    +' flowers '+a.flowers+' dots '+a.dots+' nearCrowns '+a.nearCrowns+' pxPerUnit '+a.pxPerUnit
    +' flowerWidthPx '+a.flowerWidthPx+' drawCalls '+a.calls+' triangles '+a.triangles;}catch(e){document.documentElement.dataset.blossom='audit err '+e.message;}
  try{const c=window.__crowns?.();if(c&&c.length){c.sort((a,b)=>a-b);const q=p=>c[Math.floor(c.length*p)]||0;
document.title='crowns n'+c.length+' p10 '+q(.1).toFixed(2)+' p25 '+q(.25).toFixed(2)+' p50 '+q(.5).toFixed(2)+' p75 '+q(.75).toFixed(2)+' p90 '+q(.9).toFixed(2)+' max '+c.at(-1).toFixed(2);}}catch(e){document.title='err '+e.message;}},4000);

const kindPicker = document.querySelector('#kind');
for (const name of Object.keys(townIncidents)) kindPicker.append(new Option(name, name));
kindPicker.value = kind;
kindPicker.addEventListener('change', () => {
  const href = new URL(location.href);
  href.searchParams.set('kind', kindPicker.value);
  location.href = href;
});
const agePicker = document.querySelector('#age');
for (const value of [6, 18, 30, spec.duration - 2])
  agePicker.append(new Option(`${value}s in`, value));
agePicker.value = String(Number(params.get('elapsed') ?? 18));
agePicker.addEventListener('change', () => {
  const href = new URL(location.href);
  href.searchParams.set('elapsed', agePicker.value);
  location.href = href;
});
window.incidentPreview = {numbers, spec, round:Object.keys(townIncidents)};
