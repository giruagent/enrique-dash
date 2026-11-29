# Enrique Dash — Ice Road Course Plan

## How the courses are composed

Run `npm run levels:compose:ice` to deterministically rebuild every Ice Road layout from its level-id seed and the ice blueprint. The composer keeps each course's identity, palette, music, speed and length, lays deliberate combo beats and full reaction rests against the real portal speed profile, places the slick ponds only on wide grip straights, and rejects any layout that the unchanged auto-player cannot finish without a death, a dead-band violation or a short first-beat telegraph. See [the level verification pipeline](docs/LEVEL_PIPELINE.md) for the shared physics and checks.

## Tier table

| Tier | Courses | Length | Speed | Target inputs/s |
| --- | --- | --- | --- | --- |
| 1 | 1–5 | 78–94 | 7.9–8.3 | 0.60–0.69 |
| 2 | 6–10 | 98–114 | 8.4–8.8 | 0.70–0.79 |
| 3 | 11–15 | 118–134 | 8.9–9.3 | 0.80–0.95 |
| 4 | 16–20 | 138–152 | 9.4–9.7 | 0.96–1.06 |

## Individual designs

### 01 — Frostline Pass (78 units)
- **Signature:** An icicle fence run of 3 hazard groups over 3 open gaps, every landing clear.
- **Rhythm:** 1 + 1 + 2 + 2 input beats; target 0.63 inputs/s, measured 0.61; 3 open gaps.
- **Design hook:** Frostline Pass lays out 3 icicle fence groups, 3 open gaps and 1 shard.
- **Layout:** Hazard groups at 51.64, 67.24 (double); gaps at 26.86 (2.5), 44.24 (2.5), 59.84 (2.5); platforms: none; portals: none; enemies: frost-slime at 9.48; shards: 8.36 (height 1.85). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 100 BPM with the existing sixteen-step procedural motif.

### 02 — Snowdrift Bend (82 units)
- **Signature:** One pond at 16.6 and the drift right after it at 23.5: you cross the ice sliding and the snow brings you to a stop.
- **Rhythm:** 1 + 1 + 1 + 2 + 2 input beats; target 0.68 inputs/s, measured 0.69; 3 open gaps.
- **Design hook:** Snowdrift Bend teaches the second half of the slide: a pond you run through and a drift 0.9 units later that takes the carry away; 3 gaps, 3 hazard groups and one frost-slime.
- **Layout:** Hazard groups at 42.73, 57.56, 72.4; gaps at 27.2 (2.5), 50.1 (2.5), 64.94 (2.5); platforms: none; portals: none; enemies: penguin-sentry at 9.6; shards: 8.48 (height 1.85). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 100 BPM with the existing sixteen-step procedural motif.

### 03 — Rime Ridge (86 units)
- **Signature:** A 5.8-unit gap at 26.73 with the pond ending on its edge: the grip jump falls 5.49 short, only the carry reaches 6.26.
- **Rhythm:** 1 + 1 + 1 + 2 + 2 input beats; target 0.67 inputs/s, measured 0.67; 3 open gaps.
- **Design hook:** Rime Ridge is the first course where the ice is the answer: the wide gap at 26.73 is deliberately wider than the grip reach, and the pond is laid right up to the takeoff edge.
- **Layout:** Hazard groups at 46.94, 64.49, 79.48; gaps at 26.73 (5.7), 56.97 (2.5), 71.96 (2.5); platforms: none; portals: none; enemies: snowman-brute at 9.72; shards: 8.6 (height 1.85). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 104 BPM with the existing sixteen-step procedural motif.

