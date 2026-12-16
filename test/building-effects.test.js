import assert from 'node:assert/strict';
import test from 'node:test';
import { buildingEffects, effectDue, effectKinds, effectOrigin, effectPhase, effectSpec } from '../src/settlement/building-effects.js';
import { buildings, sectors } from '../src/settlement/definitions.js';

test('effects belong to the building kind, not to one era of its model', () => {
  // Every kind that has an effect is a catalogue kind, so the same kind emits
  // the same thing whether it stands in the Medieval era or in Space.
  for (const kind of effectKinds) assert.ok(Object.hasOwn(buildings, kind), kind);
  assert.ok(effectSpec('limekiln')?.smoke > 0);
  assert.equal(effectSpec('well'), null);
  assert.equal(effectSpec('school'), null);
  // The quiet majority stays quiet: ten kinds out of the whole catalogue.
  assert.equal(effectKinds.length, 10);
});

test('the effect cadence is deterministic and fires once per period', () => {
  const period = 2.6, dt = 1 / 60;
  let fires = 0, last = -1;
  for (let frame = 0; frame < 600; frame++) {
    const time = frame * dt;
    if (effectDue(period, .3, time, dt)) { fires++; last = time; }
  }
  // Ten seconds at a 2.6s period is three or four emissions, never a burst.
  assert.ok(fires >= 3 && fires <= 4, `fired ${fires} times`);
  assert.ok(last > 7 && last < 10);
  // Same inputs, same answer: a town never shimmers unpredictably.
  for (let frame = 0; frame < 40; frame++) {
    const time = frame * dt;
    assert.equal(effectDue(period, .3, time, dt), effectDue(period, .3, time, dt));
  }
  assert.equal(effectDue(period, .3, 1.0, 0), false);
  assert.equal(effectDue(0, .3, 1.0, dt), false);
});

test('buildings stagger their own emissions instead of pulsing in unison', () => {
  const phases = new Set();
  for (let i = 0; i < 40; i++) phases.add(effectPhase(`building-${i}`));
  assert.ok(phases.size > 30, `only ${phases.size} distinct phases`);
  assert.equal(effectPhase('building-7'), effectPhase('building-7'));
});

test('each channel leaves the building at its own roof height, inside the footprint', () => {
  for (const [kind, spec] of Object.entries(buildingEffects)) {
    const site = buildings[kind];
    const pose = { id: kind, kind, sector: 'industry', x: 10, z: -4 };
    for (const channel of ['smoke', 'ember', 'pulse', 'shimmer']) {
      if (!spec[channel]) continue;
      const [x, y, z] = effectOrigin(pose, site, channel);
      assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), kind);
      assert.ok(y > 0 && y < site.size, `${kind} ${channel} sits at ${y}`);
      assert.ok(Math.abs(x - pose.x) <= site.width * .5 + .01, `${kind} ${channel} x outside footprint`);
      assert.ok(Math.abs(z - pose.z) <= site.depth * .5 + .01, `${kind} ${channel} z outside footprint`);
    }
  }
});

test('the settlement palette is untouched: effects only add geometry to their own scene', async () => {
  const { createBuildingEffects } = await import('../src/settlement/building-effects.js');
  const THREE = await import('three');
  const scene = new THREE.Scene();
  const effects = createBuildingEffects(scene);
  assert.equal(scene.children.length, 2, 'one instanced draw per particle family');
  const town = [{ id: 'a', kind: 'limekiln', x: 0, z: 0 }];
  // Reduced motion and a hidden tab emit nothing at all.
  for (let i = 0; i < 300; i++) effects.step(1 / 60, town, { reduced: true });
  assert.equal(effects.stats().emitted, 0);
  for (let i = 0; i < 300; i++) effects.step(1 / 60, town, { hidden: true });
  assert.equal(effects.stats().emitted, 0);
  // Off-screen buildings do not animate.
  for (let i = 0; i < 300; i++) effects.step(1 / 60, town, { visible: () => false });
  assert.equal(effects.stats().emitted, 0);
  // On screen, the same ten seconds do emit.
  for (let i = 0; i < 300; i++) effects.step(1 / 60, town, { visible: () => true });
  assert.ok(effects.stats().emitted > 0);
  assert.equal(scene.children.length, 2);
});
