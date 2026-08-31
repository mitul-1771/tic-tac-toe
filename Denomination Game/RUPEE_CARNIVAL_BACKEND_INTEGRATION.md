# Rupee Carnival — Backend Integration Guide

**Audience:** Frontend / Claude integrating the Rupee Carnival (formerly Carnival Rush) static game with streak-onboarding score persistence.

**Production base URL:**

```text
https://streak-onboarding.el.r.appspot.com/v1/games
```

**Game ID (path segment):** `rupee-carnival`

> **LocalStorage note:** The stored best key is still `carnival-rush.best-score` (legacy name). API `gameId` is always `rupee-carnival`.

---

## Identity (v1)

Every request requires a stable anonymous player id:

```http
X-Player-Id: <uuid-v4>
```

- Generate once on first visit (`crypto.randomUUID()`).
- Persist in `localStorage` (e.g. key `rupee-carnival.player-id` or reuse a shared site-wide player id).
- Reuse on every API call for this browser/device.
- JWT auth is **not** required in v1.

---

## Scoring rules (must match payload you send)

| Concept | Rule |
|---------|------|
| Points | **10 per correct tap** — score is always a multiple of 10 |
| `scoringEvents` | Must equal `score / 10` (alias: `correctHits`) |
| Lives | 3 (client-only; not sent to API) |
| Level | Triangular progression — see formula below; **soft** check (mismatch → **200** with `accepted: false`, not 400) |
| Timing floor | If `durationMs` sent: must be ≥ `scoringEvents × 1130` ms — soft |
| End state | Send `"outcome": "gameover"` today (dormant win state may use other values later) |

### Level formula

Cumulative hits to complete levels 1..k: `k(k + 9) / 2` → 5, 11, 18, 26, 35, …

For `n` correct hits (`scoringEvents`):

```text
levelReached = 1 + floor( (sqrt(81 + 8*n) - 9) / 2 )
```

**Spot checks:**

| correctHits | levelReached |
|-------------|--------------|
| 4 | 1 |
| 5 | 2 |
| 10 | 2 |
| 11 | 3 |
| 18 | 4 |

---

## Endpoints

### 1. GET personal best — on game boot

```bash
curl -sS "https://streak-onboarding.el.r.appspot.com/v1/games/rupee-carnival/best" \
  -H "X-Player-Id: d1f4a2c8-7b31-4e6a-9c02-5f8b1e7d3a90"
```

**200 — brand-new player:**

```json
{
  "bestScore": 0,
  "bestScoringEvents": 0,
  "bestCustomers": 0,
  "bestLevel": 1,
  "achievedAt": null
}
```

**200 — returning player:**

```json
{
  "bestScore": 180,
  "bestScoringEvents": 18,
  "bestCustomers": 18,
  "bestLevel": 4,
  "achievedAt": "2026-08-22T14:30:00.000Z"
}
```

| Field | Type | Notes |
|-------|------|-------|
| `bestScore` | integer | Authoritative server best |
| `bestScoringEvents` | integer | Correct taps at best run |
| `bestCustomers` | integer | Present for API symmetry; same value as `bestScoringEvents` |
| `bestLevel` | integer | Level at best run |
| `achievedAt` | string \| null | ISO-8601 UTC |

**400 — missing / invalid `X-Player-Id`:** same shape as Change Maker (`missing_player_id`, `invalid_player_id`).

---

### 2. POST finished run — on game over

Generate `runId` as UUID v4 **when the run starts**.

```bash
curl -sS -X POST "https://streak-onboarding.el.r.appspot.com/v1/games/rupee-carnival/runs" \
  -H "X-Player-Id: d1f4a2c8-7b31-4e6a-9c02-5f8b1e7d3a90" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: d1f4a2c8-7b31-4e6a-9c02-5f8b1e7d3a90" \
  -d '{
    "runId": "d1f4a2c8-7b31-4e6a-9c02-5f8b1e7d3a90",
    "score": 180,
    "scoringEvents": 18,
    "levelReached": 4,
    "durationMs": 191400,
    "outcome": "gameover",
    "clientVersion": "denomination-game@0.1.0"
  }'
```

**Preferred body field:** `scoringEvents`  
**Accepted alias:** `correctHits`

| Field | Required | Type | Notes |
|-------|----------|------|-------|
| `runId` | yes | UUID string | Idempotency key |
| `score` | yes | integer | 0–100000, multiple of 10 |
| `scoringEvents` | yes* | integer | `score / 10` (*or `correctHits`) |
| `levelReached` | yes | integer | Should match formula; wrong → soft flag |
| `durationMs` | no | integer \| null | Wall-clock ms for the run |
| `outcome` | no | string | `"gameover"` today |
| `clientVersion` | no | string | e.g. `"denomination-game@0.1.0"` |

