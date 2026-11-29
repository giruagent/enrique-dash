import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { emitBurst, emitRing } from './particles.js';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const styles = await readFile(new URL('./style.css', import.meta.url), 'utf8');

test('the document declares the expected Content Security Policy', () => {
  const policy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1];
  assert.equal(policy, "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; worker-src 'self' blob:; base-uri 'self'; form-action 'none'; frame-ancestors 'none'");
});

test('the game surface is focusable and linked to visible control instructions', () => {
  const gameCanvas = html.match(/<div id="game-canvas"[^>]*>/)?.[0] ?? '';
  assert.match(gameCanvas, /role="application"/);
  assert.match(gameCanvas, /tabindex="0"/);
  assert.match(gameCanvas, /aria-describedby="game-instructions"/);
  assert.match(html, /id="game-instructions"/);
});

test('the game exposes a dedicated pause control', () => {
  const pauseButton = html.match(/<button id="pause-toggle"[^>]*>/)?.[0] ?? '';
  assert.notEqual(pauseButton, '');
  assert.doesNotMatch(pauseButton, /aria-pressed=/);
});

test('paused overlay has a dedicated high-contrast backdrop', () => {
  assert.match(styles, /\.game-wrap\.is-paused\s+\.game-overlay\s*\{[^}]*background:/);
});

test('paused overlay uses system colors in forced-colors mode', () => {
  assert.match(styles, /@media\s*\(forced-colors:\s*active\)[\s\S]*?\.game-wrap\.is-paused\s+\.game-overlay\s*\{[^}]*background:\s*Canvas/);
});

test('the course legend names all four gameplay roles', () => {
  const legend = html.match(/<ul class="game-legend"[\s\S]*?<\/ul>/)?.[0] ?? '';
  assert.notEqual(legend, '');
  assert.match(legend, /aria-label="Course legend: danger, shard, power-up, platform"/);
  for (const role of ['DANGER', 'SHARD', 'POWER-UP', 'PLATFORM']) {
    assert.match(legend, new RegExp(`>${role}<`), `the legend is missing ${role}`);
  }
  assert.match(styles, /\.game-legend\s*\{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap/);
  assert.match(styles, /\.game-legend\s*\{[^}]*font-size:\s*9px/);
});

test('the HUD keeps a hidden finish chip until the course is close', () => {
  const chip = html.match(/<div[^>]*id="finish-chip"[^>]*>/)?.[0] ?? '';
  assert.notEqual(chip, '');
  assert.match(chip, /\bhidden\b/);
  assert.match(chip, /aria-hidden="true"/);
  const hudStart = html.indexOf('<div class="game-hud">');
  const canvasStart = html.indexOf('<div id="game-canvas"');
  const chipStart = html.indexOf('id="finish-chip"');
  assert.ok(hudStart !== -1 && chipStart > hudStart && chipStart < canvasStart, 'the finish chip belongs inside the game HUD');
  assert.match(styles, /\.finish-chip\[hidden\]\s*\{[^}]*display:\s*none/);
  assert.match(styles, /\.finish-chip\s*\{[^}]*position:\s*absolute[^}]*font-size:\s*10px/);
});

test('power-up labels come from the shared copy and announce on activation', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(main, /portalLabel\(/);
  assert.match(main, /message\.textContent\s*=\s*copy\.announcement/);
  assert.match(main, /gameStatus\.textContent\s*=\s*copy\.announcement/);
});

test('starting a run never consumes a jump', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  // The tap that starts or restarts a run must only start it. Applying it as a jump dropped the
  // player into the first gap on thirteen of the twenty composed courses.
  assert.doesNotMatch(main, /jumpAfterLoad/);
  assert.doesNotMatch(main, /pendingStartJump/);
  // Every event boundary handles the start promise, so a rejection is never silent.
  assert.match(main, /start\(\)\.catch\(reportStartFailure\)/);
});