### 04 — Sleet Steps (84 units)
- **Signature:** 7 inputs over 84 units at 8.2: 3 hazard groups, 3 gaps, 1 enemy, a pond at 40.03, 1 shard.
- **Rhythm:** 1 + 2 + 2 + 2 input beats; target 0.68 inputs/s, measured 0.69; 3 open gaps.
- **Design hook:** Sleet Steps runs 0.68 inputs per second: the frost-slime give the ice world its fauna.
- **Layout:** Hazard groups at 34.64, 59.02, 74.16; gaps at 27.06 (2.5), 51.43 (2.5), 66.58 (2.5); platforms: none; portals: none; enemies: snow-owl at 9.84; shards: 8.72 (height 1.85). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 104 BPM with the existing sixteen-step procedural motif.

### 05 — Penguin Parade (84 units)
- **Signature:** 7 inputs over 84 units at 8.3: 3 hazard groups, 3 gaps, 1 enemy, a pond at 39.51, 2 shards.
- **Rhythm:** 1 + 2 + 2 + 2 input beats; target 0.69 inputs/s, measured 0.70; 3 open gaps and 1 kerb.
- **Design hook:** Penguin Parade runs 0.69 inputs per second: the frost-slime give the ice world its fauna; 1 platform break the flat.
- **Layout:** Hazard groups at 34.21, 58.45, 74.04; gaps at 26.56 (2.5), 50.81 (2.5), 66.39 (2.5); platforms: kerb at 39, width 4.5, height 0.45; portals: none; enemies: icicle-bat at 9.96; shards: 8.79 (height 1.85), 41.25 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 106 BPM with the existing sixteen-step procedural motif.

### 06 — Glacier Gallery (106 units)
- **Signature:** 9 inputs over 106 units at 8.4: 3 hazard groups, 4 gaps, 2 enemies, a snowdrift at 67.8, a pond at 60.6, 2 shards.
- **Rhythm:** 1 + 2 + 2 + 2 + 2 input beats; target 0.71 inputs/s, measured 0.73; 4 open gaps and 1 kerb.
- **Design hook:** Glacier Gallery runs 0.71 inputs per second: the drift at 67.8 ends the slide the pond before it starts; the frost-slime, penguin-sentry give the ice world its fauna; 1 platform break the flat.
- **Layout:** Hazard groups at 72, 88.22, 95.92; gaps at 10.08 (2.5), 30.7 (2.5), 47.5 (2.5), 75.82 (2.5); platforms: kerb at 61.5, width 4.5, height 0.45; portals: float at 32.71; enemies: frost-slime at 26.88, penguin-sentry at 55.2; shards: 9.91 (height 1.85), 63.75 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 108 BPM with the existing sixteen-step procedural motif.

### 07 — Icefall Alley (105 units)
- **Signature:** 9 inputs over 105 units at 8.5: 3 hazard groups, 4 gaps, 2 enemies, a pond at 40.49, 2 shards.
- **Rhythm:** 1 + 2 + 2 + 2 + 2 input beats; target 0.73 inputs/s, measured 0.75; 4 open gaps and 1 kerb.
- **Design hook:** Icefall Alley runs 0.73 inputs per second: the frost-slime, penguin-sentry give the ice world its fauna; 1 platform break the flat.
- **Layout:** Hazard groups at 34.99, 59.78, 74.8; gaps at 10.2 (2.5), 51.99 (2.5), 78.37 (2.5), 86.21 (2.5); platforms: kerb at 65, width 4.5, height 0.45; portals: float at 37.03; enemies: frost-slime at 94, snowman-brute at 27.2; shards: 10.04 (height 1.85), 67.25 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 108 BPM with the existing sixteen-step procedural motif.

### 08 — Whiteout Way (103 units)
- **Signature:** 9 inputs over 103 units at 8.6: 3 hazard groups, 4 gaps, 2 enemies, a snowdrift at 31, a pond at 16.55, 2 shards.
- **Rhythm:** 1 + 1 + 1 + 2 + 2 + 2 input beats; target 0.75 inputs/s, measured 0.76; 4 open gaps and 1 kerb.
- **Design hook:** Whiteout Way runs 0.75 inputs per second: the drift at 31 ends the slide the pond before it starts; the frost-slime, penguin-sentry give the ice world its fauna; 1 platform break the flat.
- **Layout:** Hazard groups at 42, 60.26, 76.07; gaps at 27.09 (2.5), 52.37 (2.5), 68.19 (2.5), 84 (2.5); platforms: kerb at 15, width 4.5, height 0.45; portals: spring at 43.24; enemies: frost-slime at 91.88, snow-owl at 10.32; shards: 9.15 (height 1.85), 17.25 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 110 BPM with the existing sixteen-step procedural motif.

