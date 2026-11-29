let THREE;
import packageInfo from '../package.json';
import { levelValidationError } from './levels.js';
import { campaigns } from './campaigns.js';
import { createLossCue, playOneShot, primeOneShot, stopOneShot } from './audio-cues.js';
import { activeEffects, advanceRunner, canConsumeJumpBuffer, courseMedal, effectCopy, emptyProgress, enemyTuning, finishGateDistance, getEnemyProfile, getObstacleProfile, ICE_ONBOARDING_COPY, isCollectibleContact, isGamePaused, isObstacleCollision, jumpTuning, levelProgressPercent, mergeRunProgress, motionTuning, parseLastPlayed, parseProgress, portalEffects, portalLabel, reconcileStartMusic, safeCheckpointDistance, shouldAbandonStart, shouldAcceptJumpInput, shouldHandleGameplayKey, shouldShowIceOnboarding, shouldSpawnCourseFeatures, shouldStompEnemy, serializeLastPlayed, stepPlayerMotion, visibleHalfWidth } from './game-logic.js';
import { MusicEngine } from './music.js';
import { createSfxEngine, nextStreak, shardChimeDegree } from './sfx.js';
import { isNewBest, medalFor, medalLabel, streakLabel } from './medals.js';
import { enemyVisuals } from './accessibility.js';
import './style.css';

const stage = document.querySelector('#game-canvas');
const gameWrap = document.querySelector('#game-wrap');
const overlay = document.querySelector('#game-overlay');
const playButton = document.querySelector('#play-button');
const instructionsElement = document.querySelector('#game-instructions');
const pauseButton = document.querySelector('#pause-toggle');
const nextLevelButton = document.querySelector('#next-level-button');
const progressFill = document.querySelector('#progress-fill');
const progressTrack = document.querySelector('#progress-track');
const attemptDisplay = document.querySelector('#attempt');
const collectibleHud = document.querySelector('#collectible-hud');
const collectibleCountDisplay = document.querySelector('#collectible-count');
const shardStreakChip = document.querySelector('#shard-streak');
const overlayMedal = document.querySelector('#overlay-medal');
const overlayMedalLabel = document.querySelector('#overlay-medal-label');
const overlayBest = document.querySelector('#overlay-best');
const finishChip = document.querySelector('#finish-chip');
const slipChip = document.querySelector('#slip-chip');
const effectHud = document.querySelector('#effect-hud');
effectHud.hidden = true;
const damageVignette = document.querySelector('#damage-vignette');
const message = document.querySelector('#game-message');
const gameStatus = document.querySelector('#game-status');
const levelName = document.querySelector('#level-name');
const campaignSwitcher = document.querySelector('#campaign-switcher');
const fullscreenButton = document.querySelector('#fullscreen-toggle');
const musicButton = document.querySelector('#music-toggle');
const laneY = -1.7;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// One global gameplay language. Course colour belongs to the environment, never to a gameplay
// object: danger reads red, collectibles gold, portals per type, and platforms as slate ground.
const GAMEPLAY_COLORS = Object.freeze({
  hazard: 0xff3b57,
  shard: 0xffe066,
  platform: 0x9fb4d6,
  portal: Object.freeze({
    spring: 0xffb54f,
    dash: 0x52eaff,
    float: 0xb884ff,
    shield: 0x6c9dff,
    phase: 0xff6fe0,
  }),
});
const musicEngine = new MusicEngine();
const lossCue = typeof Audio === 'function' ? createLossCue(import.meta.env.BASE_URL, Audio) : null;
let activeCampaign = campaigns[0];
let activeLevels = activeCampaign.levels;
const lastPlayedKey = 'enrique-dash.last-played.v1';
let lastPlayedByCampaign = readLastPlayed();
let selectedLevelIndex = Math.min(lastPlayedByCampaign[activeCampaign.id] ?? 0, activeLevels.length - 1);
let level = activeLevels[selectedLevelIndex];
const iceCourses = campaigns.find((campaign) => campaign.id === 'ice')?.levels ?? [];
let renderer, scene, camera, player, playerSprite, spriteMaterial, atlasTexture, spriteMap, clock, raf, resizeObserver;
// Half the visible frustum width at the lane, refreshed only when the camera or viewport changes.
// The cull test itself runs for every feature of every group each frame, so it must stay a
// subtraction rather than a trigonometry problem.
let cullHalfWidth = 0;
let sceneStarted = false;
let scenePromise = null;
let floor, floorMaterial, trackEdgeMaterial, sceneryGroup, grid, hemisphereLight, directionalLight;
let running = false, started = false, dead = false, completed = false, distance = 0, runBestDistance = 0, attempt = 1;
let carry = 0, slipped = false, lastSlipped = false;
let checkpointDistance = null, checkpointPassed = false, attemptStart = 0;
let simulationTime = 0, graphicsUnavailable = false;
let musicEnabled = true, pseudoFullscreen = false, activeAnimation = '', animationTime = 0;
let particlePool = null;
let createParticlePool = null;
let emitBurst = null;
let emitRing = null;
let sfxEngine = null, sfxContext = null;
const sfxCueLog = [];
let shardStreak = 0, lastShardAt = -Infinity;
let damageTimer = null;
const obstacles = [];
const gaps = [];
const platforms = [];
const portals = [];
const enemies = [];
const collectibles = [];
const finishGates = [];
const checkpointFlags = [];
// Ice ponds are a surface, not a platform: this group is render-only and scrolls with the course.
const surfacePatches = [];
// Decorative scenery lives outside every collision list: none of these arrays is ever read by the
// gameplay update. Arch groups scroll with the course; pom-poms are a still, warm-lit backdrop.
const sceneryObjects = [];
const pomPoms = [];
const lavaEmbers = [];
const LAVA_EMBER_COUNT = 18;
let collectedCount = 0;
const DEFAULT_RUN_MESSAGE = 'TAP / CLICK / SPACE TO JUMP · P TO PAUSE';
const READY_INSTRUCTIONS = 'Tap/click or press Space, ↑, or W to jump. Press P to pause.';
const BANKED_MESSAGE = 'Saved your best so far.';
const COURSE_BUILD_FAILURE = 'Could not build this course. Tap to try again.';
const PORTAL_ANNOUNCEMENT_SECONDS = 1.6;
const EFFECT_BAR_INTERVAL_MS = 100;
let finishChipLabel = '';
let portalAnnouncementTime = 0;
const effectHudTypes = [];
let effectHudCount = -1;
let effectHudBarElapsedMs = 0;
const effectPills = new Map();
let effectHalo = null;
// The frame path reuses these records instead of rebuilding them every tick. They are only read
// inside update(), after the shared pure helpers have filled them for the current frame.
const runnerResult = { x: 0, carry: 0, slipped: false };
const motionPlayer = { x: 0, y: 0, velocityY: 0, grounded: true, coyoteTimer: 0 };
const gapSpans = [];
const motionCourse = { baseHeight: laneY, gaps: gapSpans, platforms };
const motionOptions = { gravityMultiplier: 1 };
const motionResult = {
  y: 0, velocityY: 0, grounded: true, coyoteTimer: 0, supportY: laneY,
  steppedUp: false, landed: false, fell: false, bounced: false,
};
const activeEffectBuffer = [];
const NO_SLICK = Object.freeze([]);
const NO_DRIFTS = Object.freeze([]);
const obstacleCollisionOptions = { horizontalRadius: 0, clearanceHeight: 0, verticalForgiveness: 0 };
const completionKey = 'enrique-dash.completed-levels.v1';
const progressKey = 'enrique-dash.progress.v2';
let progress = readProgress();
let runRecorded = false;
// Every start and every reset advances this token. A start that resumes after its await only
// commits when its token is still current, so a selection made while the scene loads wins.
let startGeneration = 0;
// Dev-only resource probe: the clean geometry count after the last teardown/scenery rebuild, and
// whether the one allowed warning has already been printed. These stay inert in production.
let devGeometryBaseline = null;
let devGeometryWarned = false;
const DEV_GEOMETRY_DELTA_LIMIT = 2;

// The v2 object is authoritative, but the legacy id array is still read forever so downgrades
// and old saves keep their clears. Unknown course ids survive parsing and are ignored by the
// selector, which only ever looks up ids from the level catalogue.
function readProgress() {
  let storedV2 = null;
  let storedLegacy = null;
  try { storedV2 = localStorage.getItem(progressKey); } catch { /* Storage is optional. */ }
  try { storedLegacy = localStorage.getItem(completionKey); } catch { /* Storage is optional. */ }
  const merged = parseProgress(storedV2);
  const legacy = parseProgress(storedLegacy);
  const courses = { ...merged.courses };
  for (const [id, entry] of Object.entries(legacy.courses)) {
    const current = courses[id];
    courses[id] = current
      ? {
        best: Math.max(current.best, entry.best ?? 0),
        shards: Math.max(current.shards, entry.shards ?? 0),
        cleared: current.cleared || entry.cleared,
        ...(current.noCheckpoint === true || entry.noCheckpoint === true ? { noCheckpoint: true } : {}),
      }
      : entry;
  }
  return { ...emptyProgress(), courses };
}

// The remembered course shares the progress storage but not its key or its shape. A missing,
// corrupt or stale value simply means "course one"; private-mode failures are ignored.
function readLastPlayed() {
  let raw = null;
  try { raw = localStorage.getItem(lastPlayedKey); } catch { /* Storage is optional. */ }
  return parseLastPlayed(raw, campaigns);
}

function persistLastPlayed() {
  try {
    localStorage.setItem(lastPlayedKey, JSON.stringify(serializeLastPlayed(lastPlayedByCampaign, campaigns)));
  } catch { /* The preference remains available for this session. */ }
}

// Sound effects get their own context and master gain, so they can never move the music's gain.
// The context is created on the first user-initiated start; a suspended context makes the engine
// drop cues until the browser allows it to run.
function ensureSfx() {
  if (sfxEngine) {
    if (sfxContext?.state === 'suspended') void sfxContext.resume().catch(() => {});
    return sfxEngine;
  }
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;
  try {
    sfxContext = new AudioContextConstructor();
    sfxEngine = createSfxEngine({
      context: sfxContext,
      destination: sfxContext.destination,
      reducedMotion,
      onSchedule: (entry) => {
        if (!import.meta.env.DEV) return;
        sfxCueLog.push(entry);
        if (sfxCueLog.length > 64) sfxCueLog.shift();
        if (entry.name === 'shard' || entry.name === 'shardArc') {
          console.info(`[sfx] ${entry.name} degree ${entry.degree}`, entry);
        } else {
          console.debug(`[sfx] ${entry.name}`, entry);
        }
      },
    });
    sfxEngine.setEnabled(musicEnabled);
    if (sfxContext.state === 'suspended') void sfxContext.resume().catch(() => {});
    return sfxEngine;
  } catch (error) {
    console.warn('Sound effects could not start.', error);
    sfxEngine = null;
    sfxContext = null;
    return null;
  }
}

function playSfx(name, options = {}) {
  if (!musicEnabled || !sfxEngine) return false;
  return sfxEngine.play(name, options);
}

function burstFeedback(options) {
  if (!emitBurst) return 0;
  return emitBurst(particlePool, options, { reducedMotion });
}

function ringFeedback(options) {
  if (!emitRing) return false;
  return emitRing(particlePool, options, { reducedMotion });
}

function popCollectibleHud() {
  if (reducedMotion || !collectibleCountDisplay) return;
  collectibleCountDisplay.classList.remove('is-pop');
  void collectibleCountDisplay.offsetWidth;
  collectibleCountDisplay.classList.add('is-pop');
}

function pulseFinishChip() {
  if (reducedMotion || !finishChip) return;
  finishChip.classList.remove('is-pop');
  void finishChip.offsetWidth;
  finishChip.classList.add('is-pop');
}

function flashDamage() {
  if (reducedMotion || !damageVignette || !gameWrap) return;
  damageVignette.classList.remove('is-active');
  gameWrap.classList.remove('is-shaking');
  void damageVignette.offsetWidth;
  damageVignette.classList.add('is-active');
  gameWrap.classList.add('is-shaking');
  clearTimeout(damageTimer);
  damageTimer = setTimeout(() => {
    damageVignette.classList.remove('is-active');
    gameWrap.classList.remove('is-shaking');
    damageTimer = null;
  }, 220);
}

collectibleCountDisplay?.addEventListener('animationend', () => {
  collectibleCountDisplay.classList.remove('is-pop');
});
finishChip?.addEventListener('animationend', () => {
  finishChip.classList.remove('is-pop');
});

function initScene() {
  scene = new THREE.Scene();
  const palette = level.palette ?? null;
  const lava = level.scenery === 'lava';
  const ice = level.scenery === 'ice';
  scene.background = new THREE.Color(palette?.sky ?? level.background);
  scene.fog = new THREE.Fog(palette?.sky ?? level.background, ice ? 13 : lava ? 12 : palette ? 14 : 15, ice ? 42 : lava ? 38 : palette ? 44 : 47);
  camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  camera.position.set(0, 5.6, 15);
  camera.lookAt(0, 0, 0);
  refreshCullHalfWidth();
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  } catch {
    stage.innerHTML = '<div class="webgl-fallback">WebGL could not start. Try a recent Safari or Chrome browser.</div>';
    return false;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  stage.appendChild(renderer.domElement);
  hemisphereLight = new THREE.HemisphereLight(
    lava ? 0xFFB27A : ice ? 0xB9E3FF : palette ? 0xFFF3E2 : 0x99c5ff,
    lava ? 0x2A0B08 : ice ? 0x0C1B2A : palette ? 0x5A4436 : 0x251c4a,
    lava ? 1.1 : ice ? 1.35 : palette ? 1.5 : 2,
  );
  scene.add(hemisphereLight);
  directionalLight = new THREE.DirectionalLight(
    lava ? 0xFF8A4A : ice ? 0xD9F2FF : palette ? 0xFFF6EA : 0xffffff,
    lava ? 1.4 : ice ? 1.5 : palette ? 1.6 : 2.2,
  );
  directionalLight.position.set(lava ? -5 : palette ? -4 : -3, lava ? 8 : palette ? 9 : 8, lava ? 6 : palette ? 8 : 7);
  scene.add(directionalLight);
  floorMaterial = new THREE.MeshStandardMaterial({ color: palette?.lane ?? level.floor, roughness: .86 });
  floor = new THREE.Mesh(new THREE.PlaneGeometry(130, 18), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(22, laneY, 0);
  scene.add(floor);
  grid = new THREE.GridHelper(120, 64, 0x456276, 0x28374f);
  grid.position.set(22, laneY + .02, 0);
  grid.material.transparent = true;
  grid.material.opacity = .35;
  grid.visible = !palette;
  scene.add(grid);
  sceneryGroup = new THREE.Group();
  scene.add(sceneryGroup);
  trackEdgeMaterial = new THREE.MeshBasicMaterial({ color: palette?.accent ?? level.color });
  const edge = new THREE.Mesh(new THREE.BoxGeometry(120, .06, .12), trackEdgeMaterial);
  edge.position.set(22, laneY + .04, .15);
  scene.add(edge);
  player = new THREE.Group();
  player.position.set(-3, laneY, 0);
  player.userData.vy = 0;
  player.userData.grounded = true;
  player.userData.coyoteTimer = 0;
  player.userData.jumpBufferTimer = 0;
  player.userData.supportY = laneY;
  player.userData.effects = { dashTimer: 0, gravityTimer: 0, shieldCharges: 0, phaseTimer: 0 };
  // Presentation only: the whole runner visual leans here while carry is live. player.position
  // remains the single collision point, so leaning can never move the hitbox.
  const playerRender = new THREE.Group();
  player.add(playerRender);
  player.userData.renderGroup = playerRender;
  const playerAccent = palette?.accent ?? level.color;
  const fallbackMaterial = new THREE.MeshStandardMaterial({ color: playerAccent, emissive: playerAccent, emissiveIntensity: .55 });
  const fallback = new THREE.Mesh(new THREE.BoxGeometry(.78, .78, .78), fallbackMaterial);
  fallback.position.y = .4;
  playerRender.add(fallback);
  player.userData.fallback = fallback;
  scene.add(player);
  effectHalo = new THREE.Mesh(
    new THREE.TorusGeometry(.34, .025, 8, 24),
    new THREE.MeshStandardMaterial({
      color: effectCopy.shield.color,
      emissive: effectCopy.shield.color,
      emissiveIntensity: .8,
      metalness: .2,
      roughness: .3,
      transparent: true,
      opacity: .85,
    }),
  );
  effectHalo.rotation.x = -Math.PI / 2;
  effectHalo.position.set(0, 3.35, 0);
  effectHalo.visible = false;
  player.add(effectHalo);
  particlePool = createParticlePool(scene, { capacity: 40 });
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  clock = new THREE.Clock();
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    graphicsUnavailable = true;
    running = false;
    stopRenderLoop();
    playButton.disabled = true;
    syncPauseButton();
    void musicEngine.stop();
    showOverlay('Graphics paused.', 'Reload the page to restart this demo.');
  });
  loadCharacter();
  updateTheme();
  warmEffectAuras();
  // Course meshes and portal labels do not exist yet, so the real compile is deferred to
  // compileCourse() after the spawners run, just before the first active frame.
  gameWrap.classList.add('scene-ready');
  renderScene();
  return true;
}

async function ensureScene() {
  if (sceneStarted) return true;
  if (scenePromise) return scenePromise;
  showOverlay('Loading your level…', 'Getting the 3D world ready.');
  scenePromise = (async () => {
    try {
      const [threeModule, particlesModule] = await Promise.all([
        import('three'),
        import('./particles.js'),
      ]);
      THREE = threeModule;
      createParticlePool = particlesModule.createParticlePool;
      emitBurst = particlesModule.emitBurst;
      emitRing = particlesModule.emitRing;
      sceneStarted = initScene();
      if (!sceneStarted) {
        showOverlay('WebGL is unavailable.', 'Try a browser with WebGL enabled.');
        scenePromise = null;
      }
      return sceneStarted;
    } catch (error) {
      console.error('The game engine could not load.', error);
      showOverlay('The game could not load.', 'Check your connection and try again.');
      scenePromise = null;
      return false;
    }
  })();
  return scenePromise;
}

