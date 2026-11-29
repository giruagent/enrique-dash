# SPEC ICE-0 — Ice Road foundation

Read `docs/ICE-ROAD-PLAN.md` first. This spec ships the **mechanic, the campaign skeleton, the
palette and course 1**. Courses 2–20 each get their own spec, as Wool and Lava did.

## Hard rules

- No new dependencies.
- The slip lives in the **shared simulation**, never in the renderer. `tools/auto-player.mjs`,
  `tools/level-physics.mjs` and the gate logic of `tools/level-report.mjs` must not be relaxed.
- If a course cannot be solved with the mechanic, the course design changes — not the verifier.
- All code, comments, tests and commit messages in English.

## 1. Physics — `src/game-logic.js`

```js
export const motionTuning = Object.freeze({
  // ...existing fields untouched
  slip: Object.freeze({ gain: .14, rampUp: 3.2, rampDown: 5, resting: .02 }),
});
```

New pure functions (exported, unit-tested):

```js
// Does this x fall on a slick segment?
export function slickAt(x, slick = []) -> boolean            // segments: { at, width }, at = world x of the left edge

// Where the carry is heading this frame, and how fast it may move.
export function slipTarget({ speed, slick, carry, dt }) -> number

// The one place horizontal advance happens.
export function advanceRunner({ x, speed, carry, slick, airborne, dt })
  -> { x, carry, slipped }
```

Rules the tests must pin:

1. On slick, grounded: `carry` climbs toward `speed * gain` at `rampUp` u/s², never above it.
2. Off slick, grounded: `carry` falls to 0 at `rampDown` u/s², never below 0.
3. **Airborne: `carry` is unchanged** (no friction in the air).
4. Two ponds in a row never produce more than `speed * gain`.
5. `speed + carry` is what advances `x`; with `carry = 0` the function is bit-identical to
   `x + speed * dt`.
6. `slipped` is true when `carry > resting`, which is what the HUD and the spray read.

## 2. The world must move by the same delta — `src/main.js`

Today `distance` advances and every feature group moves by `speed * dt` separately. With carry those
two numbers diverge and the world slides under the runner. **One delta, computed once per frame:**

```js
const { x: nextDistance, carry: nextCarry, slipped } = advanceRunner({ ... });
const deltaX = nextDistance - distance;
```

`deltaX` moves `distance`, `obstacles`, `gaps`, `platforms`, `collectibles`, `portals`,
`enemies`, `lavaGaps`/`slickPatches`, `snowdrifts`, scenery and the finish gate. A contract test
fails if any group is moved with `speed * dt` instead of `deltaX`.

Also in `main.js`:

- `SLIP` chip in the HUD while `slipped`, with `aria-live="polite"` on the status line (the copy is
  already announced as `Slipping!`).
- Snow spray on landing with `carry > 0`, reusing the existing particle pool.
- The runner leans forward by `min(carry / (speed * slip.gain), 1) * .18` on the render group only.

## 3. Course data — `src/levels-ice.js`

```js
export const iceLevels = [ /* ... */ ];
export function validateLevels(list, { expected = 20 } = {}) // same contract as the other campaigns
```

Every ice course carries:

- `campaign: 'ice'`
- `scenery: 'ice'`
- `slick: [{ at, width }]` — the ponds, in the same world coordinates as `gaps`
- `palette: { sky, lane, accent, platform, slick }`

Course 1 must satisfy: `slick` exists, no `slick` segment within 3.0 u of a gap edge, and the
opening strip is grip for the first 12 u.

## 4. Tooling

`tools/compose-levels.mjs` gains a fourth `campaignConfigs` entry:

```js
ice: {
  id: 'ice', levels: iceLevels, blueprint: iceBlueprint,
  levelsPath: ICE_LEVELS_PATH, planPath: ICE_PLAN_PATH,
  levelsLabel: 'src/levels-ice.js', exportName: 'iceLevels',
  tierFor: iceTierFor, bridgeCap: iceBridgeCap, openGapMinimum: iceOpenGapMinimum,
  platformKinds: {}, planComposeCommand: 'npm run levels:compose:ice',
  tierTable: iceTiers,
}
```

- `renderLevelFile` whitelist must include `slick` — the same bug that erased `lavaGaps` must not
  erase the ponds.
- `tools/ice-blueprint.mjs`: `iceTiers` (four tiers as in the plan) and twenty briefs; only course 1
  ships in this spec, the rest are one-liners with `target`, `phrase`, `rest`, `shards`.
- `npm run levels:compose:ice`, `levels:check --campaign ice`.
- Grip-zone invariant enforced by the composer **and** by a test: `min(gapEdge - slickEnd) >= 3.0`.

## 5. Accessibility — per-campaign enemies

`ENEMY_VISUALS` becomes campaign-aware:

```js
export const ENEMY_VISUALS_BY_CAMPAIGN = Object.freeze({
  core: { crawler: {...}, drone: {...} },
  wool: { ... },
  lava: { crawler, drone, beetle, ... },
  ice: { 'snow-owl': {...}, 'icicle-bat': {...}, ... },
});
export function enemyVisuals(type, campaign = 'core') -> { body, rim }
```

- `ENEMY_VISUALS` stays exported as the core set so the renderer keeps working.
- `auditCourse(level, { enemyTypes, campaign })` audits the course's own campaign palette.
- New test: **for every campaign, every enemy body clears 3:1 against every lane of that campaign**.
- Existing global test stays as the union check.

Ice bodies (measured against `#1B3247`): owl `#F2F7FF` 12.25, snowman `#E8F6FF` 11.96,
wisp `#FFD9F0` 10.31, penguin `#C9E4F5` 9.98, slime `#8FE3D0` 8.83, bat `#B9A6E8` 6.08.
Hazard `#FF5C7A` 4.43, shard `#FFE066` 10.11.

## 6. Acceptance criteria for ICE-0

1. `npm test` green, including: six slip rules, the per-campaign audit, the one-delta contract test
   and the grip-zone invariant.
2. `npm run levels:check` reports **61 courses** and 0 violations.
3. `npm run levels:compose:ice` reproduces `src/levels-ice.js` without diff.
4. Auto-player completes ice course 1 with **0 deaths**, and reports at least one frame with
   `carry > 0`.
5. Browser check (dev server, then the live site): the pond is visibly slicker than the lane, the
   runner leans and throws spray on it, the `SLIP` chip appears, and the shard/enemy contrast holds.
6. Deployed as **v3.0.0** with the README updated: "three campaigns" becomes "four campaigns".
