window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Renderer = (function () {
  let ctx = null;

  function init(canvas) {
    const { LOGICAL_WIDTH, LOGICAL_HEIGHT } = window.OrbitalRacer.Config;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;

    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (window.OrbitalRacer.Environment) {
      window.OrbitalRacer.Environment.init();
    }
  }

  function render(state) {
    if (!ctx) return;
    const { LOGICAL_WIDTH: W, LOGICAL_HEIGHT: H, COLORS, TITLE, SUBTITLE } = window.OrbitalRacer.Config;

    if (window.OrbitalRacer.Environment) {
      window.OrbitalRacer.Environment.render(ctx, state);
    }
    if (window.OrbitalRacer.Collision) {
      window.OrbitalRacer.Collision.renderObstacles(ctx, state);
    }
    if (window.OrbitalRacer.Player) {
      window.OrbitalRacer.Player.render(ctx, state);
    }

    // Header & Status Bar
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.TEXT_PRIMARY;
    ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(TITLE, W / 2, 50);

    ctx.fillStyle = COLORS.CYAN;
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(SUBTITLE, W / 2, 74);

    const shipState = window.OrbitalRacer.Player ? window.OrbitalRacer.Player.getState() : null;
    const lapText = shipState ? `Lap: ${shipState.lap}   •   ` : '';
    const speedPct = shipState ? `Thrust: ${Math.round(shipState.throttle * 100)}% (${shipState.accelState})   •   ` : '';

    ctx.fillStyle = COLORS.TEXT_MUTED;
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${lapText}${speedPct}Status: ${state.mode}   •   FPS: ${state.fps}`, W / 2, H - 32);
    ctx.font = '11.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Controls: W / ↑ Accelerate   •   S / ↓ Brake   •   A / D or ← / → Steer   •   P Pause', W / 2, H - 12);
    ctx.restore();
  }

  return { init, render };
})();
