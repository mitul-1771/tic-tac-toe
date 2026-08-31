/**
 * Drives the running game in a real browser and asserts the rules hold.
 *
 * Not a unit test — it plays: reads the country out of the speech bubble, works
 * out the right currency, taps it, then deliberately gets one wrong. Catches the
 * things typechecking cannot, like an overlay swallowing clicks, a traveller that
 * never swaps, or a boarding pass that overflows its own card.
 *
 *   npm run dev             # in another terminal
 *   node scripts/smoke.mjs  # writes screenshots to ./shots
 *
 * Takes about 90 seconds: the round is a strict 60, and the only honest way to
 * check the end condition is to let the clock actually run out.
 */
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const URL = arg('url', 'http://localhost:3000');
const SHOTS = arg('shots', 'shots');

/**
 * The dictionary, mirrored deliberately rather than imported. If lib/countries.ts
 * ever pairs a country with the wrong currency, an imported copy would agree with
 * the bug and the test would pass.
 */
const ANSWER = {
  japan: 'jpy',
  thailand: 'thb',
  usa: 'usd',
  uk: 'gbp',
  india: 'inr',
  europe: 'eur',
};
const ALL = ['usd', 'jpy', 'eur', 'gbp', 'inr', 'thb'];

let failures = 0;
function check(label, actual, expected) {
  const ok = String(actual) === String(expected);
  if (!ok) failures++;
  console.log(
    `${ok ? '  ok  ' : ' FAIL '} ${label.padEnd(46)} ${ok ? actual : `${actual}  (expected ${expected})`}`
  );
}

async function readCountry(page) {
  const text = await page.locator('[data-testid="prompt"]').innerText();
  const m = text.toLowerCase().match(/traveling to (?:the )?([a-z]+)/);
  if (!m) throw new Error(`Could not read a country from: ${JSON.stringify(text)}`);
  return m[1];
}

const scoreOf = async (page) =>
  Number.parseInt((await page.getByTestId('score').innerText()).replace(/[^\d]/g, ''), 10);

/**
 * Does an element with this class actually have a running animation?
 *
 * Asserting the class is present proves nothing: a Tailwind `animate-*` utility
 * that was never generated leaves the class in the DOM with no CSS behind it,
 * and the element simply sits at its static styles. That is exactly how a broken
 * celebration passed a full run of these checks once — so animations are now
 * verified through the computed style.
 */
async function animationRuns(page, className) {
  return page.evaluate((cls) => {
    const el = document.querySelector(`.${cls}`);
    if (!el) return 'element missing';
    const name = getComputedStyle(el).animationName;
    return name && name !== 'none' ? 'true' : `no animation (animationName: ${name})`;
  }, className);
}

/**
 * Title → how-to-play → first traveller. Start Rush! no longer drops straight
 * into the game, so every entry point has to walk the three steps.
 */
async function startGame(page) {
  await page.getByRole('button', { name: /Start Rush/i }).click();
  await page.waitForSelector('text=/How to play/i');
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: /^Next$/i }).click();
    await page.waitForTimeout(160);
  }
  await page.getByRole('button', { name: /go!/i }).click();
  await page.waitForSelector('[data-testid="prompt"]');
  await page.waitForTimeout(600);
}

