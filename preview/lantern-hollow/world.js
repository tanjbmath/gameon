import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetObject, prepareAsset } from '../../src/view/models.js';
import { createMedievalWardrobe } from '../../src/settlement/medieval-citizens.js';

const files = import.meta.glob([
  '../../src/assets/forest/{hero,guardian,keeper,warden,sentry,cache,rock,rockTall,pineHorizon,treeSmallHorizon,bush,grass,flowers,fence}.glb',
  '../../src/assets/settlement/{mill,cottageRed,farmCrop,workAnimations}.glb',
  '../../src/assets/medieval/citizens/village-worker.glb',
  '../../src/assets/lantern-hollow/*.glb',
], { eager: true, query: '?url', import: 'default' });

async function loadModels() {
  const loader = new GLTFLoader();
  const entries = await Promise.all(Object.entries(files).map(async ([path, url]) => {
    const name = path.split('/').pop().slice(0, -4);
    return [name, prepareAsset(await loader.loadAsync(url))];
  }));
  return Object.fromEntries(entries);
}

export async function createWorld(canvas) {
  const models = await loadModels();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, .1, 80);
  const scene = new THREE.Scene();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  scene.background = new THREE.Color('#326776');
  scene.fog = new THREE.Fog('#214255', 15, 26);
  const sky = new THREE.HemisphereLight('#fff2dc', '#afa4ec', 1.65);
  const sunlight = new THREE.DirectionalLight('#ffe5a3', 2.1);
  sunlight.position.set(-5, 10, 4);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024);
  Object.assign(sunlight.shadow.camera, {left:-9, right:9, top:9, bottom:-9, near:.1, far:30});
  sunlight.shadow.normalBias = .035;
  const rim = new THREE.DirectionalLight('#65edff', 2.4);
  rim.position.set(3, 5, -6);
  scene.add(sky, sunlight, rim);
  const woods = new THREE.Group();
  const village = new THREE.Group();
  const outdoors = new THREE.Group();
  const vault = new THREE.Group();
  const party = new THREE.Group();
  const raid = new THREE.Group();
  const treasure = new THREE.Group();
  scene.add(outdoors, woods, village, vault, party, raid, treasure);

  function place(parent, key, size, x, z, angle = 0) {
    const group = assetObject(models[key], size);
    group.position.set(x, 0, z);
    group.rotation.y = angle;
    parent.add(group);
    return group;
  }

  function pool(parent, color, intensity, x, y, z, range) {
    const light = new THREE.PointLight(color, intensity, range);
    light.position.set(x, y, z);
    parent.add(light);
  }

  const circle = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2);
  function patch(parent, color, x, z, width, depth, height = .01) {
    const disc = new THREE.Mesh(circle, new THREE.MeshStandardMaterial({color}));
    disc.receiveShadow = true;
    disc.scale.set(width, 1, depth);
    disc.position.set(x, height, z);
    parent.add(disc);
    return disc;
  }

  patch(outdoors, '#548458', 0, 0, 40, 40, 0);
  patch(outdoors, '#b39267', 0, .5, 5.8, 4.3);
  patch(outdoors, '#c5a377', 0, 4.4, 2.1, 8, .015);
  // Distant trees frame both locations. Keep the paths clear in the foreground.
  for (let i = 0; i < 15; i++) {
    const x = (i % 9 - 4) * 3.25;
    place(outdoors, i % 3 ? 'pineHorizon' : 'treeSmallHorizon',
      7 + 2 * Math.sin(i * 19), x, -8 - Math.floor(i / 9) * 4, i);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      place(outdoors, i % 2 ? 'treeSmallHorizon' : 'pineHorizon', 5.7 + i % 3,
        side * (6.8 + i % 2 * 2), i * 1.65 - 6, i);
      place(woods, 'rockTall', 2.3 + Math.sin(i * 8), side * (3.6 + i * 1.15), -4.5, i);
      place(outdoors, 'bush', 1.12, side * (5.6 + Math.sin(i * 3)), i * 1.68 - 5, i);
    }
    for (let i = 0; i < 16; i++) {
      const z = -3 + i * .55;
      const x = side * (4.21 + Math.sin(i * 13) * .7 - Math.max(0, z - 2) * .38);
      place(outdoors, ['grass', 'flowers', 'rock'][i % 3], .5 + i % 4 * .14, x, z, i);
    }
    place(woods, 'glowcaps', 1.5, side * 3.05, -1.45, side * .42);
    place(woods, 'glowcaps', 1.2, side * 3.48, 1.85, side * .74);
    pool(woods, '#5affdb', 4, side * 3.1, 1.2, -1, 3.9);
    pool(woods, '#ffb340', 6, side * 1.8, 1.6, -2.3, 4);
    pool(vault, '#ffac47', 9, side * 2.65, 2.3, -1.54, 4.8);
    place(vault, 'glowcaps', 1.4, side * 3.2, .55, side * .52);
    place(vault, 'rock', 1.6, side * 4.1, -.48);
    place(village, 'fence', 2.5, side * 4.4, -1);
    for (let i = 0; i < 3; i++) place(village, 'farmCrop', 1.4, side * 4.4, i * 1.45);
  }
  place(woods, 'moon-gate', 4.55, 0, -3.45);
  // The authored floor sits 26 cm above the bottom of the vault mesh.
  place(vault, 'star-vault', models['star-vault'].size.x, 0, 0).position.y = -.26;
  pool(vault, '#5affe2', 8, 0, 2.5, -2.48, 5);
  place(woods, 'trail-marker', 2.65, -4.25, -.65, .22);
  place(village, 'mill', 5, -3.4, -4.4, .38);
  place(village, 'cottageRed', 4, 2.8, -4.5, -.6);
  place(village, 'trail-marker', 2.25, -4.5, -.4, .35);
  place(treasure, 'cache', 1.45, 0, .54);
  const loot = ['glowcap-lantern', 'sky-prism'].map(key => place(treasure, key, 1.6, 0, .52));
  pool(treasure, '#ffdc77', 6, 0, 1.8, 2, 4);

  const dress = createMedievalWardrobe(models,
    new Map([['medieval/citizens/village-worker', models['village-worker']]]), () => {});
  const actors = [];
  function character(parent, key, height, x, z, role) {
    const model = models[key];
    const body = place(parent, key, height * Math.max(...model.size) / model.size.y, x, z);
    const meshes = [];
    body.traverse(node => {
      if (!node.isMesh) return;
      node.frustumCulled = false;
      node.castShadow = false;
      if (/^(Knife|1H_Sword|Badge_Shield|2H_Staff)/.test(node.name)) node.visible = false;
      meshes.push(node);
    });
    if (role) {
      dress({ person: {role, sector:'agriculture', tint:'#ffffff'}, originalMeshes:meshes },
        new Set(['agriculture']));
    }
    const mixer = new THREE.AnimationMixer(body);
    const shadow = patch(parent, '#6a5c49', x, z, height * .34, height * .19, .03);
    const clips = [...model.animations, ...models.workAnimations.animations];
    let current;
    function animate(name) {
      const clip = clips.find(animation => animation.name === name);
      const action = mixer.clipAction(clip);
      if (current === action) return;
      current?.fadeOut(.16);
      current = action.reset().fadeIn(.16).play();
    }
    animate('Idle');
    mixer.update(.2);
    const actor = {body, mixer, shadow, parent, animate};
    actors.push(actor);
    return actor;
  }
  const heroes = ['hero','guardian','keeper'].map(key => character(party, key, 2.45, 0, 1));
  const farmer = character(party, 'hero', 1.95, 1.55, 1, 'farm');
  const villagers = ['trade','build','farm'].map((role, i) =>
    character(raid, 'hero', 1.9, -1.55 - (i % 2) * 1.2, i * 1.17 - 1.1, role));
  const skeletons = ['sentry','warden'].map((key, i) =>
    character(raid, key, 1.9 + i * .4, 2, 1.36 * i));
  const ring = new THREE.Mesh(new THREE.RingGeometry(.91, .97, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffe18b' }));
  party.add(ring);

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    const aspect = width / height;
    const half = Math.max(5.05, 4.08 / aspect);
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    camera.position.set(0, 6.8, 14);
    camera.lookAt(0, 1.94, 0);
    renderer.setSize(width, height, false);
  }
  resize();
  window.addEventListener('resize', resize);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let stage, elapsed, reward, defense;
  function show(phase, hero, route, response) {
    if (stage !== phase) renderer.shadowMap.needsUpdate = true;
    stage = phase;
    elapsed = 0;
    defense = response;
    const home = phase === 'raid' || phase === 'return';
    const inside = phase === 'explore';
    outdoors.visible = !inside;
    woods.visible = !home && !inside;
    vault.visible = inside;
    village.visible = home;
    scene.fog.color.set(home ? '#a8cdc4' : '#15364b');
    scene.background.copy(scene.fog.color);
    sky.intensity = inside ? .8 : home ? 2.1 : 1.65;
    party.visible = phase !== 'raid';
    raid.visible = phase === 'raid';
    treasure.visible = inside || phase === 'return';
    reward = loot[route];
    for (const item of loot) item.visible = item === reward && !inside;
    farmer.body.visible = farmer.shadow.visible = phase !== 'recruit';
    farmer.body.position.set(1.65, 0, .53);
    farmer.body.rotation.y = inside ? -1.15 : -.34;
    farmer.animate(phase === 'return' ? 'Cheer' : 'Idle');
    heroes.forEach(({body, shadow, animate}, i) => {
      const selected = i === hero;
      body.visible = shadow.visible = phase === 'recruit' || selected;
      const x = phase === 'recruit' ? (i - 1) * 2.15 : -1.65;
      body.position.set(x, 0, selected ? .52 : -.1);
      body.rotation.y = inside ? 1.15 : -.15 * x;
      if (selected) ring.position.set(x, .05, body.position.z);
      animate(phase === 'return' ? 'Cheer' : 'Idle');
    });
    ring.visible = phase === 'recruit';
    for (const actor of villagers) {
      actor.body.rotation.y = 1.26;
      actor.animate(response === null ? 'Idle' : 'Cheer');
    }
    for (const actor of skeletons) {
      actor.body.rotation.y = response === null ? -1.45 : 1.45;
      actor.animate(response === null ? 'Idle' : 'Walking_A');
      actor.body.visible = actor.shadow.visible = response === null || !reduced.matches;
    }
  }

  function frame(dt) {
    elapsed += dt;
    if (stage === 'raid') {
      const distance = defense === null ? Math.max(0, .63 - elapsed * .75) : elapsed * 3.6;
      skeletons.forEach(({body}, i) => {
        body.position.x = 1 + i * .72 + distance;
      });
    }
    if (stage === 'return') {
      reward.position.y = 1.25 + .09 * Math.sin(elapsed * 2);
      reward.rotation.y = .42 * Math.sin(elapsed * 1.6);
    }
    for (const {body, shadow, parent, mixer} of actors) {
      if (!parent.visible || !body.visible) continue;
      shadow.position.set(body.position.x, .03, body.position.z);
      mixer.update(dt);
    }
    renderer.render(scene, camera);
  }

  let last = performance.now();
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.1, Math.max(0, (now - last) / 1000));
    last = now;
    frame(reduced.matches ? 0 : dt);
  });
  return show;
}