async function loadCharacter() {
  try {
    const base = import.meta.env.BASE_URL;
    const [mappingResponse, texture] = await Promise.all([
      fetch(`${base}character/sprite_map.json`),
      new THREE.TextureLoader().loadAsync(`${base}character/atlas_game.webp`),
    ]);
    if (!mappingResponse.ok) throw new Error(`Sprite map returned ${mappingResponse.status}`);
    spriteMap = await mappingResponse.json();
    atlasTexture = texture;
    atlasTexture.colorSpace = THREE.SRGBColorSpace;
    atlasTexture.magFilter = THREE.LinearFilter;
    atlasTexture.minFilter = THREE.LinearMipmapLinearFilter;
    atlasTexture.generateMipmaps = true;
    spriteMaterial = new THREE.MeshBasicMaterial({ map: atlasTexture, transparent: true, alphaTest: .03, side: THREE.DoubleSide, toneMapped: false });
    playerSprite = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), spriteMaterial);
    // The supplied sprite-map foot anchor stays aligned with the track surface.
    playerSprite.position.set(0, 3.6 * (232 / 256 - .5), .12);
    player.userData.renderGroup.add(playerSprite);
    player.userData.fallback.visible = false;
    playAnimation('idle');
  } catch (error) {
    console.warn('Character atlas unavailable; using the built-in placeholder.', error);
  }
}

function playAnimation(name) {
  const animation = spriteMap?.animations?.[name];
  if (!animation || !playerSprite) return;
  if (activeAnimation !== name) {
    activeAnimation = name;
    animationTime = 0;
    setSpriteFrame(animation.frames[0]);
  }
}

function setSpriteFrame(frameId) {
  const rect = spriteMap?.frames?.[frameId]?.rects?.['atlas_game.webp'];
  if (!rect || !atlasTexture) return;
  const width = spriteMap.atlas.game.width;
  const height = spriteMap.atlas.game.height;
  atlasTexture.repeat.set(rect.w / width, rect.h / height);
  atlasTexture.offset.set(rect.x / width, 1 - (rect.y + rect.h) / height);
}

function updateAnimation(dt) {
  if (!spriteMap || !playerSprite) return;
  const velocityY = player.userData.vy;
  const animationName = dead ? 'hurt' : completed ? 'victory' : !started ? 'idle' : player.userData.grounded ? 'run' : velocityY > 2 ? 'jump_rise' : velocityY > -1.5 ? 'jump_apex' : 'fall';
  playAnimation(animationName);
  const animation = spriteMap.animations[animationName];
  animationTime += dt;
  if (animationTime >= 1 / animation.fps) {
    animationTime = 0;
    const frameIndex = Math.floor(simulationTime * animation.fps) % animation.frames.length;
    setSpriteFrame(animation.frames[frameIndex]);
  }
}

function resize() {
  if (!renderer || !stage.clientWidth || !stage.clientHeight) return;
  camera.aspect = stage.clientWidth / stage.clientHeight;
  camera.updateProjectionMatrix();
  refreshCullHalfWidth();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  renderScene();
}

function renderScene() {
  if (!renderer || !scene || !camera || graphicsUnavailable) return;
  renderer.render(scene, camera);
}

// Course meshes, portal label canvas textures and every feature material exist only after the
// spawners have run. Compiling here — still inside the start transition, before the render loop —
// keeps that shader work off the first active frame, where it was the longest frame of a run.
// compile() only builds programs; it uploads no vertex buffers or textures, so one covered render
// follows it to pay the course's GPU setup while the ready overlay still hides the canvas.
function compileCourse() {
  if (!renderer || !scene || !camera || graphicsUnavailable) return;
  try { renderer.compile(scene, camera); } catch { /* older three builds compile lazily */ }
  renderScene();
}

function startRenderLoop() {
  if (!renderer || graphicsUnavailable || raf != null) return;
  clock.start();
  raf = requestAnimationFrame(draw);
}

function stopRenderLoop() {
  if (raf != null) cancelAnimationFrame(raf);
  raf = null;
  clock?.stop();
}

// Dev-only frame budget: our simulation, our animation/particles, and the draw call, kept separate so
// a slow device can be blamed on the right thing. Averages are smoothed over ~10 frames.
const frameCost = { update: 0, animation: 0, render: 0 };
const frameCostEnabled = import.meta.env.DEV;
const mark = () => (frameCostEnabled ? performance.now() : 0);
const smooth = (previous, sample) => previous * .9 + sample * .1;

function draw() {
  raf = null;
  if (!renderer || graphicsUnavailable) return;
  const dt = Math.min(clock.getDelta(), .04);
  let start = mark();
  if (running) {
    simulationTime += dt;
    update(dt);
  } else if (dead || completed) {
    simulationTime += dt;
  }
  let split = mark();
  if (running || dead || completed) {
    updateAnimation(dt);
    particlePool?.update(dt);
    let animated = mark();
    renderScene();
    let rendered = mark();
    if (frameCostEnabled) {
      frameCost.update = smooth(frameCost.update, split - start);
      frameCost.animation = smooth(frameCost.animation, animated - split);
      frameCost.render = smooth(frameCost.render, rendered - animated);
    }
    raf = requestAnimationFrame(draw);
    return;
  }
  start = mark();
  renderScene();
  if (frameCostEnabled) frameCost.render = smooth(frameCost.render, mark() - start);
}

function update(dt) {
  const effects = player.userData.effects;
  player.userData.jumpBufferTimer = Math.max(0, player.userData.jumpBufferTimer - dt);
  player.userData.coyoteTimer = Math.max(0, player.userData.coyoteTimer - dt);
  effects.dashTimer = Math.max(0, effects.dashTimer - dt);
  effects.gravityTimer = Math.max(0, effects.gravityTimer - dt);
  effects.phaseTimer = Math.max(0, effects.phaseTimer - dt);
  const speed = level.speed * (effects.dashTimer > 0 ? portalEffects.dash.speedMultiplier : 1);
  // One delta per frame. Everything that belongs to the world moves by exactly the distance the
  // runner advanced, so carrying can never slide the course under the runner.
  const runner = advanceRunner({
    x: distance,
    speed,
    carry,
    slick: level.slick ?? NO_SLICK,
    drifts: level.drifts ?? NO_DRIFTS,
    airborne: !player.userData.grounded,
    dt,
  }, runnerResult);
  const deltaX = runner.x - distance;
  distance = runner.x;
  carry = runner.carry;
  slipped = runner.slipped;
  runBestDistance = Math.max(runBestDistance, distance);

  moveFeatureGroup(obstacles, deltaX, removeObstacle, dt);
  moveFeatureGroup(gaps, deltaX, removeGap, dt);
  moveFeatureGroup(platforms, deltaX, removeMeshFeature, dt);
  moveFeatureGroup(portals, deltaX, removeMeshFeature, dt);
  moveFeatureGroup(enemies, deltaX, removeMeshFeature, dt);
  moveFeatureGroup(collectibles, deltaX, removeMeshFeature, dt);
  moveFeatureGroup(surfacePatches, deltaX, removeMeshFeature, dt);
  moveFeatureGroup(finishGates, deltaX, removeMeshFeature, dt);
  moveFeatureGroup(checkpointFlags, deltaX, removeMeshFeature, dt);
  moveFeatureGroup(sceneryObjects, deltaX, removeMeshFeature, dt);
  updateScenery(deltaX);
  updateSlipPresentation(speed);
  triggerPortals();
  updateCheckpoint();
  const fallVelocity = Math.max(0, -player.userData.vy);
  motionPlayer.x = player.position.x;
  motionPlayer.y = player.position.y;
  motionPlayer.velocityY = player.userData.vy;
  motionPlayer.grounded = player.userData.grounded;
  motionPlayer.coyoteTimer = player.userData.coyoteTimer;
  motionOptions.gravityMultiplier = effects.gravityTimer > 0 ? portalEffects.float.gravityMultiplier : 1;
  const result = stepPlayerMotion(motionPlayer, dt, motionCourse, motionOptions, motionResult);
  player.position.y = result.y;
  player.userData.vy = result.velocityY;
  player.userData.grounded = result.grounded;
  player.userData.coyoteTimer = result.coyoteTimer;
  player.userData.supportY = result.supportY;
  if (result.bounced) {
    const pad = platforms.find((feature) => feature.kind === 'bounce'
      && Math.abs(player.position.x - feature.center) <= feature.width / 2);
    if (pad) {
      pad.squashTimer = .12;
      playSfx('bounce');
      ringFeedback({
        position: { x: pad.center, y: laneY + pad.height + .04, z: 0 },
        colour: level.palette?.accent ?? level.color,
        life: .42,
      });
    }
    gameStatus.textContent = 'Bounce pad launched you.';
  } else if (result.landed) {
    playSfx('land', { impact: Math.min(1, fallVelocity / 9) });
    if (fallVelocity > .45) {
      burstFeedback({
        position: { x: player.position.x, y: player.position.y, z: 0 },
        count: 4,
        colour: level.palette?.accent ?? 0xd8ccc0,
        speed: 1.1,
        life: .38,
        gravity: -3,
      });
    }
    // Landing with carry throws a wider, colder spray: the same pooled particles, no new system.
    if (carry > motionTuning.slip.resting) {
      burstFeedback({
        position: { x: player.position.x, y: player.position.y, z: 0 },
        count: 8,
        colour: level.palette?.slick ?? 0xe8f6ff,
        speed: 1.6,
        life: .5,
        gravity: -4,
      });
    }
  }
  consumeBufferedJump();
  if (result.fell) {
    crash('Missed the jump.');
    return;
  }

  if (effects.phaseTimer <= 0) {
    for (let index = obstacles.length - 1; index >= 0; index--) {
      const obstacle = obstacles[index];
      const jumpHeight = player.position.y - player.userData.supportY;
      obstacleCollisionOptions.horizontalRadius = obstacle.width / 2 + .15;
      obstacleCollisionOptions.clearanceHeight = obstacle.clearanceHeight;
      obstacleCollisionOptions.verticalForgiveness = jumpTuning.obstacleVerticalForgiveness;
      if (!isObstacleCollision(player.position.x, obstacle.mesh.position.x, jumpHeight, obstacleCollisionOptions)) continue;
      if (effects.shieldCharges > 0) {
        effects.shieldCharges--;
        removeObstacle(obstacle, index);
        playSfx('shield');
        message.textContent = 'SHIELD SAVED YOU';
        continue;
      }
      crash();
      return;
    }
    if (handleEnemyCollisions()) return;
  }
  handleCollectibleCollisions();

  updateProgress(levelProgressPercent(distance, level.length));
  updateFinishChip();
  const active = activeEffects(effects, activeEffectBuffer);
  updateEffectHud(dt, active);
  updateEffectVisuals(active);
  updatePortalAnnouncement(dt);
  if (distance >= level.length) finish();
}

// The whole read of the mechanic: a forward lean on the render group only, the SLIP chip, and one
// polite announcement when the carry crosses the readable threshold.
function updateSlipPresentation(speed) {
  const cap = speed * motionTuning.slip.gain;
  const lean = cap > 0 ? Math.min(carry / cap, 1) * .18 : 0;
  if (player?.userData.renderGroup) player.userData.renderGroup.rotation.z = -lean;
  if (slipChip) slipChip.hidden = !slipped;
  if (slipped && !lastSlipped) gameStatus.textContent = 'Slipping!';
  lastSlipped = slipped;
}

// The camera is fixed and its field of view never changes, so only the viewport aspect can move
// this number. Refresh it from init and resize instead of recomputing the same tangent per feature.
function refreshCullHalfWidth() {
  if (!camera) {
    cullHalfWidth = 0;
    return;
  }
  const depth = Math.hypot(camera.position.z, camera.position.y - laneY);
  cullHalfWidth = visibleHalfWidth({ fovDegrees: camera.fov, aspect: camera.aspect, distance: depth });
}

// The left edge of the visible world, two units behind it. `refreshCullHalfWidth` keeps the
// frustum width current, so this stays a subtraction in the per-frame cull.
function cullBehindX() {
  if (!camera || !player) return -9;
  return camera.position.x - cullHalfWidth - 2;
}

function moveFeatureGroup(group, deltaX, removeFeature, dt = 0) {
  for (let index = group.length - 1; index >= 0; index--) {
    const feature = group[index];
    feature.mesh.position.x -= deltaX;
    feature.center = feature.mesh.position.x;
    if (feature.decorations) {
      for (const decoration of feature.decorations) decoration.position.x = feature.center;
    }
    if (group === gaps && feature.lavaMaterial && !reducedMotion) {
      // 0.7 Hz between .55 and .85: the only thing that moves in a gap, and never collision.
      feature.lavaMaterial.emissiveIntensity = .7 + Math.sin(simulationTime * Math.PI * 2 * .7) * .15;
    }
    if (!reducedMotion && group === platforms && feature.bob > 0) {
      feature.currentHeight = feature.height + Math.sin(simulationTime * 2 + feature.phase) * feature.bob;
      feature.mesh.position.y = laneY + feature.currentHeight - .14;
    }
    if (group === platforms && feature.kind === 'bounce') {
      // Presentation only: the cushion compresses for 120 ms after a launch, never collision.
      if (!reducedMotion && feature.squashTimer > 0) {
        feature.squashTimer = Math.max(0, feature.squashTimer - dt);
        feature.mesh.scale.y = .82;
      } else if (feature.mesh.scale.y !== 1) {
        feature.mesh.scale.y = 1;
      }
      if (feature.flame && !reducedMotion) {
        const pulse = 1 + Math.sin(simulationTime * 6.5 + feature.phase) * .16;
        feature.flame.scale.set(pulse, 1 + Math.sin(simulationTime * 8.1 + feature.phase) * .22, pulse);
        feature.flame.material.opacity = .62 + Math.sin(simulationTime * 7.4 + feature.phase) * .12;
      }
    }
    if (group === checkpointFlags) {
      if (feature.hopTimer > 0) {
        feature.hopTimer = Math.max(0, feature.hopTimer - dt);
        const phase = 1 - feature.hopTimer / .3;
        feature.mesh.position.y = laneY + Math.sin(phase * Math.PI) * .3;
        if (feature.hopTimer === 0) feature.mesh.position.y = laneY;
      } else if (feature.mesh.position.y !== laneY) {
        feature.mesh.position.y = laneY;
      }
    }
    if (group === enemies) {
      if (feature.defeated) {
        // A shield hit holds the silhouette for a 120 ms white flash, then recycles it.
        if (feature.flashTimer > 0) {
          feature.flashTimer = Math.max(0, feature.flashTimer - dt);
          applyEnemyFlash(feature, feature.flashTimer > 0);
          if (feature.flashTimer === 0) {
            removeMeshFeature(feature, index, group);
            continue;
          }
        } else {
          removeMeshFeature(feature, index, group);
          continue;
        }
      }
      feature.mesh.rotation.y += dt * (feature.mesh.userData.rotationSpeed ?? 1);
      if (feature.type === 'drone' || feature.type === 'ember-moth') feature.mesh.position.y = feature.baseY + Math.sin(simulationTime * 2.2 + feature.phase) * enemyTuning.droneBob;
      // A hopping flame: |sin| reads as a bounce (land, leap), and the squash sells the landing.
      if (feature.type === 'spark-hopper') {
        const hop = Math.abs(Math.sin(simulationTime * 3.4 + feature.phase));
        feature.mesh.position.y = feature.baseY + hop * .14;
        feature.mesh.scale.set(1 + hop * .06, 1 + hop * .12, 1 + hop * .06);
        if (feature.mesh.userData.flame) feature.mesh.userData.flame.scale.y = 1.12 - hop * .16;
      }
      if (!reducedMotion) {
        // New silhouettes animate only their inner body/wings; the collision group never moves, so
        // the auto-player's fixed profile stays exact. All offsets stay inside the profile box.
        if (feature.body) feature.body.position.y = Math.sin(simulationTime * 2.4 + feature.phase) * enemyTuning.groundBob;
        const wings = feature.wings;
        if (wings) {
          for (let wingIndex = 0; wingIndex < wings.length; wingIndex++) {
            const side = wingIndex === 0 ? -1 : 1;
            const wing = wings[wingIndex];
            wing.position.y = Math.sin(simulationTime * 7 + feature.phase) * enemyTuning.mothWingOffset * side;
            wing.rotation.z = Math.sin(simulationTime * 7 + feature.phase) * .12 * side;
          }
        }
      }
    }
    if (!reducedMotion && group === portals && feature.spin) feature.spin.rotation.z += dt * 1.2;
    if (!reducedMotion && group === collectibles) feature.mesh.rotation.y += dt * .6;
    // Cull only once a feature has actually left the frame: the camera sees far more to the left
    // than the old fixed -9, and popping in view looked like a bug.
    if (feature.center + (feature.width ?? 0) / 2 < cullBehindX()) {
      if (removeFeature === removeMeshFeature) removeFeature(feature, index, group);
      else removeFeature(feature, index);
    }
  }
}

function removeObstacle(feature, index = obstacles.indexOf(feature)) {
  disposeMesh(feature.mesh);
  obstacles.splice(index, 1);
}

function removeGap(feature, index = gaps.indexOf(feature)) {
  disposeMesh(feature.mesh);
  feature.decorations?.forEach(disposeMesh);
  gaps.splice(index, 1);
}

function removeMeshFeature(feature, index, group) {
  disposeMesh(feature.mesh);
  // Surface patches (slick ponds, drifts) and lava gaps keep separate decoration meshes beside
  // their main mesh. They are added to the scene directly, so teardown has to release them too.
  feature.decorations?.forEach(disposeMesh);
  group.splice(index, 1);
}

function disposeMesh(mesh) {
  if (!mesh || !scene) return;
  scene.remove(mesh);
  const disposeMaterial = (material) => {
    material.map?.dispose();
    material.dispose();
  };
  // Feature meshes may be groups (portals, shards, hover and island platforms).
  mesh.traverse?.((child) => {
    child.geometry?.dispose();
    if (Array.isArray(child.material)) child.material.forEach(disposeMaterial);
    else if (child.material) disposeMaterial(child.material);
  });
  if (typeof mesh.traverse !== 'function') {
    mesh.geometry?.dispose();
    if (Array.isArray(mesh.material)) mesh.material.forEach(disposeMaterial);
    else if (mesh.material) disposeMaterial(mesh.material);
  }
}

