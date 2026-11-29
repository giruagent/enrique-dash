import { beatWindows, jumpApexHeight } from '../tools/level-physics.mjs';

// Shared empty options record: a default `{}` would allocate on every call, and these helpers are
// called once per feature per frame.
const EMPTY_OPTIONS = Object.freeze({});

export function isObstacleCollision(playerX, obstacleX, jumpHeight, options = EMPTY_OPTIONS) {
  const { horizontalRadius = .72, clearanceHeight = .95, verticalForgiveness = 0 } = options;
  const effectiveClearance = Math.max(0, clearanceHeight - verticalForgiveness);
  return Math.abs(obstacleX - playerX) < horizontalRadius && jumpHeight < effectiveClearance;
}

export function levelProgressPercent(distance, length) {
  if (!Number.isFinite(length) || length <= 0) return 0;
  return Math.max(0, Math.min(100, (distance / length) * 100));
}

export const PROGRESS_VERSION = 2;

const clampFraction = (value) => (
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
);

const clampShards = (value) => (
  Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
);

export function emptyProgress() {
  return { version: PROGRESS_VERSION, courses: {} };
}

// Storage is untrusted: anything may be there. Accept the current object, the old array of
// completed ids, or junk, and always return a fresh normalized v2 object.
export function parseProgress(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return emptyProgress();
    }
  }
  if (Array.isArray(data)) {
    const courses = {};
    for (const id of data) {
      if (typeof id === 'string' && id.length > 0) courses[id] = { cleared: true };
    }
    return { version: PROGRESS_VERSION, courses };
  }
  if (!data || typeof data !== 'object') return emptyProgress();
  const courses = {};
  const stored = data.courses;
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
    for (const [id, entry] of Object.entries(stored)) {
      if (!id || !entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      courses[id] = {
        best: clampFraction(entry.best),
        shards: clampShards(entry.shards),
        cleared: entry.cleared === true,
      };
      // Gold is earned once and never taken away; keep the flag only when it is set so old
      // saves (and the existing shape) stay byte-for-byte compatible.
      if (entry.noCheckpoint === true) courses[id].noCheckpoint = true;
    }
  }
  return { version: PROGRESS_VERSION, courses };
}

// The remembered course is a preference, not progress. The catalogue is authoritatively passed in:
// an unknown campaign is ignored, and a course id that no longer exists falls back to course one.
// Keeping the storage value as stable course ids means a reordered catalogue can never select the
// wrong course; `parseLastPlayed` converts the validated ids back to indices for the selector.
export const LAST_PLAYED_VERSION = 1;

export function parseLastPlayed(raw, catalog = []) {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const stored = data.courses && typeof data.courses === 'object' && !Array.isArray(data.courses)
    ? data.courses
    : data;
  const result = {};
  for (const campaign of Array.isArray(catalog) ? catalog : []) {
    if (!campaign || typeof campaign.id !== 'string' || !Array.isArray(campaign.levels)) continue;
    const courseId = stored[campaign.id];
    if (typeof courseId !== 'string') continue;
    const index = campaign.levels.findIndex((course) => course?.id === courseId);
    if (index >= 0) result[campaign.id] = index;
  }
  return result;
}

export function serializeLastPlayed(lastPlayed, catalog = []) {
  const courses = {};
  for (const campaign of Array.isArray(catalog) ? catalog : []) {
    if (!campaign || typeof campaign.id !== 'string' || !Array.isArray(campaign.levels)) continue;
    const index = lastPlayed?.[campaign.id];
    const courseId = Number.isInteger(index) ? campaign.levels[index]?.id : null;
    if (typeof courseId === 'string') courses[campaign.id] = courseId;
  }
  return { version: LAST_PLAYED_VERSION, courses };
}

// Ice Road teaches its one new rule on the ready overlay until the child has cleared a course in
// that campaign. The progress shape is read exactly as medals read it: `cleared` must be true.
export const ICE_ONBOARDING_COPY = 'Ice makes you slide. Jump from the ice to fly farther.';

export function shouldShowIceOnboarding(level, progress, iceLevels = []) {
  if (level?.campaign !== 'ice') return false;
  const courses = progress && typeof progress === 'object' ? progress.courses : null;
  if (!courses || typeof courses !== 'object') return true;
  return !iceLevels.some((course) => courses[course.id]?.cleared === true);
}

