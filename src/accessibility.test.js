import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contrastRatio,
  auditCourse,
  ENEMY_VISUALS,
  ENEMY_VISUALS_BY_CAMPAIGN,
  enemyVisuals,
  laneForLevel,
  NON_TEXT_MINIMUM,
} from './accessibility.js';
import { levels } from './levels.js';
import { woolLevels } from './levels-wool.js';
import { lavaLevels } from './levels-lava.js';
import { iceLevels } from './levels-ice.js';

const campaignCatalogs = [
  ['core', levels],
  ['wool', woolLevels],
  ['lava', lavaLevels],
  ['ice', iceLevels],
];

test('contrast maths matches the WCAG reference points', () => {
  assert.equal(contrastRatio(0x000000, 0xffffff).toFixed(1), '21.0');
  assert.equal(contrastRatio(0x777777, 0x777777).toFixed(1), '1.0');
});

test('the reviewed enemy palette clears the non-text minimum on every course', () => {
  for (const [name, courses] of campaignCatalogs) {
    for (const level of courses) {
      const enemyTypes = [...new Set(level.enemies.map((enemy) => enemy.type))];
      const report = auditCourse(level, { enemyTypes, campaign: name });
      assert.ok(
        report.ok,
        `${name} ${level.id}: ${report.failures.join('; ')}`,
      );
    }
  }
});

test('every enemy type used anywhere has a palette entry', () => {
  const used = new Set(campaignCatalogs.flatMap(([, courses]) => (
    courses.flatMap((level) => level.enemies.map((enemy) => enemy.type))
  )));
  for (const type of used) {
    assert.ok(ENEMY_VISUALS[type], `no accessible palette for ${type}`);
  }
});

// The union check above proves a body exists somewhere; this one proves each campaign's bodies
// read on that campaign's own lanes. The lava cinder on the ice lane is the reason it exists.
test('every campaign enemy body clears 3:1 against every lane of that campaign', () => {
  for (const [name, courses] of campaignCatalogs) {
    const lanes = [...new Set(courses.map(laneForLevel))];
    const visuals = ENEMY_VISUALS_BY_CAMPAIGN[name];
    assert.ok(visuals, `${name} needs an enemy palette`);
    for (const [type, palette] of Object.entries(visuals)) {
      for (const lane of lanes) {
        assert.ok(
          contrastRatio(palette.body, lane) >= NON_TEXT_MINIMUM,
          `${name} ${type} body ${palette.body.toString(16)} is invisible on lane ${lane.toString(16)}`,
        );
        assert.ok(
          contrastRatio(palette.rim, lane) >= NON_TEXT_MINIMUM,
          `${name} ${type} rim ${palette.rim.toString(16)} is invisible on lane ${lane.toString(16)}`,
        );
      }
    }
  }
});

test('enemyVisuals resolves a type inside its own campaign and falls back to the union', () => {
  assert.deepEqual(enemyVisuals('snow-owl', 'ice'), ENEMY_VISUALS_BY_CAMPAIGN.ice['snow-owl']);
  assert.deepEqual(enemyVisuals('crawler', 'core'), ENEMY_VISUALS_BY_CAMPAIGN.core.crawler);
  assert.equal(enemyVisuals('snow-owl', 'lava'), ENEMY_VISUALS['snow-owl']);
  assert.equal(enemyVisuals('does-not-exist', 'ice'), undefined);
});

test('the lava lane cannot hide an enemy any more', () => {
  const lava = lavaLevels[0];
  const lane = laneForLevel(lava);
  // The colour that shipped invisible: a cinder painted the exact tone of the basalt lane.
  assert.ok(contrastRatio(0x241a18, lane) < NON_TEXT_MINIMUM, 'the old body colour must fail the check');
  for (const type of ['cinder', 'magma-hound', 'ember-moth', 'spark-hopper']) {
    const visuals = enemyVisuals(type, 'lava');
    assert.ok(
      contrastRatio(visuals.body, lane) >= NON_TEXT_MINIMUM,
      `${type} body must clear ${NON_TEXT_MINIMUM}:1 against the lava lane`,
    );
    assert.ok(
      contrastRatio(visuals.rim, lane) >= NON_TEXT_MINIMUM,
      `${type} rim must clear ${NON_TEXT_MINIMUM}:1 against the lava lane`,
    );
  }
});
