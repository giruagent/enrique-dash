# Enrique Dash — Lava Road Course Plan

## How the courses are composed

Run `npm run levels:compose:lava` to deterministically rebuild every Lava Road layout from its level-id seed and the lava blueprint. The composer keeps each course's identity, palette, music, speed and length, lays deliberate combo beats and full reaction rests against the real portal speed profile, and writes each signature and design hook from the layout it actually built. It rejects any layout that the unchanged auto-player cannot finish without a death, a dead-band violation or a short first-beat telegraph. See [the level verification pipeline](docs/LEVEL_PIPELINE.md) for the shared physics and checks.

## Tier table

| Tier | Courses | Length | Speed | Target inputs/s |
| --- | --- | --- | --- | --- |
| 1 | 1–5 | 76–92 | 7.8–8.2 | 0.60–0.68 |
| 2 | 6–10 | 96–112 | 8.3–8.7 | 0.70–0.78 |
| 3 | 11–15 | 116–132 | 8.8–9.2 | 0.80–0.94 |
| 4 | 16–20 | 136–150 | 9.3–9.6 | 0.96–1.05 |

## Individual designs

### 01 — Cinder Steps (76 units)
- **Signature:** Charred basalt, three molten gaps and a geyser that throws you past the ember-lit steps.
- **Rhythm:** 1 + 2 + 2 + 1 input beats; target 0.62 inputs/s, measured 0.62; 3 open gaps and 1 geyser.
- **Design hook:** Cinder Steps lays out 3 hazard groups (magma spike and fire jet), 3 gaps, 1 geyser, 1 shard and 2 rock arches.
- **Layout:** Hazard groups at 9.36 [magma-spike], 33.86 [fire-jet], 56.95 [magma-spike]; gaps at 26.52 (2.5), 49.61 (2.5), 64.14 (2.5); platforms: bounce at 15, width 3.5, height 0.35; portals: none; enemies: none; shards: 8.36 (height 1.85). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 100 BPM with the existing sixteen-step procedural motif.

### 02 — Ember Stair (82 units)
- **Signature:** A geyser throws you up the ember stair while four hazard groups and three molten gaps try to stop the climb.
- **Rhythm:** 1 + 1 + 1 + 2 + 2 input beats; target 0.67 inputs/s, measured 0.67; 3 open gaps and 1 geyser.
- **Design hook:** Ember Stair lays four hazard groups across magma spike, obsidian block and fire jet, opens three lava gaps, raises one geyser at 16 and keeps a single shard by the first step.
- **Layout:** Hazard groups at 43.16 [magma-spike], 57.84 [obsidian-block], 72.52 [fire-jet]; gaps at 28.44 (2.5), 50.44 (2.5), 65.12 (2.5); platforms: bounce at 16, width 3.5, height 0.35; portals: none; enemies: cinder at 9.48; shards: 8.36 (height 1.85). arches: none; pom-poms: 0
- **Audio:** 104 BPM with the existing sixteen-step procedural motif.

### 03 — Basalt Bend (86 units)
- **Signature:** A geyser at 21 launches the bend, and a cinder waits where the basalt folds — three skins, three molten gaps.
- **Rhythm:** 2 + 2 + 1 + 1 + 1 input beats; target 0.66 inputs/s, measured 0.65; 3 open gaps and 1 geyser.
- **Design hook:** Basalt Bend lays out 4 magma spike groups, 3 open gaps and 1 shard.
- **Layout:** Hazard groups at 29.9 [magma-spike], 67.06 (double) [obsidian-block], 76.4 [fire-jet]; gaps at 13.1 (2.5), 33.46 (2.5), 50.26 (2.5); platforms: bounce at 21, width 3.5, height 0.35; portals: none; enemies: cinder at 9.6; shards: 8.48 (height 1.85). arches: none; pom-poms: 0
- **Audio:** 108 BPM with the existing sixteen-step procedural motif.

### 04 — Ashfall Run (89 units)
- **Signature:** Ashfall Run: a cinder on the first stitch, a geyser at 15, and three lava gaps under a sky of falling ash.
- **Rhythm:** 1 + 1 + 2 + 2 + 1 input beats; target 0.64 inputs/s, measured 0.64; 3 open gaps and 1 geyser.
- **Design hook:** Ashfall Run lays out 4 magma spike groups, 3 open gaps and 1 shard.
- **Layout:** Hazard groups at 51.26 [magma-spike], 71.81 (double) [obsidian-block], 79.28 [fire-jet]; gaps at 26.73 (2.5), 43.74 (2.5), 64.29 (2.5); platforms: bounce at 15, width 3.5, height 0.35; portals: none; enemies: cinder at 9.72; shards: 8.6 (height 1.85). arches: none; pom-poms: 0
- **Audio:** 110 BPM with the existing sixteen-step procedural motif.