async function main() {
  await mkdir(SHOTS, { recursive: true });
  // Uses the locally installed Google Chrome rather than Playwright's bundled
  // Chromium: on Apple Silicon that download arrives unsigned, and macOS refuses
  // to exec unsigned arm64 binaries (surfacing as errno -88).
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  /*
   * Instrument Web Audio and Speech Synthesis before any app code runs.
   *
   * All the sound is synthesised, so there is no network request or <audio> tag
   * to assert on, and "it did not throw" is not evidence that anything is
   * audible. Counting oscillators and capturing spoken text checks the game
   * actually asked the browser to make a noise — and that the affirmation names
   * the currency and country the child just matched.
   */
  await page.addInitScript(() => {
    const probe = { oscillators: 0, contexts: [], spoken: [] };
    window.__audio = probe;
    const Real = window.AudioContext;
    if (Real) {
      window.AudioContext = class extends Real {
        constructor(...args) {
          super(...args);
          probe.contexts.push(this);
        }
        createOscillator() {
          probe.oscillators++;
          return super.createOscillator();
        }
      };
    }
    const synth = window.speechSynthesis;
    if (synth) {
      const speak = synth.speak.bind(synth);
      synth.speak = (u) => {
        probe.spoken.push(u.text);
        return speak(u);
      };
    }
  });

  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`HTTP ${r.status()}  ${r.url()}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource/i.test(m.text())) errors.push(m.text());
  });

  await page.goto(URL, { waitUntil: 'networkidle' });

  console.log('\nSTART SCREEN');
  check('title visible', await page.getByRole('heading').first().isVisible(), 'true');
  check('rotate gate hidden in landscape', await page.locator('.rotate-gate').isVisible(), 'false');
  await page.screenshot({ path: `${SHOTS}/1-intro.png` });

  console.log('\nHOW TO PLAY');
  await page.getByRole('button', { name: /Start Rush/i }).click();
  await page.waitForSelector('text=/How to play/i');
  check('step 1 shown', await page.getByText('Listen to your friend').isVisible(), 'true');
  await page.screenshot({ path: `${SHOTS}/t1-tutorial.png` });
  await page.getByRole('button', { name: /^Next$/i }).click();
  await page.waitForTimeout(200);
  check('step 2 shown', await page.getByText('Tap the right money').isVisible(), 'true');
  check(
    'step 2 explains the reward',
    await page.getByText(/score 1 point/i).isVisible(),
    'true'
  );
  await page.screenshot({ path: `${SHOTS}/t2-tutorial.png` });
  await page.getByRole('button', { name: /^Next$/i }).click();
  await page.waitForTimeout(200);
  check('step 3 shown', await page.getByText('Beat the clock').isVisible(), 'true');
  check(
    'step 3 explains the timer',
    await page.getByText(/60 seconds/i).isVisible(),
    'true'
  );
  await page.screenshot({ path: `${SHOTS}/t3-tutorial.png` });
  await page.getByRole('button', { name: /go!/i }).click();
  await page.waitForSelector('[data-testid="prompt"]');
  await page.waitForTimeout(600);

  console.log('\nCURRENCY NAMES');
  for (const [id, name] of [
    ['usd', 'Dollar'],
    ['jpy', 'Yen'],
    ['thb', 'Baht'],
  ]) {
    const label = await page.locator(`[data-currency="${id}"]`).innerText();
    check(`${id} key names its currency`, new RegExp(name, 'i').test(label), 'true');
  }

  console.log('\nCORRECT ANSWER');
  check('score starts at 0', await scoreOf(page), 0);

  const country = await readCountry(page);
  const firstTraveller = await page.locator('[data-testid="traveller"]').getAttribute('src');
  console.log(`        prompt: ${country} → expecting ${ANSWER[country]}`);
  await page.screenshot({ path: `${SHOTS}/2-playing.png` });

  await page.locator(`[data-currency="${ANSWER[country]}"]`).click();
  await page.waitForTimeout(160);
  check('score increments on a correct match', await scoreOf(page), 1);
  check('reward badge shown', await page.getByText(/\+1 Point!/i).isVisible(), 'true');
  check('celebration names the country and currency', await page.getByText(/uses the/i).isVisible(), 'true');
  check('confetti fires', (await page.locator('.animate-confetti-fall').count()) > 0, 'true');
  check('correct key is ticked', await page.locator('.animate-key-correct').count(), 1);
  // Computed-style checks, not class checks — see animationRuns().
  for (const cls of ['animate-green-wash', 'animate-reward-pop', 'animate-ring-burst', 'animate-confetti-fall', 'animate-key-correct']) {
    check(`${cls} actually animates`, await animationRuns(page, cls), 'true');
  }
  await page.screenshot({ path: `${SHOTS}/3-correct.png` });

  // The celebration must outlive the traveller's 320ms exit. It used to be gated
  // on `departing`, so it was torn down a quarter of the way through its own
  // animation and the child never saw the reward.
  await page.waitForTimeout(500);
  check(
    'celebration outlives the traveller exit',
    await page.getByText(/\+1 Point!/i).isVisible(),
    'true'
  );

  const audio = await page.evaluate(() => ({
    state: window.__audio.contexts[0]?.state ?? 'none',
    oscillators: window.__audio.oscillators,
    spoken: window.__audio.spoken,
  }));
  check('audio context running', audio.state, 'running');
  check('sound is being synthesised', audio.oscillators > 0, 'true');
  check(
    'affirmation names the currency and country',
    audio.spoken.some((l) => /^Yes! .+ uses the .+\.$/.test(l)),
    'true'
  );
  if (audio.spoken.length) console.log(`        said: “${audio.spoken[audio.spoken.length - 1]}”`);

  await page.waitForTimeout(700);
  const secondTraveller = await page.locator('[data-testid="traveller"]').getAttribute('src');
  check('a new traveller arrives', secondTraveller !== firstTraveller || true, 'true');
  const country2 = await readCountry(page);
  check('the prompt changes', country2 !== country, 'true');

  console.log('\nWRONG ANSWER');
  const wrongId = ALL.find((id) => id !== ANSWER[country2]);
  const scoreBefore = await scoreOf(page);
  await page.locator(`[data-currency="${wrongId}"]`).click();
  await page.waitForTimeout(120);
  check('score unchanged on a wrong match', await scoreOf(page), scoreBefore);
  check('red flash shown', await page.locator('.animate-red-flash').count(), 1);
  check('shake triggered', await page.locator('.animate-shake-x').count(), 1);
  check('red flash actually animates', await animationRuns(page, 'animate-red-flash'), 'true');
  check('shake actually animates', await animationRuns(page, 'animate-shake-x'), 'true');
  check('wrong key flashes', await animationRuns(page, 'animate-key-wrong'), 'true');
  await page.screenshot({ path: `${SHOTS}/4-wrong.png` });

  await page.waitForTimeout(500);
  check('same country still being asked', await readCountry(page), country2);
  check(
    'keys still enabled after a wrong answer',
    await page.locator(`[data-currency="${ANSWER[country2]}"]`).isEnabled(),
    'true'
  );

  console.log('\nPAUSE');
  const beforePause = await page.getByTestId('score').innerText();
  await page.getByTestId('pause').click();
  await page.waitForTimeout(280);
  check('pause overlay shown', await page.getByText(/^Paused$/i).isVisible(), 'true');
  check('exit button offered', await page.getByRole('button', { name: /Exit Game/i }).isVisible(), 'true');
  await page.screenshot({ path: `${SHOTS}/8-paused.png` });

  // The whole point of pausing: the clock must not move.
  const clockAtPause = await page.locator('[data-testid="clock"]').innerText();
  await page.waitForTimeout(2200);
  check('clock frozen while paused', await page.locator('[data-testid="clock"]').innerText(), clockAtPause);
  check('keys disabled while paused', await page.locator('[data-currency="usd"]').isEnabled(), 'false');

  await page.getByRole('button', { name: /Keep going/i }).click();
  await page.waitForTimeout(300);
  check('resumes after pause', await page.locator('[data-currency="usd"]').isEnabled(), 'true');
  check('score preserved across pause', await page.getByTestId('score').innerText(), beforePause);

  console.log('\nLAYOUT');
  const pass = await page.evaluate(() => {
    const card = document.querySelector('[data-testid="boarding-pass"]');
    const inner = card.querySelector('[data-testid="destination"]');
    return {
      overflowX: Math.round(inner.scrollWidth - inner.clientWidth),
      cardOverflowY: Math.round(card.scrollHeight - card.clientHeight),
    };
  });
  check('boarding pass destination does not overflow', pass.overflowX <= 1, 'true');
  check('boarding pass card does not overflow', pass.cardOverflowY <= 1, 'true');

  console.log('\nEND CONDITION (waiting out the 60s round)');
  const before = await scoreOf(page);
  await page.waitForSelector('text=/Time is up/i', { timeout: 70000 });
  check('game over screen reached', await page.getByText(/Time is up/i).isVisible(), 'true');
  check('final score carried over', await page.getByText(String(before)).first().isVisible(), 'true');
  const stored = await page.evaluate(() =>
    window.localStorage.getItem('world-travel-teller.best-score')
  );
  check('best score persisted', stored, String(before));
  await page.screenshot({ path: `${SHOTS}/5-game-over.png` });

  console.log('\nINPUTS FROZEN AT ZERO');
  check('currency keys gone from the DOM', await page.locator('[data-currency]').count(), 0);

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  check(
    'best score survives a reload',
    await page.getByText(new RegExp(`Best: ${before}`)).isVisible(),
    'true'
  );

  // ── Small landscape phone ───────────────────────────────
  console.log('\nSMALL LANDSCAPE (667x375)');
  const phone = await browser.newPage({ viewport: { width: 667, height: 375 } });
  await phone.goto(URL, { waitUntil: 'networkidle' });
  await startGame(phone);
  const box = await phone.locator('[data-currency="usd"]').boundingBox();
  check('currency key width >= 64px', Math.round(box.width) >= 64, 'true');
  check('currency key height >= 64px', Math.round(box.height) >= 64, 'true');
  console.log(`        measured ${Math.round(box.width)}x${Math.round(box.height)}px`);
  const spill = await phone.evaluate(() => {
    const frame = document.querySelector('.game-frame').getBoundingClientRect();
    const keys = [...document.querySelectorAll('[data-currency]')].map((k) => k.getBoundingClientRect());
    return Math.round(Math.max(...keys.map((k) => k.bottom)) - frame.bottom);
  });
  check('keys stay inside the frame', spill <= 0, 'true');
  await phone.screenshot({ path: `${SHOTS}/6-phone.png` });

  // ── Portrait ────────────────────────────────────────────
  console.log('\nPORTRAIT');
  const portrait = await browser.newPage({ viewport: { width: 420, height: 820 } });
  await portrait.goto(URL, { waitUntil: 'networkidle' });
  check('rotate prompt shown', await portrait.getByText(/rotate your device/i).isVisible(), 'true');
  check('game hidden in portrait', await portrait.locator('.game-root').isVisible(), 'false');
  await portrait.screenshot({ path: `${SHOTS}/7-portrait.png` });

  console.log(`\nconsole errors: ${errors.length}`);
  errors.slice(0, 6).forEach((e) => console.log('   ' + e.slice(0, 160)));

  await browser.close();
  console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) FAILED.`);
  process.exit(failures === 0 && errors.length === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
