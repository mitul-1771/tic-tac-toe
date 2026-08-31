# Change Maker!

A landscape-only cashier game that teaches Indian currency to early primary
students (ages 6–10). A customer arrives owed some change; the player taps or
drags notes and coins from the till into the change tray and presses **Done**
before the clock runs out.

Next.js 14 (App Router) + React 18 + TypeScript + Tailwind. No backend — the
whole game is one static route.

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
| **Goal** | Make the change shown on the yellow tag using notes and coins from the till |
| **Input** | Tap an item to add it, or drag it into the tray. Tap an item *in* the tray to take it back |
| **Lives** | 3. A wrong total costs one; so does letting the timer run out |
| **Score** | +10 per customer served. Best score persists in `localStorage` |
| **Levels** | 4 customers clears a level. Endless — the clock tightens and targets get finer |
| **Pause** | Header button, or Space/Escape. Auto-pauses when the tab is hidden. Offers **Keep going** or **Exit Game** |
| **Sound** | Store ambience, the customer's spoken request, and hit/miss cues. Mute in the header or on the title screen; the preference persists |
| **Tutorial** | Three steps between Play and the first customer. Skippable, and not shown on Play Again |
| **First-run hint** | On the very first customer only, the ₹10 note leans toward the tray three times, then stops for good |

Difficulty is driven by the *granularity* of the change asked for, which is what
actually makes this hard for the age group:

| Level | Change asked for | Till | Clock |
|---|---|---|---|
| 1 | multiples of 10, ₹10–50 (notes alone) | ₹100/50/20/10 notes, ₹10/5/2/1 coins | 30s |
| 2 | multiples of 5, ₹15–95 (brings in the ₹5 coin) | same | 28s |
| 3 | any amount, ₹6–99 (opens up ₹2 and ₹1) | same | 26s |
| 4 | any amount, ₹20–249 | **+ ₹200, ₹500 notes, ₹20 coin** | 24s |
| 5 | any amount, ₹40–399 | all eleven | 22s |
| 6+ | any amount, ₹50–500 | all eleven | 20s, −1s per level, floor 16s |

The extra denominations and the wider ranges arrive together on purpose: a ₹500
note that can never be part of any correct answer is decoration, not a lesson.
`CONFIG.extraDenominationsFromLevel` moves both.

Every tunable lives in `lib/config.ts`, and the level table in the same file.

`makeTarget` rejects any amount needing more than `maxItemsPerTarget` (6) items,
counted against **only the denominations available at that level** — otherwise
widening an early level would generate a target that looks cheap (₹200 in one
item) while the ₹200 note is not in the till yet.

---

## Score sync

Best scores persist to the streak-onboarding service. Contract:
`CHANGE_MAKER_BACKEND_INTEGRATION.md`. Implementation: `lib/scores.ts` plus
`hooks/useBestScore.ts`.

| | |
|---|---|
| **Default endpoint** | `https://streak-onboarding.el.r.appspot.com/v1/games` |
| **Override** | `NEXT_PUBLIC_SCORES_BASE_URL` — see `.env.example` |
| **Disable** | set it empty; the game runs on localStorage alone |
| **Identity** | anonymous `X-Player-Id` UUID, generated once and kept in localStorage |

Two rules govern the whole integration: **nothing throws** and **nothing blocks**.
Every call resolves to a value or `null`, the local best renders immediately and
is only ever revised upward by the server, and with the service down the game
behaves exactly as it did before any of this existed. Verified by pointing the
base URL at a dead port: best still shown, game fully playable, no uncaught
errors, and the import flag left unset so it retries next visit.

**`durationMs` is never sent.** The game has no whole-run wall-clock — the
countdown resets per customer — and the field is optional. One consequence: the
server's timing-floor check only runs when `durationMs` is present, so our runs
are never subject to it.

### The strict level check — the one real hazard