### 05 — Slag Slope (92 units)
- **Signature:** Slag Slope: a cinder at the top, a geyser at 48, and four hazard groups stacked over three molten gaps.
- **Rhythm:** 2 + 2 + 2 + 2 input beats; target 0.71 inputs/s, measured 0.71; 3 open gaps and 1 geyser.
- **Design hook:** Slag Slope lays out 5 magma spike groups, 3 open gaps and 1 shard.
- **Layout:** Hazard groups at 17.36 (double) [magma-spike], 42.16 [obsidian-block], 66.96 (double) [fire-jet], 82.16 [magma-spike]; gaps at 34.58 (2.5), 59.38 (2.5), 74.58 (2.5); platforms: bounce at 48, width 3.5, height 0.35; portals: none; enemies: cinder at 9.84; shards: 8.72 (height 1.85). arches: none; pom-poms: 0
- **Audio:** 112 BPM with the existing sixteen-step procedural motif.

### 06 — Obsidian Gallery (96 units)
- **Signature:** Two geysers, a hopping flame at 79.8 and a cinder at 34.6 across the obsidian glass.
- **Rhythm:** 2 + 2 + 2 + 2 input beats; target 0.70 inputs/s, measured 0.69; 4 open gaps and 2 geysers.
- **Design hook:** Obsidian Gallery lays out 4 magma spike groups, 4 open gaps, 1 portal (float) and 1 shard.
- **Layout:** Hazard groups at 17.61 (double) [magma-spike], 62.81 (double) [obsidian-block]; gaps at 9.96 (2.5), 38.13 (2.5), 55.16 (2.5), 83.54 (2.5); platforms: bounce at 70, width 3.5, height 0.35; bounce at 25, width 3.5, height 0.35; portals: float at 40.17; enemies: cinder at 34.64, spark-hopper at 79.84; shards: 9.8 (height 1.85), 26.91 (height 1.21, arc of 2), 28.57 (height 1.41). arches: none; pom-poms: 0
- **Audio:** 116 BPM with the existing sixteen-step procedural motif.

### 07 — Molten Mile (100 units)
- **Signature:** Molten Mile: a hopper on the first stitch, geysers at 24 and 46, and a spring that throws you over the burn.
- **Rhythm:** 2 + 2 + 2 + 1 + 1 + 1 input beats; target 0.76 inputs/s, measured 0.76; 3 open gaps and 2 geysers.
- **Design hook:** Molten Mile lays out 5 magma spike groups, 3 open gaps, 1 portal (spring), 1 crawler and 1 shard.
- **Layout:** Hazard groups at 17.78 (double) [magma-spike], 42.29 [obsidian-block], 63.49 (double) [fire-jet], 81.38 [magma-spike]; gaps at 34.58 (2.5), 55.79 (2.5), 73.63 (2.5); platforms: bounce at 24, width 3.5, height 0.35; bounce at 46, width 3.5, height 0.35; portals: spring at 64.71; enemies: cinder at 89.12, spark-hopper at 10.08; shards: 8.91 (height 1.85), 32.9 (height 1.38, arc of 2), 34.51 (height 1.85). arches: none; pom-poms: 0
- **Audio:** 118 BPM with the existing sixteen-step procedural motif.

### 08 — Furnace Flats (104 units)
- **Signature:** Furnace Flats: geysers at 18 and 65, a float over the flats, and a hopping flame burning at 27.2.
- **Rhythm:** 1 + 2 + 2 + 2 + 2 input beats; target 0.74 inputs/s, measured 0.74; 4 open gaps and 2 geysers.
- **Design hook:** Furnace Flats lays out 4 magma spike groups, 4 open gaps, 1 portal (float), 1 crawler and 1 shard.
- **Layout:** Hazard groups at 34.99 [magma-spike], 59.78 [obsidian-block], 73.51 [fire-jet]; gaps at 10.2 (2.5), 51.99 (2.5), 77.37 (2.5), 85.21 (2.5); platforms: bounce at 18, width 3.5, height 0.35; bounce at 65, width 3.5, height 0.35; portals: float at 37.03; enemies: cinder at 93, spark-hopper at 27.2; shards: 10.04 (height 1.85), 19.97 (height 1.21, arc of 2), 21.6 (height 1.45). arches: none; pom-poms: 0
- **Audio:** 120 BPM with the existing sixteen-step procedural motif.

