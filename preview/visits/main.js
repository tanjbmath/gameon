import {visitFixture} from './fixture.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {startTownVisit, townVisitKinds, townVisits} from '../../src/settlement/town-visits.js';
import {sectors} from '../../src/settlement/definitions.js';

const params = new URLSearchParams(location.search), capture = params.has('capture');
const kind = townVisitKinds.includes(params.get('visit')) ? params.get('visit') : 'pedlar';
let era = params.get('era');
if (!['forest','medieval','industrial','modern','space'].includes(era)) era = 'modern';
if (capture) document.documentElement.dataset.capture = '';

const state = visitFixture(era);
const start = state.time;
const visit = startTownVisit(state, kind);
if (!visit) throw Error('No spot for ' + kind);

const copy = {
  pedlar:['The pedlar\u2019s cart','A pedlar with a handcart stops by the market and will buy what the district has stored.'],
  dog:['The stray dog','A small dog trots in and waits. Call it and it stays with the crew.'],
  letter:['The lost letter','A courier drops a sealed letter. Open it for a note and a parcel of material.'],
  travellers:['The two travellers','A trader and a gardener wait at the inn. Welcome one of them.'],
}[kind];
document.querySelector('h1').textContent = copy[0];
document.querySelector('p').textContent = copy[1];
document.querySelector('small').textContent = era + ' era · ' + sectors[visit.district].name + ' · ' + townVisits[kind].window + 's to answer';

const picker = document.querySelector('#crossing');
for (const value of townVisitKinds) picker.append(new Option(value[0].toUpperCase() + value.slice(1), value));
picker.value = kind;
picker.addEventListener('change', () => {
  const href = new URL(location.href);
  href.searchParams.set('visit', picker.value);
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
// The game's own framing, so the visitor can be judged against the buildings.
view.lookAt(visit.x, visit.z, true);
view.orbit(Number(params.get('yaw') ?? -8), Number(params.get('pitch') ?? -14));

let age = Number(params.get('age') ?? 4), paused = capture, last = performance.now();
function draw() {
  state.time = start + age % townVisits[kind].window;
  view.invalidate();
  view.render(.08);
}
draw();
await new Promise(resolve => setTimeout(resolve, 900));
for (let i = 0; i < 3; i++) { draw(); await new Promise(resolve => setTimeout(resolve, 100)); }
window.visitPreview = {kind, era, at:[visit.x, visit.z], district:visit.district, window:townVisits[kind].window};
document.getElementById('play').addEventListener('click', event => {
  paused = !paused;
  event.target.textContent = paused ? 'Play' : 'Pause';
});
if (!capture) requestAnimationFrame(function frame(time) {
  if (!paused && !document.hidden) { age += Math.min(.08, (time - last) / 1000); draw(); }
  last = time;
  requestAnimationFrame(frame);
});
