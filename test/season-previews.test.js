import assert from 'node:assert/strict';
import test from 'node:test';
import {eraModel, industrialEra} from '../src/settlement/building-eras.js';
import {sectors} from '../src/settlement/definitions.js';
import {applyPreviewEra, incidentFixture} from '../preview/incidents/fixture.js';
import {industrialSnapshot} from '../preview/industrial/fixture.js';

test('Space weather preview preserves authored districts, existing models and coordinates', () => {
  const {state} = incidentFixture('coldSnap');
  const old = state.buildings.map(pose => [pose.sector, pose.x, pose.z, eraModel(pose)]);
  assert.equal(old.filter(([, , , model]) => model?.startsWith('space/')).length, 70);
  assert.equal(old.filter(([, , , model]) => model?.startsWith('modern/')).length, 8);
  applyPreviewEra(state, 'space');
  assert.deepEqual(state.buildings.map(pose => [pose.sector, pose.x, pose.z, eraModel(pose)]), old);
});

test('preview conversions use authored models and leave unsupported sites unchanged', () => {
  const {state} = incidentFixture('coldSnap');
  const landmark = state.buildings.find(pose => eraModel(pose)?.startsWith('space/') && pose.id.startsWith('reserve-demo'));
  const oldModel = eraModel(landmark);
  applyPreviewEra(state, 'modern');
  assert.equal(eraModel(landmark), oldModel);
  assert.ok(state.buildings.filter(pose => eraModel(pose)?.startsWith('modern/')).length > 8);
  const poses=structuredClone(state.buildings);
  applyPreviewEra(state,'constructor');
  assert.deepEqual(state.buildings,poses);
});

test('Industrial preview crosses prerequisites and finishes the jobs across all eight sectors', () => {
  const {state, medievalPoses, industrialPoses} = industrialSnapshot();
  assert.equal(state.jobs.length,0);
  assert.ok(medievalPoses.every(pose => pose.era !== industrialEra));
  const converted = industrialPoses.filter(pose => pose.era===industrialEra);
  assert.equal(converted.length,25);
  assert.deepEqual(new Set(converted.map(pose => pose.sector)),new Set(Object.keys(sectors)));
  assert.ok(converted.every(pose => eraModel(pose)?.startsWith('industrial/')));
});