// Runs only get better: the best distance, the shard count, the clear flag and the gold flag
// never regress. A clear that did not touch the checkpoint earns gold for good.
// An `interrupted` run (a course switch mid-run) banks its distance and shards, but it is not a
// clear: it must not mark the course cleared and must leave any earned medal exactly as it was.
export function mergeRunProgress(progress, levelId, run = {}) {
  const source = progress && typeof progress === 'object' && progress.courses && typeof progress.courses === 'object'
    ? progress.courses
    : {};
  const current = source[levelId] && typeof source[levelId] === 'object' ? source[levelId] : {};
  const interrupted = run.interrupted === true;
  const entry = {
    best: Math.max(clampFraction(current.best), clampFraction(run.reached)),
    shards: Math.max(clampShards(current.shards), clampShards(run.shards)),
    cleared: current.cleared === true || (interrupted ? false : run.cleared === true),
  };
  if (current.noCheckpoint === true || (!interrupted && entry.cleared && run.usedCheckpoint !== true)) {
    entry.noCheckpoint = true;
  }
  return {
    ...(progress && typeof progress === 'object' ? progress : {}),
    version: PROGRESS_VERSION,
    courses: { ...source, [levelId]: entry },
  };
}

// Gold beats silver, silver beats bronze. A course without a checkpoint still earns gold: a
// clear never used one.
export function courseMedal(entry, level) {
  if (!entry || entry.cleared !== true) return null;
  if (entry.noCheckpoint === true) return 'gold';
  const totalShards = Array.isArray(level?.collectibles) ? level.collectibles.length : 0;
  if (totalShards > 0 && clampShards(entry.shards) >= totalShards) return 'silver';
  return 'bronze';
}

// The finish gate is authored at the same course distance as the run-ending check, so the
// player reaches it exactly when `distance` reaches `level.length`.
export function finishGateDistance(level) {
  return level.length;
}

export const checkpointTuning = Object.freeze({
  minimumLength: 120,
  windowStart: .30,
  windowEnd: .70,
  // Clear track measured in TIME, not distance: what matters after a respawn is how long the
  // player has before the next beat, and how far behind the previous one. A distance measured
  // in jump reaches made the pocket unusably wide and every long course fell back to null.
  beforeSeconds: .75,
  behindSeconds: .35,
});


// Deterministic: scan outwards from the midpoint in half-unit steps and take the first clear
// distance inside the authored window. Returns null when the course has no room for a flag.
export function safeCheckpointDistance(level) {
  const length = level?.length;
  // Wool Road courses are deliberately shorter than the core campaign's 120-unit floor. A course may
  // opt into an earlier checkpoint with `checkpointMinimumLength`; the default keeps every existing
  // core course exactly as it was.
  const minimumLength = Number.isFinite(level?.checkpointMinimumLength)
    ? level.checkpointMinimumLength
    : checkpointTuning.minimumLength;
  if (!Number.isFinite(length) || length < minimumLength) return null;
  const midpoint = length / 2;
  const earliest = length * checkpointTuning.windowStart;
  const latest = length * checkpointTuning.windowEnd;
  const speed = Number.isFinite(level.speed) && level.speed > 0 ? level.speed : 9;
  const ahead = checkpointTuning.beforeSeconds * speed;
  const behind = checkpointTuning.behindSeconds * speed;
  const beats = beatWindows(level).filter(({ kind }) => kind === 'hazard' || kind === 'gap' || kind === 'enemy');
  const gaps = Array.isArray(level.gaps) ? level.gaps : [];
  const portals = Array.isArray(level.portals) ? level.portals : [];
  // A feature ahead of the flag needs the full reaction window before it; a feature behind only
  // needs enough room that the player does not respawn on top of it.
  const isClear = (distance) => {
    if (distance < earliest || distance > latest) return false;
    const clearOfSpan = (start, end) => {
      if (distance > start - ahead && distance < end + behind) return false;
      return true;
    };
    if (beats.some(({ start, end }) => !clearOfSpan(start, end))) return false;
    if (gaps.some(({ at, width }) => !clearOfSpan(at, at + width))) return false;
    if (portals.some(({ at }) => !clearOfSpan(at, at))) return false;
    return true;
  };
  const radius = Math.max(midpoint - earliest, latest - midpoint);
  for (let offset = 0; offset <= radius + 1e-9; offset += .5) {
    const candidates = offset === 0 ? [midpoint] : [midpoint - offset, midpoint + offset];
    for (const distance of candidates) {
      if (isClear(distance)) return distance;
    }
  }
  return null;
}

export const platformTuning = Object.freeze({ maxStepHeight: .6, landingTolerance: .08 });