### 09 — Skater's Loop (113 units)
- **Signature:** 9 inputs over 113 units at 8.7: 3 hazard groups, 4 gaps, 2 enemies, a pond at 40.86, 3 shards.
- **Rhythm:** 1 + 2 + 2 + 2 + 2 input beats; target 0.77 inputs/s, measured 0.74; 4 open gaps and 1 kerb.
- **Design hook:** Skater's Loop runs 0.69 inputs per second: the frost-slime, penguin-sentry give the ice world its fauna; 1 platform break the flat.
- **Layout:** Hazard groups at 38.98, 65.83, 89.36; gaps at 27.41 (6.1), 55.94 (2.5), 81.39 (2.5), 97.39 (2.5); platforms: kerb at 15.5, width 4.5, height 0.45; portals: dash at 41.02; enemies: frost-slime at 105.36, icicle-bat at 10.44; shards: 9.14 (height 1.85), 27.2 (height 1.85), 17.75 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 112 BPM with the existing sixteen-step procedural motif.

### 10 — Frozen Chapel (111 units)
- **Signature:** 11 inputs over 111 units at 8.8: 4 hazard groups, 4 gaps, 2 enemies, a snowdrift at 31.41, a pond at 24.21, 3 shards.
- **Rhythm:** 2 + 2 + 2 + 2 + 2 input beats; target 0.79 inputs/s, measured 0.80; 4 open gaps and 1 kerb.
- **Design hook:** Frozen Chapel runs 0.87 inputs per second: the drift at 31.41 ends the slide the pond before it starts; the frost-slime, penguin-sentry give the ice world its fauna; 1 platform break the flat.
- **Layout:** Hazard groups at 18.63, 43.85 (double), 68.59, 79.21; gaps at 35.79 (2.5), 60.52 (2.5), 83.28 (2.5), 91.57 (2.5); platforms: kerb at 49.5, width 4.5, height 0.45; portals: float at 22.4, spring at 70.93; enemies: frost-slime at 99.64, crystal-wisp at 10.56; shards: 9.26 (height 1.85), 17.33 (height 1.85), 51.75 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 112 BPM with the existing sixteen-step procedural motif.

### 11 — Blizzard Basin (119 units)
- **Signature:** 13 inputs over 119 units at 8.9: 5 hazard groups, 4 gaps, 2 enemies, a pond at 33.69, 4 shards.
- **Rhythm:** 1 + 1 + 1 + 2 + 2 + 2 + 2 input beats; target 0.82 inputs/s, measured 0.83; 4 open gaps and 1 kerb and 1 island.
- **Design hook:** Blizzard Basin runs 0.97 inputs per second: the frost-slime, icicle-bat give the ice world its fauna; 2 platforms break the flat.
- **Layout:** Hazard groups at 27.59 (double), 61.41, 62.41 (double), 78.98, 87.19; gaps at 44.5 (4.9), 70.83 (2.5), 91.16 (2.5), 99.36 (2.5); platforms: kerb at 16.5, width 4.5, height 0.45; island at 44.5, width 2.5, height 0.5; portals: float at 46.53; enemies: icicle-bat at 107.52, frost-slime at 10.68; shards: 9.38 (height 1.85), 26.7 (height 1.73), 18.75 (height 1.65), 45.75 (height 1.7). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 114 BPM with the existing sixteen-step procedural motif.

