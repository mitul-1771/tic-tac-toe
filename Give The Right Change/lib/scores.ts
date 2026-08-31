/**
 * Score persistence against the streak-onboarding service.
 * Contract: CHANGE_MAKER_BACKEND_INTEGRATION.md
 *
 * Two rules govern everything in here:
 *
 *   1. **Nothing throws.** Every function resolves to a value or null. Score sync
 *      is an enhancement; the game must stay completely playable with the service
 *      down, unreachable, or not configured at all.
 *   2. **Nothing blocks.** Callers fire these and carry on. The local best is
 *      displayed immediately and corrected later if the server knows better.
 *
 * `durationMs` is deliberately never sent — the game has no whole-run wall-clock
 * (its countdown resets per customer) and the field is optional. One consequence:
 * the server's timing-floor check only runs when durationMs is present, so our
 * runs are never subject to it.
 */

const GAME_ID = 'change-maker';

/**
 * Empty string disables sync entirely and the game behaves exactly as it did
 * before this file existed. Override with NEXT_PUBLIC_SCORES_BASE_URL — set it to
 * http://localhost:8000/v1/games for local backend work, or to '' to switch the
 * integration off.
 */
const BASE_URL = (
  process.env.NEXT_PUBLIC_SCORES_BASE_URL ??
  'https://streak-onboarding.el.r.appspot.com/v1/games'
).replace(/\/+$/, '');

/** Per the contract: give up rather than make a child wait on the network. */
const TIMEOUT_MS = 5000;

const PLAYER_ID_KEY = 'change-maker.player-id';
const IMPORT_RUN_ID_KEY = 'change-maker.import-run-id';
const IMPORTED_KEY = 'change-maker.imported';

export const CLIENT_VERSION = 'change-maker@0.1.0';

/**
 * The divisor in the server's level formula, `floor(scoringEvents / 4) + 1`.
 *
 * Hard-coded here on purpose, rather than read from CONFIG.customersPerLevel.
 *
 * The level check on this game is **strict** — a mismatch is a 400 and the score
 * is not saved at all. customersPerLevel is a difficulty dial the README invites
 * you to tune, so binding the payload to it would mean that retuning difficulty
 * silently stopped every score from persisting. Deriving from the server's own
 * constant instead means the payload always validates; if the two ever diverge
 * the level *metadata* is slightly wrong, which is a far better failure than
 * losing scores. assertLevelAgrees() shouts about it in development.
 */
const SERVER_CUSTOMERS_PER_LEVEL = 4;

export interface BestResponse {
  bestScore: number;
  bestScoringEvents: number;
  bestCustomers: number;
  bestLevel: number;
  achievedAt: string | null;
}

export interface RunResponse {
  bestScore: number;
  isPersonalBest: boolean;
  accepted: boolean;
}

export function isConfigured(): boolean {
  return BASE_URL.length > 0;
}

/* ── Storage helpers ───────────────────────────────────── */

function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // private browsing can throw on access
  }
}