export const motionTuning = Object.freeze({
  gravity: 27,
  fallGravityMultiplier: 1.45,
  fallLimit: 1.65,
  groundSnapTolerance: .05,
  groundLostThreshold: .05,
  landingTolerance: platformTuning.landingTolerance,
  // A plush pad relaunches instead of holding: 8.4 ** 2 / (2 * 27) ~= 1.31 units above the
  // cushion, about 0.59 s of extra air. The step clamps it under the normal jump so a pad can
  // never out-jump the runner's own jump.
  bounceVelocity: 8.4,
  // Ice Road: the road can add carry on top of the authored speed. It is capped at 14 % of the
  // current speed, builds at 3.2 u/s² and bleeds off at 5 u/s². The resting band is what the HUD
  // and the spray read, so a rounding crumb never flashes the SLIP chip.
  slip: Object.freeze({ gain: .14, rampUp: 3.2, rampDown: 5, resting: .02 }),
});

// Asymmetric gravity: a brisk rise, then a faster fall. The multiplier is chosen
// from the vertical velocity at the start of the step, so a jump that crosses
// its apex inside one step changes regime only on the next step.
export function gravityForStep(velocityY, gravityMultiplier = 1) {
  const base = velocityY > 0
    ? motionTuning.gravity
    : motionTuning.gravity * motionTuning.fallGravityMultiplier;
  return base * gravityMultiplier;
}

// Returns the surface the player should step up onto, or null.
export function findStepSurface(playerX, playerY, grounded, baseHeight, platforms, maxStepHeight = platformTuning.maxStepHeight) {
  if (!grounded) return null;
  let stepSurface = null;
  for (const { center, width, height, currentHeight } of platforms) {
    if (Math.abs(playerX - center) > width / 2) continue;
    const surface = baseHeight + (currentHeight ?? height);
    if (surface <= playerY || surface - playerY > maxStepHeight) continue;
    if (stepSurface === null || surface > stepSurface) stepSurface = surface;
  }
  return stepSurface;
}

// Layered support: highest platform surface at or below the feet, else the ground,
// else null when the player is over a gap.
export function getTrackSupportHeight(playerX, playerY, baseHeight, gaps, platforms, tolerance = .05) {
  let supportHeight = null;
  for (const { center, width, height, currentHeight } of platforms) {
    if (Math.abs(playerX - center) > width / 2) continue;
    const surface = baseHeight + (currentHeight ?? height);
    if (surface > playerY + tolerance) continue;
    if (supportHeight === null || surface > supportHeight) supportHeight = surface;
  }
  if (supportHeight !== null) return supportHeight;
  for (const { center, width } of gaps) {
    if (Math.abs(playerX - center) <= width / 2) return null;
  }
  return baseHeight;
}

// The surface the runner is actually standing on is a bounce pad. Checking against the resolved
// support height (rather than "any pad under the feet") keeps a pad under a higher platform from
// launching a runner who is standing on that higher platform.
const bounceSurfaceScratch = { surface: 0, soft: false, velocity: 0 };
function bounceSurfaceAt(playerX, supportHeight, baseHeight, platforms) {
  if (supportHeight === null) return null;
  for (const platform of platforms) {
    if (platform.kind !== 'bounce') continue;
    if (Math.abs(playerX - platform.center) > platform.width / 2) continue;
    const surface = baseHeight + (platform.currentHeight ?? platform.height);
    if (Math.abs(surface - supportHeight) <= motionTuning.landingTolerance) {
      bounceSurfaceScratch.surface = surface;
      bounceSurfaceScratch.soft = platform.soft === true;
      bounceSurfaceScratch.velocity = platform.soft === true
        ? motionTuning.snowdriftVelocity
        : motionTuning.bounceVelocity;
      return bounceSurfaceScratch;
    }
  }
  return null;
}

export const portalEffects = Object.freeze({
  spring: Object.freeze({ jumpVelocity: 10.8 }),
  dash: Object.freeze({ speedMultiplier: 1.24, duration: 2.2 }),
  float: Object.freeze({ gravityMultiplier: .58, duration: 2.8 }),
  shield: Object.freeze({ shieldCharges: 1 }),
  phase: Object.freeze({ duration: 2.4 }),
});

export const portalCopy = Object.freeze({
  spring: Object.freeze({ name: 'SPRING', effect: 'HIGHER JUMP', announcement: 'Spring: higher jump.' }),
  dash: Object.freeze({ name: 'DASH', effect: 'FASTER FOR 2 s', announcement: 'Dash: faster for two seconds.' }),
  float: Object.freeze({ name: 'FLOAT', effect: 'LOW GRAVITY', announcement: 'Float: low gravity.' }),
  shield: Object.freeze({ name: 'SHIELD', effect: 'BLOCKS ONE HIT', announcement: 'Shield: blocks one hit.' }),
  phase: Object.freeze({ name: 'PHASE', effect: 'PASS THROUGH', announcement: 'Phase: pass through hazards.' }),
});

