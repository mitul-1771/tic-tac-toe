/**
 * Drives the running game in a real browser and asserts the rules hold.
 *
 * Not a unit test — it plays: reads the change owed off the screen, works out a
 * valid answer, taps it into the tray and presses DONE, then deliberately gets
 * one wrong. Catches the things typechecking cannot, like an overlay swallowing
 * clicks or the timer never restarting.
 *
 *   npm run dev          # in another terminal
 *   node scripts/smoke.mjs [--url http://localhost:3000] [--shots ./shots]
 */
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const URL = arg('url', 'http://localhost:3000');
const SHOTS = arg('shots', 'shots');

/** Note ids win ties over coins, so ₹10 comes out of the note tray. */
const DENOMS = [
  { value: 100, label: '100 rupee note' },
  { value: 50, label: '50 rupee note' },
  { value: 20, label: '20 rupee note' },
  { value: 10, label: '10 rupee note' },
  { value: 5, label: '5 rupee coin' },
  { value: 2, label: '2 rupee coin' },
  { value: 1, label: '1 rupee coin' },
];

function breakdown(amount) {
  const picks = [];
  let left = amount;
  for (const d of DENOMS) {
    while (left >= d.value) {
      left -= d.value;
      picks.push(d);
    }
  }
  return picks;
}

