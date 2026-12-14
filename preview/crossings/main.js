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
const mid = {x:(crossing.from.x + crossing.to.x) / 2, z:(crossing.from.z + crossing.to.z) / 2};
view.lookAt(mid.x, mid.z, matchMedia('(max-width: 540px)').matches ? 6.9 : 6.8);
view.orbit(Number(params.get('yaw') ?? -8), Number(params.get('pitch') ?? -14));

let age = Number(params.get('age') ?? crossing.seconds * .45), paused = capture, last = performance.now();
function draw() {
  state.time = start + age % townMoments[kind].window;
  view.invalidate();
  view.render(.08);
}
draw();
await new Promise(resolve => setTimeout(resolve, 900));
for (let i = 0; i < 3; i++) { draw(); await new Promise(resolve => setTimeout(resolve, 100)); }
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
