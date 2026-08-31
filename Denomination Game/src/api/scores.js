/**
 * Score persistence against the streak-onboarding service.
 * Contract: RUPEE_CARNIVAL_BACKEND_INTEGRATION.md
 *
 * Two rules govern everything in here:
 *
 *   1. **Nothing throws.** Every function resolves to a value or null. Score sync
 *      is an enhancement; the game must stay completely playable with the service
 *      down, unreachable, or not configured at all.
 *   2. **Nothing blocks.** Callers fire these and carry on. The local best is
 *      displayed immediately and corrected later if the server knows better.
 *
 * `durationMs` is deliberately never sent — the game does not track a whole-run
 * wall-clock (its clock resets per level), and the field is optional. One
 * consequence worth knowing: the server's timing-floor check only runs when
 * durationMs is present, so our runs are never subject to it.
 */

const GAME_ID = 'rupee-carnival';

/**
 * Empty string disables sync entirely and the game behaves exactly as it did
 * before this file existed. Override with VITE_SCORES_BASE_URL — set it to
 * http://localhost:8000/v1/games for local backend work, or to '' to switch the
 * integration off.
 */
const BASE_URL = (
  import.meta.env.VITE_SCORES_BASE_URL ??
  'https://streak-onboarding.el.r.appspot.com/v1/games'
).replace(/\/+$/, '');

/** Per the contract: give up rather than make a child wait on the network. */
const TIMEOUT_MS = 5000;

const PLAYER_ID_KEY = 'rupee-carnival.player-id';
const IMPORT_RUN_ID_KEY = 'rupee-carnival.import-run-id';
const IMPORTED_KEY = 'rupee-carnival.imported';

export const CLIENT_VERSION = 'denomination-game@0.1.0';

export function isConfigured() {
  return BASE_URL.length > 0;
}

/* ── Storage helpers ───────────────────────────────────── */

function readLocal(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // private browsing can throw on access
  }
}

function writeLocal(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore — an unpersisted id just means a new one next visit */
  }
}

/**
 * UUID v4.
 *
 * crypto.randomUUID() only exists in a secure context, so it is undefined on
 * plain http:// outside localhost — exactly the setup a school or a staging box
 * might have. getRandomValues has the same constraint but far wider support, and
 * Math.random is the last resort: a duplicate id is much less bad than a crash.
 */
