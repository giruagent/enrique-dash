# Enrique Dash — Ice Road: design plan

A fourth campaign, twenty courses, and one new verb: **the road is ice, and ice does not let you
stop**. Everything below is grounded in the numbers the game already runs (`src/game-logic.js`),
not in estimates.

## 1. The mechanic: carry

The runner has no horizontal input, so "slip" cannot mean braking. It means **momentum that
survives takeoff**:

- The road has two surfaces: `grip` (every course so far) and `slick` (ice).
- Standing on slick builds a `carry` velocity toward `speed × 0.14` over about 0.31 s.
- Leaving the slick surface decays it over 0.2 s.
- **In the air, carry is frozen.** That is the whole mechanic: the jump you started on ice travels
  further than the jump you started on grip.

Advance becomes `x += (speed + carry) × dt`, and it lives in the shared motion step, so the game and
the auto-player inherit the same physics — the verifier cannot be lied to by a cosmetic slide.

### Measured impact

| Measure | Value |
| --- | --- |
| Apex of a jump | 1.852 u |
| Air time | 0.678 s |
| Range at speed 7.8 | 5.29 u → **6.03 u** with full carry (+0.74) |
| Range at speed 9.0 | 6.10 u → **6.96 u** (+0.85) |
| Range at speed 9.6 | 6.51 u → **7.42 u** (+0.91) |

Roughly one and a quarter runner-widths of extra travel. Enough to feel, small enough that a course
can be built around it.

### Invariants the composer must enforce

1. **Grip zone before every edge.** No slick segment may end within **3.0 u** of a gap edge or a
   hazard. Every takeoff that has to be precise happens on grip. The single exception is a
   **carry-designed gap** (courses 3, 9, 14): there the takeoff is deliberately on the pond, and the
   composer must prove both halves — the gap is completed *with* the pond and the same gap kills the
   runner without it, which is exactly the fixture now guarding the mechanic.
2. **Ice gaps get room.** A gap whose takeoff is slick needs `width + 1.0 ≤ range(speed, carry)`.
3. **Carry never stacks** — one clamped value, no accumulation across ponds.
4. **Readable state.** The slick surface is visibly polished, the runner leans and throws snow spray,
   and a `SLIP` chip appears while `carry > 0.2`. A mechanic the player cannot see is a bug.
5. **The auto-player plans with carry.** `tools/auto-player.mjs` calls the same step; a course that
   only passes when carry is ignored is rejected.

### The three kinds of ice course

- **Carry as gift** (courses 3, 9, 14): a jump that only reaches the far shelf because of the carry.
- **Carry as trap** (courses 11, 13, 19): the ice ends on a hazard, and the correct play is to jump
  one beat earlier than the painted mark suggests.
- **Carry as rhythm** (courses 6, 10, 15): pond → shelf → pond, where the landing point shifts.

## 2. Palette, measured

Chosen so the whole existing accessibility suite stays green, and audited the same way.

| Role | Colour | Note |
| --- | --- | --- |
| Sky / fog | `#0C1B2A` | polar night, aurora band above |
| Lane | `#1B3247` | glacier blue |
| Ice shelf / platform | `#E8F6FF` | with a `#7FD8FF` edge |
| Slick (pond) | `#2E5F7E` + sheen | brighter and glossier than the lane |
| Hazard | `#FF5C7A` | warm core, never reads as ice |
| Shard | `#FFE066` | unchanged gold |
| Aurora | `#6FE3C4` → `#8AB4FF` | scenery only |

Contrast on the lane `#1B3247`: every ice enemy **≥ 6.08:1**, hazard **4.43:1**, shard **10.11:1**.

**Architectural consequence:** the warm lava bodies (`cinder #9C5A3A`) score **1.96:1** on this
lane. Reusing one global enemy palette is therefore impossible. `ENEMY_VISUALS` becomes a function
of the campaign, and the audit runs **per campaign**: every enemy body against that campaign's
lanes. The union check stays, so a body can never be shared into a world where it disappears.

## 3. New characters (planned before building)

### Enemies

Every one reuses a collision profile that the auto-player already models — only silhouette,
animation and palette change. No new hitbox enters the simulation.

| Character | Profile | Silhouette | Behaviour (cosmetic) | Body |
| --- | --- | --- | --- | --- |
| Snow Owl | `moth` | wide wings, two amber eyes | glides, wings beat slowly | `#F2F7FF` |
| Icicle Bat | `drone` | thin body, jagged wings | hangs from an icicle, drops into the lane | `#B9A6E8` |
| Frost Slime | `crawler` | squat blob, frozen core | bounces in place | `#8FE3D0` |
| Penguin Sentry | `beetle` (stompable) | round belly, orange beak | belly-slides back and forth | `#C9E4F5` |
| Snowman Brute | `crawler` wide (stompable) | three snowballs, twig arms | lumbers, head wobbles | `#E8F6FF` |
| Crystal Wisp | `ember-moth` | floating shard cluster | drifts on a sine | `#FFD9F0` |

Stompable profiles keep the existing stomp rule (`.82` minimum height, `.65` upward limit); the
brute is wide but its ground slab is the same, so a jump that clears a crawler clears it.

