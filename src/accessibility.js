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
export const ENEMY_VISUALS = Object.freeze({
  // Bodies were picked against every lane in the game (21 distinct surfaces): each one clears 3:1 on
  // the darkest and the lightest, with the rim brighter still for the silhouette in shadow.
  crawler: { body: 0x9FB0C4, rim: 0xF2F7FF },
  drone: { body: 0xA8BAD0, rim: 0xF2F7FF },
  beetle: { body: 0xA8BC96, rim: 0xFFF3C4 },
  bunny: { body: 0xD6B8B0, rim: 0xFFF0E0 },
  moth: { body: 0xC6B4E4, rim: 0xF6EEFF },
  cinder: { body: 0x9C5A3A, rim: 0xFFC24A },
  'magma-hound': { body: 0xA8642F, rim: 0xFFD27A },
  'ember-moth': { body: 0xD9A377, rim: 0xFFE066 },
  'spark-hopper': { body: 0xFFB03A, rim: 0xFFF0B8 },
});

// The surface each enemy is painted against: the course lane, not the sky.
export function laneForLevel(level) {
  return level?.palette?.lane ?? level?.floor ?? 0x10162a;
}

/**
 * Everything that must stay legible on a course, measured against its lane.
 * @returns {{ok: boolean, failures: string[]}}
 */
export function auditCourse(level, { enemyTypes = [] } = {}) {
  const lane = laneForLevel(level);
  const failures = [];
  const check = (label, colour, minimum) => {
    const ratio = contrastRatio(colour, lane);
    if (ratio < minimum) {
      failures.push(`${label} ${colour.toString(16)} on lane ${lane.toString(16)} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`);
    }
  };
  check('hazard', 0xff3b57, NON_TEXT_MINIMUM);
  check('shard', 0xffe066, NON_TEXT_MINIMUM);
  for (const type of enemyTypes) {
    const visuals = ENEMY_VISUALS[type];
    if (!visuals) {
      failures.push(`enemy ${type} has no accessible palette`);
      continue;
    }
    check(`enemy ${type} body`, visuals.body, NON_TEXT_MINIMUM);
    check(`enemy ${type} rim`, visuals.rim, NON_TEXT_MINIMUM);
  }
  return { ok: failures.length === 0, failures };
}
