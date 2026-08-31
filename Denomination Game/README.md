# Rupee Carnival — Indian Currency Quest

A carnival-themed, landscape 2D React game that teaches children to identify
Indian currency. Notes and coins ride a conveyor belt; the child is asked for one
denomination and taps it, launching a cupcake from a slingshot.

**Status:** working build, score sync wired up 30 Aug 2026.

> Formerly "Carnival Rush". The localStorage key is still
> `carnival-rush.best-score`, deliberately left alone through the rename so
> existing players keep their score. The API's `gameId` is `rupee-carnival`.

---

## Running it

```bash
cd "Denomination Game"
npm install          # first time only
npm run dev          # http://localhost:5173
```

```bash
npm run build        # production bundle into dist/
npm run preview      # serve the built bundle
```

Landscape only — a portrait device gets a "turn your device sideways" prompt.

---

## Score sync

Best scores persist to the streak-onboarding service. Contract:
`RUPEE_CARNIVAL_BACKEND_INTEGRATION.md`. Implementation: `src/api/scores.js` plus
`src/hooks/useBestScore.js`.

| | |
|---|---|
| **Default endpoint** | `https://streak-onboarding.el.r.appspot.com/v1/games` |
| **Override** | `VITE_SCORES_BASE_URL` — see `.env.example` |
| **Disable** | set `VITE_SCORES_BASE_URL=` (empty); the game runs on localStorage alone |
| **Identity** | anonymous `X-Player-Id` UUID, generated once and kept in localStorage |

Two rules govern the whole integration: **nothing throws** and **nothing blocks**.
Every call resolves to a value or `null`, the local best renders immediately and
is only ever revised upward by the server, and with the service down the game
behaves exactly as it did before any of this existed. Verified by pointing
`VITE_SCORES_BASE_URL` at a dead port: best still shown, game fully playable, no
uncaught errors.

**`durationMs` is never sent.** The game has no whole-run wall-clock — its clock
resets per level — and the field is optional. One consequence: the server's
timing-floor check only runs when `durationMs` is present, so our runs are never
subject to it.

### Testing against a stub

`scripts/stub-scores-server.mjs` implements enough of the contract to exercise the
integration without posting test runs to production — both endpoints, atomic-max
on best, idempotency by `runId`, the hard 400s and the soft level check. It logs
every request, which is the point.

```bash
node scripts/stub-scores-server.mjs                                   # :8000
VITE_SCORES_BASE_URL=http://localhost:8000/v1/games npm run dev
```

### The level formula

The server derives the expected level from the score:
`levelReached = 1 + floor((sqrt(81 + 8n) - 9) / 2)`, where cumulative hits to
clear *k* levels is `k(k+9)/2`.

That is the closed form of this game's own progression (`correctPerLevel: 5`,
`correctPerLevelIncrement: 1`) — verified to agree at every hit count from 0 to
400, so live runs come back `accepted: true`.

**If you retune either constant, the two drift** and every run comes back
`accepted: false` until the backend formula is updated to match. The score itself
still persists; only the soft flag changes.

---

## How it plays

| | |
|---|---|
| **Goal** | Tap the denomination shown in the banner at the top before it leaves the belt |
| **Lives** | 3. A wrong tap costs one; letting the target slide past also costs one |
| **Level** | 5 correct hits clears level 1, then one more each level — 5, 6, 7, 8… |
| **Levels** | Endless — the belt speeds up 20% per level, capped at level 10. Past that the rising hit requirement is the only thing still ramping |
| **Score** | +10 per correct hit. Best score persists in localStorage and syncs to the server |
| **Fair play** | A miss only costs a life if the item was reachable when it became the target, and the game never asks for a denomination already sliding off the belt |
| **Pause** | Header button, or Space/Escape. Auto-pauses on tab switch |
| **Sound** | Mute button in the header; preference persists |

---

## Project structure

```
src/
├── config.js              ALL game tuning — speed, levels, hitboxes, timings
├── data/currency.js       the 12 denominations, their art and prompt pools
├── audio/sound.js         synthesised sound effects + carnival music
├── hooks/
│   ├── useGameClock.js    pausable clock that drives belt positions
│   └── useBestScore.js    localStorage best score
├── components/
│   ├── Header.jsx         lives, score, level, mute, pause
│   ├── FairyLights.jsx    decorative wire + bulbs
│   ├── GameScreen.jsx     the conveyor loop and hit handling
│   ├── CurrencyItem.jsx   one note or coin (photo or CSS fallback)
│   ├── PromptBanner.jsx   "find this" banner — picture + value, top centre
│   ├── Slingshot.jsx      SVG slingshot with the two animated states
│   ├── Cupcake.jsx        the projectile
│   ├── StartScreen.jsx    title screen
│   └── Overlays.jsx       pause / level-up / win / game-over / confetti
├── assets/notes/          7 note photos (JPEG)
├── assets/coins/          5 coin photos (PNG with alpha)
└── App.jsx                the screen state machine
```

Design tokens (colours, type, spacing, radii) are ported into
`tailwind.config.js` from `stitch_indian_currency_kids_quest/tactile_play/DESIGN.md`.

---

## Four things worth knowing before you change anything

**1. Belt positions are derived, not accumulated.**
`useGameClock` returns elapsed ms that only advances while playing. Each item's
position is `x = spawnX − elapsed × speed`. Nothing accumulates, so there's no
drift over a long session and pause is exact — the clock simply stops. If you
change how items move, keep this property.

**2. Never put side effects inside a `setState` updater.**
The miss penalty (`GameScreen.jsx`) originally called `onMiss()` from inside a
`setItems(prev => …)` callback. React's StrictMode double-invokes updater
functions in development, so every missed note deducted **two** lives — which
reads as a game-balance problem, not a bug. Misses are now computed in the effect
body, before `setItems`.

