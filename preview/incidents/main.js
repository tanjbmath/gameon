import {incidentFixture} from './fixture.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {townIncidents} from '../../src/settlement/town-incidents.js';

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
// A comparison frame: same clock, same light, incident already over. Diffing this
// against the live frame isolates the incident's own pixels instead of measuring
// the day moving under it.
if (params.has('off')) state.incidents.active.startedAt = state.time - spec.duration - 1;
const site = state.buildings.find(pose => pose.id === spec.site) ?? {x:0, z:0};
const village = createCitizens(state, () => .27);
const view = await createSettlementView(document.getElementById('world'), state, village, {showReview:true, keepFrame:true});
view.resetCamera();
if (params.has('span')) view.lookAt(site.x, site.z, Number(params.get('span')));

function draw() { view.invalidate(); view.render(.08); }
draw();
await new Promise(resolve => setTimeout(resolve, 900));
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
  };
}

const numbers = survey();
document.getElementById('probe').textContent = JSON.stringify(numbers, null, 1);
document.querySelector('h1').textContent = spec.title;
document.querySelector('small').textContent =
  `${kind} · ${spec.site} · ${spec.sector} · ${spec.duration}s · ${(state.time - startedAt).toFixed(0)}s in`;
document.getElementById('status').textContent =
  `site ${numbers.screen} in-frame ${numbers.inFrame} · ${numbers.heightPixels}px tall · frame ${numbers.frame.width}x${numbers.frame.height}`;

if (capture) {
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