// Dev-only leak guard. A course load should return to the same clean GPU geometry count once its
// teardown has run; a larger jump means a spawned mesh was added to the scene without a matching
// disposal path. The previous teardown is the baseline, so the check fails only when counts grow.
function checkCourseTeardownGeometries() {
  if (!import.meta.env.DEV || !renderer) return;
  const geometries = renderer.info?.memory?.geometries;
  if (!Number.isFinite(geometries)) return;
  if (devGeometryBaseline !== null && !devGeometryWarned && geometries - devGeometryBaseline > DEV_GEOMETRY_DELTA_LIMIT) {
    devGeometryWarned = true;
    console.warn(`[QA-08] Course teardown left ${geometries - devGeometryBaseline} extra geometries behind (limit +${DEV_GEOMETRY_DELTA_LIMIT}).`);
  }
  devGeometryBaseline = geometries;
}

// A passed checkpoint is a one-way door for the rest of the level: it never un-passes on a
// retry, and a manual restart clears it in reset(). The run keeps moving on the same frame.
function updateCheckpoint() {
  if (checkpointPassed || checkpointDistance === null) return;
  if (distance < checkpointDistance) return;
  checkpointPassed = true;
  playSfx('checkpoint');
  const flag = checkpointFlags[0];
  if (flag) {
    if (!reducedMotion) flag.hopTimer = .3;
    ringFeedback({
      position: { x: flag.center, y: laneY + .16, z: 0 },
      colour: 0x7dff9c,
      life: .5,
    });
  }
  message.textContent = 'Checkpoint.';
  gameStatus.textContent = 'Checkpoint.';
}

function triggerPortals() {
  for (const portal of portals) {
    if (portal.triggered || Math.abs(portal.center - player.position.x) > .62) continue;
    portal.triggered = true;
    portal.mesh.visible = false;
    playSfx('portal');
    ringFeedback({
      position: { x: portal.center, y: laneY + 1.15, z: 0 },
      colour: GAMEPLAY_COLORS.portal[portal.type] ?? GAMEPLAY_COLORS.portal.dash,
      life: .55,
    });
    const effects = player.userData.effects;
    // One announcement per portal: the entry is shared by the label, the HUD and the live region.
    const copy = portalLabel(portal.type);
    message.textContent = copy.announcement;
    gameStatus.textContent = copy.announcement;
    portalAnnouncementTime = PORTAL_ANNOUNCEMENT_SECONDS;
    switch (portal.type) {
      case 'spring':
        player.userData.vy = Math.max(player.userData.vy, portalEffects.spring.jumpVelocity);
        player.userData.grounded = false;
        player.userData.coyoteTimer = 0;
        player.userData.jumpBufferTimer = 0;
        break;
      case 'dash':
        effects.dashTimer = portalEffects.dash.duration;
        break;
      case 'float':
        effects.gravityTimer = portalEffects.float.duration;
        break;
      case 'shield':
        effects.shieldCharges = portalEffects.shield.shieldCharges;
        break;
      case 'phase':
        effects.phaseTimer = portalEffects.phase.duration;
        break;
      default:
        console.warn(`Unknown portal type: ${portal.type}`);
    }
  }
}

// The rim is a back-side shell of the same silhouette, lit flat in the enemy's rim colour. It is what
// keeps a dark enemy readable against a dark lane without changing a single collision number, and it
// costs one extra draw per enemy (there are at most four on screen).
function createEnemyObject(type) {
  const visuals = enemyVisuals(type, level.campaign) ?? { body: 0x9FB0C4, rim: 0xF2F7FF };
  const group = buildEnemyObject(type, visuals);
  // Two cues, because one was not enough on a near-black lane: a back-side shell that peeks around
  // the silhouette, and a flat glowing marker on the ground under the enemy. The marker is the one
  // that reads at a glance — it is the same trick as a shadow, inverted.
  const shell = group.clone(true);
  const rimMaterial = new THREE.MeshBasicMaterial({ color: visuals.rim, side: THREE.BackSide, transparent: true, opacity: .95 });
  shell.traverse((child) => {
    if (!child.isMesh) return;
    child.material = rimMaterial;
    child.scale.multiplyScalar(1.12);
  });
  group.add(shell);
  const marker = new THREE.Mesh(
    new THREE.RingGeometry(.5, .74, 20),
    new THREE.MeshBasicMaterial({ color: visuals.rim, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }),
  );
  marker.rotation.x = -Math.PI / 2;
  // The group origin sits on the lane, so 0.01 lays the ring on the surface instead of inside it.
  marker.position.y = .01;
  marker.userData.marker = true;
  group.add(marker);
  return group;
}

function handleEnemyCollisions() {
  const effects = player.userData.effects;
  for (let index = enemies.length - 1; index >= 0; index--) {
    const enemy = enemies[index];
    if (enemy.defeated) continue;
    if (Math.abs(enemy.center - player.position.x) >= .8) continue;
    const playerHeight = player.position.y - player.userData.supportY;
    if (getEnemyProfile(enemy.type).stompable && shouldStompEnemy(playerHeight, player.userData.vy)) {
      removeMeshFeature(enemy, index, enemies);
      message.textContent = 'ENEMY STOMPED';
      continue;
    }
    const enemyBottom = enemy.mesh.position.y - enemy.height / 2;
    const enemyTop = enemy.mesh.position.y + enemy.height / 2;
    const playerBottom = player.position.y;
    const playerTop = player.position.y + 1.35;
    const verticalOverlap = playerBottom < enemyTop && playerTop > enemyBottom;
    if (!verticalOverlap) continue;
    if (effects.shieldCharges > 0) {
      effects.shieldCharges--;
      playSfx('shield');
      flashEnemy(enemy);
      enemy.defeated = true;
      message.textContent = 'SHIELD SAVED YOU';
      continue;
    }
    crash('Enemy hit!');
    return true;
  }
  return false;
}

// The flash swaps colour/emissive in place; no material is cloned or created at hit time.
function flashEnemy(enemy) {
  if (reducedMotion || !enemy?.flashMaterials?.length) return;
  enemy.flashTimer = .12;
}

function applyEnemyFlash(enemy, white) {
  for (const entry of enemy.flashMaterials) {
    entry.material.color.setHex(white ? 0xffffff : entry.colour);
    if (entry.emissive !== null && entry.material.emissive) {
      entry.material.emissive.setHex(white ? 0xffffff : entry.emissive);
    }
  }
}

function handleCollectibleCollisions() {
  for (let index = collectibles.length - 1; index >= 0; index--) {
    const shard = collectibles[index];
    if (!isCollectibleContact(player.position.x, shard.center, player.position.y - laneY, shard.height)) continue;
    const position = {
      x: shard.mesh.position.x,
      y: shard.mesh.position.y,
      z: shard.mesh.position.z,
    };
    removeMeshFeature(shard, index, collectibles);
    collectedCount++;
    const streak = nextStreak(shardStreak, simulationTime - lastShardAt);
    shardStreak = streak;
    lastShardAt = simulationTime;
    const degree = shardChimeDegree(collectedCount, streak, level.music?.scale);
    playSfx(shard.arcEnd ? 'shardArc' : 'shard', {
      degree,
      scale: level.music?.scale,
    });
    burstFeedback({
      position,
      count: 8,
      colour: GAMEPLAY_COLORS.shard,
      speed: 2.6,
      life: .62,
      gravity: -5.5,
    });
    ringFeedback({ position, colour: GAMEPLAY_COLORS.shard, life: .42 });
    updateCollectibleHud();
    popCollectibleHud();
    updateStreakChip(streak);
    message.textContent = `SHARD ${collectedCount} / ${level.collectibles.length}`;
  }
}

function updateCollectibleHud() {
  const total = level.collectibles?.length ?? 0;
  collectibleHud.hidden = total === 0;
  collectibleCountDisplay.textContent = `${String(collectedCount).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
}

// The chip mirrors the chime ladder: it appears on the second pickup in a run and clears itself
// after the streak window, so the sound and the number never disagree.
let streakChipTimer = 0;
function updateStreakChip(streak) {
  const label = streakLabel(streak);
  clearTimeout(streakChipTimer);
  if (!label) {
    shardStreakChip.hidden = true;
    return;
  }
  shardStreakChip.textContent = label;
  shardStreakChip.hidden = false;
  streakChipTimer = setTimeout(() => { shardStreakChip.hidden = true; }, 1400);
}

function updateProgress(percent) {
  const progressStep = Math.floor(percent / 5) * 5;
  progressFill.style.width = `${percent}%`;
  if (progressTrack.getAttribute('aria-valuenow') !== String(progressStep)) {
    progressTrack.setAttribute('aria-valuenow', String(progressStep));
  }
}

// The chip is decorative feedback for a sighted player: the live region already announces the
// finish, so it stays out of the accessibility tree and only touches the DOM when its text changes.
function updateFinishChip() {
  const remaining = level.length - distance;
  if (remaining > 30) {
    if (!finishChip.hidden) finishChip.hidden = true;
    finishChipLabel = '';
    return;
  }
  const label = remaining < 3 ? '⚑ FINISH!' : `⚑ FINISH ${Math.ceil(remaining)}`;
  if (finishChip.hidden) finishChip.hidden = false;
  if (label === finishChipLabel) return;
  finishChipLabel = label;
  finishChip.textContent = label;
}

// The pill list is rebuilt only when the set of active effects changes. Between rebuilds a bar
// moves at most every 100 ms, and only when its rounded percentage actually changes. The caller
// passes the frame's single active-effects array so the HUD never rebuilds it.
function updateEffectHud(dt, active) {
  if (!effectHud || !player) return;
  let changed = active.length !== effectHudCount;
  for (let index = 0; !changed && index < active.length; index++) {
    if (active[index].type !== effectHudTypes[index]) changed = true;
  }
  if (changed) {
    effectHudCount = active.length;
    for (let index = 0; index < active.length; index++) effectHudTypes[index] = active[index].type;
    effectHudBarElapsedMs = 0;
    effectPills.clear();
    effectHud.replaceChildren();
    effectHud.hidden = active.length === 0;
    for (const effect of active) {
      const pill = document.createElement('li');
      pill.className = 'effect-pill';
      pill.dataset.effect = effect.type;
      pill.style.setProperty('--effect-color', `#${effect.color.toString(16).padStart(6, '0')}`);
      const name = document.createElement('span');
      name.className = 'effect-pill-name';
      name.textContent = effect.name;
      const track = document.createElement('span');
      track.className = 'effect-pill-track';
      const fill = document.createElement('i');
      fill.className = 'effect-pill-fill';
      const percent = Math.round(effect.ratio * 100);
      fill.style.width = `${percent}%`;
      track.append(fill);
      pill.append(name, track);
      effectHud.append(pill);
      effectPills.set(effect.type, { fill, percent });
    }
    return;
  }
  if (active.length === 0) return;
  effectHudBarElapsedMs += dt * 1000;
  if (effectHudBarElapsedMs < EFFECT_BAR_INTERVAL_MS) return;
  effectHudBarElapsedMs = 0;
  for (const effect of active) {
    const pill = effectPills.get(effect.type);
    if (!pill) continue;
    const percent = Math.round(effect.ratio * 100);
    if (percent === pill.percent) continue;
    pill.percent = percent;
    pill.fill.style.width = `${percent}%`;
  }
}

// One aura mesh per effect colour, built once and never destroyed mid-run. Creating a material on
// the frame a portal is collected compiles a shader right there, and on an iPad that is a 200–300 ms
// stall — exactly the "fps drop when I take a power-up" the parent reported. Building them up front
// and toggling `visible` keeps the pickup free.
const effectAuras = new Map();
// The frame path hides every aura, so keep the ordered list beside the map: iterating a Map
// allocates an iterator, and this runs once per frame.
const effectAuraList = [];

function createEffectAura(color) {
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(.55, .04, 8, 32),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: .8,
      metalness: .1,
      roughness: .5,
      transparent: true,
      opacity: .5,
      depthWrite: false,
    }),
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.set(0, laneY + .03, 0);
  aura.visible = false;
  aura.frustumCulled = false;
  scene?.add(aura);
  effectAuras.set(color, aura);
  effectAuraList.push(aura);
  return aura;
}

function warmEffectAuras() {
  if (!scene) return;
  for (const copy of Object.values(effectCopy)) {
    if (!effectAuras.has(copy.color)) createEffectAura(copy.color);
  }
}

function disposeEffectAuras() {
  for (const aura of effectAuraList) {
    scene?.remove(aura);
    aura.geometry.dispose();
    aura.material.dispose();
  }
  effectAuras.clear();
  effectAuraList.length = 0;
}

function ensureEffectAura(color) {
  return effectAuras.get(color) ?? createEffectAura(color);
}

// The ring sits on the lane, not on the jumping body, and fades with the strongest remaining
// effect. Reduced motion keeps the fade but drops the pulse.
function updateEffectVisuals(active) {
  let hasShield = false;
  let ratio = 0;
  for (let index = 0; index < active.length; index++) {
    const effect = active[index];
    if (effect.type === 'shield') hasShield = true;
    if (effect.ratio > ratio) ratio = effect.ratio;
  }
  if (effectHalo) effectHalo.visible = hasShield;
  for (let index = 0; index < effectAuraList.length; index++) effectAuraList[index].visible = false;
  if (active.length === 0) return;
  const aura = ensureEffectAura(active[0].color);
  const pulse = reducedMotion ? 0 : Math.sin(simulationTime * 5) * .08;
  aura.visible = true;
  aura.material.opacity = Math.min(.95, Math.max(.1, .18 + ratio * .52 + pulse));
  aura.position.x = player.position.x;
}



function updatePortalAnnouncement(dt) {
  if (portalAnnouncementTime <= 0) return;
  portalAnnouncementTime = Math.max(0, portalAnnouncementTime - dt);
  if (portalAnnouncementTime === 0) message.textContent = DEFAULT_RUN_MESSAGE;
}


function hazardMaterial() {
  const color = level.palette?.hazard ?? GAMEPLAY_COLORS.hazard;
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: .9,
    metalness: .2,
    roughness: .34,
    flatShading: true,
  });
}

// Wool skins are silhouettes, not new physics: every profile below keeps the collision box of the
// core profile it copies. The extra pieces are pure geometry, so the auto-player's model is exact.
function createWoolHazard(profile) {
  const material = hazardMaterial();
  const stitchMaterial = new THREE.MeshBasicMaterial({ color: 0xFFF3E2 });
  const group = new THREE.Group();
  if (profile.shape === 'yarn-spike') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(profile.width * .52, profile.height, 7), material);
    group.add(cone);
    for (const [y, radius] of [[-.18, .3], [.08, .22]]) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(profile.width * radius, .035, 5, 14), stitchMaterial);
      wrap.rotation.x = Math.PI / 2;
      wrap.position.y = profile.height * y;
      group.add(wrap);
    }
    return group;
  }
  if (profile.shape === 'felt-block') {
    const block = new THREE.Mesh(new THREE.BoxGeometry(profile.width, profile.height, .72), material);
    group.add(block);
    for (const side of [-1, 1]) {
      const stitch = new THREE.Mesh(new THREE.BoxGeometry(.045, profile.height * .62, .76), stitchMaterial);
      stitch.position.x = side * profile.width * .26;
      group.add(stitch);
    }
    const seam = new THREE.Mesh(new THREE.BoxGeometry(profile.width, .04, .76), stitchMaterial);
    seam.position.y = profile.height * .18;
    group.add(seam);
    return group;
  }
  if (profile.shape === 'button-bomb') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(profile.width * .42, profile.width * .48, profile.height, 12), material);
    group.add(body);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(profile.width * .4, .045, 6, 16), stitchMaterial);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = profile.height * .34;
    group.add(rim);
    for (let hole = 0; hole < 4; hole++) {
      const button = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .05, 8), stitchMaterial);
      button.rotation.x = Math.PI / 2;
      button.position.set(Math.cos(hole * Math.PI / 2) * profile.width * .2, 0, .36);
      group.add(button);
    }
    return group;
  }
  // thread-arch: a taut felt thread suspended at the beam's collision height.
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, profile.width, 8), material);
  thread.rotation.z = Math.PI / 2;
  group.add(thread);
  for (const side of [-1, 1]) {
    const knot = new THREE.Mesh(new THREE.SphereGeometry(.1, 7, 6), stitchMaterial);
    knot.position.x = side * profile.width * .5;
    group.add(knot);
  }
  return group;
}

// Lava Road skins are the fire vocabulary: crimson hazard material stays the danger signal, while
// charred basalt and ember seams make the silhouette read as molten rock. Collision boxes are the
// same shipped profiles, so the composer and the auto-player cannot tell the skins apart.
function createLavaHazard(profile) {
  const material = hazardMaterial();
  // The hazard's rock base is deliberately a touch lighter than the lane, so the silhouette reads
  // even before the ember seams: the crimson spire on top is the danger signal.
  const charred = new THREE.MeshStandardMaterial({ color: 0x6B4034, metalness: .12, roughness: .86, flatShading: true });
  const ember = new THREE.MeshStandardMaterial({
    color: 0xFF7A2F,
    emissive: 0xFF7A2F,
    emissiveIntensity: .9,
    metalness: .05,
    roughness: .6,
  });
  const group = new THREE.Group();
  if (profile.shape === 'magma-spike') {
    const spire = new THREE.Mesh(new THREE.ConeGeometry(profile.width * .5, profile.height, 6), material);
    group.add(spire);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(profile.width * .52, profile.width * .6, .18, 6), charred);
    base.position.y = -profile.height / 2 + .09;
    group.add(base);
    for (const side of [-1, 1]) {
      const crack = new THREE.Mesh(new THREE.BoxGeometry(.045, profile.height * .5, .06), ember);
      crack.position.set(side * profile.width * .16, profile.height * .04, profile.width * .38);
      crack.rotation.z = side * .14;
      group.add(crack);
    }
    return group;
  }
  if (profile.shape === 'obsidian-block') {
    const block = new THREE.Mesh(new THREE.BoxGeometry(profile.width, profile.height, .72), charred);
    group.add(block);
    const core = new THREE.Mesh(new THREE.BoxGeometry(profile.width * .62, profile.height * .7, .76), material);
    group.add(core);
    for (const side of [-1, 1]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(.05, profile.height * .78, .78), ember);
      seam.position.x = side * profile.width * .28;
      group.add(seam);
    }
    return group;
  }
  if (profile.shape === 'fire-jet') {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(profile.width * .46, profile.width * .54, .2, 8), charred);
    vent.position.y = -profile.height / 2 + .1;
    group.add(vent);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(profile.width * .42, profile.height * .86, 7), material);
    flame.position.y = .06;
    group.add(flame);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(profile.width * .2, profile.height * .58, 6), ember);
    inner.position.y = .04;
    group.add(inner);
    return group;
  }
  // cinder-beam: a hot horizontal bar over a charred sleeve.
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, profile.width, 6), charred);
  sleeve.rotation.z = Math.PI / 2;
  group.add(sleeve);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, profile.width * .92, 6), material);
  bar.rotation.z = Math.PI / 2;
  group.add(bar);
  for (const side of [-1, 1]) {
    const emberTip = new THREE.Mesh(new THREE.SphereGeometry(.11, 6, 5), ember);
    emberTip.position.x = side * profile.width * .46;
    group.add(emberTip);
  }
  return group;
}

