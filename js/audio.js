window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Audio = (function () {
  let ctx = null;
  let masterGain = null;
  let engineOsc = null;
  let engineGain = null;
  let musicOsc1 = null;
  let musicOsc2 = null;
  let muted = false;
  let initialized = false;
  let lastBrakeSfx = 0;

  function unlock() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.35;
    masterGain.connect(ctx.destination);

    // Ambient space music drone (soft fifth chord)
    const musicGain = ctx.createGain();
    musicGain.gain.value = 0.08;
    musicGain.connect(masterGain);

    musicOsc1 = ctx.createOscillator();
    musicOsc1.type = 'sine';
    musicOsc1.frequency.value = 110;
    musicOsc1.connect(musicGain);
    musicOsc1.start();

    musicOsc2 = ctx.createOscillator();
    musicOsc2.type = 'triangle';
    musicOsc2.frequency.value = 164.81;
    musicOsc2.connect(musicGain);
    musicOsc2.start();

    // Continuous spaceship engine hum
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineGain.connect(masterGain);

    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 65;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;

    engineOsc.connect(filter);
    filter.connect(engineGain);
    engineOsc.start();

    initialized = true;
  }

  function tone(freq, duration, type = 'sine', volume = 0.18, delay = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function updateEngine(active, throttle, accelState) {
    if (!initialized || !engineGain || !engineOsc) return;
    const now = ctx.currentTime;
    const targetGain = active && !muted ? 0.05 + throttle * 0.08 : 0;
    const targetFreq = 60 + throttle * 115 + (accelState === 'ACCEL' ? 24 : 0);
    engineGain.gain.setTargetAtTime(targetGain, now, 0.06);
    engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);

    if (active && accelState === 'BRAKE' && performance.now() - lastBrakeSfx > 260) {
      lastBrakeSfx = performance.now();
      tone(190, 0.12, 'triangle', 0.09);
    }
  }

  function toggleMute() {
    muted = !muted;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.35, ctx.currentTime, 0.03);
    }
    return muted;
  }

  return {
    unlock,
    updateEngine,
    toggleMute,
    isMuted() {
      return muted;
    },
    playCollision() {
      tone(130, 0.18, 'sawtooth', 0.25);
      tone(82, 0.26, 'square', 0.18, 0.03);
    },
    playLap() {
      tone(523.25, 0.12, 'triangle', 0.2);
      tone(659.25, 0.16, 'triangle', 0.2, 0.08);
    },
    playVictory() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.28, 'sine', 0.22, i * 0.1);
      });
    },
    playGameOver() {
      tone(293.66, 0.22, 'sawtooth', 0.18, 0);
      tone(220.0, 0.35, 'sawtooth', 0.18, 0.18);
    }
  };
})();
