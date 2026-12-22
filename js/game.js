window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Game = (function () {
  const state = {
    mode: 'READY',
    elapsed: 0,
    fps: 60,
    score: 0,
    level: 1,
    targetLaps: 3
  };

  let rafId = null;
  let lastTimestamp = 0;
  let fpsAccumulator = 0;
  let frameCounter = 0;

  function update(dt) {
    state.elapsed += dt;

    if (window.OrbitalRacer.Environment) {
      window.OrbitalRacer.Environment.update(dt);
    }
    if (window.OrbitalRacer.Player) {
      window.OrbitalRacer.Player.update(dt);
      const ship = window.OrbitalRacer.Player.getState();
      state.score += ship.angularSpeed * 25 * dt;

      if (window.OrbitalRacer.Collision && window.OrbitalRacer.Collision.spawnLapHazards) {
        window.OrbitalRacer.Collision.spawnLapHazards(state.level, ship.lap);
      }

      if (ship.lap > state.targetLaps) {
        if (state.level === 1) {
          state.level = 2;
          state.mode = 'READY';
          if (window.OrbitalRacer.Collision) window.OrbitalRacer.Collision.init(state.level);
          window.OrbitalRacer.Player.init();
        } else {
          state.mode = 'COMPLETE';
        }
      }
    }

    if (window.OrbitalRacer.Input.consumePress('p')) {
      state.mode = state.mode === 'PAUSED' ? 'READY' : 'PAUSED';
    }
  }

  function frame(timestamp) {
    const rawDt = lastTimestamp ? (timestamp - lastTimestamp) / 1000 : 1 / 60;
    lastTimestamp = timestamp;
    const dt = Math.min(window.OrbitalRacer.Config.MAX_DT, Math.max(0, rawDt));

    fpsAccumulator += rawDt;
    frameCounter += 1;
    if (fpsAccumulator >= 0.5) {
      state.fps = Math.round(frameCounter / fpsAccumulator);
      fpsAccumulator = 0;
      frameCounter = 0;
    }

    if (state.mode !== 'PAUSED') {
      update(dt);
    }

    window.OrbitalRacer.Renderer.render(state);
    window.OrbitalRacer.Input.endFrame();

    rafId = requestAnimationFrame(frame);
  }

  function start(canvas) {
    window.OrbitalRacer.Input.init(canvas);
    window.OrbitalRacer.Renderer.init(canvas);
    if (window.OrbitalRacer.Collision) {
      window.OrbitalRacer.Collision.init(state.level);
    }
    if (window.OrbitalRacer.Player) {
      window.OrbitalRacer.Player.init();
    }

    lastTimestamp = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }

  return {
    start,
    getState() {
      return { ...state };
    }
  };
})();