function createIceHazard(profile) {
  // QA round two: a translucent shell over a core still read as scenery. The red is the body now and
  // the ice is only an outline around it — the same trick the enemies use, and the reason danger can
  // never be mistaken for a piece of the level.
  const group = new THREE.Group();
  const core = new THREE.MeshStandardMaterial({
    color: 0xFF3B57,
    emissive: 0xFF3B57,
    emissiveIntensity: .5,
    metalness: .05,
    roughness: .55,
    flatShading: true,
  });
  const spike = new THREE.Mesh(new THREE.ConeGeometry(profile.width * .5, profile.height, 5), core);
  spike.position.y = profile.height * .5;
  group.add(spike);
  for (const side of [-1, 1]) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(profile.width * .22, profile.height * .55, 4), core);
    shard.position.set(side * profile.width * .38, profile.height * .3, .05);
    shard.rotation.z = side * .26;
    group.add(shard);
  }
  // The icy casing is a back-side outline: enough to place the hazard in the ice world, thin enough
  // that the warm body stays the first thing the eye lands on.
  const outline = new THREE.MeshBasicMaterial({ color: 0xD8F2FF, side: THREE.BackSide, transparent: true, opacity: .85 });
  const rim = new THREE.Mesh(new THREE.ConeGeometry(profile.width * .54, profile.height * 1.04, 5), outline);
  rim.position.y = profile.height * .52;
  group.add(rim);
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(profile.width * .52, profile.width * .6, .07, 6),
    new THREE.MeshBasicMaterial({ color: 0xFF5C7A, transparent: true, opacity: .55 }),
  );
  group.add(ring);
  return group;
}

function spawnObstacles() {
  for (const [distanceAlongTrack, count, style] of level.obstacles) {
    const profile = getObstacleProfile(level, [distanceAlongTrack, count, style]);
    for (let index = 0; index < count; index++) {
      let mesh;
      if (['yarn-spike', 'felt-block', 'button-bomb', 'thread-arch'].includes(profile.shape)) {
        mesh = createWoolHazard(profile);
      } else if (['magma-spike', 'obsidian-block', 'fire-jet', 'cinder-beam'].includes(profile.shape)) {
        mesh = createLavaHazard(profile);
      } else if (profile.shape === 'icicle-fence') {
        mesh = createIceHazard(profile);
      } else {
        let geometry;
        switch (profile.shape) {
          case 'cylinder':
          case 'stump':
          case 'pipe':
            geometry = new THREE.CylinderGeometry(profile.width * .38, profile.width * .48, profile.height, 7);
            break;
          case 'panel':
          case 'block':
          case 'beam':
          case 'banner':
            geometry = new THREE.BoxGeometry(profile.width, profile.height, profile.shape === 'beam' ? .14 : .72);
            break;
          case 'debris':
          case 'asteroid':
            geometry = new THREE.DodecahedronGeometry(profile.width * .47, 0);
            break;
          case 'gear':
          case 'corona':
            geometry = new THREE.TorusGeometry(profile.width * .35, profile.width * .12, 6, 12);
            break;
          case 'shard':
            geometry = new THREE.OctahedronGeometry(profile.width * .48, 0);
            break;
          case 'cane':
            geometry = new THREE.CylinderGeometry(profile.width * .2, profile.width * .35, profile.height, 7);
            break;
          default:
            geometry = new THREE.ConeGeometry(profile.width * .5, profile.height, profile.shape === 'coral' ? 5 : 4);
            geometry.rotateY(Math.PI / 4);
        }
        mesh = new THREE.Mesh(geometry, hazardMaterial());
        if (profile.shape === 'gear' || profile.shape === 'corona') mesh.rotation.x = Math.PI / 2;
        if (profile.shape === 'shard') mesh.scale.y = 1.45;
      }
      const center = distanceAlongTrack - 3 + index * 1.28;
      mesh.position.set(center, laneY + (profile.offsetY ?? profile.height / 2), 0);
      scene.add(mesh);
      obstacles.push({ mesh, center, width: profile.width, clearanceHeight: profile.clearanceHeight });
    }
  }
}

function createPortalLabelSprite(type, color) {
  const copy = portalLabel(type);
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 236;
  let context = null;
  try { context = canvas.getContext('2d'); } catch { /* A canvas without a 2D context still leaves a usable portal. */ }
  // Without a context there is no label at all; the caller simply keeps the portal.
  if (!context) return null;
  // roundRect is newer than the rest of this drawing code. A plain rect is the whole fallback.
  const canRoundRect = typeof context.roundRect === 'function';
  const inset = 12;
  const radius = 34;
  const left = inset;
  const top = inset;
  const width = canvas.width - inset * 2;
  const height = canvas.height - inset * 2;
  // Soft, dark backing keeps the two text lines readable over any course scenery.
  context.save();
  context.shadowColor = 'rgba(0,0,0,.6)';
  context.shadowBlur = 20;
  context.fillStyle = 'rgba(7,11,22,.82)';
  if (canRoundRect) {
    context.beginPath();
    context.roundRect(left, top, width, height, radius);
    context.fill();
  } else {
    context.fillRect(left, top, width, height);
  }
  context.restore();
  context.lineWidth = 3;
  context.strokeStyle = 'rgba(255,255,255,.16)';
  if (canRoundRect) {
    context.beginPath();
    context.roundRect(left, top, width, height, radius);
    context.stroke();
  } else if (typeof context.strokeRect === 'function') {
    context.strokeRect(left, top, width, height);
  }
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  context.font = '800 130px "Barlow Condensed", "Arial Narrow", sans-serif';
  context.fillText(copy.name, canvas.width / 2, 78);
  context.fillStyle = '#ffffff';
  context.font = '700 80px "DM Sans", "Helvetica Neue", Arial, sans-serif';
  context.fillText(copy.effect, canvas.width / 2, 182);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(4, renderer?.capabilities?.getMaxAnisotropy?.() ?? 1);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(3.6, 1.1, 1);
  return sprite;
}

function buildEnemyObject(type, visuals) {
  const color = visuals.body;
  const material = new THREE.MeshStandardMaterial({ color, emissive: visuals.rim, emissiveIntensity: .45, metalness: .18, roughness: .42, flatShading: true });
  const group = new THREE.Group();
  if (type === 'moth') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .3, 4, 8), material);
    group.add(body);
    const wings = [];
    const wingMaterial = new THREE.MeshStandardMaterial({
      color: 0xf6e6d8,
      emissive: color,
      emissiveIntensity: .22,
      metalness: .05,
      roughness: .8,
      side: THREE.DoubleSide,
      flatShading: true,
    });
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.CircleGeometry(.32, 7), wingMaterial);
      wing.rotation.y = Math.PI / 2;
      wing.scale.set(1.15, .72, 1);
      wing.position.x = side * .18;
      group.add(wing);
      wings.push(wing);
    }
    group.userData.wings = wings;
    return group;
  }
  if (type === 'beetle') {
    const body = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.42, 9, 6), material);
    dome.scale.set(1.05, .68, .92);
    body.add(dome);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(.035, .055, .78), new THREE.MeshBasicMaterial({ color: 0x1a1014 }));
    seam.position.y = .26;
    body.add(seam);
    for (let leg = 0; leg < 6; leg++) {
      const side = leg % 2 === 0 ? -1 : 1;
      const row = Math.floor(leg / 2) - 1;
      const limb = new THREE.Mesh(new THREE.BoxGeometry(.28, .045, .045), material);
      limb.position.set(side * .36, -.24, row * .18);
      limb.rotation.z = side * .35;
      body.add(limb);
    }
    group.add(body);
    group.userData.body = body;
    return group;
  }
  if (type === 'bunny') {
    const body = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(.3, 0), material);
    torso.scale.set(.84, .8, .8);
    body.add(torso);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .24, 3, 6), material);
      ear.position.set(side * .12, .3, 0);
      ear.rotation.z = side * .1;
      body.add(ear);
    }
    group.add(body);
    group.userData.body = body;
    return group;
  }
  if (type === 'cinder') {
    const charred = new THREE.MeshStandardMaterial({ color: visuals.body, metalness: .12, roughness: .82, flatShading: true });
    const ember = new THREE.MeshStandardMaterial({ color: visuals.rim, emissive: visuals.rim, emissiveIntensity: .95, roughness: .6 });
    const body = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.4, 8, 6), charred);
    dome.scale.set(1.05, .68, .92);
    body.add(dome);
    for (const side of [-1, 1]) {
      const crack = new THREE.Mesh(new THREE.BoxGeometry(.035, .32, .05), ember);
      crack.position.set(side * .14, .08, .24);
      crack.rotation.z = side * .35;
      body.add(crack);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(.045, 6, 5), material);
      eye.position.set(side * .16, .13, .34);
      body.add(eye);
    }
    for (let leg = 0; leg < 6; leg++) {
      const side = leg % 2 === 0 ? -1 : 1;
      const row = Math.floor(leg / 2) - 1;
      const limb = new THREE.Mesh(new THREE.BoxGeometry(.28, .045, .045), charred);
      limb.position.set(side * .34, -.24, row * .18);
      limb.rotation.z = side * .35;
      body.add(limb);
    }
    group.add(body);
    group.userData.body = body;
    return group;
  }
  if (type === 'spark-hopper') {
    // A flame with legs of its own: a bright core inside a soft tongue. The hop below is presentation
    // only — the collision body stays the ground profile, so the verifier is untouched.
    const core = new THREE.MeshStandardMaterial({ color: 0xFFC24A, emissive: 0xFF8A1F, emissiveIntensity: 1.1, roughness: .4 });
    const tongue = new THREE.MeshStandardMaterial({ color: 0xFF5A1F, emissive: 0xFF5A1F, emissiveIntensity: .9, roughness: .6, transparent: true, opacity: .85 });
    const body = new THREE.Group();
    const flame = new THREE.Mesh(new THREE.ConeGeometry(.34, .8, 8), tongue);
    flame.position.y = .3;
    body.add(flame);
    const heart = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), core);
    heart.position.y = .16;
    body.add(heart);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 5), material);
      eye.position.set(side * .09, .2, .2);
      body.add(eye);
    }
    group.add(body);
    group.userData.body = body;
    group.userData.flame = flame;
    return group;
  }
  if (type === 'magma-hound') {
    const charred = new THREE.MeshStandardMaterial({ color: visuals.body, metalness: .1, roughness: .88, flatShading: true });
    const ember = new THREE.MeshStandardMaterial({ color: visuals.rim, emissive: visuals.rim, emissiveIntensity: .9, roughness: .55 });
    const body = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(.36, 0), charred);
    torso.scale.set(1.12, .82, .9);
    body.add(torso);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(.34, .18, .3), charred);
    jaw.position.set(.28, -.1, 0);
    body.add(jaw);
    for (let spike = 0; spike < 3; spike++) {
      const ridge = new THREE.Mesh(new THREE.ConeGeometry(.075, .24, 5), ember);
      ridge.position.set(-.16 + spike * .16, .3, 0);
      body.add(ridge);
    }
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 5), material);
      eye.position.set(.22, .08, side * .15);
      body.add(eye);
      const foreleg = new THREE.Mesh(new THREE.BoxGeometry(.1, .34, .1), charred);
      foreleg.position.set(.22, -.28, side * .2);
      body.add(foreleg);
      const hindleg = new THREE.Mesh(new THREE.BoxGeometry(.1, .3, .1), charred);
      hindleg.position.set(-.24, -.26, side * .2);
      body.add(hindleg);
    }
    group.add(body);
    group.userData.body = body;
    return group;
  }
  if (type === 'ember-moth') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .3, 4, 8), material);
    group.add(body);
    const wings = [];
    const wingMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFB27A,
      emissive: 0xFF7A2F,
      emissiveIntensity: .85,
      metalness: .05,
      roughness: .55,
      side: THREE.DoubleSide,
      flatShading: true,
    });
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.CircleGeometry(.32, 7), wingMaterial);
      wing.rotation.y = Math.PI / 2;
      wing.scale.set(1.15, .72, 1);
      wing.position.x = side * .18;
      group.add(wing);
      wings.push(wing);
    }
    group.userData.wings = wings;
    return group;
  }
  // --- Ice Road fauna. Each one is a silhouette first: the profile is unchanged, so the verifier
  // never sees anything new, but at a glance you know what is coming at you on a pale blue lane.
  if (type === 'snow-owl') {
    const body = new THREE.Group();
    const chest = new THREE.Mesh(new THREE.SphereGeometry(.3, 10, 8), material);
    chest.scale.set(.9, 1.05, .8);
    body.add(chest);
    const faceMaterial = new THREE.MeshStandardMaterial({ color: 0xE8F6FF, flatShading: true, roughness: .7 });
    const mask = new THREE.Mesh(new THREE.SphereGeometry(.2, 9, 7), faceMaterial);
    mask.position.set(0, .18, .14);
    mask.scale.set(1.05, .85, .7);
    body.add(mask);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xFFC24A });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(.055, 7, 6), eyeMaterial);
      eye.position.set(side * .085, .2, .27);
      body.add(eye);
    }
    const beak = new THREE.Mesh(new THREE.ConeGeometry(.05, .13, 4), new THREE.MeshStandardMaterial({ color: 0xFFB03A, flatShading: true }));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, .13, .3);
    body.add(beak);
    group.add(body);
    const wings = [];
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.CircleGeometry(.3, 6), material);
      wing.rotation.y = Math.PI / 2;
      wing.scale.set(1.1, .5, 1);
      wing.position.x = side * .26;
      group.add(wing);
      wings.push(wing);
    }
    group.userData.wings = wings;
    group.userData.body = body;
    return group;
  }
  if (type === 'icicle-bat') {
    const body = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.OctahedronGeometry(.22, 0), material);
    torso.scale.set(.8, 1.3, .8);
    body.add(torso);
    const earMaterial = new THREE.MeshBasicMaterial({ color: visuals.rim });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(.06, .18, 4), earMaterial);
      ear.position.set(side * .1, .3, 0);
      ear.rotation.z = side * .25;
      body.add(ear);
    }
    group.add(body);
    const wings = [];
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      for (let jag = 0; jag < 3; jag++) {
        const spar = new THREE.Mesh(new THREE.ConeGeometry(.075, .34, 3), material);
        spar.rotation.z = side * (Math.PI / 2 + .2);
        spar.position.set(side * (.18 + jag * .14), -.05 - jag * .06, 0);
        wing.add(spar);
      }
      group.add(wing);
      wings.push(wing);
    }
    group.userData.wings = wings;
    group.userData.body = body;
    return group;
  }
  if (type === 'frost-slime') {
    const body = new THREE.Group();
    const blob = new THREE.Mesh(new THREE.SphereGeometry(.4, 10, 7), material);
    blob.scale.set(1.05, .72, .95);
    body.add(blob);
    // The frozen core is what makes it read as ice and not as a puddle.
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(.19, 0),
      new THREE.MeshStandardMaterial({ color: 0xDFF6FF, emissive: 0x9FE8FF, emissiveIntensity: .7, flatShading: true, roughness: .3 }),
    );
    body.add(core);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x0B1620 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(.045, 6, 5), eyeMaterial);
      eye.position.set(side * .13, .1, .33);
      body.add(eye);
    }
    group.add(body);
    group.userData.body = body;
    group.userData.core = core;
    return group;
  }
  if (type === 'penguin-sentry') {
    const body = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.24, .3, 5, 9), material);
    torso.scale.set(1, 1, .85);
    body.add(torso);
    const belly = new THREE.Mesh(
      new THREE.SphereGeometry(.2, 9, 7),
      new THREE.MeshStandardMaterial({ color: 0xF4FBFF, flatShading: true, roughness: .8 }),
    );
    belly.scale.set(.85, 1.05, .55);
    belly.position.set(0, -.02, .13);
    body.add(belly);
    const beakMaterial = new THREE.MeshStandardMaterial({ color: 0xFF9A3C, flatShading: true, roughness: .6 });
    const beak = new THREE.Mesh(new THREE.ConeGeometry(.07, .16, 4), beakMaterial);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, .2, .24);
    body.add(beak);
    for (const side of [-1, 1]) {
      const flipper = new THREE.Mesh(new THREE.BoxGeometry(.06, .26, .16), material);
      flipper.position.set(side * .27, .02, 0);
      flipper.rotation.z = side * .22;
      body.add(flipper);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(.14, .05, .2), beakMaterial);
      foot.position.set(side * .1, -.32, .08);
      body.add(foot);
    }
    group.add(body);
    group.userData.body = body;
    return group;
  }
  if (type === 'snowman-brute') {
    const body = new THREE.Group();
    const tiers = [
      { radius: .34, y: -.24 },
      { radius: .26, y: .12 },
      { radius: .2, y: .4 },
    ];
    for (const tier of tiers) {
      const snowball = new THREE.Mesh(new THREE.SphereGeometry(tier.radius, 9, 7), material);
      snowball.position.y = tier.y;
      body.add(snowball);
    }
    const coal = new THREE.MeshBasicMaterial({ color: 0x14202C });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 5), coal);
      eye.position.set(side * .07, .45, .17);
      body.add(eye);
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.04, .18, 4), new THREE.MeshStandardMaterial({ color: 0xFF9A3C, flatShading: true }));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, .4, .26);
    body.add(nose);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(.3, .035, .035), new THREE.MeshStandardMaterial({ color: 0x6B4A32, flatShading: true }));
      arm.position.set(side * .28, .14, 0);
      arm.rotation.z = side * .5;
      body.add(arm);
    }
    group.add(body);
    group.userData.body = body;
    return group;
  }
  if (type === 'crystal-wisp') {
    const body = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.16, 0), material);
    body.add(core);
    const shardMaterial = new THREE.MeshStandardMaterial({
      color: visuals.rim,
      emissive: visuals.body,
      emissiveIntensity: .9,
      flatShading: true,
      roughness: .25,
      transparency: 1,
      transparent: true,
      opacity: .92,
    });
    for (let index = 0; index < 3; index++) {
      const angle = (index / 3) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(.1, 0), shardMaterial);
      shard.position.set(Math.cos(angle) * .3, Math.sin(angle * 2) * .12, Math.sin(angle) * .3);
      shard.scale.set(.7, 1.5, .7);
      body.add(shard);
    }
    group.add(body);
    group.userData.body = body;
    group.userData.core = core;
    return group;
  }
  const mesh = type === 'drone'
    ? new THREE.Mesh(new THREE.OctahedronGeometry(.43, 0), material)
    : new THREE.Mesh(new THREE.DodecahedronGeometry(.42, 0), material);
  group.add(mesh);
  return group;
}

