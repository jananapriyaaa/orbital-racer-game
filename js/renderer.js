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

    // Header & Status Bar
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.TEXT_PRIMARY;
    ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(TITLE, W / 2, 50);

    ctx.fillStyle = COLORS.CYAN;
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(SUBTITLE, W / 2, 74);

    ctx.fillStyle = COLORS.TEXT_MUTED;
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Status: ${state.mode}   •   Canvas: ${W}×${H}   •   FPS: ${state.fps}`, W / 2, H - 18);
    ctx.restore();
  }

  return { init, render };
})();
