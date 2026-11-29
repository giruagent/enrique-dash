// Accessibility rules that the game can enforce in code instead of in a design document.
// Non-text UI (enemies, hazards, shards, portals) must clear WCAG 1.4.11's 3:1 against the surface
// it sits on; text must clear 4.5:1. The palettes below are the single source of truth: the renderer
// reads them, and the tests assert them, so "the enemy is invisible on the dark course" cannot ship
// again without a red test.

export function relativeLuminance(hex) {
  const channels = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(a, b) {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export const NON_TEXT_MINIMUM = 3;
export const TEXT_MINIMUM = 4.5;

// Every enemy keeps its silhouette and its collision profile; only the paint changes. The body has
// to carry the shape against the lane, and the rim carries it in shadow, so each pair is checked
// against both.
const CORE_ENEMY_VISUALS = Object.freeze({
  crawler: Object.freeze({ body: 0x9FB0C4, rim: 0xF2F7FF }),
  drone: Object.freeze({ body: 0xA8BAD0, rim: 0xF2F7FF }),
});

// Wool Road walks on its own warm lane, so it gets its own reviewed bodies.
const WOOL_ENEMY_VISUALS = Object.freeze({
  beetle: Object.freeze({ body: 0xA8BC96, rim: 0xFFF3C4 }),
  bunny: Object.freeze({ body: 0xD6B8B0, rim: 0xFFF0E0 }),
  moth: Object.freeze({ body: 0xC6B4E4, rim: 0xF6EEFF }),
});

// Lava Road is warm: the cinder family only reads on the charred lane. The neutral walkers and
// flyers are included because a later lava course may borrow the shared profiles.
const LAVA_ENEMY_VISUALS = Object.freeze({
  crawler: CORE_ENEMY_VISUALS.crawler,
  drone: CORE_ENEMY_VISUALS.drone,
  beetle: WOOL_ENEMY_VISUALS.beetle,
  cinder: Object.freeze({ body: 0x9C5A3A, rim: 0xFFC24A }),
  'magma-hound': Object.freeze({ body: 0xA8642F, rim: 0xFFD27A }),
  'ember-moth': Object.freeze({ body: 0xD9A377, rim: 0xFFE066 }),
  'spark-hopper': Object.freeze({ body: 0xFFB03A, rim: 0xFFF0B8 }),
});

// Ice Road is measured against #1B3247. The warm lava bodies score 1.96:1 here, which is why a
// single global enemy palette cannot ship: these six are the cold counterparts.
const ICE_ENEMY_VISUALS = Object.freeze({
  'snow-owl': Object.freeze({ body: 0xF2F7FF, rim: 0xFFFFFF }),      // 12.25:1
  'snowman-brute': Object.freeze({ body: 0xE8F6FF, rim: 0xFFFFFF }), // 11.96:1
  'crystal-wisp': Object.freeze({ body: 0xFFD9F0, rim: 0xFFF5FB }),  // 10.31:1
  'penguin-sentry': Object.freeze({ body: 0xC9E4F5, rim: 0xFFFFFF }), // 9.98:1
  'frost-slime': Object.freeze({ body: 0x8FE3D0, rim: 0xE9FFF9 }),   // 8.83:1
  'icicle-bat': Object.freeze({ body: 0xB9A6E8, rim: 0xEFE8FF }),    // 6.08:1
});

export const ENEMY_VISUALS_BY_CAMPAIGN = Object.freeze({
  core: CORE_ENEMY_VISUALS,
  wool: WOOL_ENEMY_VISUALS,
  lava: LAVA_ENEMY_VISUALS,
  ice: ICE_ENEMY_VISUALS,
});

// The legacy union stays exported so the renderer keeps working as a fallback and the existing
// "every type has a palette" guarantee remains true. New code asks for one campaign's set.
export const ENEMY_VISUALS = Object.freeze({
  ...CORE_ENEMY_VISUALS,
  ...WOOL_ENEMY_VISUALS,
  ...LAVA_ENEMY_VISUALS,
  ...ICE_ENEMY_VISUALS,
});

// A course's own campaign is authoritative: an ice body can never be painted from the lava set.
export function enemyVisuals(type, campaign = 'core') {
  const set = ENEMY_VISUALS_BY_CAMPAIGN[campaign] ?? CORE_ENEMY_VISUALS;
  return set[type] ?? ENEMY_VISUALS[type];
}

// The surface each enemy is painted against: the course lane, not the sky.
export function laneForLevel(level) {
  return level?.palette?.lane ?? level?.floor ?? 0x10162a;
}

/**
 * Everything that must stay legible on a course, measured against its lane.
 * @returns {{ok: boolean, failures: string[]}}
 */
export function auditCourse(level, { enemyTypes = [], campaign = level?.campaign ?? 'core' } = {}) {
  const lane = laneForLevel(level);
  const failures = [];
  const check = (label, colour, minimum) => {
    const ratio = contrastRatio(colour, lane);
    if (ratio < minimum) {
      failures.push(`${label} ${colour.toString(16)} on lane ${lane.toString(16)} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`);
    }
  };
  check('hazard', level?.palette?.hazard ?? 0xff3b57, NON_TEXT_MINIMUM);
  check('shard', 0xffe066, NON_TEXT_MINIMUM);
  for (const type of enemyTypes) {
    const visuals = enemyVisuals(type, campaign);
    if (!visuals) {
      failures.push(`enemy ${type} has no accessible palette in the ${campaign} campaign`);
      continue;
    }
    check(`enemy ${type} body`, visuals.body, NON_TEXT_MINIMUM);
    check(`enemy ${type} rim`, visuals.rim, NON_TEXT_MINIMUM);
  }
  return { ok: failures.length === 0, failures };
}