This contract validates the level **strictly**: `levelReached` must equal
`floor(scoringEvents / 4) + 1`, and a mismatch is a hard `400`
(`inconsistent_level`) with the score **not saved**. Rupee Carnival's equivalent
check is soft, so this game has a failure mode that one does not.

`levelReached` is therefore derived from the server's own constant
(`SERVER_CUSTOMERS_PER_LEVEL` in `lib/scores.ts`) rather than from
`CONFIG.customersPerLevel` or from the level the player actually reached.

That looks like duplication, and it is deliberate. `customersPerLevel` is a
difficulty dial this README invites you to tune; binding the payload to it would
mean retuning difficulty silently stopped every score from persisting. Deriving
from the server's constant means the payload always validates — if the two
diverge, the level *metadata* is slightly wrong, which is a far better failure
than losing scores. `assertLevelAgrees()` logs a loud warning in development when
it happens.

Verified: the game's actual progression matches the formula at every customer
count from 1 to 200, and all four contract spot checks (0→1, 4→2, 8→3, 24→7)
pass.

### Testing against a stub

`scripts/stub-scores-server.mjs` implements enough of the contract to exercise
the integration without posting test runs to production — both endpoints,
atomic-max on best, idempotency by `runId`, the hard 400s including the strict
level check, and the soft timing floor. It logs every request, which is the point.

```bash
node scripts/stub-scores-server.mjs                                        # :8000
NEXT_PUBLIC_SCORES_BASE_URL=http://localhost:8000/v1/games npm run dev
```

## Layout

The design is 16:9. Rather than reflowing, the game is a fixed-aspect frame
scaled to fit the viewport, with `--u` defined as **1% of the frame's height**
(`app/globals.css`). Every size in the UI is a multiple of `--u`, so the whole
interface scales proportionally from a landscape phone to a desktop.

Two things deliberately do *not* scale purely proportionally:

- **Type** carries a px floor — `max(11px, 2.5u)` and so on. Pure scaling would
  put 18px label text at 7px on a 375px-tall phone.
- **Currency targets** carry the brief's hard floor, `max(64px, 9u)`. Verified at
  667×375 with all eleven denominations in the till: 71×64px, three wrapped rows,
  none of it spilling outside the drawer.

Two layout numbers differ from the mockup, both forced by that 64px floor at
667×375:

- The split is **64/36**, not 60/40. Six notes across at 64px minimum need about
  400px, which 58% of a 667px-wide frame does not provide — the row wrapped and
  the till outgrew its own panel.
- The **pause button is 44px**, not 64px. The brief's floor is for the currency
  items a child jabs at under time pressure; holding the pause button to it forced
  the whole HUD to 64px, eating a fifth of a small screen.

The till rows wrap rather than sitting at a fixed column count, so a narrow screen
breaks onto another line instead of squeezing targets below the floor.

---

## Assets

`Background Asset/`, `Charcter Assets/`, `Note Assets/` and the three
`*/code.html` mockups are the supplied source material and are left untouched.
`scripts/prepare-assets.mjs` derives what the app actually loads into `public/`.

The one non-obvious step: **the supplied character art is flat vector on solid
white, not transparent.** Dropped straight onto the store backdrop, every
customer would sit inside a white box. The script keys that background out by
flood-filling inward from the image border, so only white *connected to the edge*
is cleared — a plain "every near-white pixel is background" threshold would punch
holes through the white eyes and the cream kurta. It then crops to the figure and
encodes WebP (lossy colour, lossless alpha, so the cut-out edge stays exact).

The currency in `Note Assets/` needs none of that, which was checked rather than
assumed: the coins already carry a real alpha channel (~22% transparent) and the
notes are full-bleed crops with no white margin. They are only resized and
re-encoded. Source filenames are inconsistent (`Rs 10.png` but `Rs. 50.jpg`), so
the script lists them literally instead of deriving them from the denomination.

All told, `public/` is ~910 kB for eighteen images.

---

## Sound

