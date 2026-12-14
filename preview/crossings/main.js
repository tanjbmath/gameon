import {crossingFixture} from './fixture.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {crossingFor, townMoments} from '../../src/settlement/town-moments.js';
import {roundKinds} from '../../src/settlement/town-event-cycle.js';
import {sectors} from '../../src/settlement/definitions.js';

const params = new URLSearchParams(location.search), capture = params.has('capture');
const wanted = params.get('crossing');
const kind = wanted === 'car' ? 'car' : 'carpet';
let era = params.get('era');
if (!['forest','medieval','industrial','modern','space'].includes(era)) era = kind === 'car' ? 'space' : 'space';
if (capture) document.documentElement.dataset.capture = '';

const state = crossingFixture(era);
const start = state.time;
const ordinal = Number(params.get('ordinal') ?? (kind === 'car' ? 6 : 4));
state.townMoment = {kind, ordinal, nextAt:start, startedAt:start, invitedAt:null};
const crossing = crossingFor({kind, ordinal, startedAt:start}, state);
if (!crossing) throw Error('No crossing for ' + kind);

const copy = {
  carpet:['Flying carpet','A woven rug crosses the town overhead, nobody steering it.'],
  car:['Flying car','A little hover car crosses above the rooftops, lamps on.'],
}[kind];
document.querySelector('h1').textContent = copy[0];
document.querySelector('p').textContent = copy[1];
document.querySelector('small').textContent =
  era + ' era · ' + crossing.seconds + 's crossing · ' + crossing.clearance + 'm above the ground';

const crossingPicker = document.querySelector('#crossing');
for (const [value,label] of [['carpet','Flying carpet'],['car','Flying car']])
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
// The game's own framing: lookAt(x,z,true) is the default span of 23 on a phone
// and 26 on a desktop, and the default pitch of .77 radians. A preview that
// cannot see the sky cannot show a crossing, so this does not zoom in.
let age = Number(params.get('age') ?? crossing.seconds * .5), paused = capture, last = performance.now();
// Frame the crossing at the moment being shown, not the town centre, so it is
// never cropped behind the header whatever direction the ordinal picked.
const shown = Math.max(0, Math.min(1, age / crossing.seconds));
const at = {x:crossing.from.x + (crossing.to.x - crossing.from.x) * shown,
  z:crossing.from.z + (crossing.to.z - crossing.from.z) * shown};
view.lookAt(at.x, at.z, true);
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
