# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the Game

Open directly in any browser — no build step, no server required:

```
open tictactoe.html
```

## Architecture

Everything lives in a single file: `tictactoe.html`. HTML, CSS, and JS are all inline — there are no external dependencies, no bundler, and no framework.

**Game state** is held in module-level JS variables:
- `board` — 9-element array, each cell is `'X'`, `'O'`, or `null`
- `currentPlayer`, `gameOver`, `scores` — plain variables
- `timerInterval` — holds the `setInterval` handle; always `clearInterval` before calling `startTimer()` to avoid stacking intervals

**Key functions and their flow:**
- `handleClick` → updates `board[]`, calls `checkWinner()`, then either `endGame()` or switches `currentPlayer`
- `checkWinner` → iterates `WINNING_LINES`; returns `{ winner, line }` on win, `{ winner: 'draw' }` on full board, `null` if game continues
- `endGame(result)` → sets `gameOver = true`, updates score DOM; called with `null` when the timer expires
- `resetGame` → resets all state and restarts the timer

**Timer:** `startTimer()` resets `timeLeft` to `TIME_LIMIT` (30s) and runs a 1-second interval. The `.urgent` CSS class is added at ≤10s. Timer expiry calls `endGame(null)`.

**Scores persist across games within the session** via the `scores` object — they are never reset by `resetGame()`.

## Git & GitHub

Every code change should be committed and pushed:

```bash
git add tictactoe.html
git commit -m "description"
git push
```

Remote: `https://github.com/mitul-1771/tic-tac-toe` (branch: `main`)
