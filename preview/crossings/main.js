import {crossingFixture} from './fixture.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {crossingFor, townMoments} from '../../src/settlement/town-moments.js';
import {roundKinds} from '../../src/settlement/town-event-cycle.js';
import {sectors} from '../../src/settlement/definitions.js';

const params = new URLSearchParams(location.search), capture = params.has('capture');
const wanted = params.get('crossing');
const kind = wanted === 'ship' ? 'ship' : 'carpet';
let era = params.get('era');
if (!['forest','medieval','industrial','modern','space'].includes(era)) era = 'space';
if (capture) document.documentElement.dataset.capture = '';

const state = crossingFixture(era);
const start = state.time;
const ordinal = Number(params.get('ordinal') ?? (kind === 'ship' ? 6 : 4));
state.townMoment = {kind, ordinal, nextAt:start, startedAt:start, invitedAt:null};
const crossing = crossingFor({kind, ordinal, startedAt:start}, state);
if (!crossing) throw Error('No crossing for ' + kind);

const copy = {
  carpet:['Flying carpet','A woven rug crosses the town overhead, nobody steering it.'],
  ship:['Spaceship','A small ship crosses above the rooftops, hull lit from below.'],
}[kind];
document.querySelector('h1').textContent = copy[0];
document.querySelector('p').textContent = copy[1];
document.querySelector('small').textContent =
  era + ' era · ' + crossing.seconds + 's crossing · ' + crossing.clearance + 'm above the ground';

const crossingPicker = document.querySelector('#crossing');
for (const [value,label] of [['carpet','Flying carpet'],['ship','Spaceship']])
  crossingPicker.append(new Option(label, value));
crossingPicker.value = kind;
crossingPicker.addEventListener('change', () => {
  const href = new URL(location.href);
  href.searchParams.set('crossing', crossingPicker.value);
  location.href = href;
});
const eraPicker = document.querySelector('#era');
for (const value of ['forest','medieval','industrial','modern','space'])
  eraPicker.append(new Option(value[0].toUpperCase() + value.slice(1), value));
eraPicker.value = era;
eraPicker.addEventListener('change', () => {
  const href = new URL(location.href);
  href.searchParams.set('era', eraPicker.value);
  location.href = href;
});

const village = createCitizens(state, () => .27);
const view = await createSettlementView(document.getElementById('world'), state, village, {showReview:true});
// Frame the town the way a player's camera opens, not the way it makes the
// crossing look good: the town centre at the game's own default span, whatever
// that is, taken from the view's own reset rather than a number written here so
// the two cannot drift apart. Centring on the crossing at detail zoom flattered
// this rig three times in one night, so the default path no longer does it. A
// span parameter still re-centres on the crossing, for a deliberate close look.
let age = Number(params.get('age') ?? crossing.seconds * .5), paused = capture, last = performance.now();
const shown = Math.max(0, Math.min(1, age / crossing.seconds));
const at = {x:crossing.from.x + (crossing.to.x - crossing.from.x) * shown,
  z:crossing.from.z + (crossing.to.z - crossing.from.z) * shown};
view.resetCamera();
if (params.has('span')) view.lookAt(at.x, at.z, Number(params.get('span')));
if (params.has('yaw') || params.has('pitch'))
  view.orbit(Number(params.get('yaw') ?? 0), Number(params.get('pitch') ?? 0));

function draw() {
  state.time = start + age % townMoments[kind].window;
  view.invalidate();
  view.render(.08);
}
draw();
await new Promise(resolve => setTimeout(resolve, 900));
for (let i = 0; i < 3; i++) { draw(); await new Promise(resolve => setTimeout(resolve, 100)); }
// Prove where the crossing actually is: the same projection the view uses, from
// the real camera, printed into the page so it can be read without a debugger.
function probe(age) {
  const t = Math.max(0, Math.min(1, age / crossing.seconds));
  const x = crossing.from.x + (crossing.to.x - crossing.from.x) * t;
  const z = crossing.from.z + (crossing.to.z - crossing.from.z) * t;
  const point = view.project(x, z, crossing.clearance);
  return { t:+t.toFixed(3), world:[+x.toFixed(2), crossing.clearance, +z.toFixed(2)],
    screen:[Math.round(point.x), Math.round(point.y)], visible:point.visible };
}
const samples = [0, 3, 7.5, 12, 15].map(age => probe(age));
document.getElementById('status').textContent = 'crossing ' + JSON.stringify({ kind, era, samples,});

window.crossingPreview = {
  kind, era, seconds:crossing.seconds, clearance:crossing.clearance,
  from:crossing.from, to:crossing.to, round:roundKinds(state),
  zone:sectors[state.buildings[0].sector]?.name ?? '',
};
document.getElementById('play').addEventListener('click', event => {
  paused = !paused;
  event.target.textContent = paused ? 'Play' : 'Pause';
});
if (!capture) requestAnimationFrame(function frame(time) {
  if (!paused && !document.hidden) { age += Math.min(.08, (time - last) / 1000); draw(); }
  last = time;
  requestAnimationFrame(frame);
});
