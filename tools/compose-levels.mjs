import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { jumpTuning, motionTuning, portalEffects } from '../src/game-logic.js';
import { levels, validateLevels } from '../src/levels.js';
import { woolLevels } from '../src/levels-wool.js';
import { lavaLevels } from '../src/levels-lava.js';
import { iceLevels, SLICK_GRIP_CLEARANCE, SLICK_OPENING_GRIP, slickClearance } from '../src/levels-ice.js';
import { playLevel } from './auto-player.mjs';
import { analyzeLevel } from './level-report.mjs';
import { beatWindows, courseSpeedTimeline, jumpHeightAt, jumpReach, jumpRiseTime } from './level-physics.mjs';
import { woolBlueprint, woolTiers } from './wool-blueprint.mjs';
import { lavaBlueprint, lavaTiers } from './lava-blueprint.mjs';
import { iceBlueprint, iceTiers, iceTierFor, iceBridgeCap, iceOpenGapMinimum } from './ice-blueprint.mjs';

const LEVELS_PATH = new URL('../src/levels.js', import.meta.url);
const PLAN_PATH = new URL('../LEVEL_DESIGN_PLAN.md', import.meta.url);
const WOOL_LEVELS_PATH = new URL('../src/levels-wool.js', import.meta.url);
const WOOL_PLAN_PATH = new URL('../LEVEL_DESIGN_PLAN_WOOL.md', import.meta.url);
const LAVA_LEVELS_PATH = new URL('../src/levels-lava.js', import.meta.url);
const LAVA_PLAN_PATH = new URL('../LEVEL_DESIGN_PLAN_LAVA.md', import.meta.url);
const ICE_LEVELS_PATH = new URL('../src/levels-ice.js', import.meta.url);
// The composed Ice Road plan is generated beside the authored design plan. docs/ICE-ROAD-PLAN.md
// stays the human design document; this file is the build artefact the composer owns.
const ICE_PLAN_PATH = new URL('../LEVEL_DESIGN_PLAN_ICE.md', import.meta.url);
const INTRO_SECONDS = 1.2;
const OUTRO_SECONDS = 1.2;
const COMBO_MAX = .8;
const REST_MIN = 1.35;

// The course identity, speed, length, palette, environment, music and hazard
// profile stay in src/levels.js. This table owns only the v0.6.0 rhythm brief.
export const blueprint = [
  { id: 'neon-run', target: .62, phrase: [1, 2], rest: 2.2, portals: [], shards: 0 },
  { id: 'skyline-rush', target: .64, phrase: [2, 2], rest: 2.0, portals: ['float'], shards: 1 },
  { id: 'solar-flare', target: .66, phrase: [2, 2], rest: 2.0, portals: ['spring'], shards: 1 },
  { id: 'gravity-garden', target: .68, phrase: [2, 3], rest: 1.9, portals: ['float'], shards: 1 },
  { id: 'pixel-pier', target: .70, phrase: [2, 3], rest: 1.8, portals: ['spring'], shards: 1 },
  { id: 'midnight-circuit', target: .72, phrase: [3, 3], rest: 1.7, portals: ['dash'], shards: 1 },
  { id: 'candy-comet', target: .74, phrase: [3, 3], rest: 1.6, portals: ['spring'], shards: 1 },
  { id: 'aqua-pulse', target: .76, phrase: [3, 3], rest: 1.6, portals: ['float'], shards: 1 },
  { id: 'crystal-cavern', target: .78, phrase: [3, 3], rest: 1.5, portals: ['phase'], shards: 1 },
  { id: 'stormbreaker', target: .80, phrase: [3, 4], rest: 1.5, portals: ['float', 'dash'], shards: 1 },
  { id: 'final-orbit', target: .82, phrase: [3, 4], rest: 1.4, portals: ['spring', 'dash'], shards: 1 },
  { id: 'mosslight-hollow', target: .84, phrase: [4, 4], rest: 1.4, portals: ['float'], shards: 2 },
  { id: 'clockwork-orchard', target: .86, phrase: [4, 4], rest: 1.3, portals: ['dash', 'spring'], shards: 2 },
  { id: 'tidal-foundry', target: .88, phrase: [4, 4], rest: 1.3, portals: ['dash'], shards: 2 },
  { id: 'paper-moon-parade', target: .90, phrase: [4, 4], rest: 1.2, portals: ['spring', 'spring'], shards: 2 },
  { id: 'verdant-relay', target: .92, phrase: [4, 4], rest: 1.2, portals: ['float'], shards: 3 },
  { id: 'shatterglass-express', target: .95, phrase: [4, 4], rest: 1.1, portals: ['phase', 'dash'], shards: 2 },
  { id: 'cloudbreaker-causeway', target: .97, phrase: [4, 4], rest: 1.1, portals: ['shield'], shards: 2 },
  { id: 'magnetar-foundry', target: 1, phrase: [4, 5], rest: 1.0, portals: ['dash', 'dash'], shards: 2 },
  { id: 'eclipse-crown', target: 1, phrase: [5, 5], rest: 1.0, portals: ['shield', 'float'], shards: 3 },
];

const platformKinds = {
  'pixel-pier': 'pier',
  'midnight-circuit': 'curb',
  'candy-comet': 'nougat',
  'aqua-pulse': 'reef',
  'crystal-cavern': 'crystal',
  stormbreaker: 'cliff',
  'final-orbit': 'gantry',
  'mosslight-hollow': 'hover',
  'clockwork-orchard': 'trellis',
  'tidal-foundry': 'conveyor',
  'paper-moon-parade': 'float',
  'verdant-relay': 'leaf',
  'shatterglass-express': 'rail',
  'cloudbreaker-causeway': 'cloudstone',
  'magnetar-foundry': 'magnetic',
  'eclipse-crown': 'observatory',
};

function coreTierFor(index) {
  if (index < 4) return 1;
  if (index < 8) return 2;
  if (index < 14) return 3;
  return 4;
}

function woolTierFor(index) {
  if (index < 5) return 1;
  if (index < 10) return 2;
  if (index < 15) return 3;
  return 4;
}

function coreBridgeCap(index) {
  return index < 4 ? 0 : index < 10 ? 1 : 2;
}

function woolBridgeCap(index) {
  return index < 5 ? 0 : index < 10 ? 1 : 2;
}

function lavaTierFor(index) {
  if (index < 5) return 1;
  if (index < 10) return 2;
  if (index < 15) return 3;
  return 4;
}

function lavaBridgeCap(index) {
  return index < 5 ? 0 : index < 10 ? 1 : 2;
}

function coreOpenGapMinimum(index) {
  return index >= 4 ? 2 : 0;
}