export function uuidV4() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const b = crypto.getRandomValues(new Uint8Array(16));
      b[6] = (b[6] & 0x0f) | 0x40; // version 4
      b[8] = (b[8] & 0x3f) | 0x80; // variant 10
      const hex = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
  } catch {
    /* fall through */
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/**
 * The anonymous player id, generated once and reused forever on this device.
 *
 * Scoped to this game as the contract suggests. If these games ever land on one
 * origin, a shared site-wide key would be better — one player, one id across all
 * of them — but inventing that namespace now would couple three projects that
 * are currently independent.
 */
export function getPlayerId() {
  let id = readLocal(PLAYER_ID_KEY);
  if (!id) {
    id = uuidV4();
    writeLocal(PLAYER_ID_KEY, id);
  }
  return id;
}

/* ── Transport ─────────────────────────────────────────── */

/**
 * One request. Resolves to parsed JSON, or null on any failure whatsoever —
 * timeout, offline, 4xx, 5xx, malformed body.
 *
 * `retry` is used only for network-level failures, never for a response the
 * server actually produced: a 400 will fail identically the second time, and a
 * 429 asked us to back off.
 */
async function request(path, { method = 'GET', body, retry = false } = {}) {
  if (!isConfigured()) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const headers = { 'X-Player-Id': getPlayerId() };
    if (body) {
      headers['Content-Type'] = 'application/json';
      // Sent alongside runId in the body. The contract shows it on the first
      // POST example and omits it on the others; sending it is harmless either
      // way, and it is the header a proxy or gateway would key on.
      headers['Idempotency-Key'] = body.runId;
    }

    const res = await fetch(`${BASE_URL}/${GAME_ID}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      // Logged, not thrown. The caller has nothing useful to do with it and the
      // child must not see a failed leaderboard as a broken game.
      console.warn(
        `[scores] ${method} ${path} → ${res.status}`,
        json?.error?.code ?? '',
        json?.error?.message ?? ''
      );
      return null;
    }
    return json;
  } catch (err) {
    const networkLevel = err?.name === 'AbortError' || err instanceof TypeError;
    if (retry && networkLevel) {
      // Exactly one retry, with the same runId, so a dropped request on a flaky
      // connection cannot double-count.
      return request(path, { method, body, retry: false });
    }
    console.warn(`[scores] ${method} ${path} failed:`, err?.name ?? err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* ── Endpoints ─────────────────────────────────────────── */

/**
 * In-flight boot requests, shared between concurrent callers.
 *
 * StrictMode mounts effects twice in development, and both runs reached the
 * network before either had written its "already done" marker — so the boot GET
 * and the one-time import each fired twice. Idempotency made that harmless
 * rather than wrong, but it is still two requests doing one job, and the same
 * race is reachable in production from two tabs.
 */
let bestInFlight = null;
let importInFlight = null;

/** The player's server-side best. Null if unavailable. */
export async function fetchBest() {
  if (bestInFlight) return bestInFlight;
  bestInFlight = (async () => {
    const data = await request('/best');
    return !data || typeof data.bestScore !== 'number' ? null : data;
  })().finally(() => {
    // Cleared so a later, deliberate refetch is still possible.
    bestInFlight = null;
  });
  return bestInFlight;
}

/**
 * A finished run.
 *
 * `scoringEvents` is derived from the score rather than counted separately, so
 * the two can never disagree — the server rejects a mismatch outright. It is
 * computed from CONFIG.pointsPerHit rather than a hard-coded 10 so that retuning
 * the points per hit cannot silently start producing 400s.
 */
export async function submitRun({ runId, score, scoringEvents, levelReached }) {
  return request('/runs', {
    method: 'POST',
    retry: true,
    body: {
      runId,
      score,
      scoringEvents,
      levelReached,
      outcome: 'gameover',
      clientVersion: CLIENT_VERSION,
    },
  });
}

/**
 * Push a pre-existing localStorage best up once, so players who have been
 * playing offline keep their score.
 *
 * The run id is generated once and stored rather than derived as a uuid v5 of
 * the player id. It gives the same guarantee the contract wants — stable, unique
 * per player, so the import can only ever land once — without needing SHA-1 via
 * crypto.subtle, which is unavailable outside a secure context. If storage is
 * cleared a fresh id is minted, but the local best is gone with it, so there is
 * nothing left to import twice.
 */
export async function importLocalBest({ score, scoringEvents, levelReached }) {
  if (!isConfigured()) return null;
  if (readLocal(IMPORTED_KEY) === '1') return null;
  if (importInFlight) return importInFlight;

  if (!score || score <= 0) {
    writeLocal(IMPORTED_KEY, '1'); // nothing to import; do not keep checking
    return null;
  }

  let runId = readLocal(IMPORT_RUN_ID_KEY);
  if (!runId) {
    runId = uuidV4();
    writeLocal(IMPORT_RUN_ID_KEY, runId);
  }

  importInFlight = (async () => {
    const result = await request('/runs', {
      method: 'POST',
      retry: true,
      body: {
        runId,
        score,
        scoringEvents,
        levelReached,
        outcome: 'gameover',
        clientVersion: 'local-import',
      },
    });

    // Only mark it done on a real response. A failed import should be retried on
    // the next visit, not silently dropped.
    if (result) writeLocal(IMPORTED_KEY, '1');
    return result;
  })().finally(() => {
    importInFlight = null;
  });

  return importInFlight;
}
