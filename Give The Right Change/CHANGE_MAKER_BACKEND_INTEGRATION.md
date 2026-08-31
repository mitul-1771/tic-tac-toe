# Change Maker — Backend Integration Guide

**Audience:** Frontend / Claude integrating the Change Maker static game with streak-onboarding score persistence.

**Production base URL:**

```text
https://streak-onboarding.el.r.appspot.com/v1/games
```

**Game ID (path segment):** `change-maker`

---

## Identity (v1)

Every request requires a stable anonymous player id:

```http
X-Player-Id: <uuid-v4>
```

- Generate once on first visit (`crypto.randomUUID()`).
- Persist in `localStorage` (e.g. key `change-maker.player-id`).
- Reuse on every API call for this browser/device.
- JWT auth is **not** required in v1.

---

## Scoring rules (must match payload you send)

| Concept | Rule |
|---------|------|
| Points | **10 per customer served** — score is always a multiple of 10 |
| `scoringEvents` | Must equal `score / 10` (alias: `customersServed`) |
| Lives | 3 (client-only; not sent to API) |
| Level | `levelReached = floor(scoringEvents / 4) + 1` — **strict**; wrong level → **400** |
| Timing floor | If `durationMs` sent: must be ≥ `scoringEvents × 1150` ms — soft; fails → **200** with `accepted: false` |
| `durationMs` null | Allowed for local-import runs; timing check skipped |

**Spot checks for level:**

| customersServed | levelReached |
|-----------------|--------------|
| 0 | 1 |
| 4 | 2 |
| 8 | 3 |
| 24 | 7 |

---

## Endpoints

### 1. GET personal best — on game boot

```bash
curl -sS "https://streak-onboarding.el.r.appspot.com/v1/games/change-maker/best" \
  -H "X-Player-Id: 8f14e45f-ea0b-4b2f-9d2a-1c5b7e3a9d01"
```

**200 — brand-new player (normal case, not an error):**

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
  "bestScore": 240,
  "bestScoringEvents": 24,
  "bestCustomers": 24,
  "bestLevel": 7,
  "achievedAt": "2026-08-20T09:12:44.000Z"
}
```

| Field | Type | Notes |
|-------|------|-------|
| `bestScore` | integer | Authoritative server best |
| `bestScoringEvents` | integer | Events that produced the best |
| `bestCustomers` | integer | Alias of `bestScoringEvents` (Change Maker naming) |
| `bestLevel` | integer | Level at time of best run |
| `achievedAt` | string \| null | ISO-8601 UTC when best was set; null if never played |

**400 — missing header:**

```json
{
  "error": {
    "code": "missing_player_id",
    "message": "X-Player-Id header is required."
  }
}
```

**400 — invalid UUID:**

```json
{
  "error": {
    "code": "invalid_player_id",
    "message": "X-Player-Id must be a UUID."
  }
}
```

---

### 2. POST finished run — on game over (all lives lost)

Generate `runId` as UUID v4 **when the run starts**, not at game over. Retries must reuse the same `runId`.

```bash
curl -sS -X POST "https://streak-onboarding.el.r.appspot.com/v1/games/change-maker/runs" \
  -H "X-Player-Id: 8f14e45f-ea0b-4b2f-9d2a-1c5b7e3a9d01" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 8f14e45f-ea0b-4b2f-9d2a-1c5b7e3a9d01" \
  -d '{
    "runId": "8f14e45f-ea0b-4b2f-9d2a-1c5b7e3a9d01",
    "score": 180,
    "scoringEvents": 18,
    "levelReached": 5,
    "durationMs": 254310,
    "clientVersion": "change-maker@0.1.0"
  }'
