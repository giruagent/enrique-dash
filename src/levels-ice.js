// Ice Road is a fourth campaign. Its courses carry their palette, scenery and slick surface
// explicitly so an ice course can never inherit another campaign's environment by accident.
import { validateLevels as validateCourseCatalog } from './levels.js';

const pentatonicMajor = [0, 2, 4, 7, 9];
const pentatonicMinor = [0, 3, 5, 7, 10];
const motif = (...steps) => steps;
const emptyCourse = { gaps: [], platforms: [], portals: [], enemies: [], collectibles: [], slick: [], drifts: [] };

export const iceLevels = [
  {
    ...emptyCourse, id: 'ice-01-frostline-pass',
    name: 'Frostline Pass',
    zone: 'FROSTLINE PASS',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 7.9,
    length: 78,
    checkpointMinimumLength: 78,
    environment: 'ice-frostline-pass',
    scenery: 'ice',
    slick: [{ at: 33.8, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: 'An icicle fence run of 3 hazard groups over 3 open gaps, every landing clear.',
    designHook: 'Frostline Pass lays out 3 icicle fence groups, 3 open gaps and 1 shard.',
    hazardStyle: 'icicle-fence',
    obstacles: [[51.64, 1], [67.24, 2]],
    gaps: [{ at: 26.86, width: 2.5 }, { at: 44.24, width: 2.5 }, { at: 59.84, width: 2.5 }],
    platforms: [],
    portals: [],
    enemies: [{ at: 9.48, type: 'frost-slime' }],
    collectibles: [{ at: 8.36, height: 1.85 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 100, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-02-snowdrift-bend',
    name: 'Snowdrift Bend',
    zone: 'FROSTLINE PASS',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 8,
    length: 82,
    checkpointMinimumLength: 78,
    environment: 'ice-snowdrift-bend',
    scenery: 'ice',
    slick: [{ at: 16.6, width: 6 }],
    drifts: [{ at: 23.5, width: 2.8 }],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: 'One pond at 16.6 and the drift right after it at 23.5: you cross the ice sliding and the snow brings you to a stop.',
    designHook: 'Snowdrift Bend teaches the second half of the slide: a pond you run through and a drift 0.9 units later that takes the carry away; 3 gaps, 3 hazard groups and one frost-slime.',
    hazardStyle: 'icicle-fence',
    obstacles: [[42.73, 1], [57.56, 1], [72.4, 1]],
    gaps: [{ at: 27.2, width: 2.5 }, { at: 50.1, width: 2.5 }, { at: 64.94, width: 2.5 }],
    platforms: [],
    portals: [],
    enemies: [{ at: 9.6, type: 'frost-slime' }],
    collectibles: [{ at: 8.48, height: 1.85 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 100, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
];

// The grip-zone invariant is what keeps an ice course honest: every takeoff that has to be precise
// happens on grip, never on the polished surface. The composer enforces it while placing ponds and
// this validator refuses a hand-edited course that breaks it.
export const SLICK_GRIP_CLEARANCE = 3;
export const SLICK_OPENING_GRIP = 12;

export function slickGapClearance(level) {
  let minimum = Infinity;
  for (const slick of level.slick ?? []) {
    for (const gap of level.gaps ?? []) {
      const clearance = slick.at >= gap.at + gap.width
        ? slick.at - (gap.at + gap.width)
        : gap.at - (slick.at + slick.width);
      minimum = Math.min(minimum, clearance);
    }
  }
  return minimum;
}

export function validateLevels(list, { expected = 20 } = {}) {
  const valid = validateCourseCatalog(list, { expected });
  for (const level of list) {
    if (level.campaign !== 'ice') throw new Error(`${level.name} must belong to the ice campaign.`);
    if (level.scenery !== 'ice') throw new Error(`${level.name} must use the ice scenery.`);
    for (const key of ['sky', 'lane', 'accent', 'platform', 'slick']) {
      if (!Number.isInteger(level.palette?.[key])) throw new Error(`${level.name} is missing palette.${key}.`);
    }
    if (!Array.isArray(level.slick) || level.slick.length === 0) throw new Error(`${level.name} needs at least one slick segment.`);
    for (const slick of level.slick) {
      if (!Number.isFinite(slick.at) || !Number.isFinite(slick.width) || slick.width <= 0) {
        throw new Error(`${level.name} has an invalid slick segment.`);
      }
      if (slick.at < SLICK_OPENING_GRIP) {
        throw new Error(`${level.name} starts ice at ${slick.at}; the first ${SLICK_OPENING_GRIP} units must be grip.`);
      }
      if (slick.at + slick.width > level.length - 2) {
        throw new Error(`${level.name} lets the ice run into the finish.`);
      }
    }
    if (slickGapClearance(level) < SLICK_GRIP_CLEARANCE) {
      throw new Error(`${level.name} puts slick within ${SLICK_GRIP_CLEARANCE} units of a gap edge.`);
    }
  }
  return valid;
}
