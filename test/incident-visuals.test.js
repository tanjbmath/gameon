import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {effects, incidentWeatherStrength, particleHeight, snowCoverScale} from '../src/settlement/town-incident-scene.js';
import {makeCareStation, makeFieldCareGround, makeSkep} from '../src/settlement/incident-props.js';
import {incidentActions} from '../src/settlement/town-incident-workers.js';
import {incidentTiming, townIncidents} from '../src/settlement/town-incidents.js';

test('Fernbank rain falls and keeps the falling-streak sizing', () => {
  assert.ok(effects.storm.falling);
  assert.ok(particleHeight(effects.storm,.1)>particleHeight(effects.storm,.9));
  assert.ok(effects.storm.flake<.1);
  assert.ok(particleHeight(effects.fire,.1)<particleHeight(effects.fire,.9));
});

test('recovery progressively removes the town-wide flurry and the tight swarm', () => {
  for(const {duration} of [townIncidents.snowfall,townIncidents.bees]) {
    assert.equal(incidentWeatherStrength(duration*incidentTiming.recoveryStart,duration),1);
    const phases=[.7,.8,.9,1].map(fraction=>incidentWeatherStrength(duration*fraction,duration));
    assert.ok(phases.every((strength,i)=>i===0||strength<phases[i-1]));
    assert.equal(phases.at(-1),0);
  }
});

test('a cold snap in winter tapers back to the same ordinary snow cover', () => {
  const {duration}=townIncidents.coldSnap, winter={duration,seasonSnow:true,kind:'coldSnap'};
  assert.equal(snowCoverScale({...winter,elapsed:0}),1);
  assert.ok(snowCoverScale({...winter,elapsed:.5*duration})>1);
  assert.ok(snowCoverScale({...winter,recovering:true,elapsed:.9*duration})>1);
  assert.equal(snowCoverScale({...winter,recovering:true,elapsed:duration}),snowCoverScale({seasonSnow:true}));
});

test('care station, skep and drought ground response are bounded and separate',()=>{
  assert.equal(incidentActions.bees.tool,'skep');
  const field=makeFieldCareGround();
  for(const group of [makeSkep(),makeCareStation(),field.dry,field.wet]){
    const width=new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3()).x;
    assert.ok(width>0 && width<6);
  }
  assert.notEqual(field.dry,field.wet);
});
