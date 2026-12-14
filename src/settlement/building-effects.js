import * as THREE from 'three';
import { buildings } from './definitions.js';

// Per-kind ambient effects. The effect belongs to the building kind rather
// than to one era's model, so a Medieval limekiln smokes exactly as a Space one
// does, and a kind that is quiet in one era is quiet in all of them.
//
// Everything here is small and pooled: two instanced draws for the whole town,
// a deterministic cadence (no per-frame randomness), nothing at all under
// reduced motion, and nothing emitted for a building that is off screen.
export const buildingEffects = Object.freeze({
  limekiln: { smoke: 2.6, ember: 1.3, at: [.30, 1.02, 0] },
  forge: { smoke: 3.1, ember: 1.7, at: [-.20, .96, .10] },
  brassForge: { smoke: 3.1, ember: 1.7, at: [-.20, .96, .10] },
  washhouse: { smoke: 3.4, at: [.28, 1.00, -.10] },
  dairy: { smoke: 4.0, at: [.26, .94, -.06] },
  weatherStation: { pulse: 2.4 },
  lanternPost: { pulse: 3.6 },
  reedbeds: { shimmer: 2.8 },
  greenWell: { shimmer: 3.6 },
  careSpring: { shimmer: 3.2 },
});
export const effectKinds = Object.freeze(Object.keys(buildingEffects));

export function effectSpec(kind) {
  return buildingEffects[kind] ?? null;
}

// A stable per-building offset so a row of kilns does not puff in unison.
export function effectPhase(id = '') {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return (hash % 1000) / 1000;
}

// True on the single frame a channel crosses one of its own intervals. Pure:
// the same time, dt and phase always give the same answer, so it can be tested
// without a renderer and a town never shimmers unpredictably.
export function effectDue(period, phase, time, dt) {
  if (!(period > 0) || !(dt > 0)) return false;
  const now = time + phase * period;
  return Math.floor(now / period) !== Math.floor((now - dt) / period);
}

// Where each channel leaves the building, in the building's own footprint.
// Heights follow the catalogue size, which already tracks the era's model.
export function effectOrigin(pose, spec, channel) {
  const { width, depth } = spec;
  // Catalogue `size` tracks the footprint, not the model height, so the height
  // is estimated from the narrower side. Effects then sit on the roof of a
  // small cottage and on the roof of a tall kiln alike.
  const height = Math.min(width, depth) * .55;
  const at = spec.at;
  if (channel === 'smoke' && at) return [pose.x + width * at[0], height * at[1], pose.z + depth * at[2]];
  if (channel === 'ember') return [pose.x + width * .10, height * .55, pose.z + depth * .12];
  if (channel === 'pulse') return [pose.x, height * 1.15, pose.z];
  if (channel === 'shimmer') return [pose.x, .26, pose.z];
  return [pose.x - width * .05, height * .95, pose.z + depth * .05];
}

const PUFFS = 26, SPARKS = 26;
const TINTS = { smoke: '#e7ddc0', ember: '#ffc27a', pulse: '#d6f2ff', shimmer: '#c9f4ec' };

export function createBuildingEffects(scene) {
  const puffGeometry = new THREE.IcosahedronGeometry(.18, 0);
  const sparkGeometry = new THREE.IcosahedronGeometry(.12, 0);
  const puffMesh = new THREE.InstancedMesh(puffGeometry, new THREE.MeshBasicMaterial({
    transparent: true, opacity: .40, depthWrite: false,
  }), PUFFS);
  const sparkMesh = new THREE.InstancedMesh(sparkGeometry, new THREE.MeshBasicMaterial({
    transparent: true, opacity: .85, depthWrite: false,
  }), SPARKS);
  for (const mesh of [puffMesh, sparkMesh]) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.count = 0;
    scene.add(mesh);
  }
  const puffs = [], sparks = [], dummy = new THREE.Object3D(), tint = new THREE.Color();
  let time = 0, emitted = 0;

  function spawn(channel, x, y, z, phase) {
    if (channel === 'smoke') {
      if (puffs.length >= PUFFS) return;
      puffs.push({ x, y, z, life: 3.4 + phase * 1.0, age: 0, drift: .10 + phase * .12 });
    } else {
      // A pulse or a shimmer reads as a tiny cluster, not a single dot.
      for (let i = 0; i < 3; i++) {
        if (sparks.length >= SPARKS) return;
        sparks.push({
          x: x + Math.sin(phase * 31 + i * 2.1) * .12, y: y + i * .05, z: z + Math.cos(phase * 17 + i * 1.7) * .12,
          life: channel === 'shimmer' ? 1.2 + phase * .6 : .8 + phase * .5, age: 0,
          rise: channel === 'pulse' ? .85 : channel === 'ember' ? .55 : .34,
          spread: channel === 'shimmer' ? .22 : .08, tint: TINTS[channel],
        });
      }
    }
    emitted++;
  }

  // `ground` returns the terrain height, `visible` answers whether a building
  // is worth animating this frame. Both are injected so the same code runs in
  // the settlement view and in a preview page.
  function step(dt, buildings, { ground = () => 0, visible, reduced = false, hidden = false } = {}) {
    if (reduced || hidden || !(dt > 0)) {
      for (const mesh of [puffMesh, sparkMesh]) mesh.visible = false;
      puffs.length = 0; sparks.length = 0;
      return;
    }
    time += dt;
    for (const pose of buildings) {
      const spec = buildingEffects[pose.kind];
      if (!spec) continue;
      if (visible && !visible(pose.x, pose.z)) continue;
      const phase = effectPhase(pose.id ?? pose.kind);
      const entry = buildings[pose.kind] ?? { size: 3, width: 3, depth: 3 };
      for (const channel of ['smoke', 'ember', 'pulse', 'shimmer']) {
        const period = spec[channel];
        if (!period || !effectDue(period, phase, time, dt)) continue;
        const [x, y, z] = effectOrigin(pose, entry, channel);
        spawn(channel, x, ground(x, z) + y, z, phase);
      }
    }
    let count = 0;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt;
      if (p.age >= p.life) { puffs.splice(i, 1); continue; }
      p.x += dt * p.drift; p.y += dt * .42;
      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.setScalar(.55 + p.age * .85);
      dummy.rotation.set(p.age, p.age * 1.3, 0);
      dummy.updateMatrix();
      puffMesh.setMatrixAt(count, dummy.matrix);
      puffMesh.setColorAt(count, tint.set(TINTS.smoke));
      count++;
    }
    puffMesh.count = count;
    puffMesh.visible = count > 0;
    let sparkCount = 0;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt;
      if (s.age >= s.life) { sparks.splice(i, 1); continue; }
      s.y += dt * s.rise;
      s.x += Math.sin(s.age * 9) * dt * s.spread;
      dummy.position.set(s.x, s.y, s.z);
      dummy.scale.setScalar(Math.max(.05, 1 - s.age / s.life));
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      sparkMesh.setMatrixAt(sparkCount, dummy.matrix);
      sparkMesh.setColorAt(sparkCount, tint.set(s.tint));
      sparkCount++;
    }
    sparkMesh.count = sparkCount;
    sparkMesh.visible = sparkCount > 0;
    if (puffMesh.instanceColor) puffMesh.instanceColor.needsUpdate = true;
    if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
    puffMesh.instanceMatrix.needsUpdate = true;
    sparkMesh.instanceMatrix.needsUpdate = true;
  }

  return { step, stats: () => ({ puffs: puffs.length, sparks: sparks.length, emitted }) };
}
