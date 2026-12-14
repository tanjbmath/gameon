import * as THREE from 'three';
import { buildings } from '../../src/settlement/definitions.js';
import { installSpaceBuilding } from '../../src/settlement/space-art/models.js';
import { createBuildingEffects, buildingEffects } from '../../src/settlement/building-effects.js';
import { buildingName } from '../../src/settlement/building-eras.js';
import { snapshot } from '../modern/fixture.js';

// Same camera and scale as the settlement view, plain ground, six kinds in two
// rows: the upper row is the town with effects off, the lower with them on.
const SHOWN = [
  ['limekiln', 'industry'], ['forge', 'industry'], ['washhouse', 'residential'],
  ['dairy', 'agriculture'], ['weatherStation', 'education'], ['reedbeds', 'environment'],
];
const yaw = .378, pitch = .671, spacing = 7.0;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.querySelector('#stage').append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e4e7da');
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshStandardMaterial({ color: '#b9c4a4', roughness: .95 }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
scene.add(new THREE.HemisphereLight('#f2f4e8', '#7e8b6c', 1.65));
const sun = new THREE.DirectionalLight('#fff4dd', 1.5);
sun.position.set(-18, 26, 14);
scene.add(sun);

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 260);
const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
const toward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));

const shown = [];
function place(kind, sector, x, z, row) {
  const pose = { id: `fx-${row}-${kind}`, kind, sector, era: 'space', x, z, angle: 0 };
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  installSpaceBuilding(pose, group);
  const el = document.createElement('div');
  el.className = `label ${row === 'off' ? 'off' : ''}`;
  el.textContent = buildingName(pose);
  document.body.append(el);
  shown.push({ el, x, z, pose });
}

for (const [rowIndex, row] of ['off', 'on'].entries()) {
  SHOWN.forEach(([kind, sector], i) => {
    const along = (i - (SHOWN.length - 1) / 2) * spacing;
    const back = ((1 - rowIndex) - .5) * spacing * 1.25;
    place(kind, sector, right.x * along - toward.x * back, right.z * along - toward.z * back, row);
  });
}

const effects = createBuildingEffects(scene);
const onRow = shown.filter(s => s.pose.id.startsWith('fx-on-'));
const offRow = shown.filter(s => s.pose.id.startsWith('fx-off-'));

// Warm the emitter so the first puff of each kind is on screen.
for (let i = 0; i < 420; i++) effects.step(1 / 60, onRow.map(s => s.pose), { ground: () => 0, visible: () => true });
for (let i = 0; i < 60; i++) effects.step(1 / 60, onRow.map(s => s.pose), { ground: () => 0, visible: () => true });

const size = 30;
camera.left = -size * innerWidth / innerHeight / 2; camera.right = -camera.left;
camera.top = size / 2; camera.bottom = -camera.top;
camera.updateProjectionMatrix();
const tilt = Math.cos(pitch);
camera.position.add(new THREE.Vector3(Math.sin(yaw) * tilt, Math.sin(pitch), Math.cos(yaw) * tilt).multiplyScalar(90));
camera.lookAt(new THREE.Vector3(0, .6, 0));
camera.updateMatrixWorld();

// Frame cost with the whole town on screen, effects on against effects off.
const town = snapshot('modern').buildings;
const probe = createBuildingEffects(new THREE.Scene());
const time = (label, fn) => {
  const started = performance.now();
  for (let i = 0; i < 240; i++) fn(i);
  return { label, ms: +((performance.now() - started) / 240).toFixed(3) };
};
const withEffects = time('on', () => probe.step(1 / 60, town, { ground: () => 0, visible: () => true }));
const empty = time('off', () => {});
const cost = document.querySelector('#cost');
cost.textContent = `${town.length} buildings · effects update ${withEffects.ms} ms/frame · baseline loop ${empty.ms} ms/frame · net ${(withEffects.ms - empty.ms).toFixed(3)} ms`;
window.effectCost = { buildings: town.length, withEffects: withEffects.ms, baseline: empty.ms };

let frames = 0;
function draw() {
  renderer.render(scene, camera);
  for (const item of shown) {
    const p = new THREE.Vector3(item.x, 0, item.z).project(camera);
    item.el.style.left = `${(p.x + 1) * innerWidth / 2}px`;
    item.el.style.top = `${(1 - p.y) * innerHeight / 2 + 6}px`;
  }
  if (++frames < 4) requestAnimationFrame(draw);
  else document.documentElement.dataset.ready = '1';
}
requestAnimationFrame(draw);