### 09 — Charred Causeway (108 units)
- **Signature:** Charred Causeway: 4 hazard groups across magma spike, obsidian block and fire jet, a geyser over the burn, and cinder on the lane.
- **Rhythm:** 1 + 1 + 1 + 1 + 2 + 2 + 2 input beats; target 0.80 inputs/s, measured 0.83; 4 open gaps and 1 kerb and 1 geyser.
- **Design hook:** Charred Causeway lays out 5 magma spike groups, 4 open gaps, 1 portal (dash), 1 crawler and 1 shard.
- **Layout:** Hazard groups at 35.84 [magma-spike], 45.67 [obsidian-block], 65.26 (double) [fire-jet], 81.07 [magma-spike]; gaps at 27.09 (2.5), 55.48 (2.5), 73.19 (2.5), 89 (2.5); platforms: kerb at 15, width 4.5, height 0.45; bounce at 20.5, width 3.5, height 0.35; portals: dash at 37.02; enemies: cinder at 96.88, spark-hopper at 10.32; shards: 9.15 (height 1.85), 17.25 (height 1.65), 27.73 (height 1.38, arc of 2), 29.38 (height 1.85). arches: none; pom-poms: 0
- **Audio:** 122 BPM with the existing sixteen-step procedural motif.

### 10 — Smoke Spire (112 units)
- **Signature:** Smoke Spire: 4 hazard groups across magma spike, obsidian block and fire jet, a geyser over the burn, and cinder on the lane.
- **Rhythm:** 2 + 2 + 2 + 2 + 2 input beats; target 0.78 inputs/s, measured 0.78; 4 open gaps and 1 kerb and 1 geyser.
- **Design hook:** Smoke Spire lays out 5 magma spike groups, 4 open gaps, 2 portals (float and spring), 1 crawler and 1 shard.
- **Layout:** Hazard groups at 43.35 [magma-spike], 60.32 [obsidian-block], 76.7 [fire-jet], 84.68 [magma-spike]; gaps at 10.44 (2.5), 35.38 (2.5), 64.12 (2.5), 92.79 (2.5); platforms: kerb at 49.5, width 4.5, height 0.45; bounce at 26, width 3.5, height 0.35; portals: float at 21.3, spring at 66.26; enemies: cinder at 100.76, spark-hopper at 18.41; shards: 10.23 (height 1.85), 51.75 (height 1.65), 27.55 (height 1.23, arc of 2), 28.71 (height 1.85). arches: none; pom-poms: 0
- **Audio:** 124 BPM with the existing sixteen-step procedural motif.

### 11 — Magma Falls (116 units)
- **Signature:** Magma Falls: 5 hazard groups across magma spike, obsidian block, fire jet and cinder beam, two geysers over the burn, and ember moth on the lane.
- **Rhythm:** 1 + 1 + 1 + 2 + 2 + 2 + 2 input beats; target 0.83 inputs/s, measured 0.83; 4 open gaps and 1 kerb and 2 geysers.
- **Design hook:** Magma Falls lays out 6 magma spike groups, 4 open gaps, 1 portal (float), 1 drone and 1 shard.
- **Layout:** Hazard groups at 27.28 (double) [magma-spike], 59.17 [obsidian-block], 60.17 (double) [fire-jet], 76.35 [cinder-beam], 84.46 [magma-spike]; gaps at 44 (2.5), 68.28 (2.5), 88.46 (2.5), 96.57 (2.5); platforms: kerb at 16.5, width 4.5, height 0.45; bounce at 33.5, width 3.5, height 0.35; bounce at 53, width 3, height 0.35; portals: float at 45.82; enemies: ember-moth at 104.64, cinder at 10.56; shards: 9.26 (height 1.85), 18.75 (height 1.65), 42.02 (height 1.38, arc of 2), 43.63 (height 1.85), 35.49 (height 1.21, arc of 2), 37.11 (height 1.48). arches: finish; pom-poms: 0
- **Audio:** 128 BPM with the existing sixteen-step procedural motif.

