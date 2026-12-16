import test from 'node:test';
import assert from 'node:assert/strict';
import {townEventKind} from '../src/settlement/town-event-cycle.js';

// The round shuffle was written for exactly four kinds: shuffle%4, the next
// round's first kind, and rest[2]. Generalising it for more kinds must not move
// a single slot for the four that exist, so the first 24 of every seed and a
// checksum over 400 are pinned to the output before the generalisation.
const pinned = [
  {seed:0, hash:2484411715, head:['santa', 'star', 'duckling', 'fiddler', 'santa', 'duckling', 'fiddler', 'star', 'santa', 'star', 'duckling', 'fiddler', 'star', 'santa', 'fiddler', 'duckling', 'santa', 'fiddler', 'duckling', 'star', 'fiddler', 'santa', 'duckling', 'star']},
  {seed:1, hash:1280307267, head:['santa', 'fiddler', 'star', 'duckling', 'fiddler', 'star', 'santa', 'duckling', 'star', 'santa', 'duckling', 'fiddler', 'santa', 'star', 'fiddler', 'duckling', 'star', 'santa', 'fiddler', 'duckling', 'santa', 'fiddler', 'duckling', 'star']},
  {seed:1234, hash:1216537369, head:['star', 'santa', 'fiddler', 'duckling', 'star', 'duckling', 'santa', 'fiddler', 'duckling', 'santa', 'star', 'fiddler', 'santa', 'duckling', 'fiddler', 'star', 'fiddler', 'duckling', 'star', 'santa', 'star', 'duckling', 'fiddler', 'santa']},
  {seed:123456, hash:4024406889, head:['santa', 'duckling', 'star', 'fiddler', 'star', 'duckling', 'santa', 'fiddler', 'duckling', 'star', 'fiddler', 'santa', 'duckling', 'santa', 'fiddler', 'star', 'duckling', 'santa', 'fiddler', 'star', 'santa', 'fiddler', 'star', 'duckling']},
  {seed:4294967295, hash:948876049, head:['santa', 'duckling', 'fiddler', 'star', 'duckling', 'fiddler', 'star', 'santa', 'star', 'fiddler', 'duckling', 'santa', 'fiddler', 'star', 'santa', 'duckling', 'star', 'duckling', 'santa', 'fiddler', 'duckling', 'fiddler', 'star', 'santa']},
];

const fold = values => {
  let hash = 2166136261;
  for (const value of values) for (const letter of value) {
    hash ^= letter.charCodeAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash;
};

test('the four original kinds keep their exact shuffle while the round grows', () => {
  for (const {seed, hash, head} of pinned) {
    const values = Array.from({length:400}, (_, i) => townEventKind(seed, i));
    assert.deepEqual(values.slice(0, 24), head, 'seed ' + seed);
    assert.equal(fold(values), hash, 'seed ' + seed);
  }
});