### 12 — Icicle Hollow (119 units)
- **Signature:** 11 inputs over 119 units at 9: 3 hazard groups, 4 gaps, 3 enemies, a snowdrift at 23.5, a pond at 70.3, 4 shards.
- **Rhythm:** 2 + 2 + 2 + 2 + 2 input beats; target 0.80 inputs/s, measured 0.77; 4 open gaps and 1 kerb, 1 shelf and 1 perch.
- **Design hook:** Icicle Hollow runs 0.83 inputs per second: the drift at 23.5 ends the slide the pond before it starts; the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.
- **Layout:** Hazard groups at 11.8, 38.05 (double), 90.55; gaps at 29.8 (2.5), 56.05 (2.5), 82.3 (2.5), 99.15 (2.5); platforms: kerb at 17.5, width 4.5, height 0.45; shelf at 67.5, width 10, height 0.5; perch at 62.05, width 4.5, height 0.45; portals: spring at 42.01; enemies: icicle-bat at 107.4, frost-slime at 10.8, snowman-brute at 64.3; shards: 9.88 (height 1.8), 29.52 (height 1.85), 19.75 (height 1.65), 76.95 (height 1.7). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 116 BPM with the existing sixteen-step procedural motif.

### 13 — Cold Snap (119 units)
- **Signature:** 12 inputs over 119 units at 9.1: 3 hazard groups, 4 gaps, 3 enemies, a pond at 44.56, 4 shards.
- **Rhythm:** 2 + 2 + 2 + 2 + 2 input beats; target 0.84 inputs/s, measured 0.82; 4 open gaps and 1 kerb, 1 shelf and 1 perch.
- **Design hook:** Cold Snap runs 0.92 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.
- **Layout:** Hazard groups at 11.92 (double), 38.46, 90.55 (double); gaps at 30.12 (2.5), 56.66 (2.5), 82.21 (2.5), 98.94 (2.5); platforms: kerb at 44, width 4.5, height 0.45; shelf at 16.5, width 10, height 0.5; perch at 64.75, width 4.5, height 0.45; portals: dash at 40.64; enemies: icicle-bat at 107.28, frost-slime at 10.92, snowman-brute at 67; shards: 29.44 (height 1.85), 37.1 (height 1.85), 46.25 (height 1.65), 25.95 (height 1.7). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 116 BPM with the existing sixteen-step procedural motif.

### 14 — Aurora Arch (134 units)
- **Signature:** 13 inputs over 131 units at 9.2: 5 hazard groups, 4 gaps, 3 enemies, a pond at 25.67, 5 shards.
- **Rhythm:** 2 + 2 + 2 + 2 + 2 + 2 input beats; target 0.84 inputs/s, measured 0.86; 5 open gaps and 1 kerb, 1 island and 1 perch.
- **Design hook:** Aurora Arch runs 0.91 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.
- **Layout:** Hazard groups at 19.47 (double), 80.4, 94.79, 105.24; gaps at 11.04 (2.5), 41.97 (4.9), 60.37 (2.5), 84.27 (2.5), 113.73 (6.4); platforms: kerb at 27, width 4.5, height 0.45; island at 41.97, width 2.5, height 0.5; perch at 66.56, width 4.5, height 0.45; portals: float at 44.18, dash at 85.53; enemies: icicle-bat at 126.06, frost-slime at 37.87, snowman-brute at 68.81; shards: 10.68 (height 1.85), 18.62 (height 1.75), 36.51 (height 1.85), 29.25 (height 1.65), 43.22 (height 1.7). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 118 BPM with the existing sixteen-step procedural motif.

