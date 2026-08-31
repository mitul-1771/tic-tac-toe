# World Travel Teller!

A landscape-only matching game for early primary students. Gebby's friends turn up
at the airport counter announcing where they are flying; the player taps the
matching currency before the 60 seconds run out.

Next.js 14 (App Router) + React 18 + TypeScript + Tailwind. No backend, no 3D
libraries — the whole game is one static route and every visual is flat vector or
supplied artwork.

---

## Running it

```bash
npm install
npm run prepare-assets   # first time only: see "Assets" below
npm run dev              # http://localhost:3000
```

```bash
npm run build && npm start   # production
```

Landscape only. In portrait the game is hidden and a "Please rotate your device
to play!" overlay takes over.

---

## How it plays

| | |
|---|---|
| **Goal** | Tap the currency of the country the traveller names |
| **Round** | A strict 60 seconds. When it hits zero all input freezes instantly |
| **Score** | +1 per traveller helped. Best score persists in `localStorage` |
| **Correct** | Traveller slides off left, a new one slides in from the right with a new country |
| **Wrong** | Fast shake plus a red wash. Clock keeps running, same country, guess again — no penalty |
| **Keys** | Six currencies with symbol **and name**, always in the same order, minimum 64×64px |
| **Pause** | Header button, or Space/Escape. Freezes the clock. Offers **Keep going** or **Exit Game**. Auto-pauses when the tab is hidden |
| **How to play** | Three steps between Start Rush! and the first traveller. Skippable, and not shown on Play Again |
| **Sound** | Airport ambience, right/wrong cues, a spoken affirmation, and a per-second tick over the last 10 seconds. Mute in the header; the preference persists |
| **Keyboard** | `1`–`6` map to the six keys, left to right |

The country → currency dictionary lives in `lib/countries.ts`; timings in
`lib/config.ts`.

| Country | Currency |
|---|---|
| Japan | Yen ¥ |
| Thailand | Baht ฿ |
| USA | Dollar $ |
| UK | Pound £ |
| India | Rupee ₹ |
| Europe | Euro € |

The travellers are picked independently of the country, per the brief — so a
penguin may well be flying to India. `lib/countries.ts` also runs a soundness
check at import time: a country pointing at a currency with no key on the desk
throws immediately, rather than putting an unanswerable prompt on screen.

---

## Layout

The design is 16:9. Rather than reflowing, the game is a fixed-aspect frame
scaled to fit the viewport, with `--u` defined as **1% of the frame's height**
(`app/globals.css`). Every size in the UI is a multiple of `--u`, so the whole
interface scales proportionally from a landscape phone to a desktop.

Two things deliberately do *not* scale purely proportionally:

- **Type** carries a px floor — `max(11px, 2.5u)` and so on. Pure scaling would
  put 18px label text at 7px on a 375px-tall phone.
- **Currency keys** carry DESIGN.md's hard floor, `max(64px, 9u)`. Verified at
  667×375: 83×83px, with nothing spilling outside the frame.

---

## Assets

The supplied folders (`Gebby Assets`, `Gebby's Friends Assets`,
`Gameplay Background asset`, `Intro Screen Bckground Asset`,
`Game Cursor Icon Asset`) and the three `*/code.html` mockups are source material
and are left untouched. `scripts/prepare-assets.mjs` derives what the app loads
into `public/`.

Two different problems in the art, so two treatments — checked rather than
assumed:

- **Gebby's four poses already carry correct alpha.** They are only cropped,
  resized and re-encoded.
- **The six animal friends and the paw are flat vector on solid white.** Dropped
  onto the terminal background each would sit in a white box. The script keys
  that out by flood-filling inward from the image border, so only white
  *connected to the edge* is cleared. A plain "every near-white pixel is
  background" threshold would punch holes through the penguin's belly, the lion's
  stripes and the rabbit's collar.

Everything is encoded WebP with lossy colour and lossless alpha, so cut-out edges
stay exact. `public/` comes to ~670 kB for thirteen images.

---

## Sound

No audio files were supplied, so `lib/audio.ts` synthesises everything at
runtime — zero bytes of download:

- **Airport ambience** — filtered brown noise for concourse rumble, with a
  two-tone PA chime (a perfect fourth, the classic interval) every 9–15 seconds
  at random spacing so it never sounds metronomic.
