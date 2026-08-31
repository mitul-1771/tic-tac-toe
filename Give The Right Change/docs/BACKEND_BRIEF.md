# Backend brief — Change Maker! score persistence

**For:** backend developer owning the scores microservice
**From:** the game (frontend) side
**Status:** proposal — the four questions in §1 need answering before you build

---

## 0. TL;DR

Change Maker! is a browser game (static Next.js, no server of its own). It
currently keeps a personal best in `localStorage` under
`change-maker.best-score` and nothing else. We want that best score persisted
server-side per user, so it survives a cleared browser or a different device.

We need **two endpoints**: read a player's best, and submit a finished run. The
submit is a *monotonic max* — never a plain write. Everything else below is
detail around those two calls.

The game must stay fully playable when the service is unreachable. Score sync is
an enhancement, never a dependency.

---

## 1. Decisions we need from you

These four change the shape of the work. Everything after §1 assumes the
answer in **bold**.

1. **How is a user identified?** The game has no login today. Assumed: **the
   existing platform issues a JWT and the game receives it**, so the service
   reads the subject from `Authorization: Bearer <jwt>` and the game never sends
   a user id in the body. If instead we need anonymous device-scoped scores, say
   so — that changes the merge rules in §6 and the abuse surface in §7
   substantially.
2. **Is this one game or many?** Assumed: **the service is multi-game** and we
   pass a `gameId` of `change-maker`, so the same table serves future games.
   If it is single-purpose, drop the column.
3. **Do you want a leaderboard?** Assumed: **not in v1.** §9 sketches it so the
   schema does not have to change later, but nothing in the game needs it yet.
4. **What is the deployment origin?** We need the game's origin allow-listed for
   CORS (§8). Local dev is `http://localhost:3000`.

---

## 2. What the game actually sends, and what the numbers mean

Worth reading before designing validation, because the scoring is very
constrained — which makes cheap server-side sanity checks possible.

| Concept | Rule | Source of truth |
|---|---|---|
| Score | Exactly **10 points per customer served**. Nothing else adds score. | `CONFIG.pointsPerCustomer` |
| So | **`score` is always a non-negative multiple of 10**, and `customersServed === score / 10` | derived |
| Lives | 3. A wrong total or a timeout costs one. Run ends at zero. | `CONFIG.livesAtStart` |
| Level | Advances every **4 correct customers**. Endless. | `CONFIG.customersPerLevel` |
| So | `level === floor(customersServed / 4) + 1` | derived |
| Forced delay | After each correct answer the client holds feedback for **1150 ms** before the next customer. This is not skippable in the UI. | `CONFIG.correctHoldMs` |
| So | a run serving *n* customers cannot have taken less than **`n × 1150 ms`** | derived — see §7 |

These constants live in `lib/config.ts` and are tuned for gameplay, not for you.
**Do not hard-code them server-side as business rules.** Treat them as
*plausibility bounds* that we will tell you about if they change, and prefer
"reject the absurd" over "recompute the exact expected value".

---

## 3. Data model

```sql
CREATE TABLE game_best_score (
  user_id          TEXT        NOT NULL,
  game_id          TEXT        NOT NULL,
  best_score       INTEGER     NOT NULL CHECK (best_score >= 0),
  -- Context for the run that set the current best. Denormalised on purpose:
  -- we want to show "your best: 240, reached level 7" without a second table.
  best_customers   INTEGER     NOT NULL CHECK (best_customers >= 0),
  best_level       INTEGER     NOT NULL CHECK (best_level >= 1),
  best_achieved_at TIMESTAMPTZ NOT NULL,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game_id)
);
```

Optionally also keep every run, for analytics and for auditing suspicious
submissions. We do not need to read it back:

```sql
CREATE TABLE game_run (
  run_id        UUID        PRIMARY KEY,   -- client-generated, see §5
  user_id       TEXT        NOT NULL,
  game_id       TEXT        NOT NULL,
  score         INTEGER     NOT NULL,
  customers     INTEGER     NOT NULL,
  level_reached INTEGER     NOT NULL,
  duration_ms   INTEGER     NOT NULL,
  client_version TEXT,
  accepted      BOOLEAN     NOT NULL,      -- false = failed plausibility, kept for review
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON game_run (user_id, game_id, created_at DESC);
```