**3. Web Audio's `resume()` is asynchronous.**
An earlier version gated every sound on `ctx.state === 'running'` immediately
after calling `resume()`, which made the whole game silent — the state is still
`'suspended'` on the next line. `canPlay()` deliberately does *not* check the
state; Web Audio schedules fine while suspended and plays on resume. There's also
a first-gesture fallback, because Vite's hot reload resets module state mid-session.

Debug from the browser console: `__audio()` reports context state, unlocked,
muted and master gain.

**4. The slingshot is SVG, driven by one number.**
`Slingshot.jsx` animates from `t` alone: `t = 1` extended (pouch back, bands
taut, cupcake loaded), `t = 0` released, `t < 0` overshoot past the prongs —
which is what sells the snap. Band endpoints are recomputed per frame rather
than transitioned in CSS, because browsers support transitioning SVG geometry
attributes patchily. The pure geometry is exported as `poseAt(t)` so the
animation can be checked without mounting React. Shot cycle is 460ms (release 90
/ settle 110 / reload 260) against a 480ms cupcake flight, so it reloads just as
the cupcake lands. All timings live in the `TIMING` constant.

---

## Tuning

Everything lives in `src/config.js`:

| Setting | Now | Effect |
|---|---|---|
| `totalLevels` | `null` | `null` = endless. Set a number to end there and show the win screen |
| `correctPerLevel` | 5 | Hits to clear a level |
| `pointsPerHit` | 10 | The floating "+10" |
| `baseSpeedPxPerSec` | 110 | Level 1 belt speed |
| `speedMultiplierPerLevel` | 1.2 | +20% per level |
| `maxSpeedPxPerSec` | 420 | Ceiling, hit at level 10 (~2.4s to cross) |
| `minHitboxPx` | 96 | Minimum tappable square (brief required ≥80) |
| `livesAtStart` | 3 | |
| `showPromptImage` | `true` | Show a picture of the target in the banner. See the note below |
| `missCostsLife` | `true` | Letting the target leave the belt costs a life |
| `keepPromptAfterMiss` | `true` | Re-ask the same denomination after a miss, rather than moving on |

### The prompt picture is a pedagogical trade-off

With `showPromptImage: true` the child matches image-to-image, which makes the
task obvious for a young or pre-reading player. With it `false` they have to
recall *which note is ₹50*, which is the actual learning objective. Worth
considering showing the picture on early levels and hiding it later.

### How harsh is the miss rule?

| Level | Time to spot a target | 3 lives gone in |
|---|---|---|
| 1 | 12.4s | 11s |
| 5 | 6.0s | 7.2s |
| 10 | 3.2s | 5.5s |

Forgiving at level 1; by level 8+ an inattentive child loses everything in about
five seconds. Dials are `missCostsLife` and `keepPromptAfterMiss`.

Which denominations get *asked for* per level is `promptPoolForLevel()` in
`src/data/currency.js`. Early levels avoid the coin-vs-note trap (₹10 and ₹20
exist as both), which is the hardest discrimination for children.

---

## Assets

**All 12 denominations use real RBI specimen photographs**, supplied by Mitul and
optimised from ~3.8 MB down to ~1.0 MB (notes → JPEG at 560px; coins stayed PNG
for their alpha channel). **Originals are preserved untouched in `Note Assets/`.**

Coins render with a soft drop-shadow rather than the notes' hard border, because
a drawn frame around a photographed coin looks wrong. Coin widths come from each
image's own aspect ratio, so the 12-sided ₹20 and slightly oval ₹1 aren't
squashed into circles.

### Adding or replacing artwork

The CSS fallback in `CurrencyItem.jsx` is still there and still works, so to
swap any item's art:

1. Put the file in `src/assets/notes/` (or `coins/`)
2. Import it at the top of `currency.js`
3. On that entry set `img`, `aspect` (measured width ÷ height), and `h`/`w` so
   that `w ≈ h × aspect`

`CurrencyItem` picks the photo automatically when `img` is present. The prompt
banner uses the same image, so it updates too.

`assets/gebby.jpg` — the original Stitch slingshot illustration — is no longer
referenced, since the slingshot is now SVG. Left on disk in case you want it back.

---

## Open items

1. **₹2000 has been removed** — withdrawn from circulation in May 2023, so a child
   today would essentially never handle one. `INCLUDE_WITHDRAWN = false` in
   `currency.js`; the data entry and artwork remain, so flipping the flag back
   restores it as both a prompt and a belt distractor.
2. **Not tested with actual children.** Everything verified so far is
   arithmetic, wiring and signal levels. Whether a seven-year-old can tell a ₹10
   note from a ₹10 coin at 110 px/s is the question that matters, and it hasn't
   been answered.
3. **Miss penalty may be too harsh at high levels** — see the table above.
4. **The prompt picture makes the task easier than the learning objective** —
   see the note above.
5. **No sound on level start**, only on level complete. A "go!" cue might help.
6. **Coins could be ~40% smaller** as WebP, but macOS `sips` can't write it.
   `cwebp` via Homebrew would do it.
7. **`render-test.mjs`** in the project root is a dev tool for measuring the
   synthesised audio (renders each effect through a real Web Audio engine and
   reports RMS/peak). Needs the `node-web-audio-api` devDependency. Both can be
   deleted — the game doesn't use either.
8. **No version control.** No git repo, so there's no fallback for a bad edit.

## Source material

`stitch_indian_currency_kids_quest/` holds the original Stitch design files —
`DESIGN.md` (the token system and style direction) and two screen mockups with
their HTML. Left untouched as reference. The mockup labelled its bottom-left
image `alt="Gebby"`, but the asset is actually the slingshot illustration; there
is no character art.