function spawnFinishGate() {
  const gateWidth = 4.2;
  const pillarWidth = .4;
  // Taller than the runner by a clear margin: the gate has to read as a door to run through, not as
  // a hurdle, and at 2.6 it was shorter than Enrique.
  const pillarHeight = 3.9;
  const group = new THREE.Group();
  group.position.set(finishGateDistance(level) - 3, laneY, 0);
  const whiteMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .2, roughness: .42 });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0xc8ff52,
    emissive: 0xc8ff52,
    emissiveIntensity: .85,
    metalness: .1,
    roughness: .35,
  });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x141a2a, metalness: .15, roughness: .6 });
  const stripMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const stripDarkMaterial = new THREE.MeshBasicMaterial({ color: 0x0a0f1c });
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(pillarWidth, pillarHeight, .35), whiteMaterial);
    pillar.position.set(side * (gateWidth / 2 - pillarWidth / 2), pillarHeight / 2, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(.06, pillarHeight - .3, .38), trimMaterial);
    trim.position.set(side * (gateWidth / 2 - pillarWidth), pillarHeight / 2, 0);
    group.add(pillar, trim);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(gateWidth, .22, .35), whiteMaterial);
  beam.position.y = pillarHeight - .11;
  const beamTrim = new THREE.Mesh(new THREE.BoxGeometry(gateWidth, .05, .38), trimMaterial);
  beamTrim.position.y = pillarHeight - .24;
  group.add(beam, beamTrim);
  const bannerSegments = 7;
  const segmentWidth = gateWidth / bannerSegments;
  for (let index = 0; index < bannerSegments; index++) {
    const segment = new THREE.Mesh(
      new THREE.BoxGeometry(segmentWidth - .01, .38, .08),
      index % 2 === 0 ? whiteMaterial : darkMaterial,
    );
    segment.position.set(-gateWidth / 2 + segmentWidth * (index + .5), 3.22, .06);
    group.add(segment);
  }
  const laneSegments = 4;
  const laneSegmentWidth = gateWidth / laneSegments;
  for (let index = 0; index < laneSegments; index++) {
    const segment = new THREE.Mesh(
      new THREE.BoxGeometry(laneSegmentWidth - .01, .035, 1.7),
      index % 2 === 0 ? stripMaterial : stripDarkMaterial,
    );
    segment.position.set(-gateWidth / 2 + laneSegmentWidth * (index + .5), .035, 0);
    group.add(segment);
  }
  scene.add(group);
  finishGates.push({ center: group.position.x, width: gateWidth, mesh: group });
}

function spawnCheckpointFlag(distanceAlongTrack) {
  const near = 0x52eaff;
  const group = new THREE.Group();
  group.position.set(distanceAlongTrack - 3, laneY, 0);
  const whiteMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .2, roughness: .4 });
  const cyanMaterial = new THREE.MeshStandardMaterial({
    color: near,
    emissive: near,
    emissiveIntensity: .75,
    metalness: .1,
    roughness: .35,
    side: THREE.DoubleSide,
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, 2.2, 8), whiteMaterial);
  pole.position.y = 1.1;
  group.add(pole);
  // Two cyan triangles share the pole edge and the tip, forming a pennant.
  const triangle = (points) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, cyanMaterial);
  };
  const upper = triangle([0, 2.2, .02, .95, 1.95, .02, 0, 1.72, .02]);
  const lower = triangle([0, 1.72, .02, .95, 1.95, .02, 0, 1.44, .02]);
  group.add(upper, lower);
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(2, .035, 1.5),
    new THREE.MeshBasicMaterial({ color: near }),
  );
  strip.position.y = .035;
  group.add(strip);
  scene.add(group);
  checkpointFlags.push({ center: group.position.x, width: 2, height: 2.2, mesh: group, hopTimer: 0 });
}

function createThreadArch() {
  const group = new THREE.Group();
  const accent = level.palette?.accent ?? level.color;
  const felt = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: .12, metalness: .05, roughness: .95 });
  const trim = new THREE.MeshStandardMaterial({ color: level.palette?.platform ?? 0xd8ccc0, roughness: .9 });
  const radius = 1.7;
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, 2.1, 8), felt);
    post.position.set(side * radius, 1.05, 0);
    group.add(post);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(radius, .15, 7, 22, Math.PI), felt);
  arch.position.y = 2.1;
  group.add(arch);
  const thread = new THREE.Mesh(new THREE.TorusGeometry(radius - .12, .035, 5, 22, Math.PI), trim);
  thread.position.y = 2.1;
  group.add(thread);
  return group;
}

function createRockArch() {
  const group = new THREE.Group();
  const rockColor = level.palette?.platform ?? 0x3A2A26;
  const ember = level.palette?.accent ?? 0xFF7A2F;
  const rock = new THREE.MeshStandardMaterial({
    color: rockColor,
    emissive: rockColor,
    emissiveIntensity: .08,
    metalness: .08,
    roughness: .96,
    flatShading: true,
  });
  const lit = new THREE.MeshStandardMaterial({
    color: ember,
    emissive: ember,
    emissiveIntensity: .8,
    metalness: .05,
    roughness: .55,
    side: THREE.DoubleSide,
  });
  const radius = 1.72;
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.17, .27, 2.15, 5), rock);
    post.position.set(side * radius, 1.075, 0);
    post.rotation.z = side * .05;
    group.add(post);
    const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(.22, 0), rock);
    rubble.position.set(side * radius, .1, 0);
    group.add(rubble);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(radius, .21, 5, 12, Math.PI), rock);
  arch.position.y = 2.1;
  group.add(arch);
  // The underside is a separate ember-lit band, so the arch glows from beneath without becoming
  // a shard or a hazard: it is decorative scenery and never enters a collision list.
  const underside = new THREE.Mesh(new THREE.TorusGeometry(radius - .2, .045, 4, 16, Math.PI), lit);
  underside.position.y = 2.08;
  group.add(underside);
  for (let chunk = 0; chunk < 4; chunk++) {
    const angle = Math.PI * (.14 + chunk * .24);
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(.18, 0), rock);
    stone.position.set(Math.cos(angle) * (radius - .08), 2.1 + Math.sin(angle) * (radius - .08), 0);
    stone.rotation.set(angle, angle, 0);
    group.add(stone);
  }
  return group;
}

// Decorative arches are spawned with the course and scroll with it, but they are never pushed to
// obstacles, gaps, platforms, portals, enemies or collectibles, so no collision code can see them.
function spawnSceneryObjects() {
  checkpointDistance = safeCheckpointDistance(level);
  for (const anchor of level.decor?.arches ?? []) {
    const at = anchor === 'finish' ? finishGateDistance(level) : checkpointDistance;
    if (!Number.isFinite(at)) continue;
    const mesh = level.scenery === 'lava' ? createRockArch() : createThreadArch();
    mesh.position.set(at - 3, laneY, -.2);
    scene.add(mesh);
    sceneryObjects.push({ center: at - 3, width: 3.6, mesh });
  }
}

function spawnPomPoms() {
  const count = level.decor?.pomPoms ?? 0;
  const accent = new THREE.Color(level.palette?.accent ?? level.color);
  const warm = new THREE.Color(0xffd9c2);
  for (let index = 0; index < count; index++) {
    const color = index % 2 === 0 ? accent : warm;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(.62 + (index % 3) * .18, 10, 8),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: .18,
        roughness: .95,
        metalness: 0,
      }),
    );
    mesh.position.set(-14 + index * 11.5, laneY + 1.3 + (index % 2) * .7, -7.5 - (index % 4) * 1.35);
    mesh.scale.set(1, .88, .55);
    sceneryGroup.add(mesh);
    pomPoms.push({ mesh, baseX: mesh.position.x, baseY: mesh.position.y, phase: index * 1.7 });
  }
}

// A fixed pool of 18 ember quads behind the lane. Nothing is allocated while the course runs:
// a dead ember is re-seeded in place, and a request beyond the pool is simply dropped.
function createLavaEmbers() {
  lavaEmbers.length = 0;
  const color = level.palette?.accent ?? 0xFF7A2F;
  for (let index = 0; index < LAVA_EMBER_COUNT; index++) {
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: .55,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(.11, .11), material);
    mesh.renderOrder = 1;
    sceneryGroup.add(mesh);
    const ember = { mesh, material, life: 0, maxLife: 1, rise: .5, drift: .2, phase: index * 1.3 };
    lavaEmbers.push(ember);
    seedEmber(ember, true);
  }
}

function seedEmber(ember, initial) {
  ember.life = 1.6 + Math.random() * 2.4;
  ember.maxLife = ember.life;
  ember.rise = .45 + Math.random() * .55;
  ember.drift = .12 + Math.random() * .18;
  ember.mesh.position.set(
    -16 + Math.random() * 34,
    laneY + (initial ? Math.random() * 3.2 : -.3),
    -1.8 - Math.random() * 3.4,
  );
  ember.mesh.scale.setScalar(.55 + Math.random() * .8);
  ember.material.opacity = initial ? .15 + Math.random() * .5 : .7;
  ember.mesh.visible = true;
}

function updateLavaEmbers(dt, deltaX) {
  for (const ember of lavaEmbers) {
    if (reducedMotion) {
      ember.material.opacity = .55;
      continue;
    }
    ember.life -= dt;
    ember.mesh.position.y += ember.rise * dt;
    ember.mesh.position.x -= ember.drift * deltaX;
    const ratio = Math.max(0, ember.life / ember.maxLife);
    // Fade in over the first fifth of life, then out; the quad stays tiny so it reads as a spark.
    ember.material.opacity = Math.min(1, (1 - ratio) * 5) * Math.min(1, ratio * 2.2) * .8;
    ember.mesh.scale.setScalar(.55 + ratio * .55);
    if (ember.life <= 0 || ember.mesh.position.y > laneY + 3.8) seedEmber(ember, false);
  }
}

function updateScenery(deltaX) {
  if (reducedMotion) return;
  for (const pomPom of pomPoms) {
    const span = 46;
    const x = ((pomPom.baseX - distance * .12 + 18) % span + span) % span - 18;
    pomPom.mesh.position.x = x;
    pomPom.mesh.position.y = pomPom.baseY + Math.sin(simulationTime * 1.1 + pomPom.phase) * .045;
  }
  if (lavaEmbers.length) updateLavaEmbers(deltaX / Math.max(level.speed, .001), deltaX);
}