### 15 — Whiteout Wall (129 units)
- **Signature:** 15 inputs over 129 units at 9.3: 5 hazard groups, 5 gaps, 3 enemies, a pond at 25.05, 4 shards.
- **Rhythm:** 2 + 2 + 3 + 3 + 3 input beats; target 0.94 inputs/s, measured 0.94; 5 open gaps and 2 hovers and 1 perch.
- **Design hook:** Whiteout Wall runs 1.08 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.
- **Layout:** Hazard groups at 19.68, 44.95 (double), 74.2 (double), 91.56, 104.29; gaps at 36.42 (2.5), 65.68 (2.5), 83.03 (2.5), 95.62 (2.5), 108.52 (2.5); platforms: hover at 51.5, width 4.5, height 0.45; hover at 24.5, width 4.5, height 0.45; perch at 59.44, width 4.5, height 0.45; portals: spring at 22.53, float at 75.7; enemies: icicle-bat at 117.04, frost-slime at 11.16, snowman-brute at 61.69; shards: 9.81 (height 1.85), 18.33 (height 1.85), 53.75 (height 1.65), 26.75 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 118 BPM with the existing sixteen-step procedural motif.

### 16 — The Summit Steps (145 units)
- **Signature:** 19 inputs over 145 units at 9.4: 8 hazard groups, 4 gaps, 3 enemies, a snowdrift at 40, a pond at 17.74, 5 shards.
- **Rhythm:** 2 + 2 + 2 + 3 + 3 + 3 input beats; target 0.97 inputs/s, measured 1.02; 4 open gaps and 1 island, 1 hover and 1 perch.
- **Design hook:** The Summit Steps runs 1.23 inputs per second: the drift at 40 ends the slide the pond before it starts; the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.
- **Layout:** Hazard groups at 12.28, 37.82, 55.52 (double), 73, 81.61 (double), 113.97 (double), 131.44, 132.44 (double); gaps at 29.2 (2.5), 46.91 (2.5), 64.38 (2.5), 92.6 (4.9); platforms: island at 92.6, width 2.5, height 0.5; hover at 17, width 4.5, height 0.45; perch at 101.03, width 4.5, height 0.45; portals: float at 39.82, dash at 84.03; enemies: icicle-bat at 122.82, frost-slime at 11.28, snowman-brute at 103.28; shards: 10.31 (height 1.81), 28.21 (height 1.85), 36.22 (height 1.85), 93.85 (height 1.7), 19.25 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 120 BPM with the existing sixteen-step procedural motif.

### 17 — Hailstone Hall (144 units)
- **Signature:** 16 inputs over 144 units at 9.5: 8 hazard groups, 4 gaps, 3 enemies, a pond at 50.11, 4 shards.
- **Rhythm:** 2 + 2 + 2 + 3 + 3 + 3 input beats; target 0.99 inputs/s, measured 1.00; 4 open gaps and 2 hovers and 1 perch.
- **Design hook:** Hailstone Hall runs 1.06 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.
- **Layout:** Hazard groups at 20.11 (double), 69.49, 86.96, 95.67, 113.13, 114.13, 123.89, 132.6; gaps at 36.73 (2.5), 60.79 (2.5), 78.25 (2.5), 104.43 (2.5); platforms: hover at 25.5, width 4.5, height 0.45; hover at 126, width 4.5, height 0.45; perch at 43.19, width 4.5, height 0.45; portals: spring at 51.88, float at 99.35; enemies: icicle-bat at 122.89, frost-slime at 11.4, snowman-brute at 45.44; shards: 9.99 (height 1.85), 19.27 (height 1.77), 27.75 (height 1.65), 128.25 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 122 BPM with the existing sixteen-step procedural motif.

