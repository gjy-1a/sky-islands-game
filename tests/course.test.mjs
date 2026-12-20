import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { getStageDifficulty, FORMAL_STAGE_COUNT } from '../src/parkour/difficulty.js';
import { pickEndlessArchetype } from '../src/parkour/generator.js';
import { createParkourCourse } from '../src/parkour/course.js';
import { createRunner } from '../src/parkour/runner.js';

const mock = new Proxy(() => {}, { get: () => mock, apply: () => mock });
globalThis.document = { createElement: () => ({ getContext: () => mock }) };
const sound = new Proxy({}, { get: () => () => {} });
const neutral = { forward: 0, back: 0, left: 0, right: 0 };

function makeCourseAndRunner() {
  const scene = new THREE.Scene();
  const course = createParkourCourse(scene, new Proxy({}, { get: () => new THREE.Texture() }));
  const runner = createRunner(scene, {});
  course.setVisible(true);
  runner.setVisible(true);
  return { course, runner };
}

function canCross(course, runner, a, b, phase, secondJumpFrame) {
  const dt = 1 / 60;
  course.reset();
  course.update(0, phase, a.baseZ);
  const spring = a.type === 'bounce';
  const grapple = a.baseZ - b.baseZ > 18 && a.d < 10 && b.d < 10;
  runner.fullReset(new THREE.Vector3(a.x, a.y + a.h / 2, a.z - Math.max(0, a.d / 2 - 2)));
  const s = runner.state;
  s.grounded = !spring;
  s.invulnTimer = 0;
  s.queuedGrapple = grapple;
  s.queuedJump = !spring && !grapple;
  s.velocity.set(0, spring ? a.bouncePower : 0, -10.6);
  let bounced = false;
  for (let f = 0; f < 135; f++) {
    course.update(dt, phase + (f + 1) * dt, s.position.z);
    const dx = b.x - s.position.x;
    const dz = b.z - s.position.z;
    const len = Math.max(1.6, Math.hypot(dx, dz));
    const control = { ...neutral, right: dx / len, forward: -dz / len };
    if (f === secondJumpFrame && !spring) s.queuedJump = true;
    runner.update(dt, phase + (f + 1) * dt, control, 0, course, sound, (type, p) => {
      if (type === 'bounce' && p === b) bounced = true;
    });
    if (s.standingPlat === b || bounced) return true;
    if (s.falls || s.grounded) return false;
  }
  return false;
}

test('difficulty strictly escalates from stage 1 through 48 and into endless', () => {
  assert.equal(FORMAL_STAGE_COUNT, 48);
  let prev = getStageDifficulty(1, false);
  for (let s = 2; s <= FORMAL_STAGE_COUNT; s++) {
    const cur = getStageDifficulty(s, false);
    assert.ok(cur.level > prev.level, `level at stage ${s}`);
    assert.ok(cur.moveSpeedScale >= prev.moveSpeedScale, `moveSpeedScale at ${s}`);
    assert.ok(cur.hazardSpeedScale >= prev.hazardSpeedScale, `hazardSpeedScale at ${s}`);
    assert.ok(cur.crumbleShake <= prev.crumbleShake, `crumbleShake at ${s}`);
    assert.ok(cur.widthScale <= prev.widthScale, `widthScale at ${s}`);
    assert.ok(cur.threatPct >= prev.threatPct, `threatPct at ${s}`);
    prev = cur;
  }
  for (let w = 1; w <= 60; w++) {
    const cur = getStageDifficulty(w, true);
    assert.ok(cur.level > prev.level, `endless level at wave ${w}`);
    assert.ok(cur.crumbleShake >= 0.30 && cur.crumbleShake <= prev.crumbleShake);
    assert.ok(cur.widthScale >= 0.66 && cur.widthScale <= prev.widthScale);
    assert.ok(cur.blinkDuty >= 0.42);
    assert.ok(cur.threatPct > prev.threatPct);
    prev = cur;
  }
});

test('endless never repeats the exact same archetype on consecutive waves', () => {
  let prevKey = null;
  for (let w = 1; w <= 80; w++) {
    const arch = pickEndlessArchetype(w);
    assert.notEqual(arch.key, prevKey, `duplicate archetype at wave ${w}: ${arch.key}`);
    prevKey = arch.key;
  }
});

