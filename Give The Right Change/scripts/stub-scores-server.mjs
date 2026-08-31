/**
 * A stand-in for the score service, for local verification.
 *
 * Exists so the integration can be exercised end to end without posting test runs
 * to production. It implements just enough of
 * CHANGE_MAKER_BACKEND_INTEGRATION.md to be worth testing against: the two
 * endpoints, atomic-max on best, idempotency by runId, the hard 400s — including
 * the **strict** level check, which is what distinguishes this game from Rupee
 * Carnival — and the soft timing floor.
 *
 *   node scripts/stub-scores-server.mjs [--port 8000]
 *   NEXT_PUBLIC_SCORES_BASE_URL=http://localhost:8000/v1/games npm run dev
 *
 * It logs every request, which is the actual point — you can see the payload the
 * game sends.
 */
import { createServer } from 'node:http';

const portArg = process.argv.indexOf('--port');
const PORT = portArg > -1 ? Number(process.argv[portArg + 1]) : 8000;

/** playerId → best record */
const bests = new Map();
/** runId → cached response body, for idempotency */
const runs = new Map();

/** The contract's strict formula. */
const expectedLevel = (events) => Math.floor(events / 4) + 1;

const send = (res, status, body) => {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-Player-Id, Idempotency-Key',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(payload);
  console.log(`   ← ${status} ${payload}`);
};

const fail = (res, status, code, message) => send(res, status, { error: { code, message } });

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const playerId = req.headers['x-player-id'];

  if (req.method === 'OPTIONS') return send(res, 204, {});

  console.log(`\n→ ${req.method} ${url.pathname}`);
  console.log(`   X-Player-Id: ${playerId ?? '(none)'}`);
  if (req.headers['idempotency-key']) {
    console.log(`   Idempotency-Key: ${req.headers['idempotency-key']}`);
  }

  if (!playerId) return fail(res, 400, 'missing_player_id', 'X-Player-Id header is required.');
  if (!/^[0-9a-f-]{36}$/i.test(playerId)) {
    return fail(res, 400, 'invalid_player_id', 'X-Player-Id must be a UUID.');
  }

  const match = url.pathname.match(/^\/v1\/games\/([^/]+)\/(best|runs)$/);
  if (!match) return fail(res, 404, 'not_found', 'Unknown path');
  const [, gameId, resource] = match;
  console.log(`   gameId: ${gameId}`);
  if (gameId !== 'change-maker') return fail(res, 400, 'unknown_game', 'Unknown game id');

  if (resource === 'best' && req.method === 'GET') {
    const b = bests.get(playerId);
    return send(res, 200, {
      bestScore: b?.bestScore ?? 0,
      bestScoringEvents: b?.bestScoringEvents ?? 0,
      bestCustomers: b?.bestScoringEvents ?? 0,
      bestLevel: b?.bestLevel ?? 1,
      achievedAt: b?.achievedAt ?? null,
    });
  }

  if (resource === 'runs' && req.method === 'POST') {
    const raw = await new Promise((resolve) => {
      let acc = '';
      req.on('data', (c) => (acc += c));
      req.on('end', () => resolve(acc));
    });
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return fail(res, 400, 'invalid_payload', 'Body must be JSON');
    }
    console.log(`   body: ${JSON.stringify(body)}`);

    // Idempotency: same runId, byte-identical response, no double count.
    if (runs.has(body.runId)) {
      console.log('   (idempotent replay)');
      return send(res, 200, runs.get(body.runId));
    }

    const events = body.scoringEvents ?? body.customersServed;
    if (typeof body.score !== 'number' || body.score < 0 || body.score > 100000) {
      return fail(res, 400, 'invalid_payload', 'score out of range');
    }
    if (body.score % 10 !== 0) {
      return fail(res, 400, 'invalid_score_multiple', 'score must be a multiple of 10');
    }
    if (events !== body.score / 10) {
      return fail(res, 400, 'inconsistent_scoring_events', 'scoringEvents inconsistent with score');
    }
    // Strict, unlike Rupee Carnival: a wrong level loses the run entirely.
    if (body.levelReached !== expectedLevel(events)) {
      return fail(res, 400, 'inconsistent_level', 'levelReached inconsistent with scoringEvents');
    }

    // Soft: recorded, not rejected.
    let accepted = true;
    if (typeof body.durationMs === 'number' && body.durationMs < events * 1150) {
      accepted = false;
      console.log('   soft: timing floor');
    }

    const prev = bests.get(playerId);
    const isPersonalBest = body.score > (prev?.bestScore ?? 0);
    if (isPersonalBest) {
      bests.set(playerId, {
        bestScore: body.score,
        bestScoringEvents: events,
        bestLevel: body.levelReached,
        achievedAt: new Date().toISOString(),
      });
    }

    const response = {
      bestScore: bests.get(playerId)?.bestScore ?? 0,
      isPersonalBest,
      accepted,
    };
    runs.set(body.runId, response);
    return send(res, 200, response);
  }

  return fail(res, 405, 'method_not_allowed', 'Method not allowed');
}).listen(PORT, () => {
  console.log(`stub score service on http://localhost:${PORT}/v1/games`);
});