### 18 — Crystal Cathedral (142 units)
- **Signature:** 16 inputs over 142 units at 9.55: 8 hazard groups, 4 gaps, 3 enemies, a pond at 25.19, 5 shards.
- **Rhythm:** 2 + 2 + 2 + 3 + 3 + 3 input beats; target 1.01 inputs/s, measured 1.06; 4 open gaps and 1 island, 1 hover and 1 perch.
- **Design hook:** Crystal Cathedral runs 1.08 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.
- **Layout:** Hazard groups at 20.21, 44.93 (double), 84.48, 85.48, 103.13, 104.13, 121.79, 130.54; gaps at 36.17 (2.5), 55.97 (4.9), 75.72 (2.5), 94.38 (2.5); platforms: island at 55.97, width 2.5, height 0.5; hover at 24.5, width 4.5, height 0.45; perch at 64.57, width 4.5, height 0.45; portals: dash at 50.11, float at 89.66; enemies: icicle-bat at 113.03, frost-slime at 11.46, snowman-brute at 66.82; shards: 10.08 (height 1.85), 18.75 (height 1.85), 34.84 (height 1.85), 57.22 (height 1.7), 26.75 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 122 BPM with the existing sixteen-step procedural motif.

### 19 — North Wind (149 units)
- **Signature:** 21 inputs over 149 units at 9.6: 9 hazard groups, 4 gaps, 3 enemies, a pond at 23.44, 4 shards.
- **Rhythm:** 2 + 2 + 2 + 3 + 3 + 3 input beats; target 1.03 inputs/s, measured 1.02; 4 open gaps and 1 island, 1 hover and 1 perch.
- **Design hook:** North Wind runs 1.35 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.
- **Layout:** Hazard groups at 12.52, 37.64, 57.67 (double), 84.31 (double), 106.44, 117.35 (double), 135.2, 136.2 (double); gaps at 28.84 (2.5), 48.87 (2.5), 66.72 (2.5), 95.53 (4.9); platforms: island at 95.53, width 2.5, height 0.5; hover at 17, width 4.5, height 0.45; perch at 73.27, width 4.5, height 0.45; portals: float at 40.11, dash at 86.78; enemies: icicle-bat at 126.4, frost-slime at 11.52, snowman-brute at 75.52; shards: 10.57 (height 1.81), 27.48 (height 1.85), 96.78 (height 1.7), 19.25 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 124 BPM with the existing sixteen-step procedural motif.

### 20 — Aurora Crown (148 units)
- **Signature:** 16 inputs over 148 units at 9.7: 8 hazard groups, 4 gaps, 3 enemies, a pond at 23.59, 5 shards.
- **Rhythm:** 2 + 2 + 2 + 3 + 3 + 3 input beats; target 1.05 inputs/s, measured 1.03; 4 open gaps and 1 island, 1 hover and 1 perch.
- **Design hook:** Aurora Crown runs 1.05 inputs per second: the frost-slime, icicle-bat, snowman-brute give the ice world its fauna; 3 platforms break the flat.
- **Layout:** Hazard groups at 20.53 (double), 71.97, 89.8, 98.69, 116.53, 117.53, 127.47, 136.36; gaps at 37.02 (2.5), 60.94 (4.9), 80.91 (2.5), 107.63 (2.5); platforms: island at 60.94, width 2.5, height 0.5; hover at 26, width 4.5, height 0.45; perch at 43.66, width 4.5, height 0.45; portals: dash at 52.22, shield at 102.45; enemies: icicle-bat at 126.47, frost-slime at 11.64, snowman-brute at 45.91; shards: 10.15 (height 1.85), 19.68 (height 1.79), 35.64 (height 1.85), 62.19 (height 1.7), 28.25 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 126 BPM with the existing sixteen-step procedural motif.

## Playtest checklist

1. Confirm a single jump can clear each authored gap from its marked approach and that the destination has a clean landing window.
2. Confirm the opening twelve units are grip and the first pond is entered while grounded.
3. Confirm carry reaches the cap on a pond and has fully decayed before the next gap takeoff.
4. Confirm no slick segment ends within three units of a gap edge.
5. Confirm the SLIP chip, lean and snow spray appear while carrying, and disappear when grip returns.
6. Run every course on a desktop browser and narrow mobile viewport; verify touch targets, fullscreen, safe areas, mute, and visible version.
7. Validate on physical iPad/iPhone Safari before claiming device-level verification; browser emulation is not a substitute.