export function portalLabel(type) {
  return Object.hasOwn(portalCopy, type) ? portalCopy[type] : portalCopy.phase;
}

export const effectCopy = Object.freeze({
  dash: Object.freeze({ name: 'DASH', color: 0x52eaff }),
  float: Object.freeze({ name: 'FLOAT', color: 0xb884ff }),
  phase: Object.freeze({ name: 'PHASE', color: 0xff6fe0 }),
  shield: Object.freeze({ name: 'SHIELD', color: 0x6c9dff }),
});

const effectTimers = Object.freeze({
  dash: 'dashTimer',
  float: 'gravityTimer',
  phase: 'phaseTimer',
});

const effectTotals = Object.freeze({
  dash: portalEffects.dash.duration,
  float: portalEffects.float.duration,
  phase: portalEffects.phase.duration,
});

const activeEffectOrder = Object.freeze(['dash', 'float', 'phase']);
// One stable record per HUD slot. Only used when the caller supplies a reusable array, so the
// frame path can rewrite four entries instead of allocating four objects every frame.
const reusableEffectEntries = activeEffectOrder.concat('shield').map((type) => ({
  type,
  remaining: 0,
  total: 0,
  ratio: 0,
  name: effectCopy[type].name,
  color: effectCopy[type].color,
}));

// The HUD reads one stable, ordered list: timed effects first, then the shield charge. A timer
// is live only above zero, so the entry disappears exactly when the effect stops.
//
// `out` is optional and may be reused across frames: the array is emptied and, when supplied,
// filled with stable per-slot records. Without it the result is a fresh array of fresh objects,
// exactly as before, so pure callers and tests keep their own copy.
export function activeEffects(effects, out = null) {
  const reusable = Array.isArray(out);
  const active = reusable ? out : [];
  active.length = 0;
  if (!effects || typeof effects !== 'object') return active;
  let slot = 0;
  for (const type of activeEffectOrder) {
    const remaining = effects[effectTimers[type]];
    if (!Number.isFinite(remaining) || remaining <= 0) continue;
    const total = effectTotals[type];
    const ratio = clampFraction(remaining / total);
    if (reusable) {
      const entry = reusableEffectEntries[slot];
      entry.type = type;
      entry.remaining = remaining;
      entry.total = total;
      entry.ratio = ratio;
      entry.name = effectCopy[type].name;
      entry.color = effectCopy[type].color;
      active.push(entry);
    } else {
      active.push({ type, remaining, total, ratio, ...effectCopy[type] });
    }
    slot++;
  }
  const charges = effects.shieldCharges;
  if (Number.isFinite(charges) && charges > 0) {
    if (reusable) {
      const entry = reusableEffectEntries[slot];
      entry.type = 'shield';
      entry.remaining = charges;
      entry.total = 1;
      entry.ratio = 1;
      entry.name = effectCopy.shield.name;
      entry.color = effectCopy.shield.color;
      active.push(entry);
    } else {
      active.push({ type: 'shield', remaining: charges, total: 1, ratio: 1, ...effectCopy.shield });
    }
  }
  return active;
}

export const jumpTuning = Object.freeze({
  initialVelocity: 10,
  inputBufferSeconds: .14,
  coyoteSeconds: .12,
  obstacleVerticalForgiveness: .08,
  stompMinimumHeight: .82,
  stompUpwardVelocityLimit: .65,
});

export function canConsumeJumpBuffer(grounded, coyoteTime, jumpBufferTime) {
  return jumpBufferTime > 0 && (grounded || coyoteTime > 0);
}

export function isGamePaused({ started = false, running = false, dead = false, completed = false } = {}) {
  return started && !running && !dead && !completed;
}

export function shouldSpawnCourseFeatures(started) {
  return !started;
}

/**
 * A start that resumed after an await is only allowed to commit while its generation token is
 * still the current one. A selection, campaign switch, or newer start invalidates it.
 */
export function shouldAbandonStart(startToken, currentToken) {
  return startToken !== currentToken;
}

/**
 * Decide what an about-to-run start must do to the music engine. `playing` means the engine is
 * actively scheduling the track in `currentTrack`; the caller passes `null` when it is stopped.
 *
 * - Music off: keep it stopped (stop only if it is still playing).
 * - Music on and this level's track is already playing: leave it alone.
 * - Music on with no track or a different track: start this level's track.
 *
 * @returns {{ startMusic:boolean, stopMusic:boolean }}
 */