function woolOpenGapMinimum(index) {
  return index >= 5 ? 2 : 0;
}

function lavaOpenGapMinimum(index) {
  return index >= 5 ? 2 : 0;
}

const CORE_INTRO = 'Run `npm run levels:compose` to deterministically rebuild every layout from its level-id seed and the v0.6.0 blueprint. The composer preserves course identity, art, music, speed and length; lays deliberate combo beats and full reaction rests against the real portal speed profile; keeps bridges optional, places apex shards, and writes each signature and design hook from the layout it actually built. It rejects any layout that the unchanged auto-player cannot finish without a death, a dead-band violation or a short first-beat telegraph. See [the level verification pipeline](docs/LEVEL_PIPELINE.md) for the shared physics and checks.';

const WOOL_INTRO = 'Run `npm run levels:compose:wool` to deterministically rebuild every Wool Road layout from its level-id seed and the wool blueprint. The composer keeps each course\'s identity, palette, music, speed and length, lays deliberate combo beats and full reaction rests against the real portal speed profile, and writes each signature and design hook from the layout it actually built. It rejects any layout that the unchanged auto-player cannot finish without a death, a dead-band violation or a short first-beat telegraph. See [the level verification pipeline](docs/LEVEL_PIPELINE.md) for the shared physics and checks.';

const LAVA_INTRO = 'Run `npm run levels:compose:lava` to deterministically rebuild every Lava Road layout from its level-id seed and the lava blueprint. The composer keeps each course\'s identity, palette, music, speed and length, lays deliberate combo beats and full reaction rests against the real portal speed profile, and writes each signature and design hook from the layout it actually built. It rejects any layout that the unchanged auto-player cannot finish without a death, a dead-band violation or a short first-beat telegraph. See [the level verification pipeline](docs/LEVEL_PIPELINE.md) for the shared physics and checks.';

const ICE_INTRO = 'Run `npm run levels:compose:ice` to deterministically rebuild every Ice Road layout from its level-id seed and the ice blueprint. The composer keeps each course\'s identity, palette, music, speed and length, lays deliberate combo beats and full reaction rests against the real portal speed profile, places the slick ponds only on wide grip straights, and rejects any layout that the unchanged auto-player cannot finish without a death, a dead-band violation or a short first-beat telegraph. See [the level verification pipeline](docs/LEVEL_PIPELINE.md) for the shared physics and checks.';

export const campaignConfigs = {
  core: {
    id: 'core',
    levels,
    blueprint,
    levelsPath: LEVELS_PATH,
    planPath: PLAN_PATH,
    levelsLabel: 'src/levels.js',
    exportName: 'levels',
    header: '',
    tierFor: coreTierFor,
    bridgeCap: coreBridgeCap,
    openGapMinimum: coreOpenGapMinimum,
    platformKinds,
    planTitle: '# Enrique Dash — 20-Level Course Plan',
    planIntro: CORE_INTRO,
    planComposeCommand: 'npm run levels:compose',
    tierTable: null,
  },
  wool: {
    id: 'wool',
    levels: woolLevels,
    blueprint: woolBlueprint,
    levelsPath: WOOL_LEVELS_PATH,
    planPath: WOOL_PLAN_PATH,
    levelsLabel: 'src/levels-wool.js',
    exportName: 'woolLevels',
    header: `// Wool Road is a second campaign. Its courses carry their palette and scenery
// explicitly so a wool course can never inherit a core environment by accident.
`, 
    tierFor: woolTierFor,
    bridgeCap: woolBridgeCap,
    openGapMinimum: woolOpenGapMinimum,
    // Wool course 1 uses no platforms, but later courses can name their own
    // archetypes here just like the core platformKinds table.
    platformKinds: {},
    planTitle: '# Enrique Dash — Wool Road Course Plan',
    planIntro: WOOL_INTRO,
    planComposeCommand: 'npm run levels:compose:wool',
    tierTable: woolTiers,
  },
  lava: {
    id: 'lava',
    levels: lavaLevels,
    blueprint: lavaBlueprint,
    levelsPath: LAVA_LEVELS_PATH,
    planPath: LAVA_PLAN_PATH,
    levelsLabel: 'src/levels-lava.js',
    exportName: 'lavaLevels',
    header: `// Lava Road is a third campaign. Its courses carry their palette and scenery
// explicitly so a lava course can never inherit a core or wool environment by accident.
`,
    tierFor: lavaTierFor,
    bridgeCap: lavaBridgeCap,
    openGapMinimum: lavaOpenGapMinimum,
    platformKinds: {},
    planTitle: '# Enrique Dash — Lava Road Course Plan',
    planIntro: LAVA_INTRO,
    planComposeCommand: 'npm run levels:compose:lava',
    tierTable: lavaTiers,
  },
  ice: {
    id: 'ice',
    levels: iceLevels,
    blueprint: iceBlueprint,
    levelsPath: ICE_LEVELS_PATH,
    planPath: ICE_PLAN_PATH,
    levelsLabel: 'src/levels-ice.js',
    exportName: 'iceLevels',
    header: '',
    tierFor: iceTierFor,
    bridgeCap: iceBridgeCap,
    openGapMinimum: iceOpenGapMinimum,
    platformKinds: {},
    planTitle: '# Enrique Dash — Ice Road Course Plan',
    planIntro: ICE_INTRO,
    planComposeCommand: 'npm run levels:compose:ice',
    tierTable: iceTiers,
  },
};

export function readCampaignArgument(args = process.argv.slice(2)) {
  const inline = args.find((arg) => arg.startsWith('--campaign='));
  if (inline) return inline.slice('--campaign='.length) || 'core';
  const index = args.indexOf('--campaign');
  if (index >= 0) return args[index + 1] ?? 'core';
  return 'core';
}

export function campaignConfig(id = 'core') {
  const config = campaignConfigs[id];
  if (!config) throw new Error(`Unknown campaign: ${id}`);
  return config;
}

