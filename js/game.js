window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Game = (function () {
  const state = {
    mode: 'READY',
    elapsed: 0,
    levelElapsed: 0,
    fps: 60,
    score: 0,
    level: 1,
    targetLaps: 3,
    smoothTime: 0,
    momentumBonus: 0,
    lastSummary: null
  };

  let rafId = null;
  let lastTimestamp = 0;
  let fpsAccumulator = 0;
  let frameCounter = 0;

  function loadLevel(levelNumber) {
    const levelCfg = window.OrbitalRacer.Levels ? window.OrbitalRacer.Levels.getLevel(levelNumber) : null;
    state.level = levelNumber;
    state.targetLaps = levelCfg ? levelCfg.targetLaps : 3;
    state.levelElapsed = 0;
    state.smoothTime = 0;
    state.momentumBonus = 0;
    state.lastSummary = null;
    state.mode = 'READY';
    if (window.OrbitalRacer.Collision) {
      window.OrbitalRacer.Collision.init(state.level);
    }
    if (window.OrbitalRacer.Player) {
      window.OrbitalRacer.Player.init();
    }
  }

  function update(dt) {
    const input = window.OrbitalRacer.Input;

    if (input.consumePress('p') && (state.mode === 'READY' || state.mode === 'PAUSED')) {
      state.mode = state.mode === 'PAUSED' ? 'READY' : 'PAUSED';
    }

    if (state.mode === 'LEVEL_COMPLETE') {
      if (input.consumePress('enter') || input.consumePress(' ')) {
        loadLevel(state.level + 1);
      } else if (input.consumePress('r')) {
        loadLevel(state.level);
      }
      return;
    }

    if (state.mode === 'PAUSED') return;

    state.elapsed += dt;
    state.levelElapsed += dt;

    if (window.OrbitalRacer.Environment) {
      window.OrbitalRacer.Environment.update(dt);
    }
    if (window.OrbitalRacer.Collision && window.OrbitalRacer.Collision.update) {
      window.OrbitalRacer.Collision.update(dt);
    }
    if (window.OrbitalRacer.Player) {
      window.OrbitalRacer.Player.update(dt);
      const ship = window.OrbitalRacer.Player.getState();
      state.score += ship.angularSpeed * 25 * dt;

      // Reward smooth movement & effective momentum management
      if (ship.hitCooldown <= 0 && ship.boundaryCooldown <= 0 && ship.angularSpeed >= 1.1) {
        state.smoothTime += dt;
        const mult = ship.accelState === 'COAST' ? 18 : 10;
        const bonus = mult * dt;
        state.momentumBonus += bonus;
        state.score += bonus;
      }

      if (window.OrbitalRacer.Collision && window.OrbitalRacer.Collision.spawnLapHazards) {
        window.OrbitalRacer.Collision.spawnLapHazards(state.level, ship.lap);
      }

      if (ship.lap > state.targetLaps) {
        const cleanRatio = Math.min(1, state.smoothTime / Math.max(1, state.levelElapsed));
        const stars = ship.collisions === 0 && cleanRatio >= 0.7 ? 3 : ship.collisions <= 1 ? 2 : 1;
        state.lastSummary = {
          level: state.level,
          laps: state.targetLaps,
          time: state.levelElapsed,
          collisions: ship.collisions,
          momentumBonus: Math.round(state.momentumBonus),
          smoothPct: Math.round(cleanRatio * 100),
          stars,
          score: Math.round(state.score)
        };
        state.mode = 'LEVEL_COMPLETE';
      }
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

    update(dt);

    window.OrbitalRacer.Renderer.render(state);
    window.OrbitalRacer.Input.endFrame();

    rafId = requestAnimationFrame(frame);
  }

  function start(canvas) {
    window.OrbitalRacer.Input.init(canvas);
    window.OrbitalRacer.Renderer.init(canvas);
    loadLevel(1);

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
