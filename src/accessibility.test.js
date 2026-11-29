import test from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, auditCourse, ENEMY_VISUALS, laneForLevel, NON_TEXT_MINIMUM } from './accessibility.js';
import { levels } from './levels.js';
import { woolLevels } from './levels-wool.js';
import { lavaLevels } from './levels-lava.js';

test('contrast maths matches the WCAG reference points', () => {
  assert.equal(contrastRatio(0x000000, 0xffffff).toFixed(1), '21.0');
  assert.equal(contrastRatio(0x777777, 0x777777).toFixed(1), '1.0');
});

test('the reviewed enemy palette clears the non-text minimum on every course', () => {
  const campaigns = [
    ['core', levels],
    ['wool', woolLevels],
    ['lava', lavaLevels],
  ];
  for (const [name, courses] of campaigns) {
    for (const level of courses) {
      const enemyTypes = [...new Set(level.enemies.map((enemy) => enemy.type))];
      const report = auditCourse(level, { enemyTypes });
      assert.ok(
        report.ok,
        `${name} ${level.id}: ${report.failures.join('; ')}`,
      );
    }
  }
});

test('every enemy type used anywhere has a palette entry', () => {
  const used = new Set([
    ...levels.flatMap((level) => level.enemies.map((enemy) => enemy.type)),
    ...woolLevels.flatMap((level) => level.enemies.map((enemy) => enemy.type)),
    ...lavaLevels.flatMap((level) => level.enemies.map((enemy) => enemy.type)),
  ]);
  for (const type of used) {
    assert.ok(ENEMY_VISUALS[type], `no accessible palette for ${type}`);
  }
});

test('the lava lane cannot hide an enemy any more', () => {
  const lava = lavaLevels[0];
  const lane = laneForLevel(lava);
  // The colour that shipped invisible: a cinder painted the exact tone of the basalt lane.
  assert.ok(contrastRatio(0x241a18, lane) < NON_TEXT_MINIMUM, 'the old body colour must fail the check');
  for (const type of ['cinder', 'magma-hound', 'ember-moth', 'spark-hopper']) {
    assert.ok(
      contrastRatio(ENEMY_VISUALS[type].body, lane) >= NON_TEXT_MINIMUM,
      `${type} body must clear ${NON_TEXT_MINIMUM}:1 against the lava lane`,
    );
    assert.ok(
      contrastRatio(ENEMY_VISUALS[type].rim, lane) >= NON_TEXT_MINIMUM,
      `${type} rim must clear ${NON_TEXT_MINIMUM}:1 against the lava lane`,
    );
  }
});
