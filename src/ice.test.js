import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  advanceRunner,
  emptyProgress,
  ICE_ONBOARDING_COPY,
  mergeRunProgress,
  motionTuning,
  shouldShowIceOnboarding,
  slipTarget,
  slickAt,
  driftAt,
} from './game-logic.js';
import { levels as coreLevels } from './levels.js';
import { playLevel, FIXED_STEP } from '../tools/auto-player.mjs';
import { analyzeLevel } from '../tools/level-report.mjs';
import {
  iceLevels,
  SLICK_GRIP_CLEARANCE,
  SLICK_OPENING_GRIP,
  slickClearance,
  validateLevels as validateIceLevels,
  validateCarryGaps,
} from './levels-ice.js';

const SPEED = 8;
const CAP = SPEED * motionTuning.slip.gain;
const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;

// Rule 1 — slick, grounded: carry climbs toward speed * gain at rampUp and never passes it.
test('slip rule 1: carry builds on slick at rampUp and is capped at speed * gain', () => {
  let carry = 0;
  for (let step = 0; step < 600; step++) {
    const next = slipTarget({ speed: SPEED, slick: true, carry, dt: FIXED_STEP });
    assert.ok(next >= carry, 'carry may not fall while the runner is on slick');
    assert.ok(next - carry <= motionTuning.slip.rampUp * FIXED_STEP + 1e-12, 'carry climbs no faster than rampUp');
    assert.ok(next <= CAP + 1e-12, 'carry may never pass speed * gain');
    carry = next;
  }
  assert.ok(Math.abs(carry - CAP) < 1e-9, `carry settled at ${carry}, expected ${CAP}`);
});

// Rule 2 — off slick, grounded: carry falls to zero at rampDown and never goes negative.
test('slip rule 2: carry decays off slick at rampDown and stops at zero', () => {
  let carry = CAP;
  for (let step = 0; step < 600; step++) {
    const next = slipTarget({ speed: SPEED, slick: false, carry, dt: FIXED_STEP });
    assert.ok(next <= carry, 'carry may not grow on grip');
    assert.ok(carry - next <= motionTuning.slip.rampDown * FIXED_STEP + 1e-12, 'carry falls no faster than rampDown');
    assert.ok(next >= 0, 'carry may never go negative');
    carry = next;
  }
  assert.equal(carry, 0);
});

// Rule 3 — airborne: no friction in the air, so the carry is bit-for-bit unchanged.
test('slip rule 3: carry is frozen while airborne', () => {
  const result = advanceRunner({
    x: 10,
    speed: SPEED,
    carry: .73,
    slick: [{ at: 0, width: 30 }],
    airborne: true,
    dt: FIXED_STEP,
  });
  assert.equal(result.carry, .73);
  assert.equal(result.x, 10 + (SPEED + .73) * FIXED_STEP);
});

// Rule 4 — carry is one clamped value, so two ponds in a row cannot stack.
test('slip rule 4: two ponds in a row never exceed one cap', () => {
  let carry = 0;
  let x = 0;
  let maximum = 0;
  while (x < 20) {
    const result = advanceRunner({
      x,
      speed: SPEED,
      carry,
      slick: [{ at: 0, width: 4 }, { at: 5, width: 6 }],
      airborne: false,
      dt: FIXED_STEP,
    });
    x = result.x;
    carry = result.carry;
    maximum = Math.max(maximum, carry);
  }
  assert.ok(maximum <= CAP + 1e-12, `two ponds stacked to ${maximum}`);
  assert.ok(Math.abs(maximum - CAP) < 1e-9, 'the second pond must still reach the single cap');
});

// Rule 5 — speed + carry advances x; zero carry is bit-identical to the old x + speed * dt.
test('slip rule 5: speed plus carry advances the runner, and zero carry is bit-identical', () => {
  for (const [x, speed, carry, dt] of [[0, 8, 0, 1 / 120], [12.3, 7.9, 1.1, .016], [99, 9.6, .2, .04]]) {
    assert.equal(advanceRunner({ x, speed, carry: 0, slick: [], airborne: false, dt }).x, x + speed * dt);
  }
  const slickStep = advanceRunner({ x: 0, speed: SPEED, carry: .5, slick: [], airborne: true, dt: .1 });
  assert.equal(slickStep.x, (SPEED + .5) * .1);
});

