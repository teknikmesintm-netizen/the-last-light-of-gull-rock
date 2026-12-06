// audio.js — every sound in the game, synthesised with WebAudio. No audio
// files are shipped: each effect is a few oscillators and a noise buffer
// built at runtime, so the game stays offline and self-contained.

/** Build the sound board. Call `resume()` from a user gesture first. */
export function createSoundBoard() {
  let ctx = null;
  let master = null;
  let muted = false;
  let windNodes = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function resume() {
    if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  // A soft loop of wind over the sea, started once the game begins.
  function startWind() {
    if (!ensure() || windNodes || muted) return;
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + (Math.random() * 2 - 1) * 0.02) * 0.98;
      data[i] = last * 3;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    windNodes = { src, gain };
  }

  function stopWind() {
    if (windNodes) {
      try { windNodes.src.stop(); } catch { /* already stopped */ }
      windNodes = null;
    }
  }

  return {
    resume,
    startWind,
    stopWind,
    isMuted() { return muted; },
    setMuted(value) {
      muted = !!value;
      if (master) master.gain.value = muted ? 0 : 0.5;
      if (muted) stopWind();
      else startWind();
    },
    click() { tone(660, 0.07, 'triangle', 0.15); },
    pickup() { tone(523, 0.1, 'sine', 0.2); tone(784, 0.14, 'sine', 0.2, 0.08); },
    door() { noise(0.35, 0.25, 300); tone(120, 0.3, 'sawtooth', 0.08, 0, 60); },
    gull() { tone(1400, 0.18, 'square', 0.06, 0, 900); tone(1500, 0.15, 'square', 0.05, 0.2, 1000); },
    splash() { noise(0.5, 0.2, 500); },
    match() { noise(0.12, 0.3, 2500); tone(1800, 0.08, 'sine', 0.08); },
    lampLit() { tone(392, 0.2, 'sine', 0.2); tone(523, 0.25, 'sine', 0.2, 0.12); tone(659, 0.4, 'sine', 0.22, 0.24); },
    success() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.2, i * 0.12));
    },
    denied() { tone(220, 0.15, 'sawtooth', 0.1); tone(180, 0.2, 'sawtooth', 0.1, 0.1); },
    meow() { tone(700, 0.25, 'sine', 0.12, 0, 950); tone(950, 0.2, 'sine', 0.1, 0.22, 600); },
  };
}