export function reconcileStartMusic({ enabled = false, playing = false, currentTrack = null, levelTrack = null } = {}) {
  if (!enabled) return { startMusic: false, stopMusic: Boolean(playing) };
  if (!levelTrack) return { startMusic: false, stopMusic: Boolean(playing) };
  return { startMusic: !(playing && currentTrack === levelTrack), stopMusic: false };
}

export function shouldAcceptJumpInput(repeat) {
  return !repeat;
}

export function shouldHandleGameplayKey({ code, repeat, running, gameFocused, interactiveTarget }) {
  return ['Space', 'ArrowUp', 'KeyW'].includes(code)
    && !interactiveTarget
    && Boolean(running || gameFocused);
}

export function mergeJumpRequest(pending, requested) {
  return pending || requested;
}

export function shouldApplyBufferedStartJump(requested, grounded) {
  return requested && grounded;
}

// Optional `out` keeps the airborne step allocation-free. The result shape is unchanged.
export function integrateVerticalMotion(position, velocity, gravity, deltaSeconds, out = null) {
  const next = out ?? { position: 0, velocity: 0 };
  next.position = position + velocity * deltaSeconds - .5 * gravity * deltaSeconds ** 2;
  next.velocity = velocity - gravity * deltaSeconds;
  return next;
}

const stepIntegrationScratch = { position: 0, velocity: 0 };

/**
 * @param {{ x:number, y:number, velocityY:number, grounded:boolean, coyoteTimer:number }} player
 * @param {number} dt
 * @param {{ baseHeight:number, gaps:Array, platforms:Array }} course
 * @param {{ gravityMultiplier?:number }} [options]
 * @param {{ y:number, velocityY:number, grounded:boolean, coyoteTimer:number,
 *           supportY:number, steppedUp:boolean, landed:boolean, fell:boolean, bounced:boolean }} [out]
 *   Optional reusable result record. The returned shape is identical with or without it.
 * @returns {{ y:number, velocityY:number, grounded:boolean, coyoteTimer:number,
 *             supportY:number, steppedUp:boolean, landed:boolean, fell:boolean, bounced:boolean }}
 */
export function stepPlayerMotion(player, dt, course, options = EMPTY_OPTIONS, out = null) {
  let { y, velocityY, grounded, coyoteTimer } = player;
  const { baseHeight, gaps, platforms } = course;
  const wasGrounded = grounded;
  let steppedUp = false;
  let landed = false;

  const stepSurface = findStepSurface(player.x, y, grounded, baseHeight, platforms);
  if (stepSurface !== null) {
    y = stepSurface;
    velocityY = 0;
    grounded = true;
    coyoteTimer = jumpTuning.coyoteSeconds;
    steppedUp = true;
  }
  const supportHeight = getTrackSupportHeight(player.x, y, baseHeight, gaps, platforms);
  const supportY = supportHeight ?? baseHeight;
  const previousY = y;

  if (grounded && supportHeight !== null && y <= supportHeight + motionTuning.groundSnapTolerance) {
    y = supportHeight;
    velocityY = 0;
    coyoteTimer = jumpTuning.coyoteSeconds;
  } else {
    if (wasGrounded && (supportHeight === null || supportHeight < y - motionTuning.groundLostThreshold)) {
      coyoteTimer = jumpTuning.coyoteSeconds;
    }
    if (grounded && (supportHeight === null || supportHeight < y - motionTuning.groundLostThreshold)) grounded = false;
    const gravity = gravityForStep(velocityY, options.gravityMultiplier ?? 1);
    const nextMotion = integrateVerticalMotion(y, velocityY, gravity, dt, stepIntegrationScratch);
    y = nextMotion.position;
    velocityY = nextMotion.velocity;
    if (supportHeight !== null && velocityY <= 0 && y <= supportHeight && previousY >= supportHeight - motionTuning.landingTolerance) {
      y = supportHeight;
      velocityY = 0;
      grounded = true;
      coyoteTimer = jumpTuning.coyoteSeconds;
      landed = true;
    }
  }
  if (supportHeight === null) grounded = false;

  // A bounce pad relaunches from the cushion instead of holding the runner. This lives in the one
  // shared motion step, so the game and the auto-player inherit exactly the same physics. It fires
  // only while support is resolved, which makes a contact idempotent: the very same frame leaves the
  // runner airborne, and the unchanged fall/landing logic decides when the next contact happens.
  let bounced = false;
  if (grounded && bounceSurfaceAt(player.x, supportHeight, baseHeight, platforms) !== null) {
    velocityY = Math.min(motionTuning.bounceVelocity, jumpTuning.initialVelocity);
    grounded = false;
    coyoteTimer = 0;
    bounced = true;
  }

  const result = out ?? {
    y: 0,
    velocityY: 0,
    grounded: false,
    coyoteTimer: 0,
    supportY: 0,
    steppedUp: false,
    landed: false,
    fell: false,
    bounced: false,
  };
  result.y = y;
  result.velocityY = velocityY;
  result.grounded = grounded;
  result.coyoteTimer = coyoteTimer;
  result.supportY = supportY;
  result.steppedUp = steppedUp;
  result.landed = landed;
  result.fell = y < baseHeight - motionTuning.fallLimit;
  result.bounced = bounced;
  return result;
}