function spawnCourseFeatures() {
  checkpointDistance = safeCheckpointDistance(level);
  // The support tests only need each gap's centre and width. Build that immutable view once here
  // instead of mapping the live (mesh-bearing) feature list every frame.
  gapSpans.length = 0;
  for (const definition of level.gaps ?? []) {
    const center = definition.at - 3 + definition.width / 2;
    gapSpans.push({ center, width: definition.width });
    if (level.lavaGaps && level.scenery === 'lava') {
      // Molten rock instead of the void. The rim top is the lane top here; the molten surface
      // sits 0.06 below it so the gap still reads as a recess, not a shard or a hazard.
      const surfaceY = laneY + .02;
      const rimY = laneY + .05;
      const lavaMaterial = new THREE.MeshStandardMaterial({
        color: 0xC7301A,
        emissive: 0xC7301A,
        emissiveIntensity: .7,
        metalness: .08,
        roughness: .55,
      });
      const molten = new THREE.Mesh(new THREE.PlaneGeometry(definition.width, 2.7), lavaMaterial);
      molten.rotation.x = -Math.PI / 2;
      molten.position.set(center, surfaceY, 0);
      scene.add(molten);
      const rimMaterial = new THREE.MeshBasicMaterial({ color: 0xFFB03A, toneMapped: false });
      const decorations = [];
      for (const z of [-1.29, 1.29]) {
        const rim = new THREE.Mesh(new THREE.BoxGeometry(definition.width, .06, .12), rimMaterial.clone());
        rim.position.set(center, rimY, z);
        scene.add(rim);
        decorations.push(rim);
      }
      for (const side of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(.12, .06, 2.7), rimMaterial.clone());
        cap.position.set(center + side * (definition.width / 2 - .06), rimY, 0);
        scene.add(cap);
        decorations.push(cap);
      }
      gaps.push({ center, width: definition.width, mesh: molten, decorations, lavaMaterial });
      continue;
    }
    const hole = new THREE.Mesh(
      new THREE.BoxGeometry(definition.width, .06, 2.7),
      new THREE.MeshBasicMaterial({ color: 0x02040b }),
    );
    hole.position.set(center, laneY + .035, 0);
    scene.add(hole);
    const railMaterial = new THREE.MeshBasicMaterial({ color: level.palette?.accent ?? level.color });
    const rails = [-1.32, 1.32].map((z) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(definition.width, .055, .07), railMaterial.clone());
      rail.position.set(center, laneY + .06, z);
      scene.add(rail);
      return rail;
    });
    gaps.push({ center, width: definition.width, mesh: hole, decorations: rails });
  }

  for (const definition of level.slick ?? []) {
    // Frozen pond: a polished plane with an accent rim and two sheen streaks. It is render-only;
    // the shared simulation reads `level.slick` directly, so the ice cannot drift from the paint.
    const center = definition.at - 3 + definition.width / 2;
    const slickColor = level.palette?.slick ?? 0x2e5f7e;
    const material = new THREE.MeshStandardMaterial({
      color: slickColor,
      emissive: slickColor,
      emissiveIntensity: .22,
      metalness: .5,
      roughness: .16,
    });
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(definition.width, 2.66), material);
    surface.rotation.x = -Math.PI / 2;
    surface.position.set(center, laneY + .014, 0);
    scene.add(surface);
    const decorations = [];
    const rimMaterial = new THREE.MeshBasicMaterial({ color: level.palette?.accent ?? 0x7fd8ff, transparent: true, opacity: .8 });
    for (const z of [-1.32, 1.32]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(definition.width, .03, .06), rimMaterial.clone());
      rim.position.set(center, laneY + .026, z);
      scene.add(rim);
      decorations.push(rim);
    }
    const sheenMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .3, depthWrite: false });
    for (const [z, scale] of [[-.62, .82], [.58, .58]]) {
      const sheen = new THREE.Mesh(new THREE.BoxGeometry(definition.width * scale, .008, .05), sheenMaterial.clone());
      sheen.position.set(center, laneY + .028, z);
      scene.add(sheen);
      decorations.push(sheen);
    }
    surfacePatches.push({ center, width: definition.width, mesh: surface, decorations });
  }

  // Snowdrifts: soft snow surfaces laid on the lane. They are a grip patch, not a platform — nothing
  // to step on, nothing to bump into — so they cannot disturb a beat.
  for (const definition of level.drifts ?? []) {
    const center = definition.at - 3 + definition.width / 2;
    const driftGroup = new THREE.Group();
    const snowMaterial = new THREE.MeshStandardMaterial({
      color: 0xF4FBFF,
      emissive: 0xBFE6FF,
      emissiveIntensity: .22,
      metalness: .04,
      roughness: .96,
      flatShading: true,
    });
    const shadowMaterial = new THREE.MeshStandardMaterial({ color: 0xC7E4F5, emissive: 0x8FC6E0, emissiveIntensity: .1, roughness: .98, flatShading: true });
    const mound = new THREE.Mesh(new THREE.SphereGeometry(definition.width / 2, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), snowMaterial);
    mound.scale.set(1, .34, .62);
    driftGroup.add(mound);
    const lip = new THREE.Mesh(new THREE.SphereGeometry(definition.width / 2 + .06, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), shadowMaterial);
    lip.scale.set(1, .12, .68);
    driftGroup.add(lip);
    const sparkleMaterial = new THREE.MeshBasicMaterial({ color: 0xEAFBFF });
    for (let sparkle = 0; sparkle < 4; sparkle++) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(.055, 0), sparkleMaterial);
      const angle = (sparkle / 4) * Math.PI * 2;
      crystal.position.set(Math.cos(angle) * definition.width * .3, .28, Math.sin(angle) * .3);
      driftGroup.add(crystal);
    }
    driftGroup.position.set(center, laneY + .01, -.04);
    scene.add(driftGroup);
    surfacePatches.push({ center, width: definition.width, mesh: driftGroup, decorations: [] });
  }

  for (const definition of level.platforms ?? []) {
    const center = definition.at - 3 + definition.width / 2;
    const height = definition.height ?? 0;
    const kind = definition.kind ?? 'kerb';
    const platformColor = level.palette?.platform ?? GAMEPLAY_COLORS.platform;
    const material = new THREE.MeshStandardMaterial({
      color: platformColor,
      emissive: platformColor,
      emissiveIntensity: .10,
      metalness: .35,
      roughness: .48,
    });
    let mesh;
    const geyser = kind === 'bounce' && (definition.skin === 'geyser' || level.scenery === 'lava');
    if (geyser) {
      // The geyser is the lava pad: a cracked basalt vent with an ember crater and a flame plume.
      // It shares the bounce pad's collision box and physics exactly; only the silhouette differs.
      material.dispose();
      const rockColor = level.palette?.platform ?? 0x3A2A26;
      const rockMaterial = new THREE.MeshStandardMaterial({
        color: rockColor,
        emissive: rockColor,
        emissiveIntensity: .06,
        metalness: .1,
        roughness: .95,
        flatShading: true,
      });
      const ember = level.palette?.accent ?? 0xFF7A2F;
      const emberMaterial = new THREE.MeshStandardMaterial({
        color: ember,
        emissive: ember,
        emissiveIntensity: .85,
        metalness: .05,
        roughness: .6,
      });
      const flameMaterial = new THREE.MeshStandardMaterial({
        color: 0xFF8A3A,
        emissive: 0xFF7A2F,
        emissiveIntensity: 1.1,
        transparent: true,
        opacity: .72,
        depthWrite: false,
        flatShading: true,
      });
      mesh = new THREE.Group();
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.72, .32, 9), rockMaterial);
      mesh.add(vent);
      const crater = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, .07, 9), emberMaterial);
      crater.position.y = .17;
      mesh.add(crater);
      // Five fractured slabs break the silhouette so it reads as rock, not a wool cushion.
      for (let crack = 0; crack < 5; crack++) {
        const slab = new THREE.Mesh(new THREE.DodecahedronGeometry(.2 + (crack % 2) * .05, 0), rockMaterial);
        const angle = crack * Math.PI * 2 / 5;
        slab.position.set(Math.cos(angle) * 1.38, .16, Math.sin(angle) * 1.38);
        slab.rotation.set(angle, angle * .6, .4);
        mesh.add(slab);
        const seam = new THREE.Mesh(new THREE.BoxGeometry(.06, .04, .32), emberMaterial);
        seam.position.set(Math.cos(angle) * 1.05, .19, Math.sin(angle) * 1.05);
        seam.rotation.y = -angle;
        mesh.add(seam);
      }
      const flame = new THREE.Mesh(new THREE.ConeGeometry(.68, 1.45, 7), flameMaterial);
      flame.position.y = .9;
      mesh.add(flame);
      mesh.userData.flame = flame;
      mesh.position.set(center, laneY + height - .16, -.12);
    } else if (kind === 'bounce') {
      // A stitched cushion: a squat accent cylinder, a darker rim torus and a cream stitch line.
      material.dispose(); // The cushion below builds its own accent/rim materials.
      const accent = level.palette?.accent ?? level.color;
      const cushionMaterial = new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: .16,
        metalness: .08,
        roughness: .86,
      });
      const rimColor = new THREE.Color(accent).multiplyScalar(.68);
      const rimMaterial = new THREE.MeshStandardMaterial({
        color: rimColor,
        emissive: rimColor,
        emissiveIntensity: .12,
        metalness: .2,
        roughness: .7,
      });
      mesh = new THREE.Group();
      const cushion = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, .35, 14), cushionMaterial);
      mesh.add(cushion);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.55, .09, 8, 28), rimMaterial);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = .14;
      mesh.add(rim);
      const stitchMaterial = new THREE.MeshBasicMaterial({ color: 0xFFF3E2 });
      for (let stitch = -2; stitch <= 2; stitch++) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(.28, .022, .055), stitchMaterial);
        dash.position.set(stitch * .52, .181, 0);
        mesh.add(dash);
      }
      mesh.position.set(center, laneY + height - .175, -.12);
    } else if (kind === 'island') {
      // Six-sided prism: reads as floating rock instead of a box bridge.
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(definition.width / 2, definition.width / 2 * .84, .34, 6), material);
      mesh.position.set(center, laneY + height - .17, -.12);
    } else if (kind === 'hover') {
      mesh = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(definition.width, .16, 1.9), material);
      slab.position.y = .06;
      mesh.add(slab);
      for (const side of [-1, 1]) {
        const keel = new THREE.Mesh(new THREE.ConeGeometry(.16, .24, 4), material);
        keel.position.set(side * definition.width * .26, -.20, 0);
        keel.rotation.x = Math.PI;
        mesh.add(keel);
      }
      mesh.position.set(center, laneY + height - .14, -.12);
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(definition.width, .28, 1.95), material);
      mesh.position.set(center, laneY + height - .14, -.12);
      if (kind === 'shelf') {
        // A low lip marks the long structural run as a shelf rather than a short kerb.
        const lip = new THREE.Mesh(new THREE.BoxGeometry(definition.width - .2, .05, 2.08), material);
        lip.position.y = .155;
        mesh.add(lip);
      }
    }
    scene.add(mesh);
    platforms.push({
      center,
      width: definition.width,
      height,
      currentHeight: height,
      kind,
      bob: kind === 'hover' ? .1 : 0,
      phase: center * .17,
      squashTimer: 0,
      mesh,
      geyser,
      flame: mesh.userData.flame ?? null,
    });
  }

  for (const definition of level.portals ?? []) {
    const center = definition.at - 3;
    const color = GAMEPLAY_COLORS.portal[definition.type] ?? GAMEPLAY_COLORS.portal.dash;
    const group = new THREE.Group();
    group.position.set(center, laneY, 0);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(.57, .12, 8, 24),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .8, metalness: .25, roughness: .26 }),
    );
    ring.position.y = 1.15;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(.42, 28),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, side: THREE.DoubleSide, toneMapped: false }),
    );
    disc.position.set(0, 1.15, .03);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(.95, .045, 2.3),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .65, metalness: .15, roughness: .4 }),
    );
    strip.position.y = .06;
    const label = createPortalLabelSprite(definition.type, color);
    group.add(ring, disc, strip);
    if (label) {
      label.position.set(0, 2.4, .04);
      group.add(label);
    }
    scene.add(group);
    portals.push({ center, type: definition.type, triggered: false, mesh: group, spin: ring });
  }

  for (const definition of level.enemies ?? []) {
    const type = definition.type ?? 'crawler';
    const profile = getEnemyProfile(type);
    const mesh = createEnemyObject(type);
    const center = definition.at - 3;
    const perch = (level.platforms ?? []).find((platform) => (
      platform.kind === 'perch'
      && Math.abs(platform.at + platform.width / 2 - definition.at) < .01
    ));
    const altitude = profile.flyer
      ? definition.height ?? profile.altitude
      : (perch?.height ?? 0) + profile.height / 2;
    mesh.position.set(center, laneY + altitude, -.05);
    mesh.userData.rotationSpeed = profile.flyer ? 1.7 : .8;
    const flashMaterials = [];
    mesh.traverse((child) => {
      const materials = Array.isArray(child.material) ? child.material : child.material ? [child.material] : [];
      for (const material of materials) {
        if (!material?.color) continue;
        flashMaterials.push({
          material,
          colour: material.color.getHex(),
          emissive: material.emissive?.getHex?.() ?? null,
        });
      }
    });
    scene.add(mesh);
    enemies.push({
      center,
      type,
      width: profile.width,
      height: profile.height,
      baseY: mesh.position.y,
      phase: center * .11,
      mesh,
      body: mesh.userData.body ?? null,
      wings: mesh.userData.wings ?? null,
      flashMaterials,
      flashTimer: 0,
      defeated: false,
    });
  }

  let arcFollowersLeft = 0;
  for (const definition of level.collectibles ?? []) {
    const center = definition.at - 3;
    const height = definition.height ?? 1.7;
    const arcLeader = Number.isInteger(definition.arc) && definition.arc >= 2;
    const arcEnd = !arcLeader && arcFollowersLeft === 1;
    if (arcFollowersLeft > 0) arcFollowersLeft--;
    if (arcLeader) arcFollowersLeft = definition.arc - 1;
    const group = new THREE.Group();
    group.position.set(center, laneY + height, -.02);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(.38, 0),
      new THREE.MeshStandardMaterial({
        color: GAMEPLAY_COLORS.shard,
        emissive: GAMEPLAY_COLORS.shard,
        emissiveIntensity: .95,
        metalness: .4,
        roughness: .2,
      }),
    );
    crystal.scale.y = 1.35;
    group.add(crystal);
    scene.add(group);
    collectibles.push({ center, height, mesh: group, arcEnd });
  }
  spawnFinishGate();
  spawnSceneryObjects();
  if (checkpointDistance !== null) spawnCheckpointFlag(checkpointDistance);
  updateCollectibleHud();
}

// Rebuild the world for a retry that starts at the checkpoint: every feature is shifted back
// by the resumed distance, anything at or behind the player is removed, and the runner is put
// back on the lane with a clean effect state. The finish gate keeps triggering at level.length
// because distance starts at attemptStart and advances from there.
function resumeCourseFromCheckpoint() {
  const shift = attemptStart;
  if (!(shift > 0)) return;
  const drop = (feature, index, group) => {
    if (group === obstacles) removeObstacle(feature, index);
    else if (group === gaps) removeGap(feature, index);
    else removeMeshFeature(feature, index, group);
  };
  const shiftGroup = (group) => {
    for (let index = group.length - 1; index >= 0; index--) {
      const feature = group[index];
      feature.mesh.position.x -= shift;
      feature.center = feature.mesh.position.x;
      if (feature.decorations) {
        for (const decoration of feature.decorations) decoration.position.x = feature.center;
      }
      if (feature.center <= player.position.x + 1e-6) drop(feature, index, group);
    }
  };
  for (const group of [obstacles, gaps, platforms, portals, enemies, collectibles, surfacePatches, finishGates, checkpointFlags, sceneryObjects]) {
    shiftGroup(group);
  }
  // The cached support spans describe the pre-shift course. Rebuild them from the gaps that
  // survived the shift, so a checkpoint retry tests support at the same coordinates it draws.
  gapSpans.length = 0;
  for (const gap of gaps) gapSpans.push({ center: gap.center, width: gap.width });
  distance = shift;
  runBestDistance = shift;
  carry = 0;
  slipped = false;
  lastSlipped = false;
  if (slipChip) slipChip.hidden = true;
  updateProgress(levelProgressPercent(distance, level.length));
  updateFinishChip();
  player.position.set(-3, laneY, 0);
  player.userData.vy = 0;
  player.userData.grounded = true;
  player.userData.coyoteTimer = 0;
  player.userData.jumpBufferTimer = 0;
  player.userData.supportY = laneY;
  player.userData.effects = { dashTimer: 0, gravityTimer: 0, shieldCharges: 0, phaseTimer: 0 };
  if (player.userData.renderGroup) player.userData.renderGroup.rotation.z = 0;
  const active = activeEffects(player?.userData.effects, activeEffectBuffer);
  updateEffectHud(0, active);
  updateEffectVisuals(active);
}

function renderScenery() {
  if (!sceneryGroup) return;
  pomPoms.length = 0;
  lavaEmbers.length = 0;
  for (const part of [...sceneryGroup.children]) {
    sceneryGroup.remove(part);
    part.geometry?.dispose();
    if (Array.isArray(part.material)) part.material.forEach((material) => material.dispose());
    else part.material?.dispose();
  }
  const environment = level.environment ?? 'skyline';
  const palette = level.palette ?? null;
  const accent = new THREE.MeshBasicMaterial({ color: palette?.accent ?? level.color });
  const muted = new THREE.MeshBasicMaterial({ color: palette?.platform ?? level.floor });
  const addPart = (geometry, material, x, y, z = -5.2) => {
    const mesh = new THREE.Mesh(geometry, material.clone());
    mesh.position.set(x, y, z);
    sceneryGroup.add(mesh);
    return mesh;
  };
  for (let index = 0; index < 13; index++) {
    const x = -15 + index * 3.2;
    const height = 1.8 + ((index * 37) % 6) * .48;
    const isFar = index % 2 === 0;
    const groundY = laneY;
    const groveEnvironments = ['gravity-garden', 'mosslight-hollow', 'clockwork-orchard', 'verdant-greenhouse'];
    const crystalEnvironments = ['crystal-cavern', 'shatterglass'];
    const foundryEnvironments = ['tidal-foundry', 'magnetar-forge'];
    if (level.scenery === 'lava') {
      // Jagged basalt crags with the occasional ember fissure, low enough to stay behind the lane.
      const spire = addPart(new THREE.ConeGeometry(.62 + (index % 3) * .18, height * 1.35, 5), muted, x, groundY + height * .62);
      spire.rotation.z = (index % 2 ? 1 : -1) * .08;
      if (index % 2 === 0) {
        addPart(new THREE.ConeGeometry(.3, height * .7, 4), muted, x - .55, groundY + height * .32, -6.1);
      }
      if (index % 3 === 0) {
        addPart(new THREE.BoxGeometry(.055, height * .46, .04), accent, x + .2, groundY + height * .52, -4.88);
      }
      if (index % 4 === 0) {
        const pool = addPart(new THREE.BoxGeometry(1.9, .035, .42), accent, x, groundY + .02, -6.8);
        pool.rotation.y = .2;
      }
    } else if (level.scenery === 'ice') {
      // Polar night: faceted iceberg spires with a bright cap, and an aurora ribbon high behind the
      // lane. Scenery only; nothing here is ever added to a collision list.
      const spire = addPart(new THREE.ConeGeometry(.46 + (index % 3) * .16, height * 1.1, 5), muted, x, groundY + height * .5);
      spire.rotation.z = (index % 2 ? 1 : -1) * .07;
      addPart(new THREE.ConeGeometry(.2, height * .3, 4), accent, x + .18, groundY + height * 1.06, -5.2);
      if (index % 3 === 0) {
        const cap = addPart(new THREE.OctahedronGeometry(.24, 0), accent, x - .42, groundY + height * .44, -4.9);
        cap.scale.y = 1.7;
      }
      if (index % 4 === 0) {
        const ribbon = addPart(new THREE.TorusGeometry(2.6, .035, 4, 22, Math.PI * .85), accent, x, groundY + height * 1.5, -7.4);
        ribbon.rotation.z = .3;
        ribbon.rotation.y = .2;
      }
    } else if (environment === 'wool-meadow' || environment === 'wool-button-bush') {
      // Soft thimble mounds and stitch flowers, kept low so the empty
      // foreground lane stays the calmest part of the frame.
      const mound = addPart(new THREE.SphereGeometry(.52 + (index % 3) * .12, 9, 7), index % 2 ? accent : muted, x, groundY + .2);
      mound.scale.set(1.65, .78, 1);
      if (index % 2 === 0) addPart(new THREE.SphereGeometry(.14, 6, 5), accent, x - .3, groundY + height * .72, -4.95);
      if (index % 3 === 0) addPart(new THREE.CylinderGeometry(.04, .06, height * .42, 5), muted, x + .42, groundY + height * .21);
    } else if (groveEnvironments.includes(environment)) {
      addPart(new THREE.CylinderGeometry(.12, .25, height * .55, 5), muted, x, groundY + height * .275);
      addPart(new THREE.SphereGeometry(.68 + (index % 3) * .12, 7, 6), accent, x, groundY + height * .72);
      if (environment === 'clockwork-orchard' && index % 3 === 0) {
        const gear = addPart(new THREE.TorusGeometry(.3, .055, 5, 10), accent, x + .4, groundY + height * .5);
        gear.rotation.y = .55;
      }
    } else if (environment === 'solar-desert') {
      addPart(new THREE.ConeGeometry(.9 + (index % 3) * .2, height * .45, 5), muted, x, groundY + height * .22);
      const panel = addPart(new THREE.BoxGeometry(1.55, .12, .72), index % 2 ? accent : muted, x, groundY + height * .68);
      panel.rotation.z = index % 2 ? -.18 : .18;
      if (index % 4 === 0) addPart(new THREE.SphereGeometry(.42, 8, 6), accent, x + .7, groundY + height * .95);
    } else if (['storm-coast'].includes(environment)) {
      addPart(new THREE.ConeGeometry(.82 + (index % 3) * .2, height, 5), muted, x, groundY + height / 2);
      if (index % 2 === 0) addPart(new THREE.BoxGeometry(.08, height * .42, .08), accent, x + .2, groundY + height * .68, -4.85);
    } else if (crystalEnvironments.includes(environment)) {
      const crystal = addPart(new THREE.OctahedronGeometry(.55 + (index % 3) * .12, 0), index % 2 ? accent : muted, x, groundY + height * .48);
      crystal.scale.y = 1.5 + (index % 2) * .5;
      crystal.rotation.z = index % 2 ? .25 : -.18;
      if (environment === 'shatterglass' && index % 2 === 0) addPart(new THREE.OctahedronGeometry(.28, 0), accent, x + .55, groundY + height * .62);
    } else if (environment === 'aqua-reef') {
      addPart(new THREE.DodecahedronGeometry(.55 + (index % 3) * .13, 0), index % 2 ? accent : muted, x, groundY + height * .38);
      if (index % 2 === 0) addPart(new THREE.ConeGeometry(.32, .9, 5), accent, x + .45, groundY + height * .7);
      addPart(new THREE.SphereGeometry(.12, 6, 5), accent, x - .25, groundY + height * .98, -4.8);
    } else if (['orbital-shipyard', 'eclipse-observatory'].includes(environment)) {
      const orb = addPart(new THREE.SphereGeometry(.48 + (index % 3) * .18, 10, 8), muted, x, groundY + height * .62);
      orb.scale.y = .7;
      if (index % 3 === 0 || environment === 'eclipse-observatory') {
        const ring = addPart(new THREE.TorusGeometry(.78, .035, 4, 18), accent, x, orb.position.y, -5.05);
        ring.rotation.x = .8;
        ring.rotation.y = .3;
      }
    } else if (environment === 'candy-comet') {
      addPart(new THREE.CylinderGeometry(.1, .12, height * .7, 7), muted, x, groundY + height * .35);
      addPart(new THREE.SphereGeometry(.45 + (index % 2) * .16, 9, 7), accent, x, groundY + height * .77);
      if (index % 2 === 0) addPart(new THREE.TorusGeometry(.45, .06, 4, 12), muted, x, groundY + height * .77);
    } else if (environment === 'cloudbreaker') {
      const cloud = addPart(new THREE.SphereGeometry(.8 + (index % 2) * .2, 8, 6), index % 2 ? accent : muted, x, groundY + height * .7);
      cloud.scale.set(1.45, .7, .65);
    } else if (foundryEnvironments.includes(environment)) {
      addPart(new THREE.CylinderGeometry(.42, .62, height, 6), muted, x, groundY + height / 2);
      addPart(new THREE.TorusGeometry(.44, .08, 5, 12), accent, x, groundY + height * .78);
      if (environment === 'magnetar-forge') {
        const ring = addPart(new THREE.TorusGeometry(.72, .04, 4, 16), accent, x, groundY + height * .56);
        ring.rotation.y = .75;
      }
    } else if (environment === 'paper-moon') {
      const folded = addPart(new THREE.ConeGeometry(.72, height * .75, 4), index % 2 ? accent : muted, x, groundY + height * .38);
      folded.rotation.z = index % 2 ? .22 : -.22;
      addPart(new THREE.OctahedronGeometry(.22, 0), accent, x + .48, groundY + height * .78);
    } else if (environment === 'pixel-pier') {
      addPart(new THREE.BoxGeometry(1.2, height * .65, .65), muted, x, groundY + height * .325);
      addPart(new THREE.BoxGeometry(.7, .38, .68), accent, x, groundY + height * .72);
    } else if (environment === 'midnight-circuit') {
      const tower = addPart(new THREE.BoxGeometry(1.35, height, .5), muted, x, groundY + height / 2);
      tower.rotation.y = index % 2 ? .08 : -.08;
      for (let band = 0; band < 3; band++) addPart(new THREE.BoxGeometry(1.38, .035, .56), accent, x, groundY + .45 + band * .52, -4.92);
    } else {
      const tower = addPart(new THREE.BoxGeometry(1.35, height, .5), isFar ? muted : accent, x, groundY + height / 2);
      for (let windowIndex = 0; windowIndex < 3; windowIndex++) {
        addPart(new THREE.BoxGeometry(.07, .16, .04), index % 3 ? accent : muted, x - .32 + windowIndex * .32, groundY + height / 2 + .18, -4.93);
      }
      tower.rotation.y = (index % 2 ? .08 : -.08);
    }
  }
  accent.dispose();
  muted.dispose();
  if (level.scenery === 'lava') createLavaEmbers();
  else spawnPomPoms();
}

