import test from 'node:test';
import assert from 'node:assert/strict';
import { reconcileStartMusic, shouldAbandonStart } from './game-logic.js';

const levelA = { id: 'a', music: { bpm: 120 } };
const levelB = { id: 'b', music: { bpm: 96 } };

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function createMusicEngine() {
  return {
    desired: false,
    timer: null,
    track: null,
    starts: 0,
    stops: 0,
    start(track) {
      this.starts++;
      this.desired = true;
      this.timer = 1;
      this.track = track;
      return Promise.resolve(true);
    },
    stop() {
      this.stops++;
      this.desired = false;
      this.timer = null;
    },
  };
}

// Mirrors the contract in main.js#start: capture a token, arm music inside the gesture, await the
// scene, abandon if the token or selection moved, then reconcile music before the first frame.
async function simulateStart({ state, engine, gate, musicEnabled = true }) {
  const generation = ++state.generation;
  const selectedLevelId = state.level.id;
  if (musicEnabled) engine.start(state.level.music);
  await gate.promise;
  if (shouldAbandonStart(generation, state.generation) || state.level.id !== selectedLevelId) {
    return { committed: false, loopScheduled: false };
  }
  const plan = reconcileStartMusic({
    enabled: musicEnabled,
    playing: Boolean(engine.desired) && engine.timer !== null,
    currentTrack: engine.track,
    levelTrack: state.level.music,
  });
  if (plan.stopMusic) engine.stop();
  else if (plan.startMusic) engine.start(state.level.music);
  state.loops++;
  return { committed: true, loopScheduled: true };
}

test('shouldAbandonStart only keeps the current generation', () => {
  assert.equal(shouldAbandonStart(3, 3), false);
  assert.equal(shouldAbandonStart(3, 4), true);
  assert.equal(shouldAbandonStart(4, 3), true);
});

test('reconcileStartMusic never double-starts the same track and stops only when music is off', () => {
  const track = levelA.music;
  assert.deepEqual(
    reconcileStartMusic({ enabled: true, playing: true, currentTrack: track, levelTrack: track }),
    { startMusic: false, stopMusic: false },
  );
  assert.deepEqual(
    reconcileStartMusic({ enabled: true, playing: false, currentTrack: null, levelTrack: track }),
    { startMusic: true, stopMusic: false },
  );
  assert.deepEqual(
    reconcileStartMusic({ enabled: true, playing: true, currentTrack: levelB.music, levelTrack: track }),
    { startMusic: true, stopMusic: false },
  );
  assert.deepEqual(
    reconcileStartMusic({ enabled: false, playing: true, currentTrack: track, levelTrack: track }),
    { startMusic: false, stopMusic: true },
  );
  assert.deepEqual(
    reconcileStartMusic({ enabled: false, playing: false, currentTrack: null, levelTrack: track }),
    { startMusic: false, stopMusic: false },
  );
});

test('a selection change during the awaited load makes the stale start abandon silently', async () => {
  const state = { generation: 0, level: levelA, loops: 0 };
  const engine = createMusicEngine();
  const gate = deferred();

  const staleStart = simulateStart({ state, engine, gate });
  // The player picks another campaign while the scene import is still pending: reset() bumps the
  // token and stops the music the original start armed.
  state.generation += 1;
  state.level = levelB;
  engine.stop();
  gate.resolve();
  const result = await staleStart;

  assert.equal(result.committed, false);
  assert.equal(result.loopScheduled, false);
  assert.equal(state.loops, 0, 'the stale start must not schedule a render loop');
  assert.equal(engine.starts, 1, 'the stale start must not start music after its await');
  assert.equal(engine.stops, 1, 'the reset stopped music; the stale start did not touch it again');

  // A fresh start for the newly selected course starts its own track and one loop.
  const freshGate = deferred();
  freshGate.resolve();
  const fresh = await simulateStart({ state, engine, gate: freshGate });
  assert.equal(fresh.committed, true);
  assert.equal(state.loops, 1);
  assert.equal(engine.track, levelB.music);
});

test('a current start does not restart music that is already playing its track', async () => {
  const state = { generation: 0, level: levelA, loops: 0 };
  const engine = createMusicEngine();
  const gate = deferred();

  const starting = simulateStart({ state, engine, gate });
  assert.equal(engine.starts, 1, 'music is armed inside the gesture');
  gate.resolve();
  const result = await starting;

  assert.equal(result.committed, true);
  assert.equal(result.loopScheduled, true);
  assert.equal(engine.starts, 1, 'the same track must not be started twice');
  assert.equal(engine.stops, 0);
  assert.equal(state.loops, 1);
});

test('a current start with music off keeps the engine stopped', async () => {
  const state = { generation: 0, level: levelA, loops: 0 };
  const engine = createMusicEngine();
  const gate = deferred();

  const starting = simulateStart({ state, engine, gate, musicEnabled: false });
  gate.resolve();
  const result = await starting;

  assert.equal(result.committed, true);
  assert.equal(engine.starts, 0);
  assert.equal(engine.stops, 0);
  assert.equal(state.loops, 1);
});