// Ice Road's one new verb. `slick` is a list of { at, width } ponds in course distance, the same
// coordinate space as gaps. The carry lives in this shared step, never in the renderer, so the game
// and every tool that calls the same functions inherit one physics.
export function slickAt(x, slick = []) {
  if (!Number.isFinite(x) || !Array.isArray(slick)) return false;
  for (const { at, width } of slick) {
    if (
      Number.isFinite(at)
      && Number.isFinite(width)
      && width > 0
      && x >= at
      && x <= at + width
    ) return true;
  }
  return false;
}

// The carry value this frame is heading for: the cap on slick, zero on grip. It moves toward that
// target at rampUp/rampDown per second and is clamped to [0, speed * gain], so two ponds in a row
// can never stack.
// Is this x on a snowdrift? A drift is a soft snow surface, not a ledge: it does not move the runner
// vertically at all, it only takes the slide away.
export function driftAt(x, drifts = []) {
  if (!Number.isFinite(x) || !Array.isArray(drifts)) return false;
  for (const { at, width } of drifts) {
    if (Number.isFinite(at) && Number.isFinite(width) && width > 0 && x >= at && x <= at + width) return true;
  }
  return false;
}

export function slipTarget({ speed, slick, carry = 0, dt = 0 }) {
  const maximum = Math.max(0, Number.isFinite(speed) ? speed : 0) * motionTuning.slip.gain;
  const current = Math.min(maximum, Math.max(0, Number.isFinite(carry) ? carry : 0));
  const step = Math.max(0, Number.isFinite(dt) ? dt : 0);
  if (slick) return Math.min(maximum, current + motionTuning.slip.rampUp * step);
  return Math.max(0, current - motionTuning.slip.rampDown * step);
}

// Reused by advanceRunner so the per-frame call into slipTarget does not build an argument object.
const slipScratch = { speed: 0, slick: false, carry: 0, dt: 0 };

// The one place horizontal advance happens. On slick and grounded the carry follows slipTarget; in
// the air it is frozen (that is what makes an ice takeoff travel further); with zero carry this is
// bit-identical to x + speed * dt.
//
// `out` is an optional reusable result record, so the frame path can advance without allocating.
export function advanceRunner({ x, speed, carry = 0, slick = [], drifts = [], airborne = false, dt = 0 }, out = null) {
  const base = Number.isFinite(x) ? x : 0;
  const velocity = Number.isFinite(speed) ? speed : 0;
  const step = Number.isFinite(dt) ? dt : 0;
  const currentCarry = Number.isFinite(carry) ? carry : 0;
  // A snowdrift is handled exactly like grip, even in the air: it is the surface that ends a slide.
  let nextCarry;
  if (driftAt(base, drifts)) {
    nextCarry = Math.max(0, currentCarry - motionTuning.slip.rampDown * step);
  } else if (airborne) {
    nextCarry = currentCarry;
  } else {
    slipScratch.speed = velocity;
    slipScratch.slick = slickAt(base, slick);
    slipScratch.carry = currentCarry;
    slipScratch.dt = step;
    nextCarry = slipTarget(slipScratch);
  }
  const result = out ?? { x: 0, carry: 0, slipped: false };
  result.x = base + (velocity + nextCarry) * step;
  result.carry = nextCarry;
  result.slipped = nextCarry > motionTuning.slip.resting;
  return result;
}