test('level cards show a progress bar, shard pips and a medal dot', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  const cardRenderer = main.match(/function renderLevelCards\(\)[\s\S]*?\n\}/)?.[0] ?? '';
  assert.notEqual(cardRenderer, '');
  assert.match(cardRenderer, /level-card-progress/);
  assert.match(cardRenderer, /setAttribute\('role', 'presentation'\)/);
  assert.match(cardRenderer, /level-card-percent/);
  assert.match(cardRenderer, /aria-hidden', 'true'/);
  assert.match(cardRenderer, /level-card-shards/);
  assert.match(cardRenderer, /◆/);
  assert.match(cardRenderer, /level-card-medal/);
  assert.match(cardRenderer, /courseMedal\(/);
  assert.match(styles, /\.level-card-shards\s*\{[^}]*color:\s*#ffe066/);
  assert.match(styles, /\.level-card-medal\.bronze\s*\{[^}]*background:\s*#c98a4b/);
  assert.match(styles, /\.level-card-medal\.silver\s*\{[^}]*background:\s*#dfe8f5/);
});

test('the HUD shows an effect pill row that main.js fills from activeEffects', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  const effectHud = html.match(/<ul[^>]*id="effect-hud"[^>]*>/)?.[0] ?? '';
  assert.notEqual(effectHud, '');
  assert.match(effectHud, /class="effect-hud"/);
  assert.match(effectHud, /aria-hidden="true"/);
  const hudStart = html.indexOf('<div class="game-hud">');
  const canvasStart = html.indexOf('<div id="game-canvas"');
  const effectStart = html.indexOf('id="effect-hud"');
  assert.ok(hudStart !== -1 && effectStart > hudStart && effectStart < canvasStart, 'the effect HUD belongs inside the game HUD');
  assert.match(styles, /\.effect-hud\[hidden\]\s*\{[^}]*display:\s*none/);
  assert.match(styles, /\.effect-pill-fill\s*\{[^}]*background:\s*var\(--effect-color/);
  assert.match(main, /activeEffects\(/);
  assert.match(main, /EFFECT_BAR_INTERVAL_MS\s*=\s*100/);
  assert.match(main, /Math\.round\(effect\.ratio \* 100\)/);
});

test('the active effect ring and shield halo use the authored geometry', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(main, /new THREE\.TorusGeometry\(\.55, \.04,/);
  assert.match(main, /emissiveIntensity:\s*\.8/);
  assert.match(main, /effectCopy\.shield\.color/);
  assert.match(main, /reducedMotion \? 0 : Math\.sin\(simulationTime/);
});

test('long courses use safeCheckpointDistance and resume attempts from the checkpoint', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(main, /safeCheckpointDistance\(/);
  assert.match(main, /attemptStart/);
  assert.match(main, /One more try — from the checkpoint\./);
  assert.match(main, /checkpointPassed/);
});

test('the shelf has four campaign tabs with a tablist and arrow-key navigation', async () => {
  const switcher = html.match(/<div[^>]*id="campaign-switcher"[^>]*>[\s\S]*?<\/div>/)?.[0] ?? '';
  assert.notEqual(switcher, '');
  assert.match(switcher, /role="tablist"/);
  assert.match(switcher, /aria-label="Campaigns"/);
  const tabs = switcher.match(/<button[^>]*class="campaign-tab"[^>]*>/g) ?? [];
  assert.equal(tabs.length, 4, 'the shelf needs exactly four campaign tabs');
  assert.match(switcher, /data-campaign-id="core"/);
  assert.match(switcher, /data-campaign-id="wool"/);
  assert.match(switcher, /data-campaign-id="lava"/);
  assert.match(switcher, /data-campaign-id="ice"/);
  assert.match(switcher, /NEON ROAD/);
  assert.match(switcher, /WOOL ROAD/);
  assert.match(switcher, /LAVA ROAD/);
  assert.match(switcher, /ICE ROAD/);
  assert.match(styles, /\.campaign-switcher\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(styles, /@media\s*\(min-width:\s*560px\)[^{]*\{\s*\.campaign-switcher\s*\{[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(styles, /\.campaign-tab\s*\{[^}]*min-height:\s*44px/);
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(main, /campaignSwitcher/);
  assert.match(main, /ArrowLeft/);
  assert.match(main, /ArrowRight/);
  assert.match(main, /Home/);
  assert.match(main, /End/);
});

test('chapter headers render only for campaigns that define chapters', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  const campaigns = await readFile(new URL('./campaigns.js', import.meta.url), 'utf8');
  assert.match(campaigns, /chapters:\s*null/, 'the core campaign must not define chapters');
  assert.match(campaigns, /chapters:\s*\[\s*\{\s*at:\s*0,\s*name:\s*'THIMBLE MEADOW'\s*\}/, 'the wool campaign needs its Thimble Meadow chapter');
  assert.match(campaigns, /chapters:\s*\[\s*\{\s*at:\s*0,\s*name:\s*'CINDER STEPS'\s*\}/, 'the lava campaign needs its Cinder Steps chapter');
  assert.match(campaigns, /chapters:\s*\[\s*\{\s*at:\s*0,\s*name:\s*'FROSTLINE PASS'\s*\}/, 'the ice campaign needs its Frostline Pass chapter');
  assert.match(main, /if \(activeCampaign\.chapters\)/);
  assert.match(main, /activeCampaign\.chapters\.findIndex\(\(chapter\) => chapter\.at === index\)/);
  assert.match(main, /WORLD \$\{chapterIndex \+ 1\} · \$\{chapter\.name\}/);
});

test('clearing a course advances instead of replaying the same one', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  // The old handler did `if (dead || completed) reset()`, so a tap after a clear replayed the
  // course that had just been finished.
  const jumpBody = main.match(/function jump\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(jumpBody, /if \(completed\) \{\s*advanceAfterClear\(\);/, 'a clear must advance');
  assert.doesNotMatch(jumpBody, /dead \|\| completed/, 'the cleared case must be handled before the loss case');
  assert.match(main, /nextLevelButton\.addEventListener\('click', advanceAfterClear\)/);
  const helper = main.match(/function advanceAfterClear\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(helper, /selectedLevelIndex < activeLevels\.length - 1/, 'it must move to the next course in the active campaign');
  assert.match(helper, /selectLevel\(selectedLevelIndex \+ 1\)/, 'it must select that course');
});

test('the page labels match the package version', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const labels = [...html.matchAll(/v(\d+\.\d+\.\d+)/g)].map((match) => match[1]);
  const footer = html.match(/VERSION (\d+\.\d+\.\d+)/)?.[1];
  assert.ok(labels.length >= 2, 'expected the header and HUD version labels');
  for (const label of [...labels, footer]) {
    assert.equal(label, pkg.version, `index.html advertises ${label} but package.json is ${pkg.version}`);
  }
});

test('the shard counter pop class is applied, animated and removed on animationend', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(main, /collectibleCountDisplay\.classList\.add\('is-pop'\)/);
  assert.match(main, /collectibleCountDisplay\?\.addEventListener\('animationend', \(\) => \{\s*collectibleCountDisplay\.classList\.remove\('is-pop'\)/);
  assert.match(styles, /@keyframes shard-pop/);
  assert.match(styles, /scale\(1\.35\)/);
  assert.match(styles, /\.collectible-hud \.hud-value\.is-pop\{animation:shard-pop \.18s/);
});

test('reduced motion suppresses particle bursts and ring pulses', async () => {
  const calls = [];
  const pool = {
    burst(options) { calls.push(['burst', options]); return 1; },
    ring(options) { calls.push(['ring', options]); return true; },
  };
  assert.equal(emitBurst(pool, { count: 8 }, { reducedMotion: true }), 0);
  assert.equal(emitRing(pool, { life: .4 }, { reducedMotion: true }), false);
  assert.deepEqual(calls, [], 'nothing reaches the pool under reduced motion');
  assert.equal(emitBurst(pool, { count: 8 }, { reducedMotion: false }), 1);
  assert.equal(emitRing(pool, { life: .4 }, { reducedMotion: false }), true);
  assert.equal(calls.length, 2);
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(main, /emitBurst\(particlePool, options, \{ reducedMotion \}\)/);
  assert.match(main, /emitRing\(particlePool, options, \{ reducedMotion \}\)/);
});

test('the MUSIC toggle gates SFX and the death feedback is reduced-motion aware', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(main, /if \(!musicEnabled \|\| !sfxEngine\) return false/);
  assert.match(main, /sfxEngine\?\.setEnabled\(musicEnabled\)/);
  assert.match(main, /function flashDamage\(\) \{\s*if \(reducedMotion/);
  assert.match(html, /id="damage-vignette"/);
  assert.match(styles, /@keyframes damage-vignette/);
  assert.match(styles, /@keyframes screen-shake/);
  assert.match(styles, /@keyframes chip-pulse/);
});

test('the results overlay and the shard streak chip are wired to the medal rules', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(html, /id="overlay-medal"/);
  assert.match(html, /id="overlay-medal-label"/);
  assert.match(html, /id="overlay-best"[^>]*hidden/);
  assert.match(html, /id="shard-streak"[^>]*hidden/);
  assert.match(main, /import \{ isNewBest, medalFor, medalLabel, streakLabel \} from '\.\/medals\.js'/);
  assert.match(main, /showMedal\(medal, best\)/);
  assert.match(main, /clearMedal\(\)/);
  assert.match(styles, /\.overlay-medal\.gold/);
  assert.match(styles, /\.shard-streak\[hidden\]/);
  assert.match(styles, /@keyframes shard-pop/);
});

test('the medal helpers use the overlay element that actually exists', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  // Regression guard: `gameOverlay` never existed, and because the reference sat inside a function
  // the whole suite passed while every delegated click threw and the campaign switcher died.
  assert.ok(!/gameOverlay/.test(main), 'main.js references gameOverlay, which is not the overlay element');
  assert.match(main, /const overlay = document\.querySelector\('#game-overlay'\)/);
  assert.match(main, /overlay\.classList\.toggle\('is-celebrating'/);
});

test('a retry keeps the attempt count and every enemy paints from the shared palette', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  // The counter reset on every retry because `attempt = 1` ran before the keepAttempt check.
  assert.match(main, /if \(!keepAttempt\) \{\s*\n\s*attempt = 1;/);
  // Rebuilding the course must not repaint 01 over an attempt that is still running.
  assert.ok(!/portalAnnouncementTime = 0;\s*\n\s*attemptDisplay\.textContent = '01';/.test(main));
  assert.match(main, /import \{ enemyVisuals \} from '\.\/accessibility\.js'/);
  assert.match(main, /enemyVisuals\(type, level\.campaign\)/);
  assert.ok(!/color: 0x241A18/.test(main), 'an enemy body is still painted the lane colour');
});

test('the finish gate is taller than the runner and features leave the frame before they vanish', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  const pillar = Number(main.match(/const pillarHeight = ([\d.]+)/)?.[1]);
  assert.ok(pillar >= 3.4, `the gate must clear the runner, got ${pillar}`);
  assert.match(main, /visibleHalfWidth\(\{ fovDegrees: camera\.fov, aspect: camera\.aspect, distance: depth \}\)/);
  assert.ok(!/feature\.center \+ \(feature\.width \?\? 0\) \/ 2 < -9/.test(main), 'culling still uses a fixed world x');
});

test('portal labels guard the 2D context and fall back to plain rectangles', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  const labelBuilder = main.match(/function createPortalLabelSprite\([\s\S]*?\n\}/)?.[0] ?? '';
  assert.notEqual(labelBuilder, '');
  // A missing context returns null so the portal keeps working without a sprite.
  assert.match(labelBuilder, /if \(!context\) return null;/, 'a missing 2D context must skip the label');
  // roundRect is feature-checked and every call is inside that guard.
  assert.match(labelBuilder, /const canRoundRect = typeof context\.roundRect === 'function'/, 'roundRect must be capability-checked');
  assert.match(labelBuilder, /if \(canRoundRect\) \{\s*context\.beginPath\(\);\s*context\.roundRect\(/, 'roundRect must only run behind its guard');
  // The fallback is a plain fillRect; the two roundRect calls sit behind the guard above.
  assert.match(labelBuilder, /context\.fillRect\(left, top, width, height\)/, 'the fallback must paint a plain rectangle');
  assert.equal((labelBuilder.match(/context\.roundRect\(/g) ?? []).length, 2, 'only the guarded fill and stroke may use roundRect');
  assert.match(main, /const label = createPortalLabelSprite\(definition\.type, color\);[\s\S]*?if \(label\) \{/, 'the portal must handle a skipped label');
});

test('a failed course start restores the ready state and every handler observes the promise', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  const startBody = main.match(/async function start\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.notEqual(startBody, '');
  // Course construction is inside try/catch and the recovery uses reset().
  assert.match(startBody, /try \{[\s\S]*?spawnObstacles\(\);[\s\S]*?spawnCourseFeatures\(\);[\s\S]*?\} catch \(error\) \{[\s\S]*?reportStartFailure\(/, 'course construction must be transactional');
  const failureBody = main.match(/function reportStartFailure\([\s\S]*?\n\}/)?.[0] ?? '';
  assert.notEqual(failureBody, '');
  assert.match(failureBody, /running = false;/);
  assert.match(failureBody, /started = false;/);
  assert.match(failureBody, /reset\(\);/);
  assert.match(failureBody, /stopRenderLoop\(\);/);
  assert.match(main, /const COURSE_BUILD_FAILURE = 'Could not build this course\. Tap to try again\.';/);
  assert.match(failureBody, /gameStatus\.textContent = COURSE_BUILD_FAILURE;/);
  assert.match(failureBody, /message\.textContent = COURSE_BUILD_FAILURE;/);
  assert.match(failureBody, /overlay\.hidden = false;/);
  // Every event boundary attaches a rejection handler, and no `void start()` remains.
  assert.ok(!/void start\(\);/.test(main), 'a bare void start() can swallow a rejection');
  const handled = main.match(/start\(\)\.catch\(reportStartFailure\)/g) ?? [];
  assert.ok(handled.length >= 6, `expected every start call to handle rejection, found ${handled.length}`);
});

test('selecting a course mid-run banks it, and the last course survives a reload without starting', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');

  const bankBody = main.match(/function bankInterruptedRun\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.notEqual(bankBody, '');
  assert.match(bankBody, /if \(!started \|\| !\(distance > 0\) \|\| runRecorded\) return false;/, 'only a started run that moved is banked');
  assert.match(bankBody, /recordRunEnd\(false, \{ interrupted: true \}\)/, 'the bank reuses the run-end path');
  assert.doesNotMatch(bankBody, /attempt\s*(?:\+\+|=)/, 'banking must not spend an attempt');

  const selectBody = main.match(/function selectLevel\(index\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.notEqual(selectBody, '');
  assert.match(selectBody, /const banked = bankInterruptedRun\(\);[\s\S]*?reset\(\);/, 'the bank happens before the reset transition');
  assert.match(selectBody, /persistLastPlayed\(\);/);
  assert.match(selectBody, /message\.textContent = BANKED_MESSAGE;/);
  assert.doesNotMatch(selectBody, /start\(\)/, 'restoring or selecting a course must not auto-start a run');

  assert.match(main, /const lastPlayedKey = 'enrique-dash\.last-played\.v1';/);
  assert.match(main, /let lastPlayedByCampaign = readLastPlayed\(\);/);
  assert.match(main, /function readLastPlayed\(\)[\s\S]*?parseLastPlayed\(raw, campaigns\)/);
  assert.match(main, /localStorage\.setItem\(lastPlayedKey, JSON\.stringify\(serializeLastPlayed\(lastPlayedByCampaign, campaigns\)\)\)/);
  assert.match(main, /let selectedLevelIndex = Math\.min\(lastPlayedByCampaign\[activeCampaign\.id\] \?\? 0, activeLevels\.length - 1\);/);
});

test('a start reconciles music only after its await and only when it is still current', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  const startBody = main.match(/async function start\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.notEqual(startBody, '');
  const awaitIndex = startBody.indexOf('await ensureScene()');
  const generationIndex = startBody.indexOf('shouldAbandonStart(generation, startGeneration)');
  const spawnIndex = startBody.indexOf('spawnObstacles()');
  const musicIndex = startBody.indexOf('reconcileStartMusic(');
  assert.ok(awaitIndex !== -1 && generationIndex !== -1 && spawnIndex !== -1 && musicIndex !== -1);
  assert.ok(awaitIndex < generationIndex, 'the token check must follow the await');
  assert.ok(generationIndex < spawnIndex, 'a stale start must return before spawning');
  assert.ok(generationIndex < musicIndex, 'a stale start must return before touching music');
  assert.match(startBody, /const generation = \+\+startGeneration;/);
  assert.match(startBody, /const selectedLevelId = level\.id;/);
  // Selection and campaign changes funnel through reset(), which must invalidate the old start.
  const resetBody = main.match(/function reset\(\{ keepAttempt = false \} = \{\}\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.notEqual(resetBody, '');
  assert.match(resetBody, /startGeneration \+= 1;/);
  assert.match(main, /reconcileStartMusic, safeCheckpointDistance, shouldAbandonStart/);
});

// QA-07: the campaign switcher is a tab widget, not a group of toggle buttons.
test('campaign tabs expose aria-selected, a roving tabindex and a labelled tabpanel', async () => {
  const switcher = html.match(/<div[^>]*id="campaign-switcher"[^>]*>[\s\S]*?<\/div>/)?.[0] ?? '';
  assert.notEqual(switcher, '');
  assert.doesNotMatch(switcher, /aria-pressed=/, 'tabs must not announce a pressed toggle state');

  const tabs = switcher.match(/<button[^>]*class="campaign-tab"[^>]*>/g) ?? [];
  assert.equal(tabs.length, 4, 'the shelf needs exactly four campaign tabs');
  const ids = new Set();
  let selectedCount = 0;
  for (const tab of tabs) {
    const id = tab.match(/\bid="([^"]+)"/)?.[1];
    assert.ok(id, 'every tab needs an id so the panel can point at it');
    ids.add(id);
    const selected = tab.match(/\baria-selected="([^"]+)"/)?.[1];
    assert.ok(selected === 'true' || selected === 'false', `${id} needs aria-selected`);
    assert.match(tab, /aria-controls="level-list"/, `${id} must control the course shelf`);
    const tabindex = tab.match(/\btabindex="(-?\d+)"/)?.[1];
    assert.equal(tabindex, selected === 'true' ? '0' : '-1', `${id} needs a roving tabindex`);
    if (selected === 'true') selectedCount += 1;
  }
  assert.equal(selectedCount, 1, 'exactly one campaign tab is selected');
  assert.equal(ids.size, tabs.length, 'every tab id must be unique');

  const activeTabId = tabs
    .map((tab) => ({
      id: tab.match(/\bid="([^"]+)"/)?.[1],
      selected: tab.match(/\baria-selected="([^"]+)"/)?.[1] === 'true',
    }))
    .find((tab) => tab.selected)?.id;

  const panel = html.match(/<div[^>]*id="level-list"[^>]*>/)?.[0] ?? '';
  assert.notEqual(panel, '');
  assert.match(panel, /role="tabpanel"/);
  assert.match(panel, new RegExp(`aria-labelledby="${activeTabId}"`), 'the panel must be named by the active tab');

  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  const updater = main.match(/function updateCampaignSwitcher\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.notEqual(updater, '');
  assert.match(updater, /setAttribute\('aria-selected', String\(selected\)\)/);
  assert.doesNotMatch(updater, /setAttribute\('aria-pressed'/, 'the updater must not announce a pressed toggle state');
  assert.match(updater, /button\.tabIndex = selected \? 0 : -1/, 'the updater must keep the roving tabindex in sync');
  assert.match(updater, /panel\.setAttribute\('aria-labelledby', activeTabId\)/, 'the panel label must follow the selected tab');
  assert.match(styles, /\.campaign-tab\[aria-selected="true"\]/);
  assert.doesNotMatch(styles, /\.campaign-tab\[aria-pressed/, 'the selected style must key off aria-selected');
});

// QA-06: resolve real font sizes from style.css, including media overrides, instead of trusting
// that a particular declaration string is still present.
function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function findClosingBrace(css, openIndex) {
  let depth = 0;
  for (let index = openIndex; index < css.length; index += 1) {
    if (css[index] === '{') depth += 1;
    else if (css[index] === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return css.length - 1;
}

function parseDeclarations(body) {
  const declarations = new Map();
  for (const chunk of body.split(';')) {
    const colon = chunk.indexOf(':');
    if (colon === -1) continue;
    const property = chunk.slice(0, colon).trim().toLowerCase();
    const value = chunk.slice(colon + 1).trim();
    if (property) declarations.set(property, value);
  }
  return declarations;
}

function parseCssRules(css, media = null) {
  const rules = [];
  let index = 0;
  while (index < css.length) {
    const open = css.indexOf('{', index);
    if (open === -1) break;
    const prelude = css.slice(index, open).trim();
    const close = findClosingBrace(css, open);
    const body = css.slice(open + 1, close);
    if (prelude.startsWith('@media')) {
      const condition = prelude.slice('@media'.length).trim();
      rules.push(...parseCssRules(body, media ? `${media} and ${condition}` : condition));
    } else if (!prelude.startsWith('@')) {
      rules.push({
        selectors: prelude.split(',').map((selector) => selector.trim()).filter(Boolean),
        media,
        declarations: parseDeclarations(body),
      });
    }
    index = close + 1;
  }
  return rules;
}

function mediaApplies(media, context) {
  if (!media) return true;
  if (media.includes(',')) return media.split(',').some((part) => mediaApplies(part.trim(), context));
  const features = [...media.matchAll(/\(\s*([a-z-]+)\s*:\s*([^)]+)\)/g)];
  return features.every(([, name, raw]) => {
    const value = raw.trim();
    if (name === 'max-width') return context.width <= Number.parseFloat(value);
    if (name === 'min-width') return context.width >= Number.parseFloat(value);
    if (name === 'pointer') return value === 'coarse' ? context.coarse === true : context.coarse !== true;
    if (name === 'forced-colors') return false;
    return true;
  });
}

function compoundMatches(compound, subject) {
  if (compound.includes(':')) return false;
  const id = compound.match(/#([A-Za-z0-9_-]+)/)?.[1];
  if (id && id !== subject.id) return false;
  const tag = compound.match(/^[a-z][a-z0-9-]*/i)?.[0]?.toLowerCase();
  if (tag && tag !== subject.tag) return false;
  const classes = [...compound.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((match) => match[1]);
  return classes.every((className) => subject.classes.includes(className));
}

function selectorMatches(selector, subject) {
  const compounds = selector.replace(/>/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (!compoundMatches(compounds[compounds.length - 1], subject)) return false;
  let ancestorIndex = subject.ancestors.length - 1;
  for (let part = compounds.length - 2; part >= 0; part -= 1) {
    let matched = false;
    while (ancestorIndex >= 0) {
      if (compoundMatches(compounds[part], subject.ancestors[ancestorIndex])) {
        matched = true;
        ancestorIndex -= 1;
        break;
      }
      ancestorIndex -= 1;
    }
    if (!matched) return false;
  }
  return true;
}

function selectorSpecificity(selector) {
  const ids = (selector.match(/#/g) ?? []).length;
  const classes = (selector.match(/[.[]/g) ?? []).length;
  const tags = selector.replace(/>/g, ' ').trim().split(/\s+/)
    .filter((compound) => /^[a-z]/i.test(compound)).length;
  return ids * 10000 + classes * 100 + tags;
}

function resolveCssProperty(rules, subject, property, context) {
  let winner = null;
  rules.forEach((rule, order) => {
    if (!mediaApplies(rule.media, context)) return;
    for (const selector of rule.selectors) {
      if (!selectorMatches(selector, subject)) continue;
      const value = rule.declarations.get(property);
      if (value === undefined) continue;
      const specificity = selectorSpecificity(selector);
      if (!winner || specificity > winner.specificity || (specificity === winner.specificity && order >= winner.order)) {
        winner = { value, specificity, order };
      }
    }
  });
  return winner?.value;
}

const cssRules = parseCssRules(stripCssComments(styles));
const supportedWidths = [320, 359, 360, 375, 480, 560, 768, 1024];

function element(tag, classes, ancestors = []) {
  return { tag, id: null, classes, ancestors };
}

test('essential HUD, overlay and course-card text never drops below its legibility floor', async () => {
  const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
  const source = `${html}\n${main}`;
  const targets = [
    {
      name: 'HUD labels', min: 12, className: 'hud-label',
      subject: element('span', ['hud-label'], [element('div', ['game-hud'])]),
    },
    {
      name: 'HUD values', min: 12, className: 'hud-value',
      subject: element('span', ['hud-value'], [element('div', ['game-hud'])]),
    },
    {
      name: 'overlay instructions', min: 13, className: 'game-overlay',
      subject: element('p', [], [element('div', ['game-wrap']), element('div', ['game-overlay'])]),
    },
    {
      name: 'ice rule instruction', min: 13, className: 'overlay-ice-rule',
      subject: element('span', ['overlay-ice-rule'], [element('p', [], []), element('div', ['game-overlay'])]),
    },
    {
      name: 'course-card percent', min: 10, className: 'level-card-percent',
      subject: element('span', ['level-card-percent'], [element('button', ['level-card'])]),
    },
    {
      name: 'course-card shards', min: 10, className: 'level-card-shards',
      subject: element('span', ['level-card-shards'], [element('button', ['level-card'])]),
    },
    {
      name: 'course-card zone', min: 10, className: 'level-card-zone',
      subject: element('span', ['level-card-zone'], [element('button', ['level-card'])]),
    },
    {
      name: 'chapter line', min: 10, className: 'level-chapter',
      subject: element('h3', ['level-chapter'], [element('div', ['level-list'])]),
    },
  ];
  for (const target of targets) {
    assert.ok(source.includes(target.className), `${target.className} must still exist in the page source`);
  }

  for (const width of supportedWidths) {
    for (const coarse of [false, true]) {
      for (const target of targets) {
        const value = resolveCssProperty(cssRules, target.subject, 'font-size', { width, coarse });
        assert.notEqual(value, undefined, `${target.name}: no font-size declaration matches at ${width}px`);
        assert.match(value, /px$/, `${target.name}: expected a pixel size, got ${value}`);
        const size = Number.parseFloat(value);
        assert.ok(size >= target.min, `${target.name} is ${value} at ${width}px${coarse ? ' coarse' : ''}, below ${target.min}px`);
      }
    }
  }
});

test('coarse-pointer controls keep a 44px minimum height at every supported width', () => {
  const controls = [
    { name: 'play button', subject: element('button', ['play-button']) },
    { name: 'next-level button', subject: element('button', ['next-level-button'], [element('div', ['game-overlay'])]) },
    { name: 'game controls', subject: element('button', [], [element('div', ['game-bottom', 'game-controls'])]) },
    { name: 'course card', subject: element('button', ['level-card'], [element('div', ['level-list'])]) },
  ];
  for (const width of [320, 375, 480, 560, 768, 1024]) {
    for (const control of controls) {
      const value = resolveCssProperty(cssRules, control.subject, 'min-height', { width, coarse: true });
      assert.notEqual(value, undefined, `${control.name}: no min-height declaration matches at ${width}px`);
      const height = Number.parseFloat(value);
      assert.ok(Number.isFinite(height), `${control.name}: expected a pixel height, got ${value}`);
      assert.ok(height >= 44, `${control.name} is ${value} at ${width}px on a coarse pointer, below 44px`);
    }
  }
});
