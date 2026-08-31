// Render each effect through a REAL Web Audio engine and measure the signal.
// RMS > 0 proves audio is genuinely produced; 0 means the synthesis is broken.
import { OfflineAudioContext } from 'node-web-audio-api';

const SR = 44100;

async function render(effectName, seconds = 2.2) {
  const oac = new OfflineAudioContext(2, Math.ceil(SR * seconds), SR);

  // The module expects a browser-ish global with AudioContext + localStorage.
  // OfflineAudioContext has no resume()/state, so shim them.
  Object.defineProperty(oac, 'state', { get: () => 'running', configurable: true });
  oac.resume = async () => {};

  global.window = {
    AudioContext: function () { return oac; },
    localStorage: { getItem: () => null, setItem() {} },
    addEventListener() {}, removeEventListener() {},
  };

  // Fresh module instance per render (the module holds a singleton ctx).
  const mod = await import(
    '/Users/mitulmehta/Downloads/Denomination Game/src/audio/sound.js?v=' + Math.random()
  );
  mod.loadMutePreference();
  mod.unlockAudio();

  if (effectName === 'music') {
    mod.startMusic();
    // startMusic uses setInterval; give it real time to schedule ahead.
    await new Promise((r) => setTimeout(r, 700));
    mod.stopMusic();
  } else {
    mod[effectName]();
  }

  const buf = await oac.startRendering();
  const ch = buf.getChannelData(0);
  let sum = 0, peak = 0, nonZero = 0;
  for (let i = 0; i < ch.length; i++) {
    const v = ch[i];
    sum += v * v;
    const a = Math.abs(v);
    if (a > peak) peak = a;
    if (a > 1e-5) nonZero++;
  }
  return {
    rms: Math.sqrt(sum / ch.length),
    peak,
    activeMs: Math.round((nonZero / SR) * 1000),
  };
}

const effects = ['playCorrect', 'playWrong', 'playThrow', 'playLevelUp', 'playGameOver', 'playHeartLost', 'music'];
console.log('effect           RMS       peak      audible for');
console.log('-'.repeat(56));
for (const e of effects) {
  try {
    const r = await render(e);
    const verdict = r.peak > 0.001 ? '' : '   ← SILENT';
    console.log(
      e.padEnd(16) + r.rms.toFixed(5).padStart(8) + r.peak.toFixed(4).padStart(10) +
      String(r.activeMs + 'ms').padStart(12) + verdict
    );
  } catch (err) {
    console.log(e.padEnd(16) + 'ERROR: ' + err.message);
  }
}