function updateTheme() {
  const palette = level.palette ?? null;
  const lava = level.scenery === 'lava';
  const ice = level.scenery === 'ice';
  const accent = palette?.accent ?? level.color;
  document.documentElement.style.setProperty('--level-accent', `#${accent.toString(16).padStart(6, '0')}`);
  if (!scene || !floorMaterial || !trackEdgeMaterial) return;
  const sky = palette?.sky ?? level.background;
  scene.background.setHex(sky);
  scene.fog.color.setHex(sky);
  scene.fog.near = ice ? 13 : lava ? 12 : palette ? 14 : 15;
  scene.fog.far = ice ? 42 : lava ? 38 : palette ? 44 : 47;
  floorMaterial.color.setHex(palette?.lane ?? level.floor);
  trackEdgeMaterial.color.setHex(accent);
  if (grid) grid.visible = !palette;
  if (hemisphereLight) {
    hemisphereLight.color.setHex(lava ? 0xFFB27A : ice ? 0xB9E3FF : palette ? 0xFFF3E2 : 0x99c5ff);
    hemisphereLight.groundColor.setHex(lava ? 0x2A0B08 : ice ? 0x0C1B2A : palette ? 0x5A4436 : 0x251c4a);
    hemisphereLight.intensity = lava ? 1.1 : ice ? 1.35 : palette ? 1.5 : 2;
  }
  if (directionalLight) {
    directionalLight.color.setHex(lava ? 0xFF8A4A : ice ? 0xD9F2FF : palette ? 0xFFF6EA : 0xffffff);
    directionalLight.intensity = lava ? 1.4 : ice ? 1.5 : palette ? 1.6 : 2.2;
    directionalLight.position.set(lava ? -5 : palette ? -4 : -3, lava ? 8 : palette ? 9 : 8, lava ? 6 : palette ? 8 : 7);
  }
  const fallbackMaterial = player?.userData.fallback?.material;
  fallbackMaterial?.color.setHex(accent);
  fallbackMaterial?.emissive.setHex(accent);
  renderScenery();
  renderScene();
}

function showMedal(medal, best) {
  const label = medalLabel(medal);
  overlayMedal.hidden = !label;
  overlayMedal.className = `overlay-medal ${medal}`;
  overlayMedalLabel.textContent = label;
  overlayBest.hidden = !best;
  overlay.classList.toggle('is-celebrating', Boolean(label));
}

function clearMedal() {
  overlayMedal.hidden = true;
  overlayBest.hidden = true;
  overlay.classList.remove('is-celebrating');
}

// The overlay lives inside the canvas box, which is only 320 px tall on a phone: a second sentence
// there gets clipped. The rule is mirrored into the microcopy under the game, which can wrap freely,
// and the in-canvas copy is hidden on the narrowest layouts.
const baseInstructions = instructionsElement?.textContent ?? '';
function setOverlayInstructions(instructions, iceRule = null) {
  const paragraph = overlay.querySelector('p');
  paragraph.textContent = instructions;
  overlay.classList.toggle('has-ice-rule', Boolean(iceRule));
  if (instructionsElement) {
    instructionsElement.textContent = iceRule ? `${baseInstructions} ${iceRule}` : baseInstructions;
  }
  if (!iceRule) return;
  // A compact block-level sentence, so it wraps under the jump instructions without covering
  // the lane; the overlay also lifts slightly while the rule is present.
  const rule = document.createElement('span');
  rule.className = 'overlay-ice-rule';
  rule.textContent = iceRule;
  paragraph.append(' ', rule);
}

function iceOnboardingRule() {
  return shouldShowIceOnboarding(level, progress, iceCourses) ? ICE_ONBOARDING_COPY : null;
}

function showReadyOverlay() {
  showOverlay(`${level.name} is ready.`, READY_INSTRUCTIONS, false, iceOnboardingRule());
}

function showOverlay(title, instructions, showNext = false, iceRule = null) {
  // Every overlay that is not the finish result starts clean: the medal belongs to one run only.
  clearMedal();
  overlay.hidden = false;
  overlay.querySelector('h2').textContent = title;
  setOverlayInstructions(instructions, iceRule);
  nextLevelButton.hidden = !showNext;
}

function courseLabel(campaign, index) {
  if (campaign.id === 'wool') return `W1-${String(index + 1).padStart(2, '0')}`;
  if (campaign.id === 'lava') return `L1-${String(index + 1).padStart(2, '0')}`;
  if (campaign.id === 'ice') return `I1-${String(index + 1).padStart(2, '0')}`;
  return String(index + 1).padStart(2, '0');
}

function updateLevelHeading() {
  levelName.textContent = `${courseLabel(activeCampaign, selectedLevelIndex)} / ${level.name}`;
}

// Shared by the next-course button, a tap on the playfield and the jump key, so every way of
// continuing after a clear lands on the same course.
function advanceAfterClear() {
  if (selectedLevelIndex < activeLevels.length - 1) {
    selectLevel(selectedLevelIndex + 1);
    start().catch(reportStartFailure);
    return;
  }
  reset({ keepAttempt: false });
  start().catch(reportStartFailure);
}

// Leaving a run through the course shelf banks the attempt exactly like a run end, except that it
// is not a clear, no medal moves, and no attempt is spent: the child did not crash.
function bankInterruptedRun() {
  if (!started || !(distance > 0) || runRecorded) return false;
  return recordRunEnd(false, { interrupted: true });
}

function selectLevel(index) {
  if (!Number.isInteger(index) || index < 0 || index >= activeLevels.length) return;
  const banked = bankInterruptedRun();
  reset();
  selectedLevelIndex = index;
  level = activeLevels[index];
  lastPlayedByCampaign[activeCampaign.id] = index;
  persistLastPlayed();
  updateLevelHeading();
  attempt = 1;
  attemptDisplay.textContent = '01';
  collectedCount = 0;
  updateCollectibleHud();
  updateProgress(0);
  updateTheme();
  showReadyOverlay();
  if (banked) {
    message.textContent = BANKED_MESSAGE;
    gameStatus.textContent = BANKED_MESSAGE;
  }
  document.querySelectorAll('.level-card').forEach((card, cardIndex) => {
    const selected = cardIndex === selectedLevelIndex;
    card.classList.toggle('selected', selected);
    card.setAttribute('aria-pressed', String(selected));
  });
}

async function start() {
  if (graphicsUnavailable) return false;
  if (running) return true;
  const resuming = isGamePaused({ started, running, dead, completed });
  if (dead || completed) reset({ keepAttempt: true });
  const generation = ++startGeneration;
  const selectedLevelId = level.id;
  primeOneShot(lossCue);
  ensureSfx();
  sfxEngine?.setEnabled(musicEnabled);
  // Start inside the gesture; the post-await reconciliation repairs this if the selection moved
  // or a reset stopped the engine while the scene was loading.
  if (musicEnabled) musicEngine.start(level.music).catch((error) => console.warn('Music could not start.', error));
  const ready = await ensureScene();
  // A campaign or course change bumps the token and has already restored the ready state: this
  // start must leave quietly, without spawning, touching music, or scheduling a second loop.
  if (shouldAbandonStart(generation, startGeneration) || level.id !== selectedLevelId) return false;
  if (!ready || graphicsUnavailable) {
    void musicEngine.stop();
    return false;
  }
  if (running) return true;
  const initializeCourse = shouldSpawnCourseFeatures(started);
  const sceneBaseline = initializeCourse && scene ? new Set(scene.children) : null;
  try {
    // Build the course before committing the run. If a spawner throws, the overlay never left
    // the ready state and reportStartFailure restores every partial feature.
    if (initializeCourse) {
      spawnObstacles();
      spawnCourseFeatures();
      if (attemptStart > 0) resumeCourseFromCheckpoint();
      compileCourse();
    }
    started = true;
    running = true;
    gameWrap.classList.remove('is-paused');
    overlay.hidden = true;
    stage.focus({ preventScroll: true });
    gameStatus.textContent = resuming ? 'Game resumed.' : `${level.name} started.`;
    message.textContent = DEFAULT_RUN_MESSAGE;
    playButton.innerHTML = '<span class="play-icon" aria-hidden="true">↻</span> RESTART LEVEL';
    // Reconcile right before the first active frame: the awaited load or a reset during it may
    // have stopped the engine. Never restart it when this level's track is already running.
    const musicPlan = reconcileStartMusic({
      enabled: musicEnabled,
      playing: Boolean(musicEngine.desired) && musicEngine.timer !== null,
      currentTrack: musicEngine.track,
      levelTrack: level.music,
    });
    if (musicPlan.stopMusic) void musicEngine.stop();
    else if (musicPlan.startMusic) musicEngine.start(level.music).catch((error) => console.warn('Music could not start.', error));
    // A tap that starts a run must never be spent as a jump: with the composed courses an
    // unavoidable jump at distance 0 lands the player straight into the first gap.
    startRenderLoop();
    syncPauseButton();
  } catch (error) {
    reportStartFailure(error, sceneBaseline);
    return false;
  }
  return true;
}

// The single recovery path for any start that could not build or begin. It cancels the in-flight
// token, removes every course feature (including objects a spawner threw between creating and
// registering), and leaves the overlay visible so the next tap can retry.
function reportStartFailure(error, sceneBaseline = null) {
  console.error('The course could not be built or started.', error);
  running = false;
  started = false;
  stopRenderLoop();
  try {
    reset();
  } catch (resetError) {
    console.error('The course could not be reset after a failed build.', resetError);
  }
  if (scene && sceneBaseline) {
    for (const child of [...scene.children]) {
      if (!sceneBaseline.has(child)) disposeMesh(child);
    }
  }
  overlay.hidden = false;
  playButton.innerHTML = '<span class="play-icon" aria-hidden="true">▶</span> PLAY LEVEL';
  playButton.disabled = graphicsUnavailable;
  gameStatus.textContent = COURSE_BUILD_FAILURE;
  message.textContent = COURSE_BUILD_FAILURE;
  syncPauseButton();
}

function syncPauseButton() {
  const canPause = started && !dead && !completed && !graphicsUnavailable;
  const resume = canPause && !running;
  pauseButton.disabled = !canPause;
  pauseButton.textContent = resume ? 'RESUME' : 'PAUSE';
  pauseButton.setAttribute('aria-label', resume ? 'Resume game' : 'Pause game');
}

function pauseGame() {
  if (!running) return false;
  running = false;
  gameWrap.classList.add('is-paused');
  if (player) player.userData.jumpBufferTimer = 0;
  stopRenderLoop();
  showOverlay('Paused.', 'Select Resume, tap the playfield, or press P/Space to continue. Your run is frozen.');
  message.textContent = 'GAME PAUSED · PRESS P, SPACE OR RESUME';
  gameStatus.textContent = 'Game paused.';
  void musicEngine.stop();
  syncPauseButton();
  return true;
}

function togglePause() {
  if (running) {
    pauseGame();
    return;
  }
  if (isGamePaused({ started, running, dead, completed })) start().catch(reportStartFailure);
}

function consumeBufferedJump() {
  const { grounded, coyoteTimer, jumpBufferTimer } = player.userData;
  if (!canConsumeJumpBuffer(grounded, coyoteTimer, jumpBufferTimer)) return false;
  player.userData.vy = jumpTuning.initialVelocity;
  player.userData.grounded = false;
  player.userData.coyoteTimer = 0;
  player.userData.jumpBufferTimer = 0;
  playSfx('jump', { volume: .35 });
  return true;
}

function jump() {
  if (graphicsUnavailable) return;
  // A cleared course must never replay itself: the tap that used to restart it now moves the
  // player forward, the same as the button. Only a loss restarts in place.
  if (completed) {
    advanceAfterClear();
    return;
  }
  if (dead) reset({ keepAttempt: true });
  if (!sceneStarted || !running) {
    start().catch(reportStartFailure);
    return;
  }
  player.userData.jumpBufferTimer = jumpTuning.inputBufferSeconds;
  consumeBufferedJump();
}

function crash(reason = 'Tap or press Space to try this level again.') {
  running = false;
  dead = true;
  attempt++;
  attemptDisplay.textContent = String(attempt).padStart(2, '0');
  attemptStart = checkpointPassed && checkpointDistance !== null ? checkpointDistance : 0;
  recordRunEnd(false);
  const fromCheckpoint = attemptStart > 0;
  const overlayReason = fromCheckpoint ? 'One more try — from the checkpoint.' : reason;
  showOverlay('One more try.', overlayReason);
  message.textContent = fromCheckpoint ? 'RUN ENDED — RETRY FROM THE CHECKPOINT' : 'RUN ENDED — TRY AGAIN';
  gameStatus.textContent = fromCheckpoint ? `Run ended. ${overlayReason}` : `Run ended. ${reason}`;
  if (slipChip) slipChip.hidden = true;
  syncPauseButton();
  playSfx('death');
  flashDamage();
  void playOneShot(lossCue);
  void musicEngine.stop();
}

function finish() {
  running = false;
  completed = true;
  distance = level.length;
  runBestDistance = level.length;
  updateProgress(100);
  // Read the stored run *before* recording this one: `mergeRunProgress` folds the new shard count
  // into the entry, so asking afterwards always answers "not a new best".
  const previousRun = progress.courses?.[level.id];
  const totalShards = level.collectibles.length;
  const shardSummary = totalShards ? ` You found ${collectedCount} of ${totalShards} shards.` : '';
  const medal = medalFor({ shards: collectedCount, totalShards, usedCheckpoint: attemptStart > 0 });
  const best = isNewBest(previousRun, { shards: collectedCount });
  recordRunEnd(true);
  const nextCourse = activeLevels[selectedLevelIndex + 1];
  const continueHint = nextCourse
    ? ` Tap or press Space for ${nextCourse.name}.`
    : ' Tap or press Space to replay the finale.';
  showOverlay(`${level.name} cleared!`, `Course ${selectedLevelIndex + 1} of ${activeLevels.length} complete.${shardSummary}${continueHint}`, Boolean(nextCourse));
  showMedal(medal, best);
  message.textContent = totalShards ? `LEVEL COMPLETE · SHARDS ${collectedCount}/${totalShards}` : 'LEVEL COMPLETE';
  gameStatus.textContent = `${level.name} complete.`;
  if (slipChip) slipChip.hidden = true;
  syncPauseButton();
  playSfx('finish');
  burstFeedback({
    position: { x: 0, y: laneY + 4.1, z: 0 },
    count: 24,
    colour: level.palette?.accent ?? GAMEPLAY_COLORS.shard,
    speed: 2.2,
    life: 1.2,
    gravity: -4,
  });
  pulseFinishChip();
  void musicEngine.stop();
}

