import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');

// Return the complete source of a named function, including nested braces.
function functionSource(name) {
  const signature = main.indexOf(`function ${name}`);
  assert.notEqual(signature, -1, `main.js is missing ${name}()`);
  const paramsEnd = main.indexOf(') {', signature);
  assert.notEqual(paramsEnd, -1, `${name}() has no body`);
  const open = main.indexOf('{', paramsEnd);
  assert.notEqual(open, -1, `${name}() has no body`);
  let depth = 0;
  for (let index = open; index < main.length; index++) {
    if (main[index] === '{') depth++;
    else if (main[index] === '}') {
      depth--;
      if (depth === 0) return main.slice(signature, index + 1);
    }
  }
  assert.fail(`${name}() has an unterminated body`);
}

const resetBody = functionSource('reset');
const spawnSources = [
  functionSource('spawnObstacles'),
  functionSource('spawnCourseFeatures'),
  functionSource('spawnFinishGate'),
  functionSource('spawnCheckpointFlag'),
  functionSource('spawnSceneryObjects'),
];

// Every array that owns scene meshes spawned per course must be drained by reset(). The surface
// patch list is the one that used to escape: its slick rims and sheens lived in `decorations`.
const spawnedGroups = [
  'obstacles',
  'gaps',
  'platforms',
  'portals',
  'enemies',
  'collectibles',
  'surfacePatches',
  'finishGates',
  'checkpointFlags',
  'sceneryObjects',
];

test('every spawned course group has a matching teardown loop', () => {
  for (const group of spawnedGroups) {
    assert.match(
      spawnSources.join('\n'),
      new RegExp(`${group}\\.push\\(`),
      `${group} is never registered by a spawner`,
    );
    assert.match(
      resetBody,
      new RegExp(`while \\(${group}\\.length\\)`),
      `${group} has no teardown loop in reset()`,
    );
  }
});

test('teardown releases decoration meshes registered beside a feature', () => {
  const removeMeshFeature = functionSource('removeMeshFeature');
  const removeGap = functionSource('removeGap');
  assert.match(
    removeMeshFeature,
    /feature\.decorations\?\.forEach\(disposeMesh\)/,
    'removeMeshFeature() leaves decoration meshes in the scene',
  );
  assert.match(
    removeGap,
    /feature\.decorations\?\.forEach\(disposeMesh\)/,
    'removeGap() leaves decoration meshes in the scene',
  );
});

test('the effect aura cache is created once at module scope, not per course', () => {
  assert.match(main, /^const effectAuras = new Map\(\);/m, 'the aura cache must be a module-level map');
  assert.equal(
    (main.match(/const effectAuras = new Map\(\);/g) ?? []).length,
    1,
    'the aura cache must be declared exactly once',
  );
  for (const source of spawnSources) {
    assert.doesNotMatch(source, /effectAuras/, 'a course spawner must not rebuild the aura cache');
    assert.doesNotMatch(source, /createEffectAura\(|ensureEffectAura\(/, 'a course spawner must not create auras');
  }
});

test('reset checks the dev-only geometry delta after course teardown', () => {
  assert.match(resetBody, /checkCourseTeardownGeometries\(\)/);
  const check = functionSource('checkCourseTeardownGeometries');
  assert.match(check, /if \(!import\.meta\.env\.DEV \|\| !renderer\) return;/);
  assert.match(check, /renderer\.info\?\.memory\?\.geometries/);
  assert.match(check, /console\.warn\(/);
  assert.match(check, /> DEV_GEOMETRY_DELTA_LIMIT/);
});