```

**Preferred body field:** `scoringEvents`  
**Accepted alias:** `customersServed` (same value as `scoringEvents`)

| Field | Required | Type | Notes |
|-------|----------|------|-------|
| `runId` | yes | UUID string | Idempotency key; one row per run |
| `score` | yes | integer | 0–100000, multiple of 10 |
| `scoringEvents` | yes* | integer | `score / 10` (*or `customersServed`) |
| `levelReached` | yes | integer | ≥ 1, must match formula |
| `durationMs` | no | integer \| null | Run wall-clock ms; omit or null for local-import |
| `clientVersion` | no | string | e.g. `"change-maker@0.1.0"` |

**200 — success (new personal best):**

```json
{
  "bestScore": 180,
  "isPersonalBest": true,
  "accepted": true
}
```

**200 — success (not a new best):**

```json
{
  "bestScore": 240,
  "isPersonalBest": false,
  "accepted": true
}
```

**200 — soft plausibility failure (e.g. impossible timing):**

```json
{
  "bestScore": 240,
  "isPersonalBest": false,
  "accepted": false
}
```

Still returns authoritative `bestScore`. Do **not** show an error to the player for `accepted: false`.

**400 — not a multiple of 10:**

```bash
curl -sS -X POST "https://streak-onboarding.el.r.appspot.com/v1/games/change-maker/runs" \
  -H "X-Player-Id: 8f14e45f-ea0b-4b2f-9d2a-1c5b7e3a9d01" \
  -H "Content-Type: application/json" \
  -d '{"runId":"11111111-1111-4111-8111-111111111111","score":55,"scoringEvents":5,"levelReached":2,"durationMs":60000}'
```

```json
{
  "error": {
    "code": "invalid_score_multiple",
    "message": "score must be a multiple of 10"
  }
}
```

**400 — inconsistent events:**

```json
{
  "error": {
    "code": "inconsistent_scoring_events",
    "message": "scoringEvents inconsistent with score"
  }
}
```

**400 — inconsistent level:**

```json
{
  "error": {
    "code": "inconsistent_level",
    "message": "levelReached inconsistent with scoringEvents"
  }
}
```

**429 — rate limit (>30 runs / player / game / hour):**

```json
{
  "error": {
    "code": "rate_limited",
    "message": "Too many run submissions. Please try again later."
  }
}
```

---

## Local best import (first sync after deploy)

Existing players have a best in `localStorage` key `change-maker.best-score`. On first boot with sync enabled, submit it as a synthetic run:

```bash
curl -sS -X POST "https://streak-onboarding.el.r.appspot.com/v1/games/change-maker/runs" \
  -H "X-Player-Id: 8f14e45f-ea0b-4b2f-9d2a-1c5b7e3a9d01" \
  -H "Content-Type: application/json" \
  -d '{
    "runId": "00000000-0000-4000-8000-000000000001",
    "score": 120,
    "scoringEvents": 12,
    "levelReached": 4,
    "durationMs": null,
    "clientVersion": "local-import"
  }'
```

Use a **stable derived** `runId` (e.g. uuidv5 of `playerId + ":local-import"`) so this only runs once. Server takes `GREATEST(local, server)` — safe in both directions.

---

## Recommended client flow (`hooks/useBestScore.ts`)

```
1. Read localStorage best → show immediately
2. Ensure X-Player-Id exists in localStorage
3. GET /change-maker/best (5s timeout, non-blocking)
4. Display max(localBest, response.bestScore)
5. If first sync: POST local-import synthetic run
6. On game over: POST /runs with runId from run start
7. Update UI from response.bestScore; trust response.isPersonalBest for badge
8. Keep writing localStorage as offline cache
9. On 401/400/429/5xx/timeout: log code, keep playing locally
```

---

## Idempotency

- Re-posting the **same `runId`** returns the **byte-identical** prior response.
- Safe to retry once on network error mid-flight.
- Do not generate a new `runId` for retries of the same run.

---

## Error shape (all 4xx)

```json
{
  "error": {
    "code": "<machine-readable-code>",
    "message": "<human-readable-message>"
  }
}
```

Common codes: `missing_player_id`, `invalid_player_id`, `unknown_game`, `invalid_payload`, `invalid_score_multiple`, `inconsistent_scoring_events`, `inconsistent_level`, `rate_limited`, `run_id_conflict`.

---

## Local dev

Same API against local Django if running with Cloud SQL Proxy:

```text
http://localhost:8000/v1/games/change-maker/best
```

CORS allows all origins in this codebase.