---

## 4. `GET /v1/games/{gameId}/best`

Returns the caller's best. Called once when the game boots.

```http
GET /v1/games/change-maker/best
Authorization: Bearer <jwt>
```

**200**
```json
{ "bestScore": 240, "bestCustomers": 24, "bestLevel": 7, "achievedAt": "2026-08-20T09:12:44Z" }
```

**200 with no history** — please return a body, not a 404. A new player is not an
error, and a 404 forces us to branch on status codes for the normal case:
```json
{ "bestScore": 0, "bestCustomers": 0, "bestLevel": 1, "achievedAt": null }
```

**401** — token missing/expired. The game falls back to the local best and stops
trying for the rest of the session.

---

## 5. `POST /v1/games/{gameId}/runs`

Submitted once, when a run ends (all three lives lost).

```http
POST /v1/games/change-maker/runs
Authorization: Bearer <jwt>
Content-Type: application/json
Idempotency-Key: 8f14e45f-ea0b-4b2f-9d2a-1c5b7e3a9d01
```
```json
{
  "runId": "8f14e45f-ea0b-4b2f-9d2a-1c5b7e3a9d01",
  "score": 180,
  "customersServed": 18,
  "levelReached": 5,
  "durationMs": 254310,
  "clientVersion": "change-maker@0.1.0"
}
```

`runId` is a UUID v4 the game generates when the run *starts*. It is both the
idempotency key and the primary key of `game_run`.

**200**
```json
{ "bestScore": 240, "isPersonalBest": false, "accepted": true }
```

- `bestScore` — the caller's best *after* applying this run. The game displays
  this, so it must be authoritative, not echoed input.
- `isPersonalBest` — did *this* run set it? Drives the "New best score!" badge.
  We currently decide that client-side; we would rather trust you.
- `accepted` — `false` if the run failed plausibility (§7). Still return 200 and
  still return the true `bestScore`; do not fail the request. A child who hit a
  validation edge should not see an error.

**Idempotency:** a repeat of the same `runId` must return the identical body and
must not apply the score twice. We *will* retry — mobile networks drop requests
mid-flight and the game retries once on network error.

**The update must be an atomic max, not read-then-write:**

```sql
INSERT INTO game_best_score AS b
       (user_id, game_id, best_score, best_customers, best_level, best_achieved_at, updated_at)
VALUES ($1, $2, $3, $4, $5, now(), now())
ON CONFLICT (user_id, game_id) DO UPDATE
   SET best_score       = GREATEST(b.best_score, EXCLUDED.best_score),
       -- Only carry the run context across when the score actually improved,
       -- or the level/customer figures drift out of sync with the score.
       best_customers   = CASE WHEN EXCLUDED.best_score > b.best_score
                               THEN EXCLUDED.best_customers ELSE b.best_customers END,
       best_level       = CASE WHEN EXCLUDED.best_score > b.best_score
                               THEN EXCLUDED.best_level ELSE b.best_level END,
       best_achieved_at = CASE WHEN EXCLUDED.best_score > b.best_score
                               THEN EXCLUDED.best_achieved_at ELSE b.best_achieved_at END,
       updated_at       = now()
RETURNING b.best_score;
```

A read-modify-write would silently lose a score when the same child finishes runs
in two tabs, which children absolutely do.

---

## 6. Merging the existing local best

Every current player already has a best in `localStorage`. On first authenticated
boot we do not want to throw that away, and we do not want it to overwrite a
genuinely higher server value.

Proposal: **no special endpoint.** On first boot after login the game submits the
local best as a synthetic run with a stable, derived `runId`
(`uuidv5(userId + ":local-import")`), `durationMs: null` and
`clientVersion: "local-import"`. The `GREATEST` in §5 does the right thing in
both directions, and the fixed `runId` makes it naturally idempotent — it can
only ever be imported once per user.