### 12 — Caldera Climb (120 units)
- **Signature:** Caldera Climb: 5 hazard groups across magma spike, obsidian block, fire jet and cinder beam, a geyser over the burn, and ember moth on the lane.
- **Rhythm:** 1 + 1 + 1 + 2 + 2 + 2 + 2 input beats; target 0.83 inputs/s, measured 0.82; 4 open gaps and 1 kerb, 1 shelf and 1 geyser.
- **Design hook:** Caldera Climb lays out 6 magma spike groups, 4 open gaps, 2 portals (spring and float), 1 drone and 1 shard.
- **Layout:** Hazard groups at 44.5 [magma-spike], 59.8 [obsidian-block], 71.9 [fire-jet], 84 [cinder-beam], 92.16 [magma-spike]; gaps at 27.59 (2.5), 63.7 (2.5), 75.79 (2.5), 100.36 (2.5); platforms: kerb at 49.5, width 4.5, height 0.45; shelf at 14.5, width 10, height 0.5; bounce at 35.5, width 3.5, height 0.35; portals: spring at 30.46, float at 65.09; enemies: ember-moth at 108.52, cinder at 10.68; shards: 9.38 (height 1.85), 51.75 (height 1.65), 23.95 (height 1.7), 38.2 (height 1.21, arc of 2), 39.83 (height 1.48). arches: finish; pom-poms: 0
- **Audio:** 130 BPM with the existing sixteen-step procedural motif.

### 13 — Ember Arcade (124 units)
- **Signature:** Ember Arcade: 4 hazard groups across magma spike, obsidian block, fire jet and cinder beam, and ember moth on the lane.
- **Rhythm:** 1 + 1 + 1 + 2 + 2 + 2 + 2 input beats; target 0.86 inputs/s, measured 0.83; 5 open gaps and 1 kerb and 1 island.
- **Design hook:** Ember Arcade lays out 5 magma spike groups, 5 open gaps, 2 portals (dash and float), 1 drone and 1 shard.
- **Layout:** Hazard groups at 44.1 (double) [magma-spike], 66.68 [obsidian-block], 83.41 [fire-jet], 91.89 [cinder-beam]; gaps at 10.8 (4.9), 56.45 (2.5), 75.16 (2.5), 95.67 (2.5), 104.15 (2.5); platforms: kerb at 18, width 4.5, height 0.45; island at 10.8, width 2.5, height 0.5; portals: dash at 34.44, float at 70.24; enemies: ember-moth at 112.4, cinder at 27.45; shards: 12.9 (height 1.35, arc of 2), 14.25 (height 1.44). arches: finish; pom-poms: 0
- **Audio:** 132 BPM with the existing sixteen-step procedural motif.

### 14 — Pyre Plains (128 units)
- **Signature:** Pyre Plains: 6 hazard groups across magma spike, obsidian block, fire jet and cinder beam, two geysers over the burn, and ember moth on the lane.
- **Rhythm:** 2 + 2 + 3 + 3 + 3 input beats; target 0.92 inputs/s, measured 0.96; 5 open gaps and 1 kerb and 2 geysers.
- **Design hook:** Pyre Plains lays out 7 magma spike groups, 5 open gaps, 2 portals (spring and dash), 1 drone and 1 shard.
- **Layout:** Hazard groups at 11.92 (double) [magma-spike], 37.1 [obsidian-block], 61.93 [fire-jet], 70.27 [cinder-beam], 91.02 [magma-spike], 103.73 [obsidian-block]; gaps at 28.76 (2.5), 53.59 (2.5), 80.68 (2.5), 95.34 (2.5), 107.94 (2.5); platforms: kerb at 42, width 4.5, height 0.45; bounce at 18, width 3.5, height 0.35; bounce at 22.5, width 3, height 0.35; portals: spring at 13.94, dash at 71.52; enemies: ember-moth at 116.28, cinder at 10.92; shards: 9.99 (height 1.59), 44.25 (height 1.65), 27.6 (height 1.38, arc of 2), 29.27 (height 1.85), 21.61 (height 1.23, arc of 2), 23.28 (height 1.31). arches: finish; pom-poms: 0
- **Audio:** 134 BPM with the existing sixteen-step procedural motif.