function writeLocal(key: string, value: string): void {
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
export function uuidV4(): string {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const b = crypto.getRandomValues(new Uint8Array(16));
      b[6] = (b[6] & 0x0f) | 0x40; // version 4
      b[8] = (b[8] & 0x3f) | 0x80; // variant 10
      const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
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

/** The anonymous player id, generated once and reused forever on this device. */
export function getPlayerId(): string {
  let id = readLocal(PLAYER_ID_KEY);
  if (!id) {
    id = uuidV4();
    writeLocal(PLAYER_ID_KEY, id);
  }
  return id;
}

/* ── Payload derivation ────────────────────────────────── */

/** Correct customers, from the score. The server rejects a mismatch with a 400. */
export function scoringEventsFor(score: number, pointsPerCustomer: number): number {
  return Math.round(score / pointsPerCustomer);
}

/** The server's strict level formula. See SERVER_CUSTOMERS_PER_LEVEL. */
export function levelForEvents(events: number): number {
  return Math.floor(events / SERVER_CUSTOMERS_PER_LEVEL) + 1;
}

/**
 * Warn, in development only, when the level the player actually reached differs
 * from what the server will compute. Silent in production — there is nothing a
 * player can do about it and the payload is built to validate regardless.
 */
export function assertLevelAgrees(actualLevel: number, events: number): void {
  if (process.env.NODE_ENV === 'production') return;
  const expected = levelForEvents(events);
  if (actualLevel !== expected) {
    console.warn(
      `[scores] level drift: the game reached level ${actualLevel} after ${events} ` +
        `customers, but the server's formula expects ${expected}. Sending ${expected} ` +
        `so the run still validates. If CONFIG.customersPerLevel was retuned, the ` +
        `backend formula needs updating to match.`
    );
  }
}

/* ── Transport ─────────────────────────────────────────── */

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: Record<string, unknown> & { runId?: string };
  retry?: boolean;
}

/**
 * One request. Resolves to parsed JSON, or null on any failure whatsoever —
 * timeout, offline, 4xx, 5xx, malformed body.
 *
 * `retry` applies only to network-level failures, never to a response the server
 * actually produced: a 400 will fail identically the second time, and a 429 asked
 * us to back off.
 */
async function request<T>(path: string, { method = 'GET', body, retry = false }: RequestOptions = {}): Promise<T | null> {
  if (!isConfigured()) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const headers: Record<string, string> = { 'X-Player-Id': getPlayerId() };
    if (body) {
      headers['Content-Type'] = 'application/json';
      // Sent alongside runId in the body. The contract shows it on the first POST
      // example and omits it on the others; sending it is harmless either way,
      // and it is the header a proxy or gateway would key on.
      if (body.runId) headers['Idempotency-Key'] = body.runId;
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
      const err = (json as { error?: { code?: string; message?: string } } | null)?.error;
      console.warn(`[scores] ${method} ${path} → ${res.status}`, err?.code ?? '', err?.message ?? '');
      return null;
    }
    return json as T;
  } catch (err) {
    const networkLevel = (err as Error)?.name === 'AbortError' || err instanceof TypeError;
    if (retry && networkLevel) {
      // Exactly one retry, with the same runId, so a dropped request on a flaky
      // connection cannot double-count.
      return request<T>(path, { method, body, retry: false });
    }
    console.warn(`[scores] ${method} ${path} failed:`, (err as Error)?.name ?? err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* ── Endpoints ─────────────────────────────────────────── */

/**
 * In-flight boot requests, shared between concurrent callers.
 *
 * StrictMode mounts effects twice in development, and both runs would reach the
 * network before either had written its "already done" marker — so the boot GET
 * and the one-time import each fired twice. Idempotency makes that harmless
 * rather than wrong, but it is still two requests doing one job, and the same
 * race is reachable in production from two tabs.
 */
let bestInFlight: Promise<BestResponse | null> | null = null;
let importInFlight: Promise<RunResponse | null> | null = null;

/** The player's server-side best. Null if unavailable. */
export async function fetchBest(): Promise<BestResponse | null> {
  if (bestInFlight) return bestInFlight;
  bestInFlight = (async () => {
    const data = await request<BestResponse>('/best');
    return !data || typeof data.bestScore !== 'number' ? null : data;
  })().finally(() => {
    bestInFlight = null; // cleared so a later, deliberate refetch is possible
  });
  return bestInFlight;
}

/**
 * A finished run.
 *
 * No `outcome` field: unlike Rupee Carnival, this contract does not define one.
 */
export async function submitRun({
  runId,
  score,
  scoringEvents,
  levelReached,
}: {
  runId: string;
  score: number;
  scoringEvents: number;
  levelReached: number;
}): Promise<RunResponse | null> {
  return request<RunResponse>('/runs', {
    method: 'POST',
    retry: true,
    body: { runId, score, scoringEvents, levelReached, clientVersion: CLIENT_VERSION },
  });
}

/**
 * Push a pre-existing localStorage best up once, so players who have been playing
 * offline keep their score.
 *
 * The run id is generated once and stored rather than derived as a uuid v5 of the
 * player id. It gives the same guarantee the contract wants — stable, unique per
 * player, so the import can only ever land once — without needing SHA-1 via
 * crypto.subtle, which is unavailable outside a secure context. If storage is
 * cleared a fresh id is minted, but the local best is gone with it, so there is
 * nothing left to import twice.
 */
export async function importLocalBest({
  score,
  scoringEvents,
  levelReached,
}: {
  score: number;
  scoringEvents: number;
  levelReached: number;
}): Promise<RunResponse | null> {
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
    const result = await request<RunResponse>('/runs', {
      method: 'POST',
      retry: true,
      body: { runId, score, scoringEvents, levelReached, durationMs: null, clientVersion: 'local-import' },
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