If you would rather have an explicit `POST /best/merge`, that is fine too; we
just need *some* path that is a max rather than a write. Please confirm which.

Note `durationMs` will be `null` for these, so §7's timing check must tolerate a
missing duration rather than treating it as zero.

---

## 7. Plausibility, and being honest about limits

**The game is entirely client-side. A determined user can POST any score they
like, and no amount of validation here changes that.** If leaderboards ever carry
real stakes (prizes, rankings), scoring has to move server-side — the client
would report *events* and you would compute the score. Please push back if
anyone assumes v1 is tamper-proof.

For v1, cheap checks that catch casual tampering and genuine client bugs:

| Check | Rule | On failure |
|---|---|---|
| Shape | `score` integer, `0 ≤ score ≤ 100000` | 400 |
| Multiple of 10 | `score % 10 === 0` | 400 — the game cannot produce anything else |
| Internal consistency | `customersServed === score / 10` | 400 |
| Level consistency | `levelReached === floor(customersServed / 4) + 1` | 400 |
| Human speed | if `durationMs` present: `durationMs ≥ customersServed × 1150` | accept, `accepted: false`, flag for review |
| Rate | max ~30 run submissions per user per hour | 429 |

Treat the timing check as soft — a paused tab, a slow device or a config change
on our side could trip it, and a false positive that blocks a legitimate child's
score is worse than a false negative that inflates a number.

---

## 8. Cross-cutting

- **CORS** — allow the game origin, methods `GET, POST, OPTIONS`, header
  `Authorization, Content-Type, Idempotency-Key`. Credentials not needed (bearer
  token, not cookies).
- **Latency** — both calls are off the critical path; the game never blocks on
  them. Anything under ~500ms p95 is fine.
- **Timeouts** — the game aborts after 5s and falls back to the local best.
- **Errors** — please return a consistent JSON body
  (`{ "error": { "code": "...", "message": "..." } }`). We log the code and move on.
- **Availability** — if the service is down the game is unaffected: local best
  still shows, runs are dropped. We are not queueing offline runs in v1; tell us
  if you would rather we did.

---

## 9. Not in v1, but do not paint us into a corner

- **Leaderboard** — `GET /v1/games/{gameId}/leaderboard?scope=school|global&limit=20`
  returning display name + score + rank. The schema in §3 already supports it;
  the missing piece is what display name we are allowed to show for a child, which
  is a privacy question, not a technical one.
- **Per-level analytics** — which denominations children get wrong most often
  would be genuinely useful pedagogically, and is a different (event-stream)
  shape from this. Worth designing separately rather than bolting onto runs.

---

## 10. Acceptance criteria

1. `GET /best` for a brand-new user returns `200` with `bestScore: 0`, not `404`.
2. `POST /runs` with score 120 then score 80 leaves `bestScore` at 120, and the
   second response reports `isPersonalBest: false`.
3. Submitting the **same `runId` twice** returns byte-identical bodies and leaves
   one row in `game_run`.
4. Two concurrent `POST /runs` for the same user (scores 100 and 200, fired
   together) end with `bestScore: 200` — never 100.
5. `score: 55` is rejected 400 (not a multiple of 10).
6. `score: 100, customersServed: 5` is rejected 400 (inconsistent).
7. `score: 200, customersServed: 20, durationMs: 3000` is accepted with
   `accepted: false` and is queryable for review.
8. A run submitted with an expired token returns 401 and writes nothing.
9. Service returning 500 or timing out leaves the game fully playable.

---

## 11. What we will do on the game side

Once the contract is agreed, the frontend change is small and contained —
`hooks/useBestScore.ts` currently reads and writes `localStorage` and nothing
else. It becomes: read local immediately (so the number renders instantly), fetch
the server best and take the max, submit on game over, keep writing local as the
offline cache. No other part of the game touches the score.

We will need from you: **base URL**, **how the game obtains the JWT**, and a
**staging environment** to point at.
