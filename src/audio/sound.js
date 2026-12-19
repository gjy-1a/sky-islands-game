// Procedural Web Audio API soundscape (zero external audio files needed)

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export function createSoundEngine() {
  let ctx = null;
  let master = null;
  let windGain = null;
  let windFilter = null;
  let padGain = null;
  let wfGain = null;
  let muted = false;
  let unlocked = false;

  function ensureStarted() {
    if (unlocked) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.65;
    master.connect(ctx.destination);

    // Filtered pink-ish wind noise loop
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.08) * 1.6;
    }

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 0.85;

    windGain = ctx.createGain();
    windGain.gain.value = 0.08;
    windSrc.connect(windFilter).connect(windGain).connect(master);
    windSrc.start();

    // Soft distant waterfall roar loop (proximity scaled)
    const wfSrc = ctx.createBufferSource();
    wfSrc.buffer = noiseBuf;
    wfSrc.loop = true;
    const wfFilter = ctx.createBiquadFilter();
    wfFilter.type = 'lowpass';
    wfFilter.frequency.value = 520;
    wfGain = ctx.createGain();
    wfGain.gain.value = 0.0;
    wfSrc.connect(wfFilter).connect(wfGain).connect(master);
    wfSrc.start();

    // Warm floating ambient harmonic pad (Fmaj7 / open fifth serenity)
    padGain = ctx.createGain();
    padGain.gain.value = 0.045;
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 460;
    padFilter.connect(padGain).connect(master);

    [174.61, 261.63, 329.63].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 1) * 5;
      osc.connect(padFilter);
      osc.start();
    });

    unlocked = true;
  }

  function setMuted(val) {
    muted = val;
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.65, ctx.currentTime, 0.08);
    }
  }

  function updateFlight(speed, inThermal, nearWaterfallFactor) {
    if (!unlocked || !ctx) return;
    const now = ctx.currentTime;
    const spNorm = Math.max(0, Math.min(1, (speed - 10) / 42));
    const targetFreq = 260 + spNorm * 580 + (inThermal ? 320 : 0);
    const targetVol = 0.055 + spNorm * 0.14 + (inThermal ? 0.12 : 0);
    windFilter.frequency.setTargetAtTime(targetFreq, now, 0.12);
    windGain.gain.setTargetAtTime(targetVol, now, 0.12);
    wfGain.gain.setTargetAtTime(Math.max(0, Math.min(0.24, nearWaterfallFactor * 0.24)), now, 0.2);
  }

  function playCrystal(combo = 1) {
    if (!unlocked || muted || !ctx) return;
    const now = ctx.currentTime;
    const freq = PENTATONIC[(combo - 1) % PENTATONIC.length];

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.22, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(g);
    osc2.connect(g);
    g.connect(master);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.68);
    osc2.stop(now + 0.68);
  }

  function playRingBoost() {
    if (!unlocked || muted || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.28);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.2, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  function playBeaconLit() {
    if (!unlocked || muted || !ctx) return;
    const now = ctx.currentTime;
    // Resonant warm temple bell / maj9 chord swell
    [261.63, 329.63, 392.0, 523.25, 587.33].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx < 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      g.gain.setValueAtTime(0.001, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.06 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
      osc.connect(g).connect(master);
      osc.start(now + idx * 0.06);
      osc.stop(now + 2.5);
    });
  }

  function playJump(isDouble = false) {
    if (!unlocked || muted || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = isDouble ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isDouble ? 330 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(isDouble ? 620 : 420, now + 0.14);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(isDouble ? 0.16 : 0.13, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function playLand() {
    if (!unlocked || muted || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.07);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.1, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playBounce() {
    if (!unlocked || muted || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.26);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  function playCheckpoint() {
    if (!unlocked || muted || !ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      g.gain.setValueAtTime(0.001, now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.16, now + i * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(g).connect(master);
      osc.start(now + i * 0.07);
      osc.stop(now + 0.95);
    });
  }

  function playRespawn() {
    if (!unlocked || muted || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(460, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  function playHit() {
    if (!unlocked || muted || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.14);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(lp).connect(g).connect(master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  return {
    ensureStarted,
    setMuted,
    isMuted: () => muted,
    updateFlight,
    playCrystal,
    playRingBoost,
    playBeaconLit,
    playJump,
    playLand,
    playBounce,
    playCheckpoint,
    playRespawn,
    playHit,
  };
}