test('new mechanics: blink cycles, movingCrumble shakes on path, helix orbits in 3D', () => {
  const { course, runner } = makeCourseAndRunner();
  const blinkPlat = course.platforms.find((p) => p.type === 'blink');
  const movingCrumble = course.platforms.find((p) => p.type === 'moving' && p.crumbleOnStep);
  const helixPlat = course.platforms.find((p) => p.moveAxis === 'helix');
  assert.ok(blinkPlat, 'expected blink platforms in formal expansion');
  assert.ok(movingCrumble, 'expected moving crumble platforms in formal expansion');
  assert.ok(helixPlat, 'expected helix orbital platforms in formal expansion');

  // Blink cycles between solid and phased-out states
  const seenSolid = new Set();
  for (let t = 0; t < blinkPlat.blinkPeriod * 1.5; t += 0.1) {
    course.update(0.1, t, blinkPlat.baseZ);
    seenSolid.add(blinkPlat.solid);
  }
  assert.equal(seenSolid.has(true) && seenSolid.has(false), true, 'blink must cycle solid and phased');

  // Moving crumble keeps moving while shaking and collapses after crumbleShake
  course.reset();
  course.update(0, 1.0, movingCrumble.baseZ);
  runner.fullReset(new THREE.Vector3(movingCrumble.x, movingCrumble.y + movingCrumble.h * 0.5 + 0.05, movingCrumble.z));
  runner.update(1 / 60, 1.0, neutral, 0, course, sound);
  assert.equal(movingCrumble.crumbleState, 'shaking');
  const xStart = movingCrumble.x;
  let elapsed = 1.0;
  for (let f = 0; f < 60 && movingCrumble.crumbleState === 'shaking'; f++) {
    elapsed += 1 / 60;
    course.update(1 / 60, elapsed, movingCrumble.baseZ);
  }
  assert.equal(movingCrumble.crumbleState, 'fallen');
  assert.ok(Math.abs(movingCrumble.x - xStart) > 0.05, 'movingCrumble must keep moving while shaking');

  // Helix changes both horizontal and vertical coordinates
  course.update(0, 0.2, helixPlat.baseZ);
  const p0 = { x: helixPlat.x, y: helixPlat.y, z: helixPlat.z };
  course.update(0.1, 1.3, helixPlat.baseZ);
  assert.ok(Math.abs(helixPlat.x - p0.x) > 0.1 && Math.abs(helixPlat.y - p0.y) > 0.1 && Math.abs(helixPlat.z - p0.z) > 0.1);
});

test('endless mode spawns ahead, prunes behind, and stays reachable across 30 waves', () => {
  const { course, runner } = makeCourseAndRunner();
  const startCp = course.enterEndless(1);
  assert.equal(course.isEndless, true);
  assert.equal(startCp.wave, 1);
  assert.equal(course.checkpoints.length, 3);

  const failures = [];
  const sampleWaves = [1, 2, 3, 5, 8, 10, 12, 16, 20, 25, 30, 50, 75, 100];
  for (const w of sampleWaves) {
    course.enterEndless(w);
    const plats = course.platforms;
    for (let i = 1; i < plats.length; i++) {
      const a = plats[i - 1];
      const b = plats[i];
      const ok = [0, 0.7, 1.4, 2.1, 2.8, 3.5].some((t) =>
        [24, 32, 16, -1].some((frame) => canCross(course, runner, a, b, t, frame))
      );
      if (!ok) {
        failures.push(`wave ${w} plat ${i - 1}(${a.type}:${a.moveAxis || ''}:${a.baseX},${a.baseY},${a.baseZ})->${i}(${b.type}:${b.moveAxis || ''}:${b.baseX},${b.baseY},${b.baseZ})`);
      }
    }
  }
  assert.deepEqual(failures, []);

  // Verify rolling pruning keeps chunk count bounded as wave climbs
  course.enterEndless(1);
  for (let w = 2; w <= 25; w++) {
    course.ensureEndlessAhead(w);
    assert.ok(course.checkpoints.length <= 4, `wave ${w} checkpoints not pruned: ${course.checkpoints.length}`);
    assert.ok(course.checkpoints.some((c) => c.wave === w + 2), `wave ${w + 2} should be prebuilt`);
    assert.ok(!course.checkpoints.some((c) => c.wave < w - 1), `old wave behind ${w - 1} should be pruned`);
  }
  course.exitEndless();
  assert.equal(course.isEndless, false);
  assert.equal(course.totalCheckpoints, 48);
});

test('records migrates 24-stage best separately and persists bestEndlessStage', async () => {
  const { createRecordsManager } = await import('../src/ui/records.js');
  let json = JSON.stringify({ courseLength: 24, bestParkourTime: 420, achievements: { parkour_clear: 999 } });
  globalThis.window = { localStorage: { getItem: () => json, setItem: (_, raw) => { json = raw; } } };
  try {
    const m = createRecordsManager();
    assert.equal(m.getData().bestParkourTime, null);
    assert.equal(m.getData().legacyTwentyFourStageBest, 420);
    assert.equal(m.getData().achievements.parkour_clear, 999);
    assert.equal(m.recordEndlessStage(7), true);
    assert.equal(m.recordEndlessStage(5), false);
    assert.equal(m.recordEndlessStage(12), true);
    const restored = createRecordsManager().getData();
    assert.equal(restored.bestEndlessStage, 12);
    assert.equal(restored.legacyTwentyFourStageBest, 420);
    assert.equal(m.gradeParkour(900, 8), 'S');
    assert.equal(m.gradeParkour(1500, 20), 'A');
    assert.equal(m.gradeParkour(2000, 40), 'B');
  } finally {
    delete globalThis.window;
  }
});