**200 — success:**

```json
{
  "bestScore": 180,
  "isPersonalBest": true,
  "accepted": true
}
```

**200 — soft failure (wrong level — still persisted if score qualifies):**

Example: 18 hits but `levelReached: 9` (expected 4):

```bash
curl -sS -X POST "https://streak-onboarding.el.r.appspot.com/v1/games/rupee-carnival/runs" \
  -H "X-Player-Id: d1f4a2c8-7b31-4e6a-9c02-5f8b1e7d3a90" \
  -H "Content-Type: application/json" \
  -d '{
    "runId": "22222222-2222-4222-8222-222222222222",
    "score": 180,
    "scoringEvents": 18,
    "levelReached": 9,
    "durationMs": 250000,
    "outcome": "gameover",
    "clientVersion": "denomination-game@0.1.0"
  }'
```

```json
{
  "bestScore": 180,
  "isPersonalBest": true,
  "accepted": false
}
```

**200 — soft failure (impossible timing):**

```bash
curl -sS -X POST "https://streak-onboarding.el.r.appspot.com/v1/games/rupee-carnival/runs" \
  -H "X-Player-Id: d1f4a2c8-7b31-4e6a-9c02-5f8b1e7d3a90" \
  -H "Content-Type: application/json" \
  -d '{
    "runId": "33333333-3333-4333-8333-333333333333",
    "score": 180,
    "scoringEvents": 18,
    "levelReached": 4,
    "durationMs": 4000,
    "outcome": "gameover"
  }'
```

```json
{
  "bestScore": 180,
  "isPersonalBest": true,
  "accepted": false
}
```

**400 — hard validation (same as Change Maker):**

```json
{
  "error": {
    "code": "invalid_score_multiple",
    "message": "score must be a multiple of 10"
  }
}
```

```json
{
  "error": {
    "code": "inconsistent_scoring_events",
    "message": "scoringEvents inconsistent with score"
  }
}
```

**429 — rate limit:**

```json
{
  "error": {
    "code": "rate_limited",
    "message": "Too many run submissions. Please try again later."
  }
}
```

---

## Local best import

Read existing best from `carnival-rush.best-score`. Submit once as synthetic run:

```bash
curl -sS -X POST "https://streak-onboarding.el.r.appspot.com/v1/games/rupee-carnival/runs" \
  -H "X-Player-Id: d1f4a2c8-7b31-4e6a-9c02-5f8b1e7d3a90" \
  -H "Content-Type: application/json" \
  -d '{
    "runId": "00000000-0000-4000-8000-000000000002",
    "score": 100,
    "scoringEvents": 10,
    "levelReached": 2,
    "durationMs": null,
    "clientVersion": "local-import",
    "outcome": "gameover"
  }'
```

Stable derived `runId` (uuidv5 of `playerId + ":local-import"`) ensures idempotency.

---

## Recommended client flow (`src/hooks/useBestScore.js`)

```
1. Read carnival-rush.best-score from localStorage → show immediately
2. Ensure X-Player-Id in localStorage
3. GET /rupee-carnival/best (5s timeout, non-blocking)
4. Display max(localBest, response.bestScore)
5. If first sync: POST local-import synthetic run
6. On game over: POST /runs (include outcome: "gameover")
7. Update UI from response.bestScore; use response.isPersonalBest for badge
8. Keep writing localStorage as offline cache
9. On errors/timeout: log and continue — game must stay fully playable offline
```

---

## Difference from Change Maker (important)

| | Rupee Carnival | Change Maker |
|--|----------------|--------------|
| Events field alias | `correctHits` | `customersServed` |
| Level mismatch | Soft (`accepted: false`) | Hard **400** |
| Timing floor ms/hit | 1130 | 1150 |
| `outcome` field | Send `"gameover"` | Not used |
| localStorage best key | `carnival-rush.best-score` | `change-maker.best-score` |

Both games share the **same two endpoints** and response shapes; only `gameId` and validation strictness differ.

---

## Idempotency

Same `runId` → identical cached response, single DB row. Retry once on network failure with the **same** `runId`.

---

## Error shape

```json
{
  "error": {
    "code": "<machine-readable-code>",
    "message": "<human-readable-message>"
  }
}
```

---

## Local dev

```text
http://localhost:8000/v1/games/rupee-carnival/best
http://localhost:5173   ← Vite dev server origin (CORS allowed)
```
