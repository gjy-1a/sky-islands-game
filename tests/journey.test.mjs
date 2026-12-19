import test from 'node:test';
import assert from 'node:assert/strict';
import { readProgress, restoreItems, collected, loadJourney, saveJourney } from '../src/ui/journey.js';

const makeItems = n => Array.from({ length: n }, () => ({ collected: false, group: { visible: true } }));
function setup(data) {
  const world = { beacons: Array.from({ length: 7 }, () => ({ ignite() { this.lit = true; } })) };
  const objects = { crystals: makeItems(28), lotuses: makeItems(14) };
  const course = { totalCheckpoints: 5, totalCrystals: 15 };
  return { world, objects, state: readProgress(data, world, objects, course) };
}

test('collection state and visibility agree after resume and restart', () => {
  const items = makeItems(4);
  assert.equal(restoreItems(items, [0, 2, 2, -1, 5]), 2);
  assert.deepEqual(collected(items), [0, 2]);
  assert.deepEqual(items.map(i => i.group.visible), [false, true, false, true]);
  assert.equal(restoreItems(items, []), 0);
  assert.ok(items.every(i => i.group.visible));
});

test('loading a checkpoint retains the run independently from exploration', () => {
  const run = { time: 65.5, checkpoint: 3, falls: 1, crystals: [0, 1, 3], complete: false };
  const { world, objects, state } = setup({
    run, beacons: [1, 3, 5], crystals: [0, 5], lotuses: [9], flight: [22, 40, -30, 1.2], time: 47,
  });
  assert.deepEqual(state.run, run);
  assert.deepEqual(state.pose, [22, 40, -30, 1.2]);
  assert.equal(state.beacons, 3);
  assert.equal(world.beacons[3].lit, true);
  assert.equal(state.time, 47);
  assert.deepEqual(collected(objects.crystals), [0, 5]);
  assert.deepEqual(collected(objects.lotuses), [9]);
});

test('bad save input cannot teleport the player or inflate counts', () => {
  const { state } = setup({
    run: { time: -1, checkpoint: 5, falls: NaN, crystals: [1, 1, 3.8, '1', 15, 4] },
    beacons: [-1, 3, 3, 12], crystals: null, lotuses: 8, flight: [NaN, 0, -25, 0],
  });
  assert.deepEqual(state.run, { time: 0, checkpoint: 0, falls: 0, crystals: [1, 4], complete: false });
  assert.equal(state.beacons, 1);
  assert.equal(state.crystals + state.lotuses, 0);
  assert.equal(state.pose, null);
});

test('storage failure and malformed JSON allow starting fresh', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const mock = { getItem: () => '{', setItem() { throw new Error('storage unavailable'); } };
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: mock });
    assert.equal(loadJourney(), null);
    assert.equal(saveJourney({ mode: 'flight' }), false);
    mock.setItem = (key, data) => { mock.getItem = () => data; };
    assert.equal(saveJourney({ mode: 'parkour' }), true);
    assert.equal(loadJourney().mode, 'parkour');
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});
