// The Lava Road tier table and rhythm briefs. Only course 1 ships today; add one
// entry per later course and the composer handles the rest.
export const lavaTiers = [
  { tier: 1, courses: '1–5', length: '76–92', speed: '7.8–8.2', inputs: '0.60–0.68' },
  { tier: 2, courses: '6–10', length: '96–112', speed: '8.3–8.7', inputs: '0.70–0.78' },
  { tier: 3, courses: '11–15', length: '116–132', speed: '8.8–9.2', inputs: '0.80–0.94' },
  { tier: 4, courses: '16–20', length: '136–150', speed: '9.3–9.6', inputs: '0.96–1.05' },
];

export const lavaBlueprint = [
  {
    id: 'lava-01-cinder-steps', target: .62, phrase: [1, 2], rest: 2.2, portals: [], shards: 1,
    vocabulary: {
      skins: ['magma-spike', 'fire-jet', 'magma-spike'],
      arcs: [],
      arches: ['checkpoint', 'finish'],
      geysers: 1,
    },
  },
  {
    id: 'lava-02-ember-stair', target: .67, phrase: [2, 1], rest: 2.4, portals: [], shards: 1,
  },
  {
    id: 'lava-03-basalt-bend', target: .66, phrase: [1, 2], rest: 2.1, portals: [], shards: 1,
  },
  {
    id: 'lava-04-ashfall-run', target: 0.637, phrase: [1, 2], rest: 2.1, portals: [], shards: 1,
  },
  {
    id: 'lava-05-slag-slope', target: 0.713, phrase: [2, 2], rest: 2.1, portals: [], shards: 1,
  },
  {
    id: 'lava-06-obsidian-gallery', target: .70, phrase: [2, 2], rest: 2.0, portals: ['float'], shards: 1,
  },
  {
    id: 'lava-07-molten-mile', target: 0.756, phrase: [1, 2], rest: 2.0, portals: ['spring'], shards: 1,
  },
  {
    id: 'lava-08-furnace-flats', target: .74, phrase: [2, 2], rest: 2.0, portals: ['float'], shards: 1,
  },
  {
    id: 'lava-09-charred-causeway', target: 0.796, phrase: [2, 1], rest: 1.95, portals: ['dash'], shards: 1,
  },
  {
    id: 'lava-10-smoke-spire', target: .78, phrase: [2, 2], rest: 1.95, portals: ['float', 'spring'], shards: 1,
  },
  {
    id: 'lava-11-magma-falls', target: 0.834, phrase: [2, 1], rest: 1.9, portals: ['float'], shards: 1,
  },
  {
    id: 'lava-12-caldera-climb', target: .83, phrase: [2, 1], rest: 1.9, portals: ['spring', 'float'], shards: 1,
  },
  {
    id: 'lava-13-ember-arcade', target: .86, phrase: [2, 1], rest: 1.85, portals: ['dash', 'float'], shards: 1,
  },
  {
    id: 'lava-14-pyre-plains', target: 0.924, phrase: [3, 2], rest: 1.85, portals: ['spring', 'dash'], shards: 1,
  },
  {
    id: 'lava-15-obsidian-gate', target: 0.906, phrase: [3, 2], rest: 1.8, portals: ['float', 'spring'], shards: 1,
  },
  {
    id: 'lava-16-the-crucible', target: .96, phrase: [3, 2], rest: 1.8, portals: ['float', 'dash'], shards: 1,
  },
  {
    id: 'lava-17-slagworks', target: 1.007, phrase: [3, 2], rest: 1.75, portals: ['spring', 'float'], shards: 1,
  },
  {
    id: 'lava-18-cinder-crown', target: 1.0, phrase: [3, 2], rest: 1.75, portals: ['float', 'spring'], shards: 1,
  },
  {
    id: 'lava-19-heart-of-fire', target: 1.02, phrase: [3, 2], rest: 1.7, portals: ['dash', 'float'], shards: 1,
  },
  {
    id: 'lava-20-final-eruption', target: 1.024, phrase: [3, 2], rest: 1.7, portals: ['float', 'dash'], shards: 1,
  },
];