let failures = 0;
function check(label, actual, expected) {
  const ok = String(actual) === String(expected);
  if (!ok) failures++;
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${label.padEnd(44)} ${ok ? actual : `${actual}  (expected ${expected})`}`);
}

async function readTarget(page) {
  const text = await page.getByTestId('target').innerText();
  return Number.parseInt(text.replace(/[^\d]/g, ''), 10);
}

/**
 * Intro → tutorial → first customer. Play no longer drops straight into the
 * game, so every entry point has to walk the three steps.
 */
async function startGame(page) {
  await page.getByRole('button', { name: /^Play$/i }).click();
  await page.waitForSelector('text=/How to play/i');
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: /^Next$/i }).click();
    await page.waitForTimeout(140);
  }
  await page.getByRole('button', { name: /Start Playing/i }).click();
  await page.waitForSelector('[data-testid="target"]');
}

async function playRound(page, { correct }) {
  const target = await readTarget(page);
  const picks = breakdown(target);
  // Getting it wrong on purpose by overshooting with one extra ₹1 coin. Dropping
  // an item instead would not work: a target like ₹50 breaks down to a single
  // note, and "all but the last" clamps straight back to the correct answer.
  const toTap = correct ? picks : [...picks, DENOMS[DENOMS.length - 1]];

  for (const d of toTap) {
    await page.getByLabel(`Add a ${d.label} to the tray`).click();
  }

  const sum = toTap.reduce((t, d) => t + d.value, 0);
  const total = await page.getByTestId('tray-total').innerText();
  check(`tray total after tapping for ₹${target}`, total.replace(/\s+/g, ''), `₹${sum}/₹${target}`);

  return { target, sum };
}

async function main() {
  await mkdir(SHOTS, { recursive: true });
  // Uses the locally installed Google Chrome rather than Playwright's bundled
  // Chromium: on Apple Silicon that download arrives unsigned, and macOS refuses
  // to exec unsigned arm64 binaries (surfacing as a bewildering errno -88).
  // Override with CHROME_PATH if Chrome lives somewhere else.
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  });

  // ── Landscape desktop ───────────────────────────────────
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  /*
   * Instrument Web Audio and Speech Synthesis before any app code runs.
   *
   * All the sound is synthesised, so there is no network request or <audio> tag
   * to assert on, and "it did not throw" is not evidence that anything is
   * audible. Counting oscillators and capturing spoken text checks the game
   * actually asked the browser to make a noise — and that the number the
   * customer says matches the number on the tag.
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
  // Report which request failed, not just that one did — a bare "404" in the
  // console tells you nothing about what is missing.
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`HTTP ${r.status()}  ${r.url()}`);
  });
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text();
    if (/Failed to load resource/i.test(text)) return; // covered by the response hook
    errors.push(text);
  });

  await page.goto(URL, { waitUntil: 'networkidle' });

  console.log('\nINTRO');
  check(
    'title visible',
    await page.getByRole('heading', { name: 'Change Maker!' }).isVisible(),
    'true'
  );
  check('rotate gate hidden in landscape', await page.locator('.rotate-gate').isVisible(), 'false');
  await page.screenshot({ path: `${SHOTS}/1-intro.png` });

  await page.getByRole('button', { name: /How to Play/i }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/2-how-to-play.png` });
  await page.getByRole('button', { name: /Got it/i }).click();

  console.log('\nTUTORIAL');
  await page.getByRole('button', { name: /^Play$/i }).click();
  await page.waitForSelector('text=/How to play/i');
  check('step 1 shown', await page.getByText('Read the tag').isVisible(), 'true');
  check('step 1 counter', (await page.getByText(/How to play · 1 of 3/).isVisible()), 'true');
  await page.screenshot({ path: `${SHOTS}/12-tutorial-1.png` });
  await page.getByRole('button', { name: /^Next$/i }).click();
  await page.waitForTimeout(160);
  check('step 2 shown', await page.getByText('Fill the tray').isVisible(), 'true');
  await page.getByRole('button', { name: /^Next$/i }).click();
  await page.waitForTimeout(160);
  check('step 3 shown', await page.getByText('Be quick, be careful').isVisible(), 'true');
  check(
    'step 3 states the mistake limit',
    await page.getByText(/only 3 mistakes/i).isVisible(),
    'true'
  );
  await page.screenshot({ path: `${SHOTS}/13-tutorial-3.png` });
  await page.getByRole('button', { name: /Start Playing/i }).click();
  await page.waitForSelector('[data-testid="target"]');

  console.log('\nROUND 1 — correct answer');
  await page.waitForTimeout(500);
  check(
    'first-run hint nudges a note',
    await page.locator('.animate-hint-nudge').count(),
    1
  );
  // Exact-text matching does not work here: the button's text content is the
  // icon ligature plus the label ("backspaceClear"), so look inside it instead.
  const clearLabel = await page
    .getByRole('button', { name: /Clear the change tray/i })
    .innerText();
  check('clear button shows the word Clear', /clear/i.test(clearLabel), 'true');

  console.log('\nAUDIO');
  await page.waitForTimeout(900); // let a chord or two get scheduled
  const audio = await page.evaluate(() => ({
    state: window.__audio.contexts[0]?.state ?? 'none',
    oscillators: window.__audio.oscillators,
    spoken: window.__audio.spoken,
  }));
  const owed = await readTarget(page);
  check('audio context running', audio.state, 'running');
  check('music is scheduling notes', audio.oscillators > 0, 'true');
  check(
    'customer asks for the amount on the tag',
    audio.spoken.some((line) => line === `Can I get ${owed} rupees change, please?`),
    'true'
  );
  if (audio.spoken.length) console.log(`        said: “${audio.spoken[audio.spoken.length - 1]}”`);
  check('score starts at 0', (await page.getByTestId('score').innerText()).trim(), 'SCORE: 0');
  check('lives start at 3', await page.getByTestId('lives').getAttribute('data-value'), 3);

  await playRound(page, { correct: true });
  await page.waitForTimeout(350);
  check(
    'hint stops once money is placed',
    await page.locator('.animate-hint-nudge').count(),
    0
  );
  await page.screenshot({ path: `${SHOTS}/3-tray-filled.png` });

  await page.getByTestId('done').click();
  await page.waitForTimeout(280);
  check('“+10 Points” shown on a correct answer', await page.getByText(/\+10 Points/).isVisible(), 'true');
  await page.screenshot({ path: `${SHOTS}/4-correct.png` });

  await page.waitForTimeout(1400);
  check('score after one customer', (await page.getByTestId('score').innerText()).trim(), 'SCORE: 10');
  check('tray cleared for the next customer', (await page.getByTestId('tray-total').innerText()).split('/')[0].trim(), '₹0');

  console.log('\nROUND 2 — wrong answer');
  await playRound(page, { correct: false });
  await page.getByTestId('done').click();
  await page.waitForTimeout(260);
  await page.screenshot({ path: `${SHOTS}/5-wrong.png` });
  await page.waitForTimeout(1000);
  check('a life is lost on a wrong total', await page.getByTestId('lives').getAttribute('data-value'), 2);
  check('score unchanged after a mistake', (await page.getByTestId('score').innerText()).trim(), 'SCORE: 10');

  console.log('\nPAUSE');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  check('pause overlay shown', await page.getByText('Paused').isVisible(), 'true');
  check('exit button present', await page.getByRole('button', { name: /Exit Game/i }).isVisible(), 'true');
  await page.screenshot({ path: `${SHOTS}/6-paused.png` });
  await page.getByRole('button', { name: /Keep going/i }).click();
  await page.waitForTimeout(200);
  check('resumes after pause', await page.getByTestId('done').isVisible(), 'true');

  console.log('\nGAME OVER — losing the last two lives');
  for (const life of [1, 0]) {
    await playRound(page, { correct: false });
    await page.getByTestId('done').click();
    await page.waitForTimeout(1100);
    if (life > 0) {
      check(`lives remaining`, await page.getByTestId('lives').getAttribute('data-value'), life);
    }
  }
  await page.waitForSelector('text=Shift Complete!', { timeout: 4000 });
  check('game over screen reached', await page.getByText('Shift Complete!').isVisible(), 'true');
  check('customers served shown', await page.getByText('Customers Served').isVisible(), 'true');
  const stored = await page.evaluate(() => window.localStorage.getItem('change-maker.best-score'));
  check('best score persisted to localStorage', stored, '10');
  await page.screenshot({ path: `${SHOTS}/9-game-over.png` });

  // Best score must survive a full reload — that is the point of persisting it.
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  check('best score survives reload', await page.getByText(/Best: 10/).isVisible(), 'true');

  await startGame(page);
  check('restarts cleanly', (await page.getByTestId('score').innerText()).trim(), 'SCORE: 0');
  check('lives restored', await page.getByTestId('lives').getAttribute('data-value'), 3);

  console.log('\nEXIT FROM PAUSE');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(280);
  await page.getByRole('button', { name: /Exit Game/i }).click();
  await page.waitForTimeout(400);
  check(
    'exit returns to the title screen',
    await page.getByRole('heading', { name: 'Change Maker!' }).isVisible(),
    'true'
  );

  console.log('\nMUTE');
  check('sound starts on', await page.getByRole('button', { name: /Turn sound off/i }).isVisible(), 'true');
  await page.getByRole('button', { name: /Turn sound off/i }).click();
  await page.waitForTimeout(220);
  check('mute toggles', await page.getByRole('button', { name: /Turn sound on/i }).isVisible(), 'true');
  check(
    'mute preference persisted',
    await page.evaluate(() => window.localStorage.getItem('change-maker.muted')),
    '1'
  );

  // ── Small landscape phone ───────────────────────────────
  console.log('\nSMALL LANDSCAPE (667x375)');
  const phone = await browser.newPage({ viewport: { width: 667, height: 375 } });
  await phone.goto(URL, { waitUntil: 'networkidle' });
  await startGame(phone);
  await phone.waitForTimeout(500);

  const box = await phone.getByLabel('Add a 100 rupee note to the tray').boundingBox();
  check('currency target width >= 64px', Math.round(box.width) >= 64, 'true');
  check('currency target height >= 64px', Math.round(box.height) >= 64, 'true');
  console.log(`        measured ${Math.round(box.width)}x${Math.round(box.height)}px`);
  await phone.screenshot({ path: `${SHOTS}/7-phone-landscape.png` });

  // ── Portrait ────────────────────────────────────────────
  console.log('\nPORTRAIT');
  const portrait = await browser.newPage({ viewport: { width: 420, height: 820 } });
  await portrait.goto(URL, { waitUntil: 'networkidle' });
  check('rotate prompt shown', await portrait.getByText(/rotate your device/i).isVisible(), 'true');
  check('game hidden in portrait', await portrait.locator('.game-root').isVisible(), 'false');
  await portrait.screenshot({ path: `${SHOTS}/8-portrait.png` });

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