// Rule 6 — slipped is the readable band the HUD and the spray use.
test('slip rule 6: slipped is true only above the resting carry', () => {
  const step = (carry) => advanceRunner({ x: 0, speed: SPEED, carry, slick: [], airborne: false, dt: FIXED_STEP });
  assert.equal(step(motionTuning.slip.resting).slipped, false);
  assert.equal(step(motionTuning.slip.resting + .01).slipped, false, 'one frame of decay must not flash the chip');
  assert.equal(step(motionTuning.slip.resting + motionTuning.slip.rampDown * FIXED_STEP + .01).slipped, true);
  assert.equal(slickAt(4, [{ at: 3, width: 2 }]), true);
  assert.equal(slickAt(5.01, [{ at: 3, width: 2 }]), false);
});

test('the one-delta contract: every world group moves by the runner delta, never speed * dt', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(main, /advanceRunner\(\{/, 'main.js must use the shared advanceRunner step');
  assert.match(main, /const deltaX = runner\.x - distance;/, 'deltaX must be the one computed delta');
  assert.match(main, /distance = runner\.x;/, 'distance must come from advanceRunner');
  assert.doesNotMatch(main, /distance \+= (?:dt \* speed|speed \* dt)/, 'distance still advances by speed * dt');
  assert.doesNotMatch(main, /speed\s*\*\s*dt/, 'a world feature still moves with speed * dt');
  const movement = main.match(/function moveFeatureGroup\([\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(movement, /feature\.mesh\.position\.x -= deltaX;/, 'feature groups must move by deltaX');
  for (const group of ['obstacles', 'gaps', 'platforms', 'portals', 'enemies', 'collectibles', 'surfacePatches', 'finishGates']) {
    assert.match(main, new RegExp(`moveFeatureGroup\\(${group}, deltaX,`), `${group} must move by deltaX`);
  }
});

test('ice course 1 validates, opens on grip and keeps the grip-zone invariant', () => {
  assert.ok(iceLevels.length >= 3, 'the campaign keeps growing, one course per deployment');
  assert.equal(validateIceLevels(iceLevels, { expected: iceLevels.length }), true);
  const level = iceLevels[0];
  assert.equal(level.id, 'ice-01-frostline-pass');
  assert.equal(level.name, 'Frostline Pass');
  assert.equal(level.length, 78);
  assert.equal(level.speed, 7.9);
  assert.equal(level.campaign, 'ice');
  assert.equal(level.scenery, 'ice');
  assert.ok(Array.isArray(level.slick) && level.slick.length > 0);
  for (const key of ['sky', 'lane', 'accent', 'platform', 'slick']) {
    assert.equal(Number.isInteger(level.palette[key]), true, `palette.${key} is missing`);
  }
  assert.ok(Math.min(...level.slick.map(({ at }) => at)) >= SLICK_OPENING_GRIP, 'the opening must be grip');
  assert.ok(slickClearance(level) >= SLICK_GRIP_CLEARANCE, 'a pond is inside the grip zone');
});

test('the ice onboarding sentence exists, is exact and is gated to uncleared ice courses', async () => {
  assert.equal(ICE_ONBOARDING_COPY, 'Ice makes you slide. Jump from the ice to fly farther.');
  const ice = iceLevels[0];
  assert.equal(shouldShowIceOnboarding(ice, emptyProgress(), iceLevels), true, 'ice teaches before its first clear');
  assert.equal(shouldShowIceOnboarding(coreLevels[0], emptyProgress(), iceLevels), false, 'other campaigns never teach it');

  const cleared = mergeRunProgress(emptyProgress(), ice.id, { reached: 1, cleared: true });
  assert.equal(shouldShowIceOnboarding(ice, cleared, iceLevels), false, 'the rule gets out of the way after a clear');
  const bankedOnly = mergeRunProgress(emptyProgress(), ice.id, { reached: .5, shards: 1, cleared: false, interrupted: true });
  assert.equal(shouldShowIceOnboarding(ice, bankedOnly, iceLevels), true, 'an interrupted bank is not a clear');

  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(main, /shouldShowIceOnboarding\(level, progress, iceCourses\)/);
  assert.match(main, /className = 'overlay-ice-rule'/);
  assert.match(main, /showReadyOverlay\(\);/);
  const styles = await readFile(new URL('./style.css', import.meta.url), 'utf8');
  assert.match(styles, /\.overlay-ice-rule\s*\{[^}]*display:\s*block/);
});

test('every ice course keeps the grip-zone clearance from gaps, hazards and enemies', () => {
  for (const level of iceLevels) {
    const clearance = slickClearance(level);
    assert.ok(
      clearance >= SLICK_GRIP_CLEARANCE,
      `${level.id}: a pond is ${clearance.toFixed(2)} u from a gap edge, hazard or enemy`,
    );
  }
});

test('a pond inside a hazard grip zone is rejected', () => {
  const base = iceLevels[0];
  const [hazardAt] = base.obstacles[0];
  const synthetic = {
    ...base,
    id: 'ice-fixture-hazard-grip',
    name: 'Hazard Grip Fixture',
    signature: 'A synthetic course that parks a pond inside a hazard.',
    environment: 'ice-fixture-hazard-grip',
    slick: [{ at: round(hazardAt - 1.5), width: 6 }],
  };
  assert.ok(slickClearance(synthetic) < SLICK_GRIP_CLEARANCE, 'the fixture must actually break the grip zone');
  assert.throws(
    () => validateIceLevels([synthetic], { expected: 1 }),
    /slick within 3 units of a gap edge, hazard or enemy/,
  );
});

test('every carry gap still proves both halves with and without its pond', () => {
  const carryLevels = iceLevels.filter((level) => level.gaps.some((gap) => gap.carry));
  assert.ok(carryLevels.length >= 3, `only ${carryLevels.length} courses carry a load-bearing gap`);
  for (const level of carryLevels) {
    validateCarryGaps(level, { play: playLevel });
  }
});

test('the auto-player finishes Frostline Pass and its trace builds carry on the pond', () => {
  const level = iceLevels[0];
  const result = playLevel(level, { trace: true });
  assert.equal(result.completed, true);
  assert.equal(result.deaths, 0);
  const metrics = analyzeLevel(level, result);
  assert.ok(metrics.inputsPerSecond >= .60 && metrics.inputsPerSecond <= .69, `measured ${metrics.inputsPerSecond.toFixed(3)} inputs/s`);

  // Replay the shared step along the auto-player's real run. The verifier itself is untouched; this
  // proves the same trace carries on the same pond the renderer and the player see.
  let carry = 0;
  let maximum = 0;
  for (const sample of result.samples) {
    carry = advanceRunner({
      x: sample.at,
      speed: level.speed,
      carry,
      slick: level.slick,
      airborne: !sample.grounded,
      dt: FIXED_STEP,
    }).carry;
    maximum = Math.max(maximum, carry);
  }
  assert.ok(maximum > motionTuning.slip.resting, 'the auto-player trace never carried');

  const slick = level.slick[0];
  let x = slick.at;
  carry = 0;
  for (let step = 0; step < 2000 && x < slick.at + slick.width; step++) {
    const next = advanceRunner({ x, speed: level.speed, carry, slick: level.slick, airborne: false, dt: FIXED_STEP });
    x = next.x;
    carry = next.carry;
  }
  const cap = level.speed * motionTuning.slip.gain;
  assert.ok(Math.abs(carry - cap) < 1e-9, `carry at the end of the pond was ${carry}, expected ${cap}`);
});

test('carry is what makes a wide gap crossable, so the verifier must model it', () => {
  // Real reach at 7.9 is 5.29 units without carry and 6.03 with it. This gap sits in between: it can
  // only be cleared because the takeoff happens on the pond. If the verifier ignored the ice the
  // first run would die and this test would fail — which is the point of having it.
  const base = iceLevels[0];
  const fixture = {
    ...base,
    id: 'ice-fixture-carry-gap',
    length: 42,
    obstacles: [],
    gaps: [{ at: 20, width: 5.55 }],
    platforms: [],
    portals: [],
    enemies: [],
    collectibles: [],
    slick: [{ at: 8, width: 12 }],
  };

  const withIce = playLevel(fixture);
  assert.equal(withIce.completed, true, 'the pond must carry the runner over the gap');
  assert.equal(withIce.deaths, 0);

  const gripOnly = playLevel({ ...fixture, slick: [] });
  assert.equal(gripOnly.completed, false, 'without the pond the same gap has to be impossible');
  assert.equal(gripOnly.deaths, 1);
});

test('a snowdrift is a surface: it ends the slide without touching the runner\'s height', () => {
  const drifts = [{ at: 23.5, width: 2.8 }];
  assert.equal(driftAt(24, drifts), true);
  assert.equal(driftAt(27, drifts), false);

  // Sliding at full carry, still airborne, the runner crosses the drift and comes out gripping.
  let carry = 9 * motionTuning.slip.gain;
  let x = 23.4;
  for (let step = 0; step < 40; step++) {
    const next = advanceRunner({ x, speed: 9, carry, slick: [], drifts, airborne: false, dt: 1 / 60 });
    x = next.x;
    carry = next.carry;
  }
  assert.ok(x > 23.5 + 2.8, 'the runner crossed the drift');
  assert.equal(carry, 0, 'the drift must take the slide away');

});

test('Snowdrift Bend arrives at the drift sliding and leaves it gripping', () => {
  const level = iceLevels[1];
  const result = playLevel(level, { trace: true });
  assert.equal(result.completed, true);
  assert.equal(result.deaths, 0);

  const drift = level.drifts?.[0];
  assert.ok(drift, 'the course must lay a snowdrift');
  const pond = level.slick.find((patch) => patch.at + patch.width <= drift.at);
  assert.ok(pond, 'the drift must come after a pond');

  const before = result.samples.filter((sample) => sample.at < drift.at).at(-1);
  const after = result.samples.find((sample) => sample.at > drift.at + drift.width);
  assert.ok(before.carry > motionTuning.slip.resting, `carry before the drift was ${before.carry}`);
  assert.equal(after.carry, 0, 'the drift must wipe the carry');
});

test('Rime Ridge has a carry gap: crossable with the pond, deadly without it', () => {
  const level = iceLevels[2];
  const carryGaps = level.gaps.filter((gap) => gap.carry);
  assert.equal(carryGaps.length, 1, 'the course must carry exactly one load-bearing gap');
  const [gap] = carryGaps;
  const pond = level.slick.find((slick) => Math.abs(slick.at + slick.width - gap.at) < .35);
  assert.ok(pond, 'the pond has to end on the takeoff edge');

  const gripReach = level.speed * .678;
  const carryReach = gripReach * 1.14;
  assert.ok(gap.width > gripReach, `gap ${gap.width} must beat the grip reach ${gripReach.toFixed(2)}`);
  assert.ok(gap.width < carryReach, `gap ${gap.width} must stay inside the carry reach ${carryReach.toFixed(2)}`);

  const withIce = playLevel(level);
  assert.equal(withIce.completed, true);
  assert.equal(withIce.deaths, 0);
  const withoutIce = playLevel({ ...level, slick: [] });
  assert.equal(withoutIce.completed, false, 'without the pond the wide gap has to be impossible');
});

test('a carry label without a consequence is rejected', () => {
  const level = iceLevels[2];
  const [gap] = level.gaps.filter((entry) => entry.carry);
  const wideButFair = {
    ...level,
    gaps: level.gaps.map((entry) => (entry === gap ? { ...entry, width: 2.5 } : entry)),
  };
  // Narrow the gap and the pond stops being load-bearing, so the validator must complain.
  assert.throws(
    () => validateCarryGaps(wideButFair, { play: playLevel }),
    /crossable without ice/,
  );
});

test('the ice hazard carries the danger colour, not the ice colour', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  const factory = main.slice(main.indexOf('function createIceHazard'), main.indexOf('function createIceHazard') + 2200);
  // The QA finding: a translucent shell over a core read as scenery. The body is the warm hazard red
  // and the ice is only an outline, so the danger signal survives at any distance.
  assert.match(factory, /color: 0xFF3B57/);
  assert.match(factory, /side: THREE\.BackSide/);
  assert.ok(!/opacity: \.48/.test(factory), 'the casing must not bury the core again');
});

test('all six ice silhouettes appear somewhere in the campaign', () => {
  const used = new Set(iceLevels.flatMap((level) => level.enemies.map((enemy) => enemy.type)));
  for (const type of ['frost-slime', 'penguin-sentry', 'snowman-brute', 'snow-owl', 'icicle-bat', 'crystal-wisp']) {
    assert.ok(used.has(type), `${type} never appears in the twenty courses`);
  }
});

test('the campaign keeps at least three load-bearing carry gaps', () => {
  const carryGaps = iceLevels.flatMap((level) => level.gaps.filter((gap) => gap.carry).map((gap) => ({ id: level.id, gap })));
  assert.ok(carryGaps.length >= 3, `only ${carryGaps.length} carry gaps`);
  for (const { id, gap } of carryGaps) {
    const level = iceLevels.find((entry) => entry.id === id);
    const pond = level.slick.find((slick) => Math.abs(slick.at + slick.width - gap.at) < .35);
    assert.ok(pond, `${id}: the carry gap at ${gap.at} has no pond on its edge`);
  }
});