### 15 — Obsidian Gate (132 units)
- **Signature:** Obsidian Gate: 6 hazard groups across magma spike, obsidian block, fire jet and cinder beam, two geysers over the burn, and ember moth on the lane.
- **Rhythm:** 2 + 2 + 3 + 3 + 3 input beats; target 0.91 inputs/s, measured 0.91; 5 open gaps and 2 hovers and 2 geysers.
- **Design hook:** Obsidian Gate lays out 7 magma spike groups, 5 open gaps, 2 portals (float and spring), 1 drone and 1 shard.
- **Layout:** Hazard groups at 19.47 [magma-spike], 44.47 (double) [obsidian-block], 61.03 [fire-jet], 73.48 (double) [cinder-beam], 95.11 [magma-spike], 107.78 [obsidian-block]; gaps at 36.03 (2.5), 65.05 (2.5), 86.67 (2.5), 99.21 (2.5), 111.73 (2.5); platforms: hover at 51, width 4.5, height 0.45; hover at 24, width 4.5, height 0.45; bounce at 79, width 3, height 0.35; bounce at 29.5, width 3, height 0.35; portals: float at 22.29, spring at 75.72; enemies: ember-moth at 120.16, cinder at 11.04; shards: 9.69 (height 1.85), 53.25 (height 1.65), 26.25 (height 1.65). arches: finish; pom-poms: 0
- **Audio:** 136 BPM with the existing sixteen-step procedural motif.

### 16 — The Crucible (136 units)
- **Signature:** The Crucible: 7 hazard groups across magma spike, obsidian block, fire jet and cinder beam, and ember moth on the lane.
- **Rhythm:** 2 + 2 + 2 + 2 + 3 + 3 input beats; target 0.96 inputs/s, measured 0.99; 4 open gaps and 1 island and 1 hover.
- **Design hook:** The Crucible lays out 9 magma spike groups, 4 open gaps, 2 portals (float and dash), 1 drone and 1 shard.
- **Layout:** Hazard groups at 12.16 (double) [magma-spike], 49.07 [obsidian-block], 66.16 (double) [fire-jet], 87.37 [cinder-beam], 97.94 (double) [magma-spike], 115.04 [obsidian-block], 123.56 (double) [fire-jet]; gaps at 23.44 (2.5), 40.54 (2.5), 57.64 (2.5), 76.8 (4.9); platforms: island at 76.8, width 2.5, height 0.5; hover at 90, width 4.5, height 0.45; portals: float at 33, dash at 67.44; enemies: ember-moth at 106.51, cinder at 11.16, spark-hopper at 31.97; shards: 21.31 (height 1.38, arc of 2), 22.94 (height 1.85). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 140 BPM with the existing sixteen-step procedural motif.

### 17 — Slagworks (140 units)
- **Signature:** Slagworks: 8 hazard groups across magma spike, obsidian block, fire jet and cinder beam, and ember moth on the lane.
- **Rhythm:** 2 + 2 + 2 + 3 + 3 + 3 input beats; target 1.01 inputs/s, measured 1.01; 4 open gaps and 2 hovers.
- **Design hook:** Slagworks lays out 10 magma spike groups, 4 open gaps, 2 portals (spring and float), 1 drone and 1 shard.
- **Layout:** Hazard groups at 19.9 (double) [magma-spike], 66.26 [obsidian-block], 83.54 [fire-jet], 92.15 [cinder-beam], 109.44 [magma-spike], 110.44 [obsidian-block], 120.1 [fire-jet], 128.72 [cinder-beam]; gaps at 36.35 (2.5), 57.64 (2.5), 74.92 (2.5), 100.82 (2.5); platforms: hover at 25.5, width 4.5, height 0.45; hover at 85.5, width 4.5, height 0.45; portals: spring at 50.29, float at 95.79; enemies: ember-moth at 119.1, cinder at 11.28, spark-hopper at 44.96; shards: 9.92 (height 1.85), 27.75 (height 1.65), 87.75 (height 1.65), 34.15 (height 1.38, arc of 2), 35.8 (height 1.85), 58.36 (height 1.38, arc of 2), 60 (height 1.85). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 142 BPM with the existing sixteen-step procedural motif.

