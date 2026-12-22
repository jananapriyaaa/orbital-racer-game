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

    if (window.OrbitalRacer.HUD) {
      window.OrbitalRacer.HUD.render(ctx, state);
    }
  }

  return { init, render };
})();
