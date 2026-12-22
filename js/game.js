window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Game = (function () {
  const state = {
    mode: 'MENU', // MENU | PLAYING | PAUSED | LEVEL_COMPLETE | GAME_OVER | VICTORY
    elapsed: 0,
    levelElapsed: 0,
    timeRemaining: 90,
    fps: 60,
    score: 0,
    bestScore: 0,
    level: 1,
    targetLaps: 3,
    lastLap: 1,
    lastCollisions: 0,
    collisionPenalty: 0,
    lapBonus: 0,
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
    state.timeRemaining = levelCfg && levelCfg.timeLimit ? levelCfg.timeLimit : 90;
    state.levelElapsed = 0;
    state.lastLap = 1;
    state.lastCollisions = 0;
    state.collisionPenalty = 0;
    state.lapBonus = 0;
    state.smoothTime = 0;
    state.momentumBonus = 0;
    state.lastSummary = null;
    state.mode = 'PLAYING';
    if (window.OrbitalRacer.Collision) {
      window.OrbitalRacer.Collision.init(state.level);
    }
    if (window.OrbitalRacer.Player) {
      window.OrbitalRacer.Player.init();
    }
  }

  function update(dt) {
    const input = window.OrbitalRacer.Input;
    const audio = window.OrbitalRacer.Audio;

    if (input.consumePress('u') && audio) {
      audio.unlock();
      audio.toggleMute();
    }

    if (state.mode === 'MENU') {
      if (audio) audio.updateEngine(false, 0, 'COAST');
      state.elapsed += dt;
      if (window.OrbitalRacer.Environment) {
        window.OrbitalRacer.Environment.update(dt);
      }
      if (input.consumePress('enter') || input.consumePress(' ') || input.pointer.clicked) {
        if (audio) audio.unlock();
        state.score = 0;
        loadLevel(1);
      } else if (input.consumePress('2')) {
        if (audio) audio.unlock();
        state.score = 0;
        loadLevel(2);
      }
      return;
    }

    if (input.consumePress('p') && (state.mode === 'PLAYING' || state.mode === 'PAUSED')) {
      state.mode = state.mode === 'PAUSED' ? 'PLAYING' : 'PAUSED';
    }

    if (input.consumePress('r') && (state.mode === 'PLAYING' || state.mode === 'PAUSED')) {
      restartLevel();
      return;
    }

    if (state.mode === 'LEVEL_COMPLETE') {
      if (input.consumePress('enter') || input.consumePress(' ')) {
        loadLevel(state.level + 1);
      } else if (input.consumePress('r')) {
        loadLevel(state.level);
      }
      return;
    }

    if (state.mode === 'GAME_OVER') {
      if (input.consumePress('r') || input.consumePress('enter') || input.consumePress(' ')) {
        loadLevel(state.level);
      } else if (input.consumePress('m')) {
        state.mode = 'MENU';
      }
      return;
    }

    if (state.mode === 'VICTORY') {
      state.elapsed += dt;
      if (window.OrbitalRacer.Environment) {
        window.OrbitalRacer.Environment.update(dt);
      }
      if (input.consumePress('enter') || input.consumePress(' ') || input.consumePress('m')) {
        state.mode = 'MENU';
      } else if (input.consumePress('r')) {
        state.score = 0;
        loadLevel(1);
      }
      return;
    }

    if (state.mode === 'PAUSED') return;

    state.elapsed += dt;
    state.levelElapsed += dt;
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);

    if (state.timeRemaining <= 0) {
      state.mode = 'GAME_OVER';
      if (audio) {
        audio.updateEngine(false, 0, 'COAST');
        audio.playGameOver();
      }
      return;
    }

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

      if (audio) {
        audio.updateEngine(true, ship.throttle, ship.accelState);
      }

      // Award points for completing laps
      if (ship.lap > state.lastLap && ship.lap <= state.targetLaps + 1) {
        const gained = 500;
        state.lapBonus += gained;
        state.score += gained;
        state.lastLap = ship.lap;
        if (audio) audio.playLap();
      }

      // Apply score penalties for obstacle collisions
      if (ship.collisions > state.lastCollisions) {
        const diff = ship.collisions - state.lastCollisions;
        const penalty = diff * 100;
        state.collisionPenalty += penalty;
        state.score = Math.max(0, state.score - penalty);
        state.lastCollisions = ship.collisions;
        if (audio) audio.playCollision();
      }

      if (window.OrbitalRacer.Collision && window.OrbitalRacer.Collision.spawnLapHazards) {
        window.OrbitalRacer.Collision.spawnLapHazards(state.level, ship.lap);
      }

      if (ship.lap > state.targetLaps) {
        const cleanRatio = Math.min(1, state.smoothTime / Math.max(1, state.levelElapsed));
        const stars = ship.collisions === 0 && cleanRatio >= 0.7 ? 3 : ship.collisions <= 1 ? 2 : 1;
        const finalScore = Math.round(state.score);
        if (finalScore > state.bestScore) {
          state.bestScore = finalScore;
        }
        state.lastSummary = {
          level: state.level,
          laps: state.targetLaps,
          time: state.levelElapsed,
          collisions: ship.collisions,
          lapBonus: state.lapBonus,
          collisionPenalty: state.collisionPenalty,
          momentumBonus: Math.round(state.momentumBonus),
          smoothPct: Math.round(cleanRatio * 100),
          stars,
          score: finalScore,
          bestScore: state.bestScore
        };
        state.mode = state.level >= 2 ? 'VICTORY' : 'LEVEL_COMPLETE';
        if (audio) {
          audio.updateEngine(false, 0, 'COAST');
          audio.playVictory();
        }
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
    if (window.OrbitalRacer.Collision) {
      window.OrbitalRacer.Collision.init(1);
    }
    if (window.OrbitalRacer.Player) {
      window.OrbitalRacer.Player.init();
    }
    state.mode = 'MENU';

    lastTimestamp = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }

  function restartLevel() {
    if (state.level === 1) state.score = 0;
    loadLevel(state.level);
  }

  return {
    start,
    restartLevel,
    getState() {
      return { ...state };
    }
  };
})();