- **Cues** — a major arpeggio up for correct, two flat descending tones for
  wrong, a start fanfare and a time-up sting.
- **The final countdown** — one tick per second over the last
  `CONFIG.urgentSeconds`, rising in pitch and sharpening in the last three. The
  same constant drives the red styling, so the sound and the visuals can never
  disagree about when time is short.
- **The affirmation** — *"Yes! India uses the Rupee."* via the Speech Synthesis
  API. It names the currency **and** ties it back to the country, because that
  association is what the game is teaching; saying only "Rupee" would confirm the
  tap without reinforcing why it was right.

The AudioContext is created lazily inside a real click, because browsers refuse
to start one otherwise; every entry point is a no-op until then and guards on
`typeof window`, so importing this from a server-rendered component is safe.

Voice availability varies by platform. With no voice installed the affirmation is
silently skipped — the game stays fully playable, it just goes quiet.

## Testing

`scripts/smoke.mjs` drives the running game in a real browser: it reads the
country out of the speech bubble, works out the right currency, taps it, then
deliberately gets one wrong. It asserts scoring, the traveller hand-off, that a
wrong answer costs nothing and leaves the same country up, that the boarding pass
does not overflow, the 64px key floor at phone size, the portrait gate, and
`localStorage` persistence across a reload.

```bash
npm run dev                # in another terminal
node scripts/smoke.mjs     # writes screenshots to ./shots
```

It takes about 90 seconds, because the round is a strict 60 and the only honest
way to test the end condition is to let the clock actually run out.

The dictionary is **mirrored** in the test rather than imported. An imported copy
would agree with a wrong country/currency pairing and the test would pass.

Animations are asserted through **computed style**, not by checking the class is
present. That distinction is not pedantry: a Tailwind `animate-*` utility that
was never generated — which is what happens if `tailwind.config.ts` is edited
while the dev server is running — leaves the class in the DOM with no CSS behind
it. A completely dead celebration passed a full run of these checks once, because
every assertion only asked whether the class was there. `animationRuns()` reads
`getComputedStyle(el).animationName` and fails on `none`.

If you edit the Tailwind config, **restart the dev server**. New keyframes and
`animate-*` utilities will not appear otherwise, and the failure is silent.

It uses the locally installed Google Chrome rather than Playwright's bundled
Chromium: on Apple Silicon that download arrives unsigned, and macOS refuses to
exec unsigned arm64 binaries (which surfaces as `spawn Unknown system error -88`).
Point `CHROME_PATH` elsewhere if needed.

**Do not run `npm run build` while `npm run dev` is up.** They share `.next`, and
the production build strips the dev-mode chunks out from under the running
server — the page then 404s on `main-app.js` and behaves erratically for reasons
that look nothing like the real cause. Use `npx tsc --noEmit` to typecheck
against a live dev server, or restart dev after building.

---

## Design system

Tokens in `tailwind.config.ts` are transcribed from `gebby_s_world/DESIGN.md`.
Per that document the style is 100% flat: no gradients, no glows, no shadows.
Depth is a solid offset block behind an element that it sinks onto when pressed
(`.press`, `.press-go`, `.key` in `globals.css`) — DESIGN.md is explicit that a
press should "physically shift (translate Y)" rather than blur.

**One conflict worth knowing about.** DESIGN.md specifies **Quicksand** for every
typography role, and the start-screen mockup sets `font-family: Quicksand`
inline. The generated Tailwind config inside all three mockups says *Plus Jakarta
Sans*. Gone with DESIGN.md and the inline style, on the grounds that two out of
three sources agree and the design document is the one written by a human.

---

## Known gaps

- **Synthesised ambience is not a recording.** Filtered noise plus a PA chime is
  evocative and free, but a short recorded concourse loop would be better if one
  can be licensed.
- **The third how-to-play figure is a live component, not a supplied image.** The
  screenshot of the keys in `Tooltip Assets` predates the currency names, so a
  crop of it would teach a UI that no longer exists. Rendering the real
  `CurrencyPad` means that figure can never drift again.
- **Gebby's paw** appears over the desk on mouse hover, as in the mockup. Hover
  does not exist on a touch device, so on the game's primary platform it never
  shows — it is decoration, not instruction.
- **The friends' artwork includes a faint grey ground line**, part of the supplied
  illustrations. It reads as a shadow on the terminal floor, but it is there.
- **Nothing smaller than 667×375 was tested.**
