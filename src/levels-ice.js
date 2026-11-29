// Ice Road is a fourth campaign. Its courses carry their palette, scenery and slick surface
// explicitly so an ice course can never inherit another campaign's environment by accident.
import { getEnemyProfile, getObstacleProfile } from './game-logic.js';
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
    enemies: [{ at: 9.6, type: 'penguin-sentry' }],
    collectibles: [{ at: 8.48, height: 1.85 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 100, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-03-rime-ridge',
    name: 'Rime Ridge',
    zone: 'FROSTLINE PASS',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 8.1,
    length: 86,
    checkpointMinimumLength: 78,
    environment: 'ice-rime-ridge',
    scenery: 'ice',
    slick: [{ at: 20.73, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: 'A 5.8-unit gap at 26.73 with the pond ending on its edge: the grip jump falls 5.49 short, only the carry reaches 6.26.',
    designHook: 'Rime Ridge is the first course where the ice is the answer: the wide gap at 26.73 is deliberately wider than the grip reach, and the pond is laid right up to the takeoff edge.',
    hazardStyle: 'icicle-fence',
    obstacles: [[46.94, 1], [64.49, 1], [79.48, 1]],
    gaps: [{ at: 26.73, width: 5.7, carry: true }, { at: 56.97, width: 2.5 }, { at: 71.96, width: 2.5 }],
    platforms: [],
    portals: [],
    enemies: [{ at: 9.72, type: 'snowman-brute' }],
    collectibles: [{ at: 8.6, height: 1.85 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 104, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-04-sleet-steps',
    name: 'Sleet Steps',
    zone: 'FROSTLINE PASS',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 8.2,
    length: 84,
    checkpointMinimumLength: 78,
    environment: 'ice-sleet-steps',
    scenery: 'ice',
    slick: [{ at: 40.03, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '7 inputs over 84 units at 8.2: 3 hazard groups, 3 gaps, 1 enemy, a pond at 40.03, 1 shard.',
    designHook: 'Sleet Steps runs 0.68 inputs per second: the frost-slime give the ice world its fauna.',
    hazardStyle: 'icicle-fence',
    obstacles: [[34.64, 1], [59.02, 1], [74.16, 1]],
    gaps: [{ at: 27.06, width: 2.5 }, { at: 51.43, width: 2.5 }, { at: 66.58, width: 2.5 }],
    platforms: [],
    portals: [],
    enemies: [{ at: 9.84, type: 'snow-owl' }],
    collectibles: [{ at: 8.72, height: 1.85 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 104, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-05-penguin-parade',
    name: 'Penguin Parade',
    zone: 'FROSTLINE PASS',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 8.3,
    length: 84,
    checkpointMinimumLength: 78,
    environment: 'ice-penguin-parade',
    scenery: 'ice',
    slick: [{ at: 39.51, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '7 inputs over 84 units at 8.3: 3 hazard groups, 3 gaps, 1 enemy, a pond at 39.51, 2 shards.',
    designHook: 'Penguin Parade runs 0.69 inputs per second: the frost-slime give the ice world its fauna; 1 platform break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[34.21, 1], [58.45, 1], [74.04, 1]],
    gaps: [{ at: 26.56, width: 2.5 }, { at: 50.81, width: 2.5 }, { at: 66.39, width: 2.5 }],
    platforms: [{ at: 39, width: 4.5, height: 0.45, kind: 'kerb' }],
    portals: [],
    enemies: [{ at: 9.96, type: 'icicle-bat' }],
    collectibles: [{ at: 8.79, height: 1.85 }, { at: 41.25, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 106, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-06-glacier-gallery',
    name: 'Glacier Gallery',
    zone: 'GLACIER GALLERY',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 8.4,
    length: 106,
    checkpointMinimumLength: 78,
    environment: 'ice-glacier-gallery',
    scenery: 'ice',
    slick: [{ at: 60.6, width: 6 }],
    drifts: [{ at: 16, width: 2.8 }],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '9 inputs over 106 units at 8.4: 3 hazard groups, 4 gaps, 2 enemies, a snowdrift at 67.8, a pond at 60.6, 2 shards.',
    designHook: 'Glacier Gallery runs 0.71 inputs per second: the drift at 67.8 ends the slide the pond before it starts; the frost-slime, penguin-sentry give the ice world its fauna; 1 platform break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[72, 1], [88.22, 1], [95.92, 1]],
    gaps: [{ at: 10.08, width: 2.5 }, { at: 30.7, width: 2.5 }, { at: 47.5, width: 2.5 }, { at: 75.82, width: 2.5 }],
    platforms: [{ at: 61.5, width: 4.5, height: 0.45, kind: 'kerb' }],
    portals: [{ at: 32.71, type: 'float' }],
    enemies: [{ at: 26.88, type: 'frost-slime' }, { at: 55.2, type: 'penguin-sentry' }],
    collectibles: [{ at: 9.91, height: 1.85 }, { at: 63.75, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 108, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-07-icefall-alley',
    name: 'Icefall Alley',
    zone: 'GLACIER GALLERY',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 8.5,
    length: 105,
    checkpointMinimumLength: 78,
    environment: 'ice-icefall-alley',
    scenery: 'ice',
    slick: [{ at: 40.49, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '9 inputs over 105 units at 8.5: 3 hazard groups, 4 gaps, 2 enemies, a pond at 40.49, 2 shards.',
    designHook: 'Icefall Alley runs 0.73 inputs per second: the frost-slime, penguin-sentry give the ice world its fauna; 1 platform break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[34.99, 1], [59.78, 1], [74.8, 1]],
    gaps: [{ at: 10.2, width: 2.5 }, { at: 51.99, width: 2.5 }, { at: 78.37, width: 2.5 }, { at: 86.21, width: 2.5 }],
    platforms: [{ at: 65, width: 4.5, height: 0.45, kind: 'kerb' }],
    portals: [{ at: 37.03, type: 'float' }],
    enemies: [{ at: 94, type: 'frost-slime' }, { at: 27.2, type: 'snowman-brute' }],
    collectibles: [{ at: 10.04, height: 1.85 }, { at: 67.25, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 108, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-08-whiteout-way',
    name: 'Whiteout Way',
    zone: 'GLACIER GALLERY',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 8.6,
    length: 103,
    checkpointMinimumLength: 78,
    environment: 'ice-whiteout-way',
    scenery: 'ice',
    slick: [{ at: 16.55, width: 6 }],
    drifts: [{ at: 31, width: 2.8 }],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '9 inputs over 103 units at 8.6: 3 hazard groups, 4 gaps, 2 enemies, a snowdrift at 31, a pond at 16.55, 2 shards.',
    designHook: 'Whiteout Way runs 0.75 inputs per second: the drift at 31 ends the slide the pond before it starts; the frost-slime, penguin-sentry give the ice world its fauna; 1 platform break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[42, 1], [60.26, 1], [76.07, 1]],
    gaps: [{ at: 27.09, width: 2.5 }, { at: 52.37, width: 2.5 }, { at: 68.19, width: 2.5 }, { at: 84, width: 2.5 }],
    platforms: [{ at: 15, width: 4.5, height: 0.45, kind: 'kerb' }],
    portals: [{ at: 43.24, type: 'spring' }],
    enemies: [{ at: 91.88, type: 'frost-slime' }, { at: 10.32, type: 'snow-owl' }],
    collectibles: [{ at: 9.15, height: 1.85 }, { at: 17.25, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 110, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-09-skaters-loop',
    name: 'Skater\'s Loop',
    zone: 'GLACIER GALLERY',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 8.7,
    length: 113,
    checkpointMinimumLength: 78,
    environment: 'ice-skaters-loop',
    scenery: 'ice',
    slick: [{ at: 21.41, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '9 inputs over 113 units at 8.7: 3 hazard groups, 4 gaps, 2 enemies, a pond at 40.86, 3 shards.',
    designHook: 'Skater\'s Loop runs 0.69 inputs per second: the frost-slime, penguin-sentry give the ice world its fauna; 1 platform break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[38.98, 1], [65.83, 1], [89.36, 1]],
    gaps: [{ at: 27.41, width: 6.1, carry: true }, { at: 55.94, width: 2.5 }, { at: 81.39, width: 2.5 }, { at: 97.39, width: 2.5 }],
    platforms: [{ at: 15.5, width: 4.5, height: 0.45, kind: 'kerb' }],
    portals: [{ at: 41.02, type: 'dash' }],
    enemies: [{ at: 105.36, type: 'frost-slime' }, { at: 10.44, type: 'icicle-bat' }],
    collectibles: [{ at: 9.14, height: 1.85 }, { at: 27.2, height: 1.85 }, { at: 17.75, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 112, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-10-frozen-chapel',
    name: 'Frozen Chapel',
    zone: 'GLACIER GALLERY',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 8.8,
    length: 111,
    checkpointMinimumLength: 78,
    environment: 'ice-frozen-chapel',
    scenery: 'ice',
    slick: [{ at: 24.21, width: 6 }],
    drifts: [{ at: 31.41, width: 2.8 }],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '11 inputs over 111 units at 8.8: 4 hazard groups, 4 gaps, 2 enemies, a snowdrift at 31.41, a pond at 24.21, 3 shards.',
    designHook: 'Frozen Chapel runs 0.87 inputs per second: the drift at 31.41 ends the slide the pond before it starts; the frost-slime, penguin-sentry give the ice world its fauna; 1 platform break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[18.63, 1], [43.85, 2], [68.59, 1], [79.21, 1]],
    gaps: [{ at: 35.79, width: 2.5 }, { at: 60.52, width: 2.5 }, { at: 83.28, width: 2.5 }, { at: 91.57, width: 2.5 }],
    platforms: [{ at: 49.5, width: 4.5, height: 0.45, kind: 'kerb' }],
    portals: [{ at: 22.4, type: 'float' }, { at: 70.93, type: 'spring' }],
    enemies: [{ at: 99.64, type: 'frost-slime' }, { at: 10.56, type: 'crystal-wisp' }],
    collectibles: [{ at: 9.26, height: 1.85 }, { at: 17.33, height: 1.85 }, { at: 51.75, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 112, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-11-blizzard-basin',
    name: 'Blizzard Basin',
    zone: 'BLIZZARD BASIN',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 8.9,
    length: 119,
    checkpointMinimumLength: 78,
    environment: 'ice-blizzard-basin',
    scenery: 'ice',
    slick: [{ at: 33.69, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '13 inputs over 119 units at 8.9: 5 hazard groups, 4 gaps, 2 enemies, a pond at 33.69, 4 shards.',
    designHook: 'Blizzard Basin runs 0.97 inputs per second: the frost-slime, icicle-bat give the ice world its fauna; 2 platforms break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[27.59, 2], [61.41, 1], [62.41, 2], [78.98, 1], [87.19, 1]],
    gaps: [{ at: 44.5, width: 4.9 }, { at: 70.83, width: 2.5 }, { at: 91.16, width: 2.5 }, { at: 99.36, width: 2.5 }],
    platforms: [{ at: 16.5, width: 4.5, height: 0.45, kind: 'kerb' }, { at: 44.5, width: 2.5, height: 0.5, kind: 'island' }],
    portals: [{ at: 46.53, type: 'float' }],
    enemies: [{ at: 107.52, type: 'icicle-bat', height: 1.05 }, { at: 10.68, type: 'frost-slime' }],
    collectibles: [{ at: 9.38, height: 1.85 }, { at: 26.7, height: 1.73 }, { at: 18.75, height: 1.65 }, { at: 45.75, height: 1.7 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 114, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-12-icicle-hollow',
    name: 'Icicle Hollow',
    zone: 'BLIZZARD BASIN',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 9,
    length: 119,
    checkpointMinimumLength: 78,
    environment: 'ice-icicle-hollow',
    scenery: 'ice',
    slick: [{ at: 70.3, width: 6 }, { at: 43, width: 6 }],
    drifts: [{ at: 23.5, width: 2.8 }],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '11 inputs over 119 units at 9: 3 hazard groups, 4 gaps, 3 enemies, a snowdrift at 23.5, a pond at 70.3, 4 shards.',
    designHook: 'Icicle Hollow runs 0.83 inputs per second: the drift at 23.5 ends the slide the pond before it starts; the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[11.8, 1], [38.05, 2], [90.55, 1]],
    gaps: [{ at: 29.8, width: 2.5 }, { at: 56.05, width: 2.5 }, { at: 82.3, width: 2.5 }, { at: 99.15, width: 2.5 }],
    platforms: [{ at: 17.5, width: 4.5, height: 0.45, kind: 'kerb' }, { at: 67.5, width: 10, height: 0.5, kind: 'shelf' }, { at: 62.05, width: 4.5, height: 0.45, kind: 'perch' }],
    portals: [{ at: 42.01, type: 'spring' }],
    enemies: [{ at: 107.4, type: 'icicle-bat', height: 1.05 }, { at: 10.8, type: 'frost-slime' }, { at: 64.3, type: 'snowman-brute' }],
    collectibles: [{ at: 9.88, height: 1.8 }, { at: 29.52, height: 1.85 }, { at: 19.75, height: 1.65 }, { at: 76.95, height: 1.7 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 116, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-13-cold-snap',
    name: 'Cold Snap',
    zone: 'BLIZZARD BASIN',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 9.1,
    length: 119,
    checkpointMinimumLength: 78,
    environment: 'ice-cold-snap',
    scenery: 'ice',
    slick: [{ at: 44.56, width: 6 }, { at: 73, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '12 inputs over 119 units at 9.1: 3 hazard groups, 4 gaps, 3 enemies, a pond at 44.56, 4 shards.',
    designHook: 'Cold Snap runs 0.92 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[11.92, 2], [38.46, 1], [90.55, 2]],
    gaps: [{ at: 30.12, width: 2.5 }, { at: 56.66, width: 2.5 }, { at: 82.21, width: 2.5 }, { at: 98.94, width: 2.5 }],
    platforms: [{ at: 44, width: 4.5, height: 0.45, kind: 'kerb' }, { at: 16.5, width: 10, height: 0.5, kind: 'shelf' }, { at: 64.75, width: 4.5, height: 0.45, kind: 'perch' }],
    portals: [{ at: 40.64, type: 'dash' }],
    enemies: [{ at: 107.28, type: 'icicle-bat', height: 1.05 }, { at: 10.92, type: 'frost-slime' }, { at: 67, type: 'snowman-brute' }],
    collectibles: [{ at: 29.44, height: 1.85 }, { at: 37.1, height: 1.85 }, { at: 46.25, height: 1.65 }, { at: 25.95, height: 1.7 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 116, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-14-aurora-arch',
    name: 'Aurora Arch',
    zone: 'BLIZZARD BASIN',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 9.2,
    length: 134,
    checkpointMinimumLength: 78,
    environment: 'ice-aurora-arch',
    scenery: 'ice',
    slick: [{ at: 109.23, width: 4.5 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '13 inputs over 131 units at 9.2: 5 hazard groups, 4 gaps, 3 enemies, a pond at 25.67, 5 shards.',
    designHook: 'Aurora Arch runs 0.91 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[19.47, 2], [80.4, 1], [94.79, 1], [105.24, 1]],
    gaps: [{ at: 11.04, width: 2.5 }, { at: 41.97, width: 4.9 }, { at: 60.37, width: 2.5 }, { at: 84.27, width: 2.5 }, { at: 113.73, width: 6.4, carry: true }],
    platforms: [{ at: 27, width: 4.5, height: 0.45, kind: 'kerb' }, { at: 41.97, width: 2.5, height: 0.5, kind: 'island' }, { at: 66.56, width: 4.5, height: 0.45, kind: 'perch' }],
    portals: [{ at: 44.18, type: 'float' }, { at: 85.53, type: 'dash' }],
    enemies: [{ at: 126.06, type: 'icicle-bat', height: 1.05 }, { at: 37.87, type: 'frost-slime' }, { at: 68.81, type: 'snowman-brute' }],
    collectibles: [{ at: 10.68, height: 1.85 }, { at: 18.62, height: 1.75 }, { at: 36.51, height: 1.85 }, { at: 29.25, height: 1.65 }, { at: 43.22, height: 1.7 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 118, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-15-whiteout-wall',
    name: 'Whiteout Wall',
    zone: 'BLIZZARD BASIN',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 9.3,
    length: 129,
    checkpointMinimumLength: 78,
    environment: 'ice-whiteout-wall',
    scenery: 'ice',
    slick: [{ at: 25.05, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '15 inputs over 129 units at 9.3: 5 hazard groups, 5 gaps, 3 enemies, a pond at 25.05, 4 shards.',
    designHook: 'Whiteout Wall runs 1.08 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[19.68, 1], [44.95, 2], [74.2, 2], [91.56, 1], [104.29, 1]],
    gaps: [{ at: 36.42, width: 2.5 }, { at: 65.68, width: 2.5 }, { at: 83.03, width: 2.5 }, { at: 95.62, width: 2.5 }, { at: 108.52, width: 2.5 }],
    platforms: [{ at: 51.5, width: 4.5, height: 0.45, kind: 'hover' }, { at: 24.5, width: 4.5, height: 0.45, kind: 'hover' }, { at: 59.44, width: 4.5, height: 0.45, kind: 'perch' }],
    portals: [{ at: 22.53, type: 'spring' }, { at: 75.7, type: 'float' }],
    enemies: [{ at: 117.04, type: 'icicle-bat', height: 1.05 }, { at: 11.16, type: 'frost-slime' }, { at: 61.69, type: 'snowman-brute' }],
    collectibles: [{ at: 9.81, height: 1.85 }, { at: 18.33, height: 1.85 }, { at: 53.75, height: 1.65 }, { at: 26.75, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 118, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-16-the-summit-steps',
    name: 'The Summit Steps',
    zone: 'THE SUMMIT',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 9.4,
    length: 145,
    checkpointMinimumLength: 78,
    environment: 'ice-the-summit-steps',
    scenery: 'ice',
    slick: [{ at: 17.74, width: 6 }],
    drifts: [{ at: 40, width: 2.8 }],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '19 inputs over 145 units at 9.4: 8 hazard groups, 4 gaps, 3 enemies, a snowdrift at 40, a pond at 17.74, 5 shards.',
    designHook: 'The Summit Steps runs 1.23 inputs per second: the drift at 40 ends the slide the pond before it starts; the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[12.28, 1], [37.82, 1], [55.52, 2], [73, 1], [81.61, 2], [113.97, 2], [131.44, 1], [132.44, 2]],
    gaps: [{ at: 29.2, width: 2.5 }, { at: 46.91, width: 2.5 }, { at: 64.38, width: 2.5 }, { at: 92.6, width: 4.9 }],
    platforms: [{ at: 92.6, width: 2.5, height: 0.5, kind: 'island' }, { at: 17, width: 4.5, height: 0.45, kind: 'hover' }, { at: 101.03, width: 4.5, height: 0.45, kind: 'perch' }],
    portals: [{ at: 39.82, type: 'float' }, { at: 84.03, type: 'dash' }],
    enemies: [{ at: 122.82, type: 'icicle-bat', height: 1.05 }, { at: 11.28, type: 'frost-slime' }, { at: 103.28, type: 'snowman-brute' }],
    collectibles: [{ at: 10.31, height: 1.81 }, { at: 28.21, height: 1.85 }, { at: 36.22, height: 1.85 }, { at: 93.85, height: 1.7 }, { at: 19.25, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 120, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-17-hailstone-hall',
    name: 'Hailstone Hall',
    zone: 'THE SUMMIT',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 9.5,
    length: 144,
    checkpointMinimumLength: 78,
    environment: 'ice-hailstone-hall',
    scenery: 'ice',
    slick: [{ at: 50.11, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '16 inputs over 144 units at 9.5: 8 hazard groups, 4 gaps, 3 enemies, a pond at 50.11, 4 shards.',
    designHook: 'Hailstone Hall runs 1.06 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[20.11, 2], [69.49, 1], [86.96, 1], [95.67, 1], [113.13, 1], [114.13, 1], [123.89, 1], [132.6, 1]],
    gaps: [{ at: 36.73, width: 2.5 }, { at: 60.79, width: 2.5 }, { at: 78.25, width: 2.5 }, { at: 104.43, width: 2.5 }],
    platforms: [{ at: 25.5, width: 4.5, height: 0.45, kind: 'hover' }, { at: 126, width: 4.5, height: 0.45, kind: 'hover' }, { at: 43.19, width: 4.5, height: 0.45, kind: 'perch' }],
    portals: [{ at: 51.88, type: 'spring' }, { at: 99.35, type: 'float' }],
    enemies: [{ at: 122.89, type: 'icicle-bat', height: 1.05 }, { at: 11.4, type: 'frost-slime' }, { at: 45.44, type: 'snowman-brute' }],
    collectibles: [{ at: 9.99, height: 1.85 }, { at: 19.27, height: 1.77 }, { at: 27.75, height: 1.65 }, { at: 128.25, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 122, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-18-crystal-cathedral',
    name: 'Crystal Cathedral',
    zone: 'THE SUMMIT',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 9.55,
    length: 142,
    checkpointMinimumLength: 78,
    environment: 'ice-crystal-cathedral',
    scenery: 'ice',
    slick: [{ at: 25.19, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '16 inputs over 142 units at 9.55: 8 hazard groups, 4 gaps, 3 enemies, a pond at 25.19, 5 shards.',
    designHook: 'Crystal Cathedral runs 1.08 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[20.21, 1], [44.93, 2], [84.48, 1], [85.48, 1], [103.13, 1], [104.13, 1], [121.79, 1], [130.54, 1]],
    gaps: [{ at: 36.17, width: 2.5 }, { at: 55.97, width: 4.9 }, { at: 75.72, width: 2.5 }, { at: 94.38, width: 2.5 }],
    platforms: [{ at: 55.97, width: 2.5, height: 0.5, kind: 'island' }, { at: 24.5, width: 4.5, height: 0.45, kind: 'hover' }, { at: 64.57, width: 4.5, height: 0.45, kind: 'perch' }],
    portals: [{ at: 50.11, type: 'dash' }, { at: 89.66, type: 'float' }],
    enemies: [{ at: 113.03, type: 'icicle-bat', height: 1.05 }, { at: 11.46, type: 'frost-slime' }, { at: 66.82, type: 'snowman-brute' }],
    collectibles: [{ at: 10.08, height: 1.85 }, { at: 18.75, height: 1.85 }, { at: 34.84, height: 1.85 }, { at: 57.22, height: 1.7 }, { at: 26.75, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 122, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-19-north-wind',
    name: 'North Wind',
    zone: 'THE SUMMIT',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 9.6,
    length: 149,
    checkpointMinimumLength: 78,
    environment: 'ice-north-wind',
    scenery: 'ice',
    slick: [{ at: 17.68, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '21 inputs over 149 units at 9.6: 9 hazard groups, 4 gaps, 3 enemies, a pond at 23.44, 4 shards.',
    designHook: 'North Wind runs 1.35 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[12.52, 1], [37.64, 1], [57.67, 2], [84.31, 2], [106.44, 1], [117.35, 2], [135.2, 1], [136.2, 2]],
    gaps: [{ at: 28.84, width: 2.5 }, { at: 48.87, width: 2.5 }, { at: 66.72, width: 2.5 }, { at: 95.53, width: 4.9 }],
    platforms: [{ at: 95.53, width: 2.5, height: 0.5, kind: 'island' }, { at: 17, width: 4.5, height: 0.45, kind: 'hover' }, { at: 73.27, width: 4.5, height: 0.45, kind: 'perch' }],
    portals: [{ at: 40.11, type: 'float' }, { at: 86.78, type: 'dash' }],
    enemies: [{ at: 126.4, type: 'icicle-bat', height: 1.05 }, { at: 11.52, type: 'frost-slime' }, { at: 75.52, type: 'snowman-brute' }],
    collectibles: [{ at: 10.57, height: 1.81 }, { at: 27.48, height: 1.85 }, { at: 96.78, height: 1.7 }, { at: 19.25, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 124, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
  {
    ...emptyCourse, id: 'ice-20-aurora-crown',
    name: 'Aurora Crown',
    zone: 'THE SUMMIT',
    campaign: 'ice',
    color: 8378623,
    background: 793386,
    floor: 1782343,
    speed: 9.7,
    length: 148,
    checkpointMinimumLength: 78,
    environment: 'ice-aurora-crown',
    scenery: 'ice',
    slick: [{ at: 26.42, width: 6 }],
    drifts: [],
    palette: { sky: 793386, lane: 1782343, accent: 8378623, platform: 15267583, slick: 3039102, hazard: 16735354 },
    signature: '16 inputs over 148 units at 9.7: 8 hazard groups, 4 gaps, 3 enemies, a pond at 23.59, 5 shards.',
    designHook: 'Aurora Crown runs 1.05 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.',
    hazardStyle: 'icicle-fence',
    obstacles: [[20.53, 2], [71.97, 1], [89.8, 1], [98.69, 1], [116.53, 1], [117.53, 1], [127.47, 1], [136.36, 1]],
    gaps: [{ at: 37.02, width: 2.5 }, { at: 60.94, width: 4.9 }, { at: 80.91, width: 2.5 }, { at: 107.63, width: 2.5 }],
    platforms: [{ at: 60.94, width: 2.5, height: 0.5, kind: 'island' }, { at: 26, width: 4.5, height: 0.45, kind: 'hover' }, { at: 43.66, width: 4.5, height: 0.45, kind: 'perch' }],
    portals: [{ at: 52.22, type: 'dash' }, { at: 102.45, type: 'shield' }],
    enemies: [{ at: 126.47, type: 'icicle-bat', height: 1.05 }, { at: 11.64, type: 'frost-slime' }, { at: 45.91, type: 'snowman-brute' }],
    collectibles: [{ at: 10.15, height: 1.85 }, { at: 19.68, height: 1.79 }, { at: 35.64, height: 1.85 }, { at: 62.19, height: 1.7 }, { at: 28.25, height: 1.65 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 126, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },
];

// The grip-zone invariant is what keeps an ice course honest: every takeoff that has to be precise
// happens on grip, never on the polished surface. The composer enforces it while placing ponds and
// this validator refuses a hand-edited course that breaks it.
export const SLICK_GRIP_CLEARANCE = 3;
export const SLICK_OPENING_GRIP = 12;

// Obstacle groups are authored as `[at, count, skin?]` with one unit every 1.28 units. The collision
// box comes from the group's resolved skin, so a pond is measured against the box the runner actually
// hits, never against the authored centre.
const OBSTACLE_SPACING = 1.28;

function hazardSpan(level, group) {
  const [at, count] = group;
  const halfWidth = getObstacleProfile(level, group).width / 2;
  return {
    kind: 'hazard',
    ref: group,
    start: at - halfWidth,
    end: at + (count - 1) * OBSTACLE_SPACING + halfWidth,
  };
}

function enemySpan(enemy) {
  const halfWidth = getEnemyProfile(enemy.type).width / 2;
  return { kind: 'enemy', ref: enemy, start: enemy.at - halfWidth, end: enemy.at + halfWidth };
}

/**
 * Every authored feature a pond or drift must keep clear of, resolved to the interval it occupies.
 * Hazards and enemies use their collision profiles; gaps, platforms, drifts and ponds are already
 * edges. Both the validator and the placement passes read these spans, so a width can never be
 * guessed differently in two places. A carry gap stays in the list with its flag: callers that
 * enforce the grip zone drop it explicitly (the one allowed exception), while placement code keeps
 * it as a reserved span.
 */
export function iceFeatureSpans(level, { ponds = true } = {}) {
  const spans = [];
  for (const gap of level.gaps ?? []) {
    spans.push({ kind: 'gap', ref: gap, carry: Boolean(gap.carry), start: gap.at, end: gap.at + gap.width });
  }
  for (const group of level.obstacles ?? []) spans.push(hazardSpan(level, group));
  for (const enemy of level.enemies ?? []) spans.push(enemySpan(enemy));
  for (const platform of level.platforms ?? []) {
    spans.push({ kind: 'platform', ref: platform, start: platform.at, end: platform.at + platform.width });
  }
  for (const drift of level.drifts ?? []) {
    spans.push({ kind: 'drift', ref: drift, start: drift.at, end: drift.at + drift.width });
  }
  if (ponds) {
    for (const pond of level.slick ?? []) {
      spans.push({ kind: 'pond', ref: pond, start: pond.at, end: pond.at + pond.width });
    }
  }
  return spans;
}

/** Signed distance between two intervals: positive apart, zero touching, negative overlapping. */
export function spanClearance(start, end, span) {
  if (span.end <= start) return start - span.end;
  if (span.start >= end) return span.start - end;
  return -(Math.min(end, span.end) - Math.max(start, span.start));
}

/**
 * The grip-zone check: the closest a pond may come to any gap edge, hazard box or enemy box. A
 * carry gap is the single exception — its takeoff is deliberately on the pond — so it is skipped
 * here and proven the other way round by validateCarryGaps.
 */
export function slickClearance(level) {
  const spans = iceFeatureSpans(level, { ponds: false });
  const always = spans.filter((span) => span.kind === 'hazard' || span.kind === 'enemy' || (span.kind === 'gap' && !span.carry));
  const carryGaps = spans.filter((span) => span.kind === 'gap' && span.carry);
  let minimum = Infinity;
  for (const slick of level.slick ?? []) {
    const start = slick.at;
    const end = slick.at + slick.width;
    for (const span of always) minimum = Math.min(minimum, spanClearance(start, end, span));
    for (const span of carryGaps) {
      // Only the pond that ends on this carry gap's takeoff edge is allowed inside its grip zone;
      // any other pond still keeps the full 3 units.
      if (Math.abs(end - span.start) < .35) continue;
      minimum = Math.min(minimum, spanClearance(start, end, span));
    }
  }
  return minimum;
}

// A carry gap is load-bearing by construction: with the pond the jump clears it, without the pond the
// runner must fall in. Both halves are asserted, so "carry" is never a label without a consequence.
export function validateCarryGaps(level, { play }) {
  const carryGaps = (level.gaps ?? []).filter((gap) => gap.carry);
  for (const gap of carryGaps) {
    const pond = (level.slick ?? []).find((slick) => Math.abs(slick.at + slick.width - gap.at) < .35);
    if (!pond) throw new Error(`${level.name}: the carry gap at ${gap.at} needs a pond ending on its edge.`);
    const withIce = play(level);
    if (!withIce.completed) throw new Error(`${level.name}: the carry gap is not crossable with the pond.`);
    const withoutIce = play({ ...level, slick: [] });
    if (withoutIce.completed) throw new Error(`${level.name}: the carry gap at ${gap.at} is crossable without ice, so the pond is decoration.`);
  }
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
    for (const gap of level.gaps) {
      if (!gap.carry) continue;
      // The exception is only legal while the pond really ends on the takeoff edge: otherwise the
      // gap would skip the clearance check without carrying anything.
      const onEdge = level.slick.some((slick) => Math.abs(slick.at + slick.width - gap.at) < .35);
      if (!onEdge) throw new Error(`${level.name}: the carry gap at ${gap.at} needs a pond ending on its edge.`);
    }
    if (slickClearance(level) < SLICK_GRIP_CLEARANCE) {
      throw new Error(`${level.name} puts slick within ${SLICK_GRIP_CLEARANCE} units of a gap edge, hazard or enemy.`);
    }
  }
  return valid;
}
