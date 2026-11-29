// The Ice Road tier table and rhythm briefs. Only course 1 ships today; add one
// entry per later course and the composer handles the rest.
export const iceTiers = [
  { tier: 1, courses: '1–5', length: '78–94', speed: '7.9–8.3', inputs: '0.60–0.69' },
  { tier: 2, courses: '6–10', length: '98–114', speed: '8.4–8.8', inputs: '0.70–0.79' },
  { tier: 3, courses: '11–15', length: '118–134', speed: '8.9–9.3', inputs: '0.80–0.95' },
  { tier: 4, courses: '16–20', length: '138–152', speed: '9.4–9.7', inputs: '0.96–1.06' },
];

// Every ice course uses the same four-course chapter split as the other campaigns.
export function iceTierFor(index) {
  if (index < 5) return 1;
  if (index < 10) return 2;
  if (index < 15) return 3;
  return 4;
}

export function iceBridgeCap(index) {
  return index < 5 ? 0 : index < 10 ? 1 : 2;
}

export function iceOpenGapMinimum(index) {
  return index >= 5 ? 2 : 0;
}

export const iceBlueprint = [
  // Chapter 1 — FROSTLINE PASS.
  { id: 'ice-01-frostline-pass', target: .63, phrase: [1, 2], rest: 2.2, portals: [], shards: 1 },
  { id: 'ice-02-snowdrift-bend', target: .68, phrase: [1, 2], rest: 2.2, portals: [], shards: 1, vocabulary: { drift: 1 } },
  { id: 'ice-03-rime-ridge', target: .67, phrase: [1, 2], rest: 2.1, portals: [], shards: 1, vocabulary: { carryGap: 1 } },
  { id: 'ice-04-sleet-steps', target: .68, phrase: [2, 2], rest: 2.1, portals: [], shards: 1 },
  { id: 'ice-05-penguin-parade', target: .69, phrase: [2, 2], rest: 2.0, portals: [], shards: 1 },
  // Chapter 2 — GLACIER GALLERY.
  { id: 'ice-06-glacier-gallery', target: .71, phrase: [2, 2], rest: 2.0, portals: ['float'], shards: 1 , vocabulary: {"drift": 1} },
  { id: 'ice-07-icefall-alley', target: .73, phrase: [2, 2], rest: 2.0, portals: ['float'], shards: 1 },
  { id: 'ice-08-whiteout-way', target: .75, phrase: [2, 1], rest: 1.95, portals: ['spring'], shards: 1 , vocabulary: {"drift": 1} },
  { id: 'ice-09-skaters-loop', target: .77, phrase: [2, 2], rest: 1.95, portals: ['dash'], shards: 2 , vocabulary: {"carryGap": 1} },
  { id: 'ice-10-frozen-chapel', target: .79, phrase: [2, 2], rest: 1.95, portals: ['float', 'spring'], shards: 2 , vocabulary: {"drift": 1} },
  // Chapter 3 — BLIZZARD BASIN.
  { id: 'ice-11-blizzard-basin', target: .82, phrase: [2, 1], rest: 1.9, portals: ['float'], shards: 2 },
  { id: 'ice-12-icicle-hollow', target: .80, phrase: [2, 2], rest: 2.0, portals: ['spring'], shards: 2 , vocabulary: {"drift": 1} },
  { id: 'ice-13-cold-snap', target: 0.84, phrase: [2, 2], rest: 2.0, portals: ['dash'], shards: 2 },
  { id: 'ice-14-aurora-arch', target: 0.84, phrase: [2, 2], rest: 2.0, portals: ['float', 'dash'], shards: 3 , vocabulary: {"carryGap": 1} },
  { id: 'ice-15-whiteout-wall', target: .94, phrase: [3, 2], rest: 1.8, portals: ['spring', 'float'], shards: 2 },
  // Chapter 4 — THE SUMMIT.
  { id: 'ice-16-the-summit-steps', target: .97, phrase: [3, 2], rest: 1.8, portals: ['float', 'dash'], shards: 3 , vocabulary: {"drift": 1} },
  { id: 'ice-17-hailstone-hall', target: .99, phrase: [3, 2], rest: 1.75, portals: ['spring', 'float'], shards: 2 },
  { id: 'ice-18-crystal-cathedral', target: 1.01, phrase: [3, 2], rest: 1.75, portals: ['dash', 'float'], shards: 3 },
  { id: 'ice-19-north-wind', target: 1.03, phrase: [3, 2], rest: 1.7, portals: ['float', 'dash'], shards: 2 },
  { id: 'ice-20-aurora-crown', target: 1.05, phrase: [3, 2], rest: 1.7, portals: ['dash', 'shield'], shards: 3 },
];