### 18 — Cinder Crown (144 units)
- **Signature:** Cinder Crown: 8 hazard groups across magma spike, obsidian block, fire jet and cinder beam, a geyser over the burn, and ember moth on the lane.
- **Rhythm:** 2 + 2 + 2 + 3 + 3 + 3 input beats; target 1.00 inputs/s, measured 0.99; 4 open gaps and 2 hovers and 1 geyser.
- **Design hook:** Cinder Crown lays out 10 magma spike groups, 4 open gaps, 2 portals (float and spring), 1 drone and 1 shard.
- **Layout:** Hazard groups at 12.4 (double) [magma-spike], 51.37 [obsidian-block], 68.84 [fire-jet], 77.55 [cinder-beam], 97.72 [magma-spike], 106.43 [obsidian-block], 123.89 [fire-jet], 132.6 [cinder-beam]; gaps at 25.2 (2.5), 42.67 (2.5), 60.13 (2.5), 89.01 (2.5); platforms: hover at 16, width 4.5, height 0.45; hover at 126, width 4.5, height 0.45; bounce at 82.5, width 3, height 0.35; portals: float at 34.96, spring at 78.92; enemies: ember-moth at 115.18, cinder at 11.4, spark-hopper at 33.91; shards: 23.75 (height 1.38, arc of 2), 25.41 (height 1.85). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 144 BPM with the existing sixteen-step procedural motif.

### 19 — Heart of Fire (147 units)
- **Signature:** Heart of Fire: 8 hazard groups across magma spike, obsidian block, fire jet and cinder beam, and ember moth on the lane.
- **Rhythm:** 2 + 2 + 2 + 3 + 3 + 3 input beats; target 1.02 inputs/s, measured 1.01; 4 open gaps and 1 island and 1 hover.
- **Design hook:** Heart of Fire lays out 10 magma spike groups, 4 open gaps, 2 portals (dash and float), 1 drone and 1 shard.
- **Layout:** Hazard groups at 20.21 (double) [magma-spike], 72.11 [obsidian-block], 89.67 [fire-jet], 98.42 [cinder-beam], 115.98 [magma-spike], 116.98 [obsidian-block], 126.79 [fire-jet], 135.54 [cinder-beam]; gaps at 36.45 (2.5), 61.26 (4.9), 80.92 (2.5), 107.23 (2.5); platforms: island at 61.26, width 2.5, height 0.5; hover at 25.5, width 4.5, height 0.45; portals: dash at 51.94, float at 102.12; enemies: ember-moth at 125.79, cinder at 11.46, spark-hopper at 45.2; shards: 10.08 (height 1.85), 62.51 (height 1.7), 27.75 (height 1.65), 34.22 (height 1.38, arc of 2), 35.89 (height 1.85). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 146 BPM with the existing sixteen-step procedural motif.

### 20 — Final Eruption (150 units)
- **Signature:** Final Eruption: 9 hazard groups across , a geyser over the burn, and ember moth on the lane.
- **Rhythm:** 2 + 2 + 3 + 3 + 3 + 3 input beats; target 1.02 inputs/s, measured 1.06; 4 open gaps and 1 island, 1 hover and 1 geyser.
- **Design hook:** Final Eruption lays out 11 magma spike groups, 4 open gaps, 2 portals (float and dash), 1 drone and 1 shard.
- **Layout:** Hazard groups at 20.32 (double) [magma-spike], 59.58 [obsidian-block], 60.58 [fire-jet], 78.23 [cinder-beam], 79.23 [magma-spike], 101.12 [obsidian-block], 112.03 [fire-jet], 129.68 [cinder-beam], 138.48 [magma-spike]; gaps at 33.13 (2.5), 50.78 (2.5), 69.43 (2.5), 90.21 (4.9); platforms: island at 90.21, width 2.5, height 0.5; hover at 104.5, width 4.5, height 0.45; bounce at 25, width 3.5, height 0.35; portals: float at 44.32, dash at 82.2; enemies: ember-moth at 120.88, cinder at 11.52, spark-hopper at 41.93; shards: 10.03 (height 1.85), 91.46 (height 1.7), 106.75 (height 1.65). arches: checkpoint, finish; pom-poms: 0
- **Audio:** 150 BPM with the existing sixteen-step procedural motif.

## Playtest checklist

1. Confirm a single jump can clear each authored gap from its marked approach and that the destination has a clean landing window.
2. Confirm raised bridges are reachable with one jump and never require a midair second jump.
3. Confirm each portal effect is readable before its next hazard and does not imply protection from gaps.
4. Confirm crawlers can be stomped or jumped, drones have a clear vertical avoidance window, and shield portals can absorb a single enemy/hazard.
5. Test the collectible HUD and completion summary on every course that carries shards.
6. Run every course on a desktop browser and narrow mobile viewport; verify touch targets, fullscreen, safe areas, mute, and visible version.
7. Validate on physical iPad/iPhone Safari before claiming device-level verification; browser emulation is not a substitute.
