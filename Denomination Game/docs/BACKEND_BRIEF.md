# Backend brief — Rupee Carnival score persistence

**For:** backend developer owning the scores microservice
**From:** the game (frontend) side
**Read this alongside:** `Give The Right Change/docs/BACKEND_BRIEF.md` (Change Maker!)

---

## 0. TL;DR — this is the *same* service

**Do not build a second service.** Rupee Carnival needs exactly the endpoints
already specified for Change Maker!, called with a different `gameId`:

```
GET  /v1/games/rupee-carnival/best
POST /v1/games/rupee-carnival/runs
```

Identical request and response shapes, identical idempotency and atomic-max
semantics, identical auth. The `(user_id, game_id)` primary key in that brief
already gives each player one best score per game.

**Everything that differs is in §2 and §3 below.** If you have read the Change
Maker brief, those two sections plus §5 are the entire delta — the rest of this
document is here so it can stand alone if someone reads it cold.

---

## 1. What the game is

Rupee Carnival (Indian currency identification, ages 6–10). Notes and coins ride
a conveyor belt; a banner asks for one denomination and the child taps it,
launching a cupcake from a slingshot. Three lives; a wrong tap or letting the
asked-for item leave the belt costs one.

Technically: **React 18 + Vite, a purely static SPA** — no server of its own, dev
server on `:5173`. Same as Change Maker in every way that matters to you: calls
come from the browser, and the game must stay fully playable when the service is
unreachable.

Today the personal best lives only in `localStorage`.

---

## 2. Scoring — where this differs from Change Maker

Both games award 10 points a go and both produce scores that are multiples of 10.
**The level relationship is completely different**, and that is the one thing
worth reading carefully.

| Concept | Rupee Carnival | Change Maker (for contrast) |
|---|---|---|
| Score unit | **10 per correct tap** (`CONFIG.pointsPerHit`) | 10 per customer served |
| So | `score % 10 === 0`, `correctHits === score / 10` | same shape |
| Lives | 3 (`CONFIG.livesAtStart`) | 3 |
| Hits to clear a level | **5 for level 1, then +1 every level** — 5, 6, 7, 8, … (`correctForLevel`) | flat 4 per level |
| Level ↔ score | **triangular, not linear** — see below | `floor(customers / 4) + 1` |
| End of run | Endless. `totalLevels` is `null`, so there is no win state and no maximum score | endless |

### The level formula

Cumulative hits to *complete* levels 1..k is `k(k + 9) / 2` — 5, 11, 18, 26, 35, …

So for `n` correct hits:

```
levelReached = 1 + floor( (sqrt(81 + 8n) - 9) / 2 )
```

Spot checks: `n=4 → 1`, `n=5 → 2`, `n=10 → 2`, `n=11 → 3`, `n=18 → 4`.

Please treat this as a **soft** consistency check, not a hard rejection. It is
derived from two gameplay constants we tune freely (`correctPerLevel: 5`,
`correctPerLevelIncrement: 1`), and if either changes the formula changes with
it. Rejecting a child's score because we retuned difficulty would be a
self-inflicted wound. Flag mismatches; do not 400 them.

### Timing floor

After a correct tap the client locks input for the cupcake flight
(`cupcakeFlightMs: 480`) plus the feedback hold (`correctFeedbackMs: 650`) —
**1130 ms per hit, not skippable in the UI.**

```
durationMs >= correctHits * 1130
```

In practice runs are far slower than this floor, because the child also has to
wait for the right denomination to appear on the belt. Same as the other game:
soft check, flag rather than reject.

---

## 3. Request body

Identical envelope to Change Maker, with game-appropriate field names:

```http
POST /v1/games/rupee-carnival/runs
Authorization: Bearer <jwt>
Idempotency-Key: <runId>
```
```json
{
  "runId": "d1f4a2c8-7b31-4e6a-9c02-5f8b1e7d3a90",
  "score": 180,
  "correctHits": 18,
  "levelReached": 4,
  "durationMs": 191400,
  "outcome": "gameover",
  "clientVersion": "denomination-game@0.1.0"
}
```

Two notes:

- **`correctHits`**, not `customersServed`. If you would rather both games sent a
  single neutral field name (`scoringEvents`?) so one validator serves both, say
  so — we would honestly prefer that and it is a trivial change on our side.
- **`outcome`** is always `"gameover"` today. It exists because the game has a
  dormant win state: setting `CONFIG.totalLevels` to a number makes the last
  level end in a win screen instead of endless play. Accepting the field now
  costs nothing and saves a contract change if we ever switch that on.

Response, idempotency, and the atomic `GREATEST` upsert are exactly as specified
in the Change Maker brief. Please reuse the implementation rather than forking it.

---

## 4. Validation summary

| Check | Rule | On failure |
|---|---|---|
| Shape | `score` integer, `0 ≤ score ≤ 100000` | 400 |
| Multiple of 10 | `score % 10 === 0` | 400 |
| Internal consistency | `correctHits === score / 10` | 400 |
| Level consistency | `levelReached === 1 + floor((sqrt(81 + 8·correctHits) − 9) / 2)` | accept, flag |
| Human speed | `durationMs >= correctHits × 1130` (when present) | accept, flag |
| Rate | ~30 submissions per user per hour | 429 |

The same caveat from the other brief applies and is worth repeating: **this game
is entirely client-side, so a determined user can POST any score.** These checks
catch casual tampering and genuine client bugs, nothing more. If a leaderboard
ever carries prizes or olympiad rankings, scoring has to move server-side.

---

## 5. Migrating the existing local best — mind the key

The stored key is **`carnival-rush.best-score`**, not `rupee-carnival.*`. The game
was called Carnival Rush before it was renamed; the key was deliberately left
alone so existing players did not lose their best score.

That matters to you only in one way: when we import the local best as a synthetic
run (per §6 of the Change Maker brief), the `gameId` we send is
**`rupee-carnival`** while the local cache is keyed on the old name. There is no
inconsistency to reconcile server-side — just don't be surprised by the mismatch
if you ever see the two side by side in a bug report.

---

## 6. Acceptance criteria

All nine criteria from the Change Maker brief apply unchanged, with these
substitutions:

- Criterion 5 becomes: `score: 55` → 400 (not a multiple of 10).
- Criterion 6 becomes: `score: 100, correctHits: 5` → 400 (inconsistent).
- Criterion 7 becomes: `score: 180, correctHits: 18, durationMs: 4000` → accepted
  with `accepted: false`, queryable for review.
- Add: `score: 180, correctHits: 18, levelReached: 9` → accepted with a flag, not
  a 400 (level 4 is expected; a mismatch is suspicious, not invalid).

---

## 7. What we will do on the game side

`src/hooks/useBestScore.js` is the only file that touches the stored best — it
currently reads and writes `localStorage` and nothing else. It becomes: read
local immediately so the number renders without waiting, fetch the server best
and take the max, submit on game over, keep local as the offline cache.

We need from you: **base URL**, **how the game obtains the JWT**, and a
**staging environment**.

One request: please confirm whether you want the neutral field name from §3. If
both games post the same shape, you write one validator and one row type, and we
stop having briefs that differ only in vocabulary.
