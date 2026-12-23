window.JadeBobbin = window.JadeBobbin || {};

window.JadeBobbin.Game = (function () {
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let lastTime = 0;

  const state = {
    mode: 'MENU', // MENU | PLAYING | PAUSED | LEVEL_COMPLETE | GAME_OVER | VICTORY
    levelId: 1,
    highestUnlocked: 1,
    elapsed: 0,
    timeRemaining: 90,
    score: 0,
    bestScore: 0,
    lastLevelScore: 0,
    failReason: ''
  };

  function getActiveLevel() {
    return window.JadeBobbin.Levels.getLevel(state.levelId);
  }

  function loadLevel(id) {
    const level = window.JadeBobbin.Levels.getLevel(id);
    state.levelId = level.id;
    state.timeRemaining = level.timeLimit;
    state.failReason = '';
    state.mode = 'PLAYING';
    window.JadeBobbin.Bobbin.init(level);
    window.JadeBobbin.Hazards.init(level);
  }

  function onLevelWin() {
    const status = window.JadeBobbin.Bobbin.getStatus();
    const efficiencyBonus = Math.round(status.spoolRemaining * 0.6);
    const cleanBonus = Math.max(0, 300 - status.mistakes * 60);
    const gained = 500 + state.levelId * 150 + efficiencyBonus + cleanBonus;
    state.lastLevelScore = gained;
    state.score += gained;
    if (state.score > state.bestScore) state.bestScore = Math.floor(state.score);

    if (state.levelId < 5) {
      state.highestUnlocked = Math.max(state.highestUnlocked, state.levelId + 1);
      state.mode = 'LEVEL_COMPLETE';
      if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playLevelComplete();
    } else {
      state.mode = 'VICTORY';
      if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playMasterVictory();
    }
  }

  function onLose(reason) {
    if (state.mode !== 'PLAYING') return;
    state.failReason = reason || 'Challenge failed.';
    state.mode = 'GAME_OVER';
    if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playError();
  }

  const callbacks = { onLevelWin, onLose };

  function update(dt) {
    const input = window.JadeBobbin.Input;
    const audio = window.JadeBobbin.Audio;

    state.elapsed += dt;
    window.JadeBobbin.Environment.update(dt);

    if (input.consumePress('u') && audio) {
      audio.unlock();
      audio.toggleMute();
    }

    if (state.mode === 'MENU') {
      for (let i = 1; i <= 5; i++) {
        if (input.consumePress(String(i)) && i <= state.highestUnlocked) {
          if (audio) audio.unlock();
          state.score = 0;
          loadLevel(i);
          return;
        }
      }
      if (input.consumePress('enter') || input.consumePress(' ')) {
        if (audio) audio.unlock();
        state.score = 0;
        loadLevel(state.highestUnlocked);
      }
      return;
    }

    if (input.consumePress('p') && (state.mode === 'PLAYING' || state.mode === 'PAUSED')) {
      state.mode = state.mode === 'PAUSED' ? 'PLAYING' : 'PAUSED';
    }
    if (input.consumePress('m')) {
      state.mode = 'MENU';
      return;
    }
    if (input.consumePress('r') && state.mode !== 'MENU') {
      loadLevel(state.levelId);
      return;
    }

    if (state.mode === 'LEVEL_COMPLETE') {
      if (input.consumePress('enter') || input.consumePress(' ')) {
        loadLevel(state.levelId + 1);
      }
      return;
    }

    if (state.mode === 'GAME_OVER') {
      if (input.consumePress('enter') || input.consumePress(' ')) {
        loadLevel(state.levelId);
      }
      return;
    }

    if (state.mode === 'VICTORY') {
      if (input.consumePress('enter') || input.consumePress(' ')) {
        state.mode = 'MENU';
      }
      return;
    }

    if (state.mode !== 'PLAYING') return;

    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    if (state.timeRemaining <= 0) {
      onLose('Time expired before the seam pattern was completed!');
      return;
    }

    const level = getActiveLevel();
    window.JadeBobbin.Hazards.update(dt, level, callbacks);
    window.JadeBobbin.Bobbin.update(dt, input, callbacks);
  }

  function render() {
    const level = getActiveLevel();
    const status = window.JadeBobbin.Bobbin.getStatus();
    window.JadeBobbin.Environment.render(ctx, state, level);
    window.JadeBobbin.Hazards.renderZones(ctx);
    window.JadeBobbin.Bobbin.render(ctx, state);
    window.JadeBobbin.Hazards.renderShadow(ctx);
    window.JadeBobbin.HUD.render(ctx, state, level, status);
  }

  function loop(now) {
    const rawDt = lastTime ? (now - lastTime) / 1000 : 1 / 60;
    lastTime = now;
    const dt = Math.min(window.JadeBobbin.Config.MAX_DT, Math.max(0, rawDt));

    update(dt);
    render();
    window.JadeBobbin.Input.endFrame();

    rafId = requestAnimationFrame(loop);
  }

  function start(canvasEl) {
    canvas = canvasEl;
    const { WIDTH, HEIGHT } = window.JadeBobbin.Config;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    window.JadeBobbin.Input.init(canvas);
    window.JadeBobbin.Bobbin.init(getActiveLevel());
    window.JadeBobbin.Hazards.init(getActiveLevel());

    lastTime = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  return {
    start,
    loadLevel,
    goMenu() { state.mode = 'MENU'; },
    togglePause() {
      if (state.mode === 'PLAYING') state.mode = 'PAUSED';
      else if (state.mode === 'PAUSED') state.mode = 'PLAYING';
    },
    restartLevel() {
      loadLevel(state.levelId);
    },
    getState() {
      return { ...state };
    }
  };
})();
