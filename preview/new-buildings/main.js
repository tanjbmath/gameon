import * as THREE from 'three';
import { buildings } from '../../src/settlement/definitions.js';
import { installSpaceBuilding } from '../../src/settlement/space-art/models.js';
import { installModernDistrict } from '../../src/settlement/modern-district-view.js';
import { buildingName } from '../../src/settlement/building-eras.js';

// Plain-background study of the eight new building kinds, rendered with the
// game's own art installers at their real footprints. The camera repeats the
// settlement view's site angle exactly: yaw .378, pitch .671, orthographic.
const NEW = [
  ['limekiln', 'industry'], ['washhouse', 'residential'], ['dairy', 'agriculture'],
  ['puppetTheatre', 'entertainment'], ['weatherStation', 'education'],
  ['countingHouse', 'commerce'], ['reedbeds', 'environment'], ['firstAid', 'healthcare'],
];
const EXISTING = [
  ['forge', 'industry'], ['cottageBlue', 'residential'], ['farmWell', 'agriculture'],
  ['storyPavilion', 'entertainment'], ['studyTower', 'education'],
  ['greenMarket', 'commerce'], ['restGarden', 'healthcare'], ['cloverMill', 'agriculture'],
];

const params = new URLSearchParams(location.search);
const era = params.get('era') === 'modern' ? 'modern' : 'space';
const spacing = Number(params.get('spacing') ?? 7.6);
const only = params.get('site');

const stage = document.querySelector('#stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e4e7da');
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(2000, 2000),
  new THREE.MeshStandardMaterial({ color: '#b9c4a4', roughness: .95 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

scene.add(new THREE.HemisphereLight('#f2f4e8', '#7e8b6c', 1.65));
const sun = new THREE.DirectionalLight('#fff4dd', 1.5);
sun.position.set(-18, 26, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const s = 40;
Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 120 });
scene.add(sun);
scene.add(new THREE.DirectionalLight('#cfe0e8', .45).translateX(20).translateY(10).translateZ(-20));

const yaw = .378, pitch = .671;
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 260);
const target = new THREE.Vector3(0, .6, 0);

const labels = [];
function place(kind, sector, x, z, tag) {
  const pose = { id: `preview-${kind}`, kind, sector, era, x, z, angle: 0 };
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  const animate = era === 'space' ? installSpaceBuilding(pose, group) : installModernDistrict(pose, group);
  if (typeof animate !== 'function') console.warn('no art for', kind, era);
  const el = document.createElement('div');
  el.className = `label ${tag}`;
  el.textContent = `${buildingName(pose)} · ${buildings[kind].width.toFixed(1)}m`;
  document.body.append(el);
  labels.push({ el, x, z, y: 0 });
}

const all = [...NEW, ...EXISTING];
const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));
// Two rows of four new kinds, then the existing comparison row beneath them.
const rows = only ? [all.filter(([kind]) => kind === only)] : [...chunk(NEW, 4), EXISTING.slice(0, 4)];
// Lay the rows along the camera's own right vector so they read as rows on
// screen at the settlement view's angle rather than drifting diagonally.
const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
const toward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
const depth = rows.length > 1 ? spacing * 1.15 : 0;
rows.forEach((row, r) => {
  const count = row.length;
  row.forEach(([kind, sector], i) => {
    const along = (i - (count - 1) / 2) * spacing;
    const back = (r - (rows.length - 1) / 2) * depth;
    const x = right.x * along - toward.x * back;
    const z = right.z * along - toward.z * back;
    place(kind, sector, x, z, NEW.some(([k]) => k === kind) ? 'new' : 'old');
  });
});

const heading = document.querySelector('#heading');
heading.textContent = only
  ? `${buildingName({ kind: only, sector: (NEW.concat(EXISTING).find(([k]) => k === only) ?? [])[1], era })} — ${era === 'space' ? 'Space' : 'Modern'} era`
  : `${era === 'space' ? 'Space' : 'Modern'} era · 8 new kinds (green labels) under 4 existing ones (brown labels), same camera and scale`;

function frame() {
  const width = innerWidth, height = innerHeight, ratio = width / height;
  const span = params.has('span') ? Number(params.get('span')) : (only ? 15 : 26);
  const size = Math.max(span, 14 / ratio);
  camera.left = -size * ratio / 2; camera.right = -camera.left;
  camera.top = size / 2; camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
  const tilt = Math.cos(pitch);
  camera.position.copy(target).add(new THREE.Vector3(Math.sin(yaw) * tilt, Math.sin(pitch), Math.cos(yaw) * tilt).multiplyScalar(90));
  camera.lookAt(target);
  camera.updateMatrixWorld();
}
frame();

// A short fixed run keeps headless capture deterministic; nothing animates.
let frames = 0;
function draw() {
  renderer.render(scene, camera);
  for (const item of labels) {
    const p = new THREE.Vector3(item.x, item.y, item.z).project(camera);
    item.el.style.left = `${(p.x + 1) * innerWidth / 2}px`;
    item.el.style.top = `${(1 - p.y) * innerHeight / 2 + 6}px`;
  }
  if (++frames < 4) requestAnimationFrame(draw);
  else document.documentElement.dataset.ready = '1';
}
requestAnimationFrame(draw);