No audio files were supplied, so `lib/audio.ts` synthesises everything at
runtime — zero bytes of download:

- **Store ambience** — a lounge ii–V–I turnaround on soft sine and triangle
  oscillators, scheduled a beat ahead so it plays as a continuous pad. Ducked
  under overlays and while the customer speaks.
- **Cues** — place, remove, correct (major arpeggio up), wrong, heart lost, level
  up, game over. All short oscillator envelopes.
- **The customer's line** — *"Can I get 40 rupees change, please?"* via the Speech
  Synthesis API, preferring an `en-IN` voice and falling back through `en-GB` to
  any English. Speaking the amount rather than recording it means any target
  works without 500 audio clips.

The AudioContext is created lazily inside a real click, because browsers refuse
to start one otherwise; every entry point is a no-op until then and guards on
`typeof window`, so importing this from a server-rendered component is safe.

Voice availability varies by platform. If no voice is installed the line is
silently skipped — the game stays fully playable, it just goes quiet.

## Testing

`scripts/smoke.mjs` drives the running game in a real browser: it reads the
change owed off the screen, works out a valid answer, taps it in, submits, then
deliberately gets some wrong until the game ends. It asserts scoring, lives,
the feedback animations, `localStorage` persistence across a reload, the 64px
touch-target floor at phone size, and the portrait gate.

```bash
npm run dev                # in another terminal
node scripts/smoke.mjs     # writes screenshots to ./shots
```

Since all the sound is synthesised there is no request or `<audio>` tag to assert
on, and "it did not throw" proves nothing. So the script also instruments
`AudioContext` and `speechSynthesis` before the app loads, and checks the context
reaches `running`, that oscillators are being scheduled, and that the sentence
the customer speaks names the amount actually on the tag.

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

Tokens in `tailwind.config.ts` are transcribed from `vibrant_edulore/DESIGN.md`.
Per that document the style is strictly flat: no gradients, no blurs, no drop
shadows. Depth comes from thick charcoal outlines and **offset fills** — a solid
block behind an element that it sinks onto when pressed (`.press` /
`.press-block` in `globals.css`).

The currency is the one deliberate departure. DESIGN.md mandates flat vector
throughout, but a child learning money needs to recognise an actual ₹100 note,
not a numeral on a lavender rectangle. So each denomination is the real RBI
specimen scan *inside* the flat charcoal frame: the scan does the teaching, the
frame keeps it in the same visual language as the rest of the screen. The frame
fill is sampled from the note itself, so the till stays colour-coded the way the
mockup intended. Coins carry a corner value badge, because the printed numeral on
a real coin is unreadable at 64px and overlaying the centre would hide the design.

`.press-block` exists because `:active` matches the activated element and its
*ancestors*, never its descendants — so artwork inside a `<button>` cannot carry
its own press effect and needs the button to announce the press downward.

---

## Known gaps

- **The settings button** from the intro mockup is still not implemented, so it is
  still left out rather than shipped dead. The speaker button is now real.
- **Synthesised music is not a soundtrack.** A four-chord loop is pleasant and
  cheap but it will get repetitive; a short recorded loop would be better if one
  can be licensed.
- **The scans are marked SPECIMEN**, diagonally across each note, as supplied.
  Fine for teaching, and arguably safer than clean reproductions — but worth
  knowing it is visible at till size.
- **On a 667×375 phone at level 4+**, the six notes wrap 5 + 1, leaving the ₹10
  centred alone on a second line. Legible and correctly sized, just not elegant.
  Nothing smaller than that viewport was tested.
- **Change is given directly**, not derived. The brief specifies "generate a
  random `targetChange` amount", so the tag states the amount owed. The richer
  version — show a price and the note paid, let the child do the subtraction —
  would be a natural next step.
- **The portrait gate is orientation-only**, as specified. A desktop browser in a
  tall narrow window will also see it, which is arguably correct for a game that
  needs landscape, but it is not device-aware.