### Objects and props

- **Frozen pond** — the slick segment. The mechanic itself, drawn as polished ice with sheen streaks.
- **Snowdrift** — a soft snow *surface*, not a ledge: it does not move the runner vertically at all, it only brings `carry` to zero. That is deliberate: a launcher in the middle of a beat flies the runner over the next hazard and the gate rejects it (seven inputs became two in the experiment), while a pure grip patch cannot disturb the rhythm.
- **Ice shelf** — platform kind with icicles hanging underneath.
- **Icicle fence** — hazard skin: `#FF5C7A` core inside a translucent blue casing.
- **Frozen geyser** — spring pad that also zeroes carry: the reward for a grip reset.
- **Skate ring** — the existing power-up portal, recoloured to a cold ring.
- **Aurora gate** — finish arch with a green→violet band.
- **Snow spray** — pooled particles on landing and while sliding (no new system).
- **Enrique's kit** — scarf and goggles. Cosmetic only; the collision box does not move.

## 4. Chapters and courses

| Chapter | Courses | Name |
| --- | --- | --- |
| 1 | 1–5 | FROSTLINE PASS |
| 2 | 6–10 | GLACIER GALLERY |
| 3 | 11–15 | BLIZZARD BASIN |
| 4 | 16–20 | THE SUMMIT |

### Tier table

| Tier | Courses | Length | Speed | Inputs/s |
| --- | --- | --- | --- | --- |
| 1 | 1–5 | 78–94 | 7.9–8.3 | 0.60–0.69 |
| 2 | 6–10 | 98–114 | 8.4–8.8 | 0.70–0.79 |
| 3 | 11–15 | 118–134 | 8.9–9.3 | 0.80–0.95 |
| 4 | 16–20 | 138–152 | 9.4–9.7 | 0.96–1.06 |

### Individual designs

| # | Course | Length | Signature |
| --- | --- | --- | --- |
| 1 | Frostline Pass | 78 | A slip strip on a straight. No gap on ice: learn the lean. |
| 2 | Snowdrift Bend | 82 | First drift: a pond at 16.6, snow at 23.5 that takes the carry away. |
| 3 | Rime Ridge | 86 | **Carry as gift**: a shelf only reachable with carry. |
| 4 | Sleet Steps | 84 | Platform steps with snow caps. |
| 5 | Penguin Parade | 84 | Penguin sentries, first stompable ice enemy. |
| 6 | Glacier Gallery | 106 | **Carry as rhythm**: pond between two hazards. |
| 7 | Icefall Alley | 105 | Icicle fences and a hanging shelf. |
| 8 | Whiteout Way | 103 | Owl air traffic on a narrow lane. |
| 9 | Skater's Loop | 113 | Two ponds in a row; carry is clamped, never doubled. |
| 10 | Frozen Chapel | 111 | Geyser into a shelf, geyser zeroes carry. |
| 11 | Blizzard Basin | 119 | **Carry as trap**: drift → pond → hazard. |
| 12 | Icicle Hollow | 119 | Bat dive over a fence. |
| 13 | Cold Snap | 119 | **Carry as trap**: land on ice, the hazard is 3.2 u later. |
| 14 | Aurora Arch | 134 | A long shard arc over a pond. |
| 15 | Whiteout Wall | 129 | **Carry as rhythm**: stair of ice shelves. |
| 16 | The Summit Steps | 145 | Every verb: drift, pond, shelf, geyser. |
| 17 | Hailstone Hall | 144 | Snowman brutes on a wide lane. |
| 18 | Crystal Cathedral | 142 | Wisp + shard arcs on the fastest surfaces. |
| 19 | North Wind | 149 | Fastest tier; the trap pattern at speed. |
| 20 | Aurora Crown | 148 | Finale: pond → early jump → drift → gate. |

## 5. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Slip makes a course unsolvable with one input | Carry capped at 14 %, grip zones enforced, verifier re-simulates and refuses a course that only passes without carry |
| The bright world breaks enemy contrast | Per-campaign palette + per-campaign audit test (this plan already found the collision: cinder 1.96:1) |
| Slip feels like a bug rather than a mechanic | Lean, spray, `SLIP` chip, and the pond is visually unmistakable |
| Particles cost frames on iPad | Reuse the pooled system; no post-processing, no new materials per frame |
| A course becomes a copy of a lava one | Each course carries a signature line in the blueprint and a test that the signature is present |

## 6. Implementation order

- **ICE-0** (foundation): carry in the shared motion step + tests, `src/campaigns.js` entry,
  `src/levels-ice.js`, `tools/ice-blueprint.mjs`, per-campaign enemy palette and audit, palette and
  scenery, course 1. Deployed as `v3.0.0`.
- **ICE-1 … ICE-20**: one course per deployment, same pipeline as Wool and Lava (`ship2.sh`), with
  `npm test`, `levels:check`, `levels:compose:ice` and a browser pass before each ship.
- **ICE-21**: the 20-course audit — 20/20 completable, 0 deaths, and every course re-run with carry
  disabled to prove the slip is load-bearing where the design says it is.