// A retry after a crash keeps the pending attempt start (and the passed flag) so it can
// rebuild at the checkpoint; selecting a course, or pressing the Play button, clears both and
// always starts from zero.
function reset({ keepAttempt = false } = {}) {
  // Any reset (selection, restart, campaign switch) invalidates a start still waiting on the
  // scene import, so that stale start cannot spawn over or re-arm music for the new selection.
  startGeneration += 1;
  stopRenderLoop();
  stopOneShot(lossCue);
  gameWrap.classList.remove('is-paused');
  dead = false;
  completed = false;
  started = false;
  running = false;
  simulationTime = 0;
  distance = 0;
  runBestDistance = 0;
  carry = 0;
  slipped = false;
  lastSlipped = false;
  runRecorded = false;
  shardStreak = 0;
  lastShardAt = -Infinity;
  if (particlePool) particlePool.update(10);
  gameWrap.classList.remove('is-shaking');
  damageVignette?.classList.remove('is-active');
  collectibleCountDisplay?.classList.remove('is-pop');
  finishChip?.classList.remove('is-pop');
  // A retry keeps counting: resetting here was why the HUD always read 01.
  if (!keepAttempt) {
    attempt = 1;
    attemptStart = 0;
    checkpointPassed = false;
  }
  checkpointDistance = null;
  if (player) {
    player.position.set(-3, laneY, 0);
    player.userData.vy = 0;
    player.userData.grounded = true;
    player.userData.coyoteTimer = 0;
    player.userData.jumpBufferTimer = 0;
    player.userData.supportY = laneY;
    player.userData.effects = { dashTimer: 0, gravityTimer: 0, shieldCharges: 0, phaseTimer: 0 };
    if (player.userData.renderGroup) player.userData.renderGroup.rotation.z = 0;
  }
  if (slipChip) slipChip.hidden = true;
  const active = activeEffects(player?.userData.effects, activeEffectBuffer);
  updateEffectHud(0, active);
  updateEffectVisuals(active);
  while (obstacles.length) removeObstacle(obstacles[obstacles.length - 1]);
  while (gaps.length) removeGap(gaps[gaps.length - 1]);
  while (platforms.length) removeMeshFeature(platforms[platforms.length - 1], platforms.length - 1, platforms);
  while (portals.length) removeMeshFeature(portals[portals.length - 1], portals.length - 1, portals);
  while (enemies.length) removeMeshFeature(enemies[enemies.length - 1], enemies.length - 1, enemies);
  while (collectibles.length) removeMeshFeature(collectibles[collectibles.length - 1], collectibles.length - 1, collectibles);
  while (surfacePatches.length) removeMeshFeature(surfacePatches[surfacePatches.length - 1], surfacePatches.length - 1, surfacePatches);
  while (finishGates.length) removeMeshFeature(finishGates[finishGates.length - 1], finishGates.length - 1, finishGates);
  while (checkpointFlags.length) removeMeshFeature(checkpointFlags[checkpointFlags.length - 1], checkpointFlags.length - 1, checkpointFlags);
  while (sceneryObjects.length) removeMeshFeature(sceneryObjects[sceneryObjects.length - 1], sceneryObjects.length - 1, sceneryObjects);
  checkCourseTeardownGeometries();
  collectedCount = 0;
  updateCollectibleHud();
  if (finishChip) finishChip.hidden = true;
  finishChipLabel = '';
  portalAnnouncementTime = 0;
  // Render the attempt that is actually in progress. Forcing 01 here meant every retry — which
  // rebuilds the course — silently reset the counter the HUD was showing.
  attemptDisplay.textContent = String(attempt).padStart(2, '0');
  updateProgress(0);
  message.textContent = 'TAP / CLICK / SPACE TO JUMP';
  playButton.innerHTML = '<span class="play-icon" aria-hidden="true">▶</span> PLAY LEVEL';
  playButton.disabled = graphicsUnavailable;
  showReadyOverlay();
  syncPauseButton();
  renderScene();
  void musicEngine.stop();
}

// A run ends exactly once: crash() and finish() each funnel into here. Staying out of the render
// loop keeps storage writes to one per run end and leaves pause untouched. An interrupted run
// (course switch) banks here too, but mergeRunProgress keeps it from clearing or moving a medal.
function recordRunEnd(cleared, { interrupted = false } = {}) {
  if (runRecorded) return false;
  runRecorded = true;
  const reached = level.length > 0 ? Math.min(1, runBestDistance / level.length) : 0;
  progress = mergeRunProgress(progress, level.id, {
    reached,
    shards: collectedCount,
    cleared,
    usedCheckpoint: attemptStart > 0,
    interrupted,
  });
  const clearedIds = Object.entries(progress.courses)
    .filter(([id, entry]) => entry.cleared && campaigns.some((campaign) => campaign.levels.some((item) => item.id === id)))
    .map(([id]) => id);
  try {
    localStorage.setItem(progressKey, JSON.stringify(progress));
    localStorage.setItem(completionKey, JSON.stringify(clearedIds));
  } catch { /* Progress remains available for this session. */ }
  renderLevelCards();
  updateCampaignSwitcher();
  return true;
}

function renderLevelCards() {
  const list = document.querySelector('#level-list');
  list.replaceChildren();
  activeLevels.forEach((item, index) => {
    if (activeCampaign.chapters) {
      const chapterIndex = activeCampaign.chapters.findIndex((chapter) => chapter.at === index);
      if (chapterIndex >= 0) {
        const chapter = activeCampaign.chapters[chapterIndex];
        const heading = document.createElement('h3');
        heading.className = 'level-chapter';
        heading.textContent = `WORLD ${chapterIndex + 1} · ${chapter.name}`;
        list.appendChild(heading);
      }
    }
    const entry = progress.courses[item.id];
    const totalShards = item.collectibles?.length ?? 0;
    const best = Number.isFinite(entry?.best) ? entry.best : 0;
    const shards = Number.isFinite(entry?.shards) ? entry.shards : 0;
    const medal = courseMedal(entry, item);
    const percent = Math.round(best * 100);
    const button = document.createElement('button');
    button.className = `level-card${index === selectedLevelIndex ? ' selected' : ''}${entry?.cleared ? ' completed' : ''}`;
    button.type = 'button';
    button.setAttribute('aria-pressed', String(index === selectedLevelIndex));
    const details = [];
    if (percent > 0) details.push(`best ${percent} percent`);
    if (totalShards > 0) details.push(`${shards} of ${totalShards} shards`);
    if (medal) details.push(`${medal} medal`);
    const playLabel = activeCampaign.id === 'wool' || activeCampaign.id === 'lava' || activeCampaign.id === 'ice'
      ? `Play ${courseLabel(activeCampaign, index)}`
      : `Play level ${index + 1}`;
    button.setAttribute('aria-label', `${playLabel}: ${item.name}${details.length ? `, ${details.join(', ')}` : ''}`);
    const number = document.createElement('span');
    number.className = 'level-number';
    number.textContent = `LEVEL ${String(index + 1).padStart(2, '0')}`;
    const title = document.createElement('span');
    title.className = 'level-card-title';
    title.textContent = item.name;
    const zone = document.createElement('span');
    zone.className = 'level-card-zone';
    zone.textContent = item.zone;
    // Card footer: a thin <span class="level-card-progress" role="presentation"> bar with an
    // aria-hidden percent, then <span class="level-card-shards">◆ n/total</span> and the medal dot.
    const stats = document.createElement('span');
    stats.className = 'level-card-stats';
    const bar = document.createElement('span');
    bar.className = 'level-card-progress';
    bar.setAttribute('role', 'presentation');
    const fill = document.createElement('i');
    fill.style.width = `${best * 100}%`;
    bar.append(fill);
    const percentLabel = document.createElement('span');
    percentLabel.className = 'level-card-percent';
    percentLabel.textContent = `${percent}%`;
    percentLabel.setAttribute('aria-hidden', 'true');
    stats.append(bar);
    // An untouched course shows the shard pips and an empty bar; a "0%" label on all twenty cards
    // is noise, and the accessible name already omits a zero best.
    if (percent > 0) stats.append(percentLabel);
    if (totalShards > 0) {
      const pips = document.createElement('span');
      pips.className = 'level-card-shards';
      pips.textContent = `◆ ${shards}/${totalShards}`;
      stats.append(pips);
    }
    if (medal) {
      const dot = document.createElement('span');
      dot.className = `level-card-medal ${medal}`;
      dot.setAttribute('aria-hidden', 'true');
      stats.append(dot);
    }
    button.append(number, title, zone, stats);
    button.addEventListener('click', () => { playSfx('tick'); selectLevel(index); });
    list.appendChild(button);
  });
}

function campaignClearedCount(campaign) {
  return campaign.levels.filter((course) => progress.courses[course.id]?.cleared).length;
}

function updateCampaignSwitcher() {
  if (!campaignSwitcher) return;
  let activeTabId = null;
  for (const button of campaignSwitcher.querySelectorAll('.campaign-tab')) {
    const campaign = campaigns.find((item) => item.id === button.dataset.campaignId);
    if (!campaign) continue;
    const selected = campaign === activeCampaign;
    button.setAttribute('aria-selected', String(selected));
    button.removeAttribute('aria-pressed');
    // Roving tabindex: only the selected campaign is a Tab stop; arrow keys move between tabs.
    button.tabIndex = selected ? 0 : -1;
    if (selected) activeTabId = button.id;
    const count = button.querySelector('.campaign-tab-count');
    if (count) count.textContent = `${campaignClearedCount(campaign)} / ${campaign.levels.length}`;
  }
  const panel = document.querySelector('#level-list');
  if (panel && activeTabId) panel.setAttribute('aria-labelledby', activeTabId);
}

function switchCampaign(id) {
  const next = campaigns.find((campaign) => campaign.id === id);
  if (!next || next === activeCampaign) return;
  activeCampaign = next;
  activeLevels = next.levels;
  const index = Math.min(lastPlayedByCampaign[next.id] ?? 0, activeLevels.length - 1);
  selectLevel(index);
  renderLevelCards();
  updateCampaignSwitcher();
}

function syncFullscreenUI() {
  const nativeFullscreen = document.fullscreenElement === gameWrap || document.webkitFullscreenElement === gameWrap;
  const isFullscreen = nativeFullscreen || pseudoFullscreen;
  gameWrap.classList.toggle('fullscreen-mode', isFullscreen);
  document.body.classList.toggle('fullscreen-active', isFullscreen);
  fullscreenButton.textContent = isFullscreen ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
  fullscreenButton.setAttribute('aria-pressed', String(isFullscreen));
  requestAnimationFrame(resize);
}

async function toggleFullscreen() {
  const nativeFullscreen = document.fullscreenElement === gameWrap || document.webkitFullscreenElement === gameWrap;
  if (nativeFullscreen) {
    const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
    if (exitFullscreen) {
      try { await exitFullscreen.call(document); } catch { /* Browser already exited fullscreen. */ }
    }
    return;
  }
  if (pseudoFullscreen) {
    pseudoFullscreen = false;
    syncFullscreenUI();
    return;
  }
  try {
    const requestFullscreen = gameWrap.requestFullscreen || gameWrap.webkitRequestFullscreen;
    if (!requestFullscreen) throw new Error('Fullscreen API unavailable');
    await requestFullscreen.call(gameWrap, { navigationUI: 'hide' });
  } catch {
    pseudoFullscreen = true;
    syncFullscreenUI();
  }
}

function toggleMusic() {
  musicEnabled = !musicEnabled;
  musicButton.textContent = musicEnabled ? 'MUSIC ON' : 'MUSIC OFF';
  musicButton.setAttribute('aria-pressed', String(musicEnabled));
  if (musicEnabled) ensureSfx();
  sfxEngine?.setEnabled(musicEnabled);
  if (musicEnabled && running) musicEngine.start(level.music).catch((error) => console.warn('Music could not start.', error));
  else if (!musicEnabled) void musicEngine.stop();
}

playButton.addEventListener('click', () => {
  if (started || running || dead || completed) reset();
  start().catch(reportStartFailure);
});
pauseButton.addEventListener('click', togglePause);
gameWrap.addEventListener('pointerdown', (event) => {
  if (event.target.closest('button, a, input, select, textarea')) return;
  event.preventDefault();
  jump();
});
document.addEventListener('keydown', (event) => {
  const interactiveTarget = event.target instanceof Element
    && event.target.closest('button, a, input, select, textarea, [contenteditable="true"]');
  const gameFocused = gameWrap.contains(document.activeElement);
  if (event.key === 'Escape' && pseudoFullscreen) {
    pseudoFullscreen = false;
    syncFullscreenUI();
    return;
  }
  if (event.code === 'KeyP') {
    if (interactiveTarget || (!running && !gameFocused)) return;
    event.preventDefault();
    if (!event.repeat) togglePause();
    return;
  }
  if (!shouldHandleGameplayKey({
    code: event.code,
    repeat: event.repeat,
    running,
    gameFocused,
    interactiveTarget,
  })) return;
  event.preventDefault();
  if (!shouldAcceptJumpInput(event.repeat)) return;
  if (isGamePaused({ started, running, dead, completed })) {
    start().catch(reportStartFailure);
    return;
  }
  jump();
});
fullscreenButton.addEventListener('click', () => { void toggleFullscreen(); });
musicButton.addEventListener('click', toggleMusic);
nextLevelButton.addEventListener('click', advanceAfterClear);
campaignSwitcher?.addEventListener('click', (event) => {
  const button = event.target.closest('.campaign-tab');
  if (button) {
    playSfx('tick');
    switchCampaign(button.dataset.campaignId);
  }
});
campaignSwitcher?.addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const buttons = [...campaignSwitcher.querySelectorAll('.campaign-tab')];
  if (!buttons.length) return;
  event.preventDefault();
  const current = Math.max(0, buttons.indexOf(document.activeElement));
  let next = current;
  if (event.key === 'ArrowLeft') next = (current - 1 + buttons.length) % buttons.length;
  if (event.key === 'ArrowRight') next = (current + 1) % buttons.length;
  if (event.key === 'Home') next = 0;
  if (event.key === 'End') next = buttons.length - 1;
  buttons[next].focus();
  switchCampaign(buttons[next].dataset.campaignId);
});
document.addEventListener('fullscreenchange', syncFullscreenUI);
document.addEventListener('webkitfullscreenchange', syncFullscreenUI);
gameWrap.addEventListener('fullscreenerror', () => {
  pseudoFullscreen = true;
  syncFullscreenUI();
});
window.addEventListener('resize', resize);
if (import.meta.env.DEV) {
  // Dev-only handles for the browser checks: reading state is not enough when a delegated
  // listener swallows an exception, so expose the functions the handlers call.
  window.__dashInternals = { switchCampaign, selectLevel, playSfx, campaigns: () => campaigns };
  window.__enriqueDashDebug = () => ({
    levelId: level.id,
    distance,
    carry,
    slipped,
    // Dev-only probe: what the pickup test sees for the shards closest to the runner.
    nearShards: collectibles
      .filter((shard) => Math.abs(shard.center - player.position.x) < 2.5)
      .map((shard) => ({
        at: +shard.center.toFixed(2),
        height: shard.height,
        playerHeight: +(player.position.y - laneY).toFixed(2),
        contact: isCollectibleContact(player.position.x, shard.center, player.position.y - laneY, shard.height),
      })),
    running,
    paused: isGamePaused({ started, running, dead, completed }),
    dead,
    started,
    simulationTime,
    renderLoopActive: raf != null,
    frameCost: { update: +frameCost.update.toFixed(2), animation: +frameCost.animation.toFixed(2), render: +frameCost.render.toFixed(2) },
    // Dev-only: GPU-side counts. A growing geometry/material total across course loads is a leak.
    rendererInfo: renderer ? { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length ?? 0, calls: renderer.info.render.calls } : null,
    featureCounts: {
      obstacles: obstacles.length,
      gaps: gaps.length,
      platforms: platforms.length,
      portals: portals.length,
      enemies: enemies.length,
      collectibles: collectibles.length,
      surfacePatches: surfacePatches.length,
      finishGates: finishGates.length,
      checkpointFlags: checkpointFlags.length,
      sceneryObjects: sceneryObjects.length,
      pomPoms: pomPoms.length,
    },
    checkpoint: {
      distance: checkpointDistance,
      passed: checkpointPassed,
      attemptStart,
    },
    featureCenters: {
      obstacles: obstacles.map(({ center }) => center),
      gaps: gaps.map(({ center, width }) => ({ center, width })),
      platforms: platforms.map(({ center, width }) => ({ center, width })),
      portals: portals.map(({ center }) => center),
      enemies: enemies.map(({ center }) => center),
      collectibles: collectibles.map(({ center }) => center),
      surfacePatches: surfacePatches.map(({ center, width }) => ({ center, width })),
      finishGates: finishGates.map(({ center }) => center),
      checkpointFlags: checkpointFlags.map(({ center }) => center),
      sceneryObjects: sceneryObjects.map(({ center }) => center),
    },
    playerX: player?.position.x ?? null,
    playerY: player?.position.y ?? null,
    verticalVelocity: player?.userData.vy ?? null,
    jumpBufferTimer: player?.userData.jumpBufferTimer ?? null,
    coyoteTimer: player?.userData.coyoteTimer ?? null,
    grounded: player?.userData.grounded ?? false,
    supportY: player?.userData.supportY ?? null,
    lossCue: lossCue ? { src: lossCue.currentSrc || lossCue.src, paused: lossCue.paused, currentTime: lossCue.currentTime, readyState: lossCue.readyState } : null,
    music: {
      state: musicEngine.context?.state ?? null,
      desired: musicEngine.desired,
      timerActive: musicEngine.timer !== null,
      step: musicEngine.step,
    },
    sfx: {
      enabled: sfxEngine?.isEnabled() ?? false,
      state: sfxContext?.state ?? null,
      voices: sfxEngine?.activeVoiceCount() ?? 0,
      cues: sfxCueLog.slice(),
    },
    particles: {
      capacity: particlePool?.capacity ?? 0,
      active: particlePool?.activeCount() ?? 0,
      rings: particlePool?.ringCount() ?? 0,
    },
    lava: {
      embers: lavaEmbers.length,
      gapIntensity: gaps.find(({ lavaMaterial }) => lavaMaterial)?.lavaMaterial?.emissiveIntensity ?? null,
    },
    shardStreak,
  });
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (running) pauseGame();
    else stopRenderLoop();
    stopOneShot(lossCue);
    return;
  }
  if ((dead || completed) && !graphicsUnavailable) startRenderLoop();
});
document.querySelector('#version-label').textContent = `v${packageInfo.version}`;
document.querySelector('#footer-version').textContent = `VERSION ${packageInfo.version}`;
document.querySelector('#game-version').textContent = `v${packageInfo.version}`;
musicButton.setAttribute('aria-pressed', String(musicEnabled));
syncPauseButton();
renderLevelCards();
updateCampaignSwitcher();
updateLevelHeading();
// A restored ice course shows the same one-sentence rule the ready overlay will show when the
// player selects it, without changing the initial title or starting anything.
const initialIceRule = iceOnboardingRule();
if (initialIceRule) setOverlayInstructions(overlay.querySelector('p').textContent, initialIceRule);
if (levelValidationError) {
  showOverlay('Course data error', levelValidationError.message);
  playButton.disabled = true;
}
window.addEventListener('pagehide', (event) => {
  if (running) pauseGame();
  else stopRenderLoop();
  stopOneShot(lossCue);
  if (!event.persisted) {
    clearTimeout(damageTimer);
    particlePool?.dispose();
    particlePool = null;
    sfxEngine?.dispose();
    sfxEngine = null;
    if (sfxContext && typeof sfxContext.close === 'function') {
      try {
        void sfxContext.close().catch(() => {});
      } catch {
        // A context may already be closed when the page is going away.
      }
    }
    sfxContext = null;
    resizeObserver?.disconnect();
    renderer?.dispose();
    atlasTexture?.dispose();
  }
  void musicEngine.stop();
});
