// Lava Road is a third campaign. Its courses carry their palette and scenery explicitly so a lava
// course can never inherit a core or wool environment by accident.
const pentatonicMajor = [0, 2, 4, 7, 9];
const pentatonicMinor = [0, 3, 5, 7, 10];
const motif = (...steps) => steps;
const emptyCourse = { gaps: [], platforms: [], portals: [], enemies: [], collectibles: [] };

export const lavaLevels = [
  {
    ...emptyCourse, id: 'lava-01-cinder-steps',
    name: 'Cinder Steps',
    zone: 'CINDER STEPS',
    campaign: 'lava',
    color: 16742959,
    background: 2755336,
    floor: 2365976,
    speed: 7.8,
    length: 76,
    checkpointMinimumLength: 76,
    environment: 'lava-cinder-steps',
    scenery: 'lava',
    lavaGaps: true,
    palette: { sky: 2755336, lane: 2365976, accent: 16742959, platform: 3811878 },
    signature: 'Charred basalt, three molten gaps and a geyser that throws you past the ember-lit steps.', designHook: 'Cinder Steps lays out 3 hazard groups (magma spike and fire jet), 3 gaps, 1 geyser, 1 shard and 2 rock arches.',
    hazardStyle: 'magma-spike',
    obstacles: [[9.36, 1, 'magma-spike'], [33.86, 1, 'fire-jet'], [56.95, 1, 'magma-spike']],
    gaps: [{ at: 26.52, width: 2.5 }, { at: 49.61, width: 2.5 }, { at: 64.14, width: 2.5 }],
    platforms: [{ at: 15, width: 3.5, height: 0.35, kind: 'bounce', skin: 'geyser' }],
    portals: [],
    enemies: [],
    collectibles: [{ at: 8.36, height: 1.85 }],
    decor: { arches: ['checkpoint', 'finish'] },
    music: { bpm: 100, root: 57, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: [0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null] },
  },

  {
      ...emptyCourse, id: 'lava-02-ember-stair', name: "Ember Stair", zone: 'CINDER STEPS',
      campaign: 'lava',
      color: 14242859, background: 2755336, floor: 2365976,
      speed: 7.9, length: 82,
      
      environment: 'lava-02-ember-stair', scenery: 'lava', lavaGaps: true,
      palette: { sky: 2755336, lane: 2365976, accent: 14242859, platform: 3811878 },
    signature: 'A geyser throws you up the ember stair while four hazard groups and three molten gaps try to stop the climb.', designHook: 'Ember Stair lays four hazard groups across magma spike, obsidian block and fire jet, opens three lava gaps, raises one geyser at 16 and keeps a single shard by the first step.',
      hazardStyle: 'magma-spike',
      obstacles: [[9.48, 1, 'magma-spike'], [43.16, 1, 'obsidian-block'], [57.84, 1, 'fire-jet'], [72.52, 1, 'magma-spike']],
      gaps: [{ at: 28.44, width: 2.5 }, { at: 50.44, width: 2.5 }, { at: 65.12, width: 2.5 }],
      platforms: [{ at: 16, width: 3.5, height: 0.35, kind: 'bounce', skin: 'geyser' }],
      portals: [],
      enemies: [],
      collectibles: [{ at: 8.36, height: 1.85 }],
      decor: {  },
      music: { bpm: 104, root: 59, scale: [0, 3, 5, 7, 10], progression: [0, 3, 2, 4], motif: motif(0, null, 3, 5, null, 3, 2, null, 5, null, 3, 0, null, 2, 3, null) },
    },
];