function round(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function seededRandom(id, variant) {
  let hash = 2166136261;
  const seed = `${id}:v0.6.0:${variant}`;
  for (let index = 0; index < seed.length; index++) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function partitionBeats(total, [minimum, maximum], random) {
  const preferred = (minimum + maximum) / 2;
  const phraseCount = Math.max(1, Math.round(total / preferred));
  const phrases = Array.from({ length: phraseCount }, () => (
    minimum === maximum ? minimum : minimum + Math.floor(random() * (maximum - minimum + 1))
  ));
  let sum = phrases.reduce((totalBeats, beats) => totalBeats + beats, 0);
  let cursor = 0;
  while (sum > total) {
    const index = cursor % phrases.length;
    if (phrases[index] > 1 && (phrases[index] > minimum || !phrases.some((beats) => beats > minimum))) {
      phrases[index]--;
      sum--;
    }
    cursor++;
  }
  while (sum < total) {
    const index = cursor % phrases.length;
    if (phrases[index] < maximum || !phrases.some((beats) => beats < maximum)) {
      phrases[index]++;
      sum++;
    }
    cursor++;
  }
  return phrases;
}

function beatKinds(total, tier, random, phrases) {
  const patterns = tier <= 2
    ? [
        ['hazard', 'gap'],
        ['hazard', 'gap', 'hazard', 'hazard', 'gap'],
      ]
    : [
        ['hazard', 'gap', 'enemy', 'hazard', 'gap', 'hazard', 'enemy', 'gap'],
        ['hazard', 'enemy', 'gap', 'hazard', 'gap', 'enemy', 'hazard', 'gap'],
      ];
  const withEnemies = patterns.map((pattern) => pattern.map((kind) => (
    kind === 'enemy' && tier === 2 ? 'hazard' : kind
  )));
  const pattern = withEnemies[Math.floor(random() * withEnemies.length)];
  const result = Array.from({ length: total }, (_, index) => pattern[index % pattern.length]);
  // A gap-first combo lets the solver plan the gap arc before any following
  // hazard. This matters especially while float gravity is active.
  let phraseStart = 0;
  for (const length of phrases) {
    const section = result.slice(phraseStart, phraseStart + length);
    section.sort((a, b) => Number(b === 'gap') - Number(a === 'gap'));
    result.splice(phraseStart, length, ...section);
    phraseStart += length;
  }
  for (let index = 2; index < result.length; index++) {
    if (result[index] === result[index - 1] && result[index] === result[index - 2]) {
      result[index] = result[index] === 'hazard' ? 'gap' : 'hazard';
    }
  }
  return result;
}

function speedAt(level, at) {
  const timing = courseSpeedTimeline(level).advance(at);
  return { ...timing, reach: jumpReach(timing.speed) };
}

function portalBoundaries(phraseCount, portalTypes) {
  const result = new Map();
  portalTypes.forEach((type, index) => {
    const boundary = Math.max(1, Math.min(phraseCount - 1, Math.floor((index + 1) * phraseCount / (portalTypes.length + 1))));
    result.set(boundary, { type, index });
  });
  return result;
}

function minimumRest(portalType, reach, variant) {
  const margin = 1.36 + (variant % 3) * .015;
  if (portalType === 'spring') return 1.78 * reach;
  if (portalType === 'dash') return margin * reach * portalEffects.dash.speedMultiplier;
  return margin * reach;
}

function addBeat(layout, beat) {
  const at = round(beat.at);
  if (beat.kind === 'hazard') {
    layout.obstacles.push([at, beat.count]);
  } else if (beat.kind === 'gap') {
    layout.gaps.push({ at, width: beat.width });
  } else {
    const enemyIndex = layout.enemies.length;
    const type = beat.tier === 2 ? 'crawler' : (enemyIndex % 2 === 0 ? 'drone' : 'crawler');
    layout.enemies.push(type === 'drone' ? { at, type, height: 1.05 } : { at, type });
  }
}

function article(word) {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

// Ice Road ponds live on long grip straights, never beside a takeoff that has to be precise. The
// widest clear interval after the opening grip strip gets one pond, and the same shared
// slickClearance() the validator uses checks the 3.0-unit grip zone against the real gap edges,
// hazard boxes and enemy boxes before the pond is accepted.
function placeSlick(layout, width = 6) {
  const blockers = beatWindows(layout)
    .filter(({ kind }) => kind === 'hazard' || kind === 'gap' || kind === 'enemy')
    .map(({ courseStart, courseEnd }) => ({ start: courseStart, end: courseEnd }))
    .sort((a, b) => a.start - b.start);
  const intervals = [];
  let cursor = SLICK_OPENING_GRIP;
  for (const blocker of blockers) {
    if (blocker.end <= cursor) continue;
    if (blocker.start > cursor) intervals.push([cursor, blocker.start]);
    cursor = Math.max(cursor, blocker.end);
  }
  intervals.push([cursor, layout.length - 2]);
  const usable = intervals
    .map(([start, end]) => ({ start, end, span: end - start }))
    .filter(({ span }) => span >= width + SLICK_GRIP_CLEARANCE * 2)
    .sort((a, b) => b.span - a.span || a.start - b.start);
  // The interval list is measured from beat centres, so the widest one can still leave the pond
  // inside a hazard's or enemy's collision box. Walk the intervals until one passes the shared
  // clearance check; rejecting the whole course instead would needlessly discard a legal variant.
  for (const interval of usable) {
    const at = round(interval.start + (interval.span - width) / 2);
    const trial = { ...layout, slick: [{ at, width }] };
    if (slickClearance(trial) < SLICK_GRIP_CLEARANCE) continue;
    layout.slick = trial.slick;
    return true;
  }
  return false;
}

function phraseCopy(level) {
  const beats = beatWindows(level)
    .filter(({ kind }) => kind === 'hazard' || kind === 'gap' || kind === 'enemy')
    .sort((a, b) => a.at - b.at);
  let pair = null;
  for (let index = 1; index < beats.length; index++) {
    if (beats[index].at - beats[index - 1].at <= COMBO_MAX * beats[index].reach) {
      pair = [beats[index - 1], beats[index]];
      break;
    }
  }
  const style = level.hazardStyle.replaceAll('-', ' ');
  if (!pair) return `${article(style) === 'an' ? 'An' : 'A'} ${style} run of ${plural(level.obstacles.length, 'hazard group')} over ${plural(level.gaps.length, 'open gap')}, every landing clear.`;
  const [previous, next] = pair;
  if (previous.kind === 'gap' && next.kind === 'hazard') {
    return `An open gap into ${article(next.count === 2 ? 'double' : style)} ${next.count === 2 ? 'double ' : ''}${style} group.`;
  }
  if (previous.kind === 'hazard' && next.kind === 'gap') {
    const opener = article(style) === 'an' ? 'An' : 'A';
    return `${opener}${previous.count === 2 ? ' double' : ''} ${style} group into an open gap.`;
  }
  if (previous.kind === 'hazard' && next.kind === 'hazard') {
    return `Two ${style} groups on one arc.`;
  }
  if (previous.kind === 'gap' && next.kind === 'enemy') {
    return `An open gap into ${article(next.type)} ${next.type}.`;
  }
  if (previous.kind === 'hazard' && next.kind === 'enemy') {
    return `A ${style} group into ${article(next.type)} ${next.type}.`;
  }
  if (previous.kind === 'enemy' && next.kind === 'gap') {
    return `${article(previous.type) === 'an' ? 'An' : 'A'} ${previous.type} into an open gap.`;
  }
  if (previous.kind === 'enemy' && next.kind === 'hazard') {
    return `${article(previous.type) === 'an' ? 'An' : 'A'} ${previous.type} into a ${style} group.`;
  }
  return `A gap and a following beat in one committed arc.`;
}

function plural(count, singular) {
  return `${count} ${count === 1 ? singular : `${singular}s`}`;
}

function listPhrase(items) {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}

function designCopy(level) {
  const style = level.hazardStyle.replaceAll('-', ' ');
  const parts = [plural(level.obstacles.length, `${style} group`)];
  if (level.gaps.length) parts.push(plural(level.gaps.length, 'open gap'));
  if (level.platforms.length) parts.push(`${plural(level.platforms.length, `low ${level.platforms[0].kind} bridge`)}`);
  if (level.portals.length) {
    const types = [...new Set(level.portals.map(({ type }) => type))];
    parts.push(`${plural(level.portals.length, 'portal')} (${listPhrase(types)})`);
  }
  if (level.enemies.length) {
    const byType = new Map();
    for (const { type } of level.enemies) byType.set(type, (byType.get(type) ?? 0) + 1);
    parts.push(listPhrase([...byType].map(([type, count]) => plural(count, type))));
  }
  if (level.collectibles.length) parts.push(plural(level.collectibles.length, 'shard'));
  return `${level.name} lays out ${listPhrase(parts)}.`;
}

function featureTypes(level) {
  const types = new Set();
  for (const [, count] of level.obstacles) types.add(count === 2 ? 'double-hazard' : 'single-hazard');
  if (level.gaps.length) types.add('gap');
  if (level.platforms.length) types.add('bridge');
  if (level.portals.length) types.add('portal');
  if (level.enemies.length) types.add('enemy');
  if (level.collectibles.length) types.add('shard');
  return types;
}

function placeShards(level, brief) {
  if (brief.shards === 0) return true;
  const result = playLevel(level);
  if (!result.completed) {
    if (process.env.COMPOSE_DEBUG) {
      console.log(level.id, 'pre-shard completion rejection', result.events.findLast(({ type }) => type === 'death')?.reason);
      if (process.env.COMPOSE_JSON === level.id) {
        console.log('LAYOUT', JSON.stringify({ obstacles: level.obstacles, gaps: level.gaps, platforms: level.platforms, portals: level.portals, enemies: level.enemies }));
        console.log('EVENTS', result.events.filter(({ type }) => type === 'jump' || type === 'land' || type === 'death' || type === 'portal').map((event) => `${event.type}@${event.at?.toFixed(2)}/${event.time?.toFixed(2)}${event.portal ? `:${event.portal}` : ''}`).join(' '));
      }
    }
    return false;
  }
  const movementPortals = new Set(['spring', 'dash', 'float']);
  const firstMovement = result.events.find(({ type, portal }) => type === 'portal' && movementPortals.has(portal));
  const cutoff = firstMovement?.time ?? Infinity;
  const windows = beatWindows(level).filter(({ kind }) => kind === 'hazard' || kind === 'gap' || kind === 'enemy');
  const apexDistance = level.speed * jumpRiseTime();
  const apexHeight = jumpTuning.initialVelocity ** 2 / (2 * motionTuning.gravity);
  const candidates = [];
  for (const event of result.events) {
    if (event.type !== 'jump' || event.time >= cutoff) continue;
    const apexAt = event.at + apexDistance;
    const options = [];
    for (let at = Math.max(3, event.at + .3); at <= Math.min(level.length - 3, event.at + jumpReach(level.speed)); at += .05) {
      const time = (at - event.at) / level.speed;
      const height = jumpHeightAt(time);
      if (height < 1.45 || height > apexHeight + .02) continue;
      if (windows.some(({ start, end }) => at > start - .12 && at < end + .12)) continue;
      options.push({ at, height, score: height - Math.abs(at - apexAt) * .0001 });
    }
    options.sort((a, b) => b.score - a.score);
    // Two shards a unit apart are a smear on screen. Ask for a readable gap, then relax it only as
    // far as the course forces us to: below 1.8 the arc reads as one blob, so that is the floor.
    // Ask for a readable gap, relax it only as far as the course forces, and if even the floor does
    // not fit take the best-scoring option: a course that silently keeps its previous layout is
    // worse than one shard pair sitting closer than we would like.
    const shard = candidates.length === 0
      ? options[0]
      : [2.6, 2.2, 1.8].map((gap) => options.find(({ at }) => candidates.every((existing) => Math.abs(existing.at - at) >= gap)))
        .find(Boolean) ?? options[0];
    if (shard) candidates.push({ at: round(shard.at), height: round(shard.height, 2) });
    if (candidates.length === brief.shards) break;
  }
  if (candidates.length !== brief.shards) {
    if (process.env.COMPOSE_DEBUG) console.log(level.id, 'shard candidates', candidates.length, 'wanted', brief.shards, 'jumps before cutoff', result.events.filter(({ type, time }) => type === 'jump' && time < cutoff).length);
    return false;
  }
  level.collectibles = candidates;
  return true;
}

function bridgedGapCount(level) {
  return level.gaps.filter((gap) => level.platforms.some((platform) => (
    platform.height <= .6
    && platform.at <= gap.at
    && platform.at + platform.width >= gap.at + gap.width
  ))).length;
}

function compoundCount(level) {
  const beats = beatWindows(level)
    .filter(({ kind }) => kind === 'hazard' || kind === 'gap' || kind === 'enemy')
    .sort((a, b) => a.at - b.at);
  let count = 0;
  for (let index = 1; index < beats.length; index++) {
    if (beats[index].at - beats[index - 1].at <= .8 * beats[index].reach) count++;
  }
  return count;
}

export function buildCandidate(base, brief, index, totalBeats, variant, options = {}) {
  const random = seededRandom(base.id, variant);
  const tier = (options.tierFor ?? coreTierFor)(index);
  // Bridges are an optional accent, never the default cover for a gap.
  const requiredBridges = 0;
  const phrases = partitionBeats(totalBeats, brief.phrase, random);
  const kinds = beatKinds(totalBeats, tier, random, phrases);
  const hasEnemy = tier >= 3 || (tier === 2 && index >= 6);
  const bridgeBeatIndices = new Set();
  const fixedIndices = new Set();
  const floatCourse = tier > 1 && tier < 4 && brief.portals.includes('float');
  const floatOpenPhrases = [];
  if (tier > 1) {
    kinds.fill('hazard');
    let phraseStart = 0;
    for (let phraseIndex = 0; phraseIndex < phrases.length; phraseIndex++) {
      const phraseLength = phrases[phraseIndex];
      const fixed = new Map();
      if (phraseIndex < requiredBridges && phraseLength >= 2) {
        fixed.set(phraseLength - 1, 'gap');
        if (phraseIndex % 2 === 0) fixed.set(phraseLength - 2, 'gap');
        bridgeBeatIndices.add(phraseStart + phraseLength - 1);
      }
      if (hasEnemy && phraseIndex === phrases.length - 1) {
        if (tier === 4) {
          fixed.set(0, 'enemy');
        } else {
          fixed.set(phraseLength - 1, 'enemy');
          if (phraseLength >= 2 && !fixed.has(phraseLength - 2)) fixed.set(phraseLength - 2, 'gap');
        }
      }
      for (const [within, kind] of fixed) {
        kinds[phraseStart + within] = kind;
        fixedIndices.add(phraseStart + within);
      }
      const open = Array.from({ length: phraseLength }, (_, within) => within).filter((within) => !fixed.has(within));
      if (floatCourse) {
        floatOpenPhrases.push({ phraseStart, open });
      } else {
        const gapCount = open.length >= 2 ? 1 : 0;
        open.forEach((within, openIndex) => {
          kinds[phraseStart + within] = openIndex < gapCount ? 'gap' : 'hazard';
        });
      }
      phraseStart += phraseLength;
    }
    if (floatCourse) {
      const attempts = 2 ** floatOpenPhrases.length;
      for (let attempt = 0; attempt < attempts; attempt++) {
        const mask = (attempt + variant) % attempts;
        floatOpenPhrases.forEach(({ phraseStart, open }, phraseIndex) => {
          open.forEach((within, openIndex) => {
            kinds[phraseStart + within] = (openIndex + phraseIndex + ((mask >> phraseIndex) & 1) + variant) % 2 === 0 ? 'gap' : 'hazard';
          });
        });
        const triple = kinds.some((kind, kindIndex) => kindIndex >= 2 && kind === kinds[kindIndex - 1] && kind === kinds[kindIndex - 2]);
        const hazards = kinds.filter((kind) => kind === 'hazard').length;
        if (!triple && hazards >= 3) break;
      }
    } else {
      kinds[0] = 'hazard';
    }
  } else {
    kinds[0] = 'hazard';
  }
  for (let kindIndex = 2; kindIndex < kinds.length; kindIndex++) {
    if (kinds[kindIndex] !== kinds[kindIndex - 1] || kinds[kindIndex] !== kinds[kindIndex - 2]) continue;
    const replacement = kinds[kindIndex] === 'hazard' ? 'gap' : 'hazard';
    const order = kinds[kindIndex] === 'hazard'
      ? [kindIndex - 1, kindIndex, kindIndex - 2]
      : [kindIndex - 2, kindIndex - 1, kindIndex];
    const candidates = order.filter((candidate) => !fixedIndices.has(candidate));
    const target = candidates[0] ?? kindIndex;
    kinds[target] = replacement;
  }
  // Keep gaps rare enough that every one is a real decision. Extra gaps are
  // folded back into hazard beats rather than becoming bridge filler.
  const gapIndices = kinds.map((kind, index) => (kind === 'gap' ? index : -1)).filter((index) => index >= 0);
  const maximumGaps = tier === 1 ? 3 : 4;
  let excessGaps = gapIndices.length - maximumGaps;
  for (let gapIndex = gapIndices.length - 1; gapIndex >= 0 && excessGaps > 0; gapIndex--) {
    const index = gapIndices[gapIndex];
    if (fixedIndices.has(index)) continue;
    kinds[index] = 'hazard';
    const triple = (index >= 2 && kinds[index - 1] === 'hazard' && kinds[index - 2] === 'hazard')
      || (index >= 1 && index + 1 < kinds.length && kinds[index - 1] === 'hazard' && kinds[index + 1] === 'hazard')
      || (index + 2 < kinds.length && kinds[index + 1] === 'hazard' && kinds[index + 2] === 'hazard');
    if (triple) {
      kinds[index] = 'gap';
    } else {
      excessGaps--;
    }
  }

  const phraseOf = [];
  phrases.forEach((length, phraseIndex) => {
    for (let within = 0; within < length; within++) phraseOf.push(phraseIndex);
  });
  const comboBeatCandidates = [];
  for (let index = 0; index < kinds.length - 1; index++) {
    if (kinds[index + 1] === 'gap') continue;
    if (phraseOf[index] === phraseOf[index + 1]) comboBeatCandidates.push(index);
  }
  // At most a quarter of the beats may share a jump (a deliberate two-in-one);
  // every other interval is a full land-and-react rest.
  const maxCombos = Math.floor(totalBeats * .25);
  const minimumCombos = tier >= 3 ? 1 : 0;
  const comboTarget = Math.min(maxCombos, Math.max(minimumCombos, variant % (maxCombos + 1)));
  const comboIndices = new Set();
  const comboOffset = comboBeatCandidates.length ? variant % comboBeatCandidates.length : 0;
  for (let combo = 0; combo < comboTarget; combo++) {
    comboIndices.add(comboBeatCandidates[(comboOffset + combo) % comboBeatCandidates.length]);
  }

  const boundaries = portalBoundaries(phrases.length, brief.portals);
  const layout = {
    ...base,
    obstacles: [],
    gaps: [],
    platforms: [],
    portals: [],
    enemies: [],
    collectibles: [],
    slick: [],
    // A drift is a feature-pass result, not authored rhythm. Carrying the previous file's drift
    // back into the placement blockers made a second composition pick a different spot.
    drifts: [],
  };
  const beats = [];
  const portalFractions = new Map();
  const baseReach = jumpReach(base.speed);
  let globalIndex = 0;
  let gapOrdinal = 0;

  for (let phraseIndex = 0; phraseIndex < phrases.length; phraseIndex++) {
    for (let withinPhrase = 0; withinPhrase < phrases[phraseIndex]; withinPhrase++) {
      const previous = beats.at(-1);
      let at = base.speed * INTRO_SECONDS;
      if (previous && withinPhrase === 0) {
        const portal = boundaries.get(phraseIndex);
        const fraction = .12 + (variant % 8) * .05;
        let rest = minimumRest(portal?.type, baseReach, variant);
        let portalAt = previous.at + rest * fraction;
        const workingPortals = portal ? [...layout.portals, { at: portalAt, type: portal.type }] : layout.portals;
        const reach = speedAt({ ...layout, portals: workingPortals }, previous.at + rest).reach;
        rest = Math.max(rest, REST_MIN * 1.005 * reach);
        if (previous.kind === 'gap') rest = Math.max(rest, 1.352 * reach, previous.width + .62 * base.speed);
        if (portal) {
          portalAt = previous.at + rest * fraction;
          layout.portals.push({ at: round(portalAt), type: portal.type });
          portalFractions.set(phraseIndex, fraction);
        }
        at = previous.at + rest;
      } else if (previous) {
        const timing = speedAt(layout, previous.at);
        const combo = comboIndices.has(globalIndex - 1)
          && previous.count !== 2
          && kinds[globalIndex] !== 'gap';
        if (previous.kind === 'gap') {
          const minimumCombo = Math.max(previous.width + .5 * timing.reach, previous.width + .76);
          const maximumCombo = .8 * timing.reach;
          if (combo && minimumCombo < maximumCombo - .01) {
            // Deliberate two-in-one: clear the gap and the following beat in
            // one arc, with clearance beyond the far edge. Use the far end of
            // the band so the second window stays near the top of the arc.
            at = previous.at + maximumCombo - .01;
          } else {
            // A gap is a real hole: land beyond its far edge and react before
            // the next beat. This keeps every open gap worth its own jump.
            const rest = Math.max(1.352 * timing.reach, previous.width + .62 * timing.speed);
            at = previous.at + rest;
          }
        } else if (kinds[globalIndex] === 'gap') {
          // A hazard or enemy followed by a gap: stay inside the combo band,
          // but leave enough track to land before the gap and take off again.
          const ratio = .62 + Math.floor(random() * 6) * .0125;
          let distance = ratio * timing.reach;
          for (let iteration = 0; iteration < 3; iteration++) {
            distance = ratio * speedAt(layout, previous.at + distance).reach;
            distance = Math.min(distance, .70 * baseReach);
          }
          at = previous.at + distance;
        } else if (combo) {
          // A true two-in-one: keep the two collision windows overlapping so
          // the solver commits to one arc instead of landing between them.
          at = previous.at + 1;
        } else {
          // Full rest: land, read the next beat and jump again. The fair-spacing
          // rule only allows the combo band or this reaction distance.
          at = previous.at + 1.352 * timing.reach;
        }
      }
      const hazardIndex = layout.obstacles.length + beats.filter((beat) => beat.kind === 'hazard').length;
      const double = kinds[globalIndex] === 'hazard'
        && withinPhrase === phrases[phraseIndex] - 1
        && (base.id === 'neon-run'
          ? hazardIndex % 3 === 1
          : ((globalIndex + variant) % (tier >= 3 ? 3 : 4) === 1));
      // Keep enough supported landing track for a following combo beat. A
      // wider gap can make the runner land inside that beat's collision window.
      // A brief may widen one ordinal gap (the wool wide-gap signature); the
      // surrounding spacing is still solved against that real width below.
      const isGap = kinds[globalIndex] === 'gap';
      const wide = isGap && brief.wideGap && brief.wideGap.ordinal === gapOrdinal;
      if (isGap) gapOrdinal++;
      const width = wide ? brief.wideGap.width : 2.5;
      beats.push({
        at,
        kind: kinds[globalIndex],
        count: double ? 2 : 1,
        width,
        phrase: phraseIndex,
        tier,
        bridge: bridgeBeatIndices.has(globalIndex),
        separate: brief.shards >= 2 && globalIndex === 0 && kinds[globalIndex] === 'gap',
      });
      globalIndex++;
    }
  }

  const last = beats.at(-1);
  const lastEnd = last.at + (last.kind === 'gap' ? last.width : last.kind === 'hazard' ? (last.count - 1) * 1.28 : .8);
  let extra = base.length - base.speed * OUTRO_SECONDS - lastEnd;
  if (extra < 0 || phrases.length < 2) {
    if (process.env.COMPOSE_DEBUG) console.log(base.id, variant, 'length rejection', extra, phrases);
    return null;
  }

  const additions = Array(phrases.length - 1).fill(0);
  for (let boundary = 1; boundary < phrases.length; boundary++) {
    const previousPhrase = beats.filter((beat) => beat.phrase === boundary - 1);
    const nextPhrase = beats.filter((beat) => beat.phrase === boundary);
    const current = nextPhrase[0].at - previousPhrase.at(-1).at;
    const desired = brief.rest * base.speed;
    const addition = Math.min(extra, Math.max(0, desired - current));
    additions[boundary - 1] = addition;
    extra -= addition;
  }
  while (extra > .0001) {
    const share = extra / additions.length;
    for (let index = 0; index < additions.length; index++) additions[index] += share;
    extra = 0;
  }

  for (const beat of beats) {
    for (let boundary = 1; boundary <= beat.phrase; boundary++) beat.at += additions[boundary - 1];
  }
  layout.portals = [];
  for (const [boundary, portal] of boundaries) {
    const previous = beats.filter((beat) => beat.phrase === boundary - 1).at(-1);
    const next = beats.find((beat) => beat.phrase === boundary);
    const fraction = portalFractions.get(boundary);
    layout.portals.push({
      at: round(previous.at + (next.at - previous.at) * fraction),
      type: portal.type,
      index: portal.index,
    });
  }
  layout.portals.sort((a, b) => a.at - b.at || a.index - b.index);
  layout.portals = layout.portals.map(({ at, type }) => ({ at, type }));

  for (const beat of beats) addBeat(layout, beat);

  if (options.id === 'ice' && !placeSlick(layout)) {
    if (process.env.COMPOSE_DEBUG) console.log(base.id, variant, 'slick rejection: no grip straight wide enough');
    return null;
  }

  if (layout.gaps.length < requiredBridges) return null;
  const bridgeAts = new Set(beats.filter((beat) => beat.bridge).map((beat) => round(beat.at)));
  if (bridgeAts.size < requiredBridges) {
    if (process.env.COMPOSE_DEBUG) console.log(base.id, variant, 'bridge rejection', bridgeAts.size, requiredBridges);
    return null;
  }
  const kind = (options.platformKinds ?? platformKinds)[base.id] ?? 'kerb';
  layout.platforms = layout.gaps.filter((gap) => bridgeAts.has(gap.at)).map((gap, platformIndex) => ({
    at: gap.at,
    width: gap.width,
    height: .05,
    kind,
  }));

  if (!placeShards(layout, brief)) {
    if (process.env.COMPOSE_DEBUG) console.log(base.id, variant, 'shard or completion rejection');
    return null;
  }
  // A hand-written signature is part of the course's identity: only fill one in when the data does
  // not carry it yet, so recomposing one course can never rewrite the other nineteen.
  const pendingSignature = !base.signature || /pending composition/.test(base.signature);
  layout.signature = pendingSignature ? phraseCopy(layout) : base.signature;
  layout.designHook = pendingSignature || !base.designHook ? designCopy(layout) : base.designHook;
  const result = playLevel(layout);
  const metrics = analyzeLevel(layout, result);
  return { level: layout, phrases, result, metrics };
}

function acceptable(candidate, brief, index, options = {}) {
  if (!candidate) return false;
  const { level, result, metrics } = candidate;
  const tier = (options.tierFor ?? coreTierFor)(index);
  if (!result.completed || result.deaths !== 0) return false;
  if (metrics.deadBandViolations.length !== 0) return false;
  if (metrics.telegraphViolations.length !== 0) return false;
  if (Math.abs(metrics.inputsPerSecond / brief.target - 1) > .05) return false;
  if (level.collectibles.length !== brief.shards) return false;
  if (metrics.jumps < .75 * metrics.beats) return false;
  if (!(metrics.tightestMargin >= .35)) return false;
  if (tier >= 3 && compoundCount(level) < 1) return false;
  if (featureTypes(level).size < 3) return false;
  if (options.id === 'ice' && (!level.slick || level.slick.length === 0)) return false;

  const bridgeCap = (options.bridgeCap ?? coreBridgeCap)(index);
  const bridges = bridgedGapCount(level);
  if (bridges > bridgeCap || bridges * 3 > level.gaps.length) return false;
  if (level.gaps.length - bridges < (options.openGapMinimum ?? coreOpenGapMinimum)(index)) return false;

  const inputs = beatWindows(level)
    .filter(({ kind }) => kind === 'hazard' || kind === 'gap' || kind === 'enemy')
    .sort((a, b) => a.at - b.at);
  if (inputs[0].at < level.speed * (INTRO_SECONDS - .02)) return false;
  const final = inputs.at(-1);
  if (final.courseEnd > level.length - level.speed * (OUTRO_SECONDS - .03)) return false;
  for (let beatIndex = 1; beatIndex < inputs.length; beatIndex++) {
    const previous = inputs[beatIndex - 1];
    const beat = inputs[beatIndex];
    const distance = beat.at - previous.at;
    const reach = beat.reach;
    if (distance <= 0 || (distance > COMBO_MAX * reach && distance < REST_MIN * reach)) return false;
    if (beat.at - previous.courseEnd < .75) return false;
    if (previous.kind === 'gap' && beat.at - previous.courseEnd < .5 * reach) return false;
  }
  for (const gap of level.gaps) {
    const beat = inputs.find(({ kind, at }) => kind === 'gap' && at === gap.at);
    if (beat && gap.width > .75 * beat.reach) return false;
  }
  return true;
}

export function composeLevel(base, brief, index, options = {}) {
  const dashCount = brief.portals.filter((type) => type === 'dash').length;
  const dashSaving = dashCount * portalEffects.dash.duration * (1 - 1 / portalEffects.dash.speedMultiplier);
  const estimatedTime = base.length / base.speed - dashSaving;
  const expected = Math.round(brief.target * estimatedTime);
  const totals = [expected];
  for (let offset = 1; offset <= 5; offset++) totals.push(expected + offset, expected - offset);
  let bestFailure = null;
  for (const total of totals) {
    if (total < 3) continue;
    for (let variant = 0; variant < 48; variant++) {
      const candidate = buildCandidate(base, brief, index, total, variant, options);
      if (acceptable(candidate, brief, index, options)) return candidate;
      if (candidate && !bestFailure) bestFailure = candidate;
    }
  }
  const failure = bestFailure?.result.events.findLast(({ type }) => type === 'death')?.reason ?? 'no fair candidate';
  throw new Error(`${base.id}: composer could not meet the blueprint (${failure})`);
}

export function composeLevels(catalog = levels, blueprintList = blueprint, options = {}) {
  if (catalog.length > blueprintList.length) throw new Error('The composer has no blueprint entry for every course.');
  return catalog.map((level, index) => {
    const brief = blueprintList[index];
    if (level.id !== brief.id) throw new Error(`Blueprint order mismatch at ${index + 1}: ${level.id}`);
    return composeLevel(level, brief, index, options);
  });
}

function quote(value) {
  // A name with an apostrophe can reach this point already escaped once (the reward text is
  // rebuilt from a block that was written before). Collapse any existing backslash run before
  // a quote so the escaping is applied exactly once and the emitted string stays valid.
  const normalized = String(value).replace(/\\+'/g, "'");
  return `'${normalized.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
}

function formatValue(value) {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (Array.isArray(value)) return `[${value.map(formatValue).join(', ')}]`;
  if (typeof value === 'object') {
    return `{ ${Object.entries(value).filter(([, entry]) => entry !== undefined).map(([key, entry]) => `${key}: ${formatValue(entry)}`).join(', ')} }`;
  }
  if (typeof value === 'string') return quote(value);
  return String(value);
}

// Line surgery on a data file is fragile: one wrapped line leaves a fragment behind and the next
// run merges two courses. A full render treats the file as what it is — generated data — and rewrites
// every block from the composed objects, so a stale fragment cannot survive.
const LEVEL_FIELD_ORDER = [
  'id', 'name', 'zone', 'campaign', 'color', 'background', 'floor', 'speed', 'length',
  'checkpointMinimumLength', 'environment', 'scenery', 'lavaGaps', 'slick', 'drifts', 'palette', 'signature', 'designHook',
  'hazardStyle', 'obstacles', 'gaps', 'platforms', 'portals', 'enemies', 'collectibles', 'decor', 'music',
];

export function renderLevelFile(composed, { exportName, header = '', source = '' } = {}) {
  const blocks = composed.map(({ level }) => {
    const entries = [];
    for (const key of LEVEL_FIELD_ORDER) {
      if (level[key] === undefined) continue;
      entries.push(`${key}: ${formatValue(level[key])}`);
    }
    const first = entries.shift();
    const rest = entries.map((entry) => `    ${entry},`).join('\n');
    return `  {\n    ...emptyCourse, ${first.replace(': ', ': ')},\n${rest}\n  },`;
  });
  const array = `export const ${exportName} = [\n${blocks.join('\n')}\n];`;
  // Replace only the array body: a level file also carries the shared helpers and, for the core
  // campaign, the validator exports. Regenerating the whole file deleted those and broke the build.
  const start = source.indexOf(`export const ${exportName} = [`);
  if (start >= 0) {
    const end = source.indexOf('\n];', start);
    return `${header}${source.slice(0, start)}${array}${source.slice(end + 3)}`;
  }
  return `${header || ''}const pentatonicMajor = [0, 2, 4, 7, 9];
const motif = (...steps) => steps;
const emptyCourse = { gaps: [], platforms: [], portals: [], enemies: [], collectibles: [] };

${array}
`;
}

export function rewriteLevels(source, composed, label = 'src/levels.js') {
  const replacements = composed.map(({ level }) => {
    const idIndex = source.indexOf(`id: '${level.id}'`);
    if (idIndex < 0) throw new Error(`Cannot find ${level.id} in ${label}`);
    // Anchoring on indentation made the rewriter depend on the exact formatting of the file: one
    // block appended with a different indent shifted every later slice and produced invalid JS.
    // Brace-match from the object that owns the id instead, so formatting cannot break the rewrite.
    const start = source.lastIndexOf('{', idIndex);
    let depth = 0;
    let end = -1;
    for (let index = start; index < source.length; index++) {
      if (source[index] === '{') depth++;
      else if (source[index] === '}') {
        depth--;
        if (depth === 0) { end = index + 1; break; }
      }
    }
    if (start < 0 || end < 0) throw new Error(`Cannot parse ${level.id}'s course block`);
    let block = source.slice(start, end - (source[end] === ',' ? 0 : 0));
    // The pair is matched in either quote style: a course name may carry an apostrophe, and a
    // hand-written placeholder written with double quotes must still be replaceable.
    block = block.replace(
      /signature: (?:'(?:\\.|[^'])*'|"(?:\\.|[^"])*"), designHook: (?:'(?:\\.|[^'])*'|"(?:\\.|[^"])*"),/,
      `signature: ${quote(level.signature)}, designHook: ${quote(level.designHook)},`,
    );
    const keys = ['obstacles', 'gaps', 'platforms', 'portals', 'enemies', 'collectibles'];
    if (level.decor !== undefined) keys.push('decor');
    const lines = block.split('\n').filter((line) => !keys.some((key) => line.startsWith(`    ${key}:`)));
    const hookIndex = lines.findIndex((line) => line.includes('hazardStyle:'));
    if (hookIndex < 0) throw new Error(`Cannot locate ${level.id}'s layout anchor`);
    lines.splice(hookIndex + 1, 0, ...keys.map((key) => `    ${key}: ${formatValue(level[key])},`));
    return { start, end, block: lines.join('\n') };
  });
  let output = source;
  for (const { start, end, block } of replacements.reverse()) output = output.slice(0, start) + block + output.slice(end);
  return output;
}

function featureLine(level) {
  const hazards = level.obstacles.map(([at, count, style]) => (
    `${at}${count === 2 ? ' (double)' : ''}${style ? ` [${style}]` : ''}`
  )).join(', ');
  const gaps = level.gaps.map(({ at, width }) => `${at} (${width})`).join(', ') || 'none';
  const platforms = level.platforms.map(({ at, width, height, kind }) => `${kind} at ${at}, width ${width}, height ${height}`).join('; ') || 'none';
  const portals = level.portals.map(({ at, type }) => `${type} at ${at}`).join(', ') || 'none';
  const enemies = level.enemies.map(({ at, type }) => `${type} at ${at}`).join(', ') || 'none';
  const shards = level.collectibles.map(({ at, height, arc }) => `${at} (height ${height}${arc ? `, arc of ${arc}` : ''})`).join(', ') || 'none';
  const scenery = level.decor
    ? ` arches: ${level.decor.arches?.join(', ') || 'none'}; pom-poms: ${level.decor.pomPoms ?? 0}`
    : '';
  return `- **Layout:** Hazard groups at ${hazards}; gaps at ${gaps}; platforms: ${platforms}; portals: ${portals}; enemies: ${enemies}; shards: ${shards}.${scenery}`;
}

function platformCountPhrases(level) {
  const counts = {};
  for (const platform of level.platforms) {
    const kind = platform.kind ?? 'bridge';
    counts[kind] = (counts[kind] ?? 0) + 1;
  }
  return Object.entries(counts).map(([kind, count]) => (
    plural(count, kind === 'bounce'
      ? (level.scenery === 'lava' ? 'geyser' : 'bounce pad')
      : kind)
  ));
}

export function renderDesignPlan(composed, checklist, options = {}) {
  const blueprintList = options.blueprint ?? blueprint;
  const output = [
    options.planTitle ?? '# Enrique Dash — 20-Level Course Plan',
    '',
    '## How the courses are composed',
    '',
    options.planIntro ?? CORE_INTRO,
    '',
  ];
  if (options.tierTable) {
    output.push(
      '## Tier table',
      '',
      '| Tier | Courses | Length | Speed | Target inputs/s |',
      '| --- | --- | --- | --- | --- |',
      ...options.tierTable.map(({ tier, courses, length, speed, inputs }) => (
        `| ${tier} | ${courses} | ${length} | ${speed} | ${inputs} |`
      )),
      '',
    );
  }
  output.push('## Individual designs', '');
  composed.forEach(({ level, phrases, metrics }, index) => {
    const platforms = platformCountPhrases(level);
    const platformPhrase = platforms.length ? ` and ${listPhrase(platforms)}` : '';
    output.push(
      `### ${String(index + 1).padStart(2, '0')} — ${level.name} (${level.length} units)`,
      `- **Signature:** ${level.signature}`,
      `- **Rhythm:** ${phrases.join(' + ')} input beats; target ${blueprintList[index].target.toFixed(2)} inputs/s, measured ${metrics.inputsPerSecond.toFixed(2)}; ${plural(level.gaps.length - bridgedGapCount(level), 'open gap')}${platformPhrase}.`,
      `- **Design hook:** ${level.designHook}`,
      featureLine(level),
      `- **Audio:** ${level.music.bpm} BPM with the existing sixteen-step procedural motif.`,
      '',
    );
  });
  output.push(checklist.trim(), '');
  return output.join('\n');
}

function main() {
  const config = campaignConfig(readCampaignArgument());
  const composed = composeLevels(config.levels, config.blueprint, config);
  validateLevels(composed.map(({ level }) => level), { expected: config.levels.length });
  const source = readFileSync(config.levelsPath, 'utf8');
  const plan = readFileSync(config.planPath, 'utf8');
  const checklist = plan.slice(plan.indexOf('## Playtest checklist'));
  if (!checklist) throw new Error(`${config.planPath.pathname} is missing its Playtest checklist.`);
  const full = process.argv.includes('--full');
  writeFileSync(
    config.levelsPath,
    full
      ? renderLevelFile(composed, { exportName: config.exportName, header: config.header, source })
      : rewriteLevels(source, composed, config.levelsLabel),
  );
  writeFileSync(config.planPath, renderDesignPlan(composed, checklist, config));
  for (const { level, metrics } of composed) {
    console.log(`${level.id}: ${metrics.beats} inputs | ${metrics.inputsPerSecond.toFixed(3)} inputs/s | ${metrics.result.deaths} deaths | ${metrics.deadBandViolations.length} dead-band violations`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
