import test from 'node:test';
import assert from 'node:assert/strict';
import { riverAt, riverHalfWidth, shoreline } from '../src/settlement/definitions.js';
import { oceanMix, riverMix } from '../src/settlement/river-ambience.js';

test('riverMix is loudest near the bank, fades smoothly away, and goes silent far from water', () => {
  const z = 10;
  const rx = riverAt(z);
  const bankX = rx + riverHalfWidth(z) + 0.5;
  const near = riverMix({ x: bankX, z, yaw: 0 }, { pov: true });
  const mid = riverMix({ x: bankX + 10, z, yaw: 0 }, { pov: true });
  const far = riverMix({ x: bankX + 25, z, yaw: 0 }, { pov: true });

  assert.ok(near && near.volume > 0.85);
  assert.ok(mid && mid.volume > 0 && mid.volume < near.volume);
  assert.equal(far, null);
});

test('riverMix pans smoothly relative to first-person yaw', () => {
  const z = 10;
  const eastBank = riverAt(z) + riverHalfWidth(z) + 4;
  // River lies west (-x) of listener; facing north (yaw=0) puts it on the left ear.
  const left = riverMix({ x: eastBank, z, yaw: 0 }, { pov: true });
  // Turning 180 degrees flips it to the right ear.
  const right = riverMix({ x: eastBank, z, yaw: Math.PI }, { pov: true });
  assert.ok(left.pan < 0);
  assert.ok(right.pan > 0);
});

test('riverMix scales overhead town volume with zoom span', () => {
  const z = 8;
  const rx = riverAt(z);
  const close = riverMix({ x: rx, z, yaw: 0, span: 20 }, { pov: false });
  const high = riverMix({ x: rx, z, yaw: 0, span: 65 }, { pov: false });
  const tooHigh = riverMix({ x: rx, z, yaw: 0, span: 78 }, { pov: false });

  assert.ok(close && close.volume > 0);
  assert.ok(high && high.volume > 0 && high.volume < close.volume);
  assert.equal(tooHigh, null);
});

test('oceanMix is loudest on Alder Beach, fades inland, and pans with yaw', () => {
  const x = -9;
  const coast = shoreline(x);
  const surf = oceanMix({ x, z: coast - 1, yaw: 0 }, { pov: true });
  const beach = oceanMix({ x, z: coast - 12, yaw: 0 }, { pov: true });
  const inland = oceanMix({ x, z: 0, yaw: 0 }, { pov: true });

  assert.ok(surf && surf.volume > 0.9);
  assert.ok(beach && beach.volume > 0 && beach.volume < surf.volume);
  assert.equal(inland, null);

  // Facing west (+PI/2) puts the south shoreline on the left ear; facing east (-PI/2) puts it on the right ear.
  const west = oceanMix({ x, z: coast - 10, yaw: Math.PI / 2 }, { pov: true });
  const east = oceanMix({ x, z: coast - 10, yaw: -Math.PI / 2 }, { pov: true });
  assert.ok(west.pan < 0);
  assert.ok(east.pan > 0);
});

test('oceanMix scales overhead town volume with zoom span', () => {
  const x = -9;
  const z = shoreline(x) - 4;
  const close = oceanMix({ x, z, yaw: 0, span: 24 }, { pov: false });
  const far = oceanMix({ x, z, yaw: 0, span: 76 }, { pov: false });
  const tooHigh = oceanMix({ x, z, yaw: 0, span: 90 }, { pov: false });

  assert.ok(close && close.volume > 0);
  assert.ok(far && far.volume > 0 && far.volume < close.volume);
  assert.equal(tooHigh, null);
});
