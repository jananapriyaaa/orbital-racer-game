window.JadeBobbin = window.JadeBobbin || {};

window.JadeBobbin.Audio = (function () {
  let ctx = null;
  let masterGain = null;
  let musicTimer = null;
  let muted = false;
  let noteIdx = 0;

  // Traditional Asian pentatonic melody (D4, E4, F#4, A4, B4, D5)
  const MELODY = [293.66, 329.63, 369.99, 440.0, 369.99, 329.63, 493.88, 440.0, 587.33, 493.88, 440.0, 369.99];

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.28;
      masterGain.connect(ctx.destination);
      startMusicLoop();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function startMusicLoop() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!ctx || muted || ctx.state !== 'running') return;
      const freq = MELODY[noteIdx % MELODY.length];
      noteIdx += 1;
      tone(freq, 0.85, 'sine', 0.085);
      if (noteIdx % 4 === 1) {
        tone(freq * 0.5, 1.4, 'triangle', 0.05);
      }
    }, 680);
  }

  function tone(freq, duration, type = 'sine', volume = 0.16, delay = 0) {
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

  function toggleMute() {
    muted = !muted;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.28, ctx.currentTime, 0.03);
    }
    return muted;
  }

  return {
    unlock,
    toggleMute,
    isMuted() {
      return muted;
    },
    playSelect() {
      tone(587.33, 0.12, 'sine', 0.15);
      tone(880, 0.14, 'triangle', 0.08, 0.03);
    },
    playWind() {
      tone(523.25, 0.11, 'triangle', 0.14);
      tone(783.99, 0.16, 'sine', 0.14, 0.05);
    },
    playUnwind() {
      tone(440, 0.1, 'sine', 0.12);
      tone(329.63, 0.12, 'sine', 0.1, 0.04);
    },
    playError() {
      tone(190, 0.16, 'sawtooth', 0.14);
      tone(150, 0.2, 'sawtooth', 0.12, 0.08);
    },
    playHazardWarn() {
      tone(280, 0.12, 'square', 0.08);
    },
    playHazardHit() {
      tone(110, 0.24, 'sawtooth', 0.2);
      tone(78, 0.28, 'triangle', 0.18, 0.04);
    },
    playLevelComplete() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.28, 'sine', 0.2, i * 0.1);
      });
    },
    playMasterVictory() {
      [440, 554.37, 659.25, 880, 1108.73, 1318.5].forEach((f, i) => {
        tone(f, 0.36, 'triangle', 0.2, i * 0.09);
      });
    }
  };
})();