const hazardProfiles = Object.freeze({
  spike: Object.freeze({ shape: 'spike', width: 1.14, height: .95, clearanceHeight: .95 }),
  vent: Object.freeze({ shape: 'cylinder', width: .82, height: .82, clearanceHeight: .82 }),
  'solar-panel': Object.freeze({ shape: 'panel', width: 1.2, height: .48, clearanceHeight: .48 }),
  vine: Object.freeze({ shape: 'vine', width: .9, height: 1.05, clearanceHeight: 1.05 }),
  'pixel-block': Object.freeze({ shape: 'block', width: .86, height: .9, clearanceHeight: .9 }),
  'circuit-beam': Object.freeze({ shape: 'beam', width: 1.35, height: .16, offsetY: 1.05, clearanceHeight: 1.15 }),
  'candy-cane': Object.freeze({ shape: 'cane', width: .72, height: 1.05, clearanceHeight: 1.05 }),
  coral: Object.freeze({ shape: 'coral', width: .92, height: .85, clearanceHeight: .85 }),
  'crystal-beam': Object.freeze({ shape: 'beam', width: 1.5, height: .16, offsetY: 1.1, clearanceHeight: 1.2 }),
  'storm-debris': Object.freeze({ shape: 'debris', width: 1.05, height: .9, clearanceHeight: .9 }),
  asteroid: Object.freeze({ shape: 'asteroid', width: 1, height: .86, clearanceHeight: .86 }),
  'moss-stump': Object.freeze({ shape: 'stump', width: .84, height: .72, clearanceHeight: .72 }),
  'gear-fruit': Object.freeze({ shape: 'gear', width: .96, height: .9, clearanceHeight: .9 }),
  'foundry-pipe': Object.freeze({ shape: 'pipe', width: .9, height: .8, clearanceHeight: .8 }),
  'paper-banner': Object.freeze({ shape: 'banner', width: 1.3, height: .22, offsetY: 1.05, clearanceHeight: 1.2 }),
  thorn: Object.freeze({ shape: 'thorn', width: .9, height: 1.1, clearanceHeight: 1.1 }),
  'glass-shard': Object.freeze({ shape: 'shard', width: .92, height: 1.05, clearanceHeight: 1.05 }),
  cloudstone: Object.freeze({ shape: 'block', width: 1.05, height: .78, clearanceHeight: .78 }),
  'magnetic-core': Object.freeze({ shape: 'debris', width: 1.06, height: .92, clearanceHeight: .92 }),
  corona: Object.freeze({ shape: 'corona', width: 1.18, height: .96, clearanceHeight: .96 }),
  // Wool Road skins. Every wool skin copies an existing profile's collision box exactly; the extra
  // shape names are purely visual, so a mixed-style course keeps the same spacing maths as the
  // profile it borrows.
  'yarn-spike': Object.freeze({ shape: 'yarn-spike', width: 1.14, height: .95, clearanceHeight: .95 }),
  'felt-block': Object.freeze({ shape: 'felt-block', width: .86, height: .9, clearanceHeight: .9 }),
  'button-bomb': Object.freeze({ shape: 'button-bomb', width: .82, height: .82, clearanceHeight: .82 }),
  'thread-arch': Object.freeze({ shape: 'thread-arch', width: 1.35, height: .16, offsetY: 1.05, clearanceHeight: 1.15 }),
  // Lava Road skins. These copy the same shipped collision boxes as their wool siblings; the
  // silhouettes are fire, but the spacing maths stays the maths of the profile they borrow.
  'magma-spike': Object.freeze({ shape: 'magma-spike', width: 1.14, height: .95, clearanceHeight: .95 }),
  'obsidian-block': Object.freeze({ shape: 'obsidian-block', width: .86, height: .9, clearanceHeight: .9 }),
  'fire-jet': Object.freeze({ shape: 'fire-jet', width: .82, height: .82, clearanceHeight: .82 }),
  'cinder-beam': Object.freeze({ shape: 'cinder-beam', width: 1.35, height: .16, offsetY: 1.05, clearanceHeight: 1.15 }),
  // Ice Road skins. An icicle fence is an icicle spike in a translucent blue casing; the collision
  // box is the original spike box, so every spacing rule still applies unchanged.
  'icicle-fence': Object.freeze({ shape: 'icicle-fence', width: 1.14, height: .95, clearanceHeight: .95 }),
});

export function getHazardProfile(style = 'spike') {
  return hazardProfiles[style] ?? hazardProfiles.spike;
}

// A group may name its own skin (`[at, count, style]`); otherwise the course's single style
// applies. Collision geometry always comes from the resolved profile.
export function hazardStyleForGroup(level, group) {
  return (Array.isArray(group) ? group[2] : group?.style) ?? level?.hazardStyle ?? 'spike';
}

export function getObstacleProfile(level, group) {
  return getHazardProfile(hazardStyleForGroup(level, group));
}

// The three new silhouettes reuse the two shipped collision profiles exactly. Ground enemies are
// stompable and stand on a .9-wide / .58-tall body; flyers hover at altitude 1.12 on a .72 / .68
// body. Idle animation is visual only and is bounded by these boxes (see enemyTuning).
export const enemyTuning = Object.freeze({
  groundWidth: .9,
  groundHeight: .58,
  flyerWidth: .72,
  flyerHeight: .68,
  flyerAltitude: 1.12,
  // beatWindows already padded a flyer's clearance by .5 over its authored altitude; keeping that
  // constant means a moth is cleared by exactly the same jump as a drone.
  flyerClearancePadding: .5,
  droneBob: .16,
  mothBob: .04,
  mothWingOffset: .05,
  groundBob: .03,
});

const groundEnemy = Object.freeze({
  flyer: false,
  stompable: true,
  width: enemyTuning.groundWidth,
  height: enemyTuning.groundHeight,
  altitude: null,
});
const flyerEnemy = Object.freeze({
  flyer: true,
  stompable: false,
  width: enemyTuning.flyerWidth,
  height: enemyTuning.flyerHeight,
  altitude: enemyTuning.flyerAltitude,
});

export const enemyProfiles = Object.freeze({
  crawler: groundEnemy,
  beetle: groundEnemy,
  bunny: groundEnemy,
  drone: flyerEnemy,
  moth: flyerEnemy,
  cinder: groundEnemy,
  'magma-hound': groundEnemy,
  'ember-moth': flyerEnemy,
  // A flame that hops in place: same ground body as a cinder, so the verifier sees nothing new.
  'spark-hopper': groundEnemy,
  // Ice Road silhouettes borrow the same shipped collision profiles. The owl and the bat fly, the
  // slime, penguin and snowman walk, and the wisp uses the ember-moth's flight box.
  'snow-owl': flyerEnemy,
  'icicle-bat': flyerEnemy,
  'frost-slime': groundEnemy,
  'penguin-sentry': groundEnemy,
  'snowman-brute': groundEnemy,
  'crystal-wisp': flyerEnemy,
});

export function getEnemyProfile(type = 'crawler') {
  return enemyProfiles[type] ?? enemyProfiles.crawler;
}

export function isStompableEnemy(type) {
  return getEnemyProfile(type).stompable;
}

/**
 * Half the world width the camera can see at a given depth. The renderer uses it to decide when a
 * feature has truly left the screen; culling on a fixed world coordinate made objects vanish while
 * they were still a third of the screen ahead of the runner.
 */
export function visibleHalfWidth({ fovDegrees = 48, aspect = 1, distance = 16 } = {}) {
  const halfVertical = Math.tan((Math.max(1, fovDegrees) * Math.PI) / 360) * Math.max(.1, distance);
  return halfVertical * Math.max(.1, aspect);
}

export function shouldStompEnemy(
  playerHeight,
  velocityY,
  minimumHeight = jumpTuning.stompMinimumHeight,
  upwardVelocityLimit = jumpTuning.stompUpwardVelocityLimit,
) {
  return velocityY <= upwardVelocityLimit && playerHeight >= minimumHeight;
}

// A shard is a reward, not a challenge: a near-miss that clearly touches the runner should count.
// The body is modelled as a box from the feet up (`bodyHeight`), and the shard as a point with a
// slack on both ends, so an apex shard is still out of reach from the ground but is collected as
// soon as the feet are inside the arc instead of demanding a pixel-perfect apex.
export function isCollectibleContact(playerX, collectibleX, playerHeight, collectibleHeight, options = EMPTY_OPTIONS) {
  const {
    horizontalRadius = .9,
    // The pickup is a volume around the runner, not a point on their feet: the body reaches 1.35 and
    // the window opens .75 further, so a shard floating at head height or on a jump arc is taken
    // whether the player runs through it or leaps over it. Shards used to sit above the reachable
    // band, which read as "it did not collect unless I jumped".
    bodyHeight = 1.35,
    verticalSlack = .75,
  } = options;
  if (
    !Number.isFinite(playerX)
    || !Number.isFinite(collectibleX)
    || !Number.isFinite(playerHeight)
    || !Number.isFinite(collectibleHeight)
  ) return false;
  if (Math.abs(playerX - collectibleX) > horizontalRadius) return false;
  return collectibleHeight >= playerHeight - verticalSlack
    && collectibleHeight <= playerHeight + bodyHeight + verticalSlack;
}
