window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Renderer = (function () {
  let ctx = null;
  let stars = [];

  function init(canvas) {
    const { LOGICAL_WIDTH, LOGICAL_HEIGHT, STAR_COUNT } = window.OrbitalRacer.Config;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;

    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    stars = Array.from({ length: STAR_COUNT }, (_, i) => {
      const h1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      const h2 = Math.sin(i * 93.9898 + 19.133) * 24634.6345;
      return {
        x: (h1 - Math.floor(h1)) * LOGICAL_WIDTH,
        y: (h2 - Math.floor(h2)) * LOGICAL_HEIGHT,
        radius: i % 4 === 0 ? 1.8 : 1.0,
        phase: i * 0.7,
        speed: 1.2 + (i % 5) * 0.35
      };
    });
  }

  function render(state) {
    if (!ctx) return;
    const { LOGICAL_WIDTH: W, LOGICAL_HEIGHT: H, ORBIT, COLORS, TITLE, SUBTITLE } = window.OrbitalRacer.Config;

    // 1. Deep space gradient background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, COLORS.SPACE_TOP);
    bg.addColorStop(1, COLORS.SPACE_BOTTOM);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 2. Twinkling starfield
    for (const star of stars) {
      const alpha = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(state.elapsed * star.speed + star.phase));
      ctx.fillStyle = `rgba(220, 240, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Orbital track rings preview
    const cx = ORBIT.CENTER_X;
    const cy = ORBIT.CENTER_Y;

    ctx.save();
    ctx.strokeStyle = COLORS.CYAN_SOFT;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -state.elapsed * 24;
    ctx.beginPath();
    ctx.arc(cx, cy, ORBIT.OUTER_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineDashOffset = state.elapsed * 18;
    ctx.beginPath();
    ctx.arc(cx, cy, ORBIT.INNER_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Mid-lane guide
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, (ORBIT.INNER_RADIUS + ORBIT.OUTER_RADIUS) / 2, 0, Math.PI * 2);
    ctx.stroke();

    // Central planetary core glow
    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, ORBIT.PLANET_RADIUS * 2.4);
    glow.addColorStop(0, COLORS.PLANET_GLOW);
    glow.addColorStop(1, 'rgba(255, 169, 77, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, ORBIT.PLANET_RADIUS * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.PLANET_CORE;
    ctx.beginPath();
    ctx.arc(cx, cy, ORBIT.PLANET_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = COLORS.GOLD;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 4. Header & Engine Status Bar
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.TEXT_PRIMARY;
    ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(TITLE, W / 2, 52);

    ctx.fillStyle = COLORS.CYAN;
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(SUBTITLE, W / 2, 76);

    ctx.fillStyle = COLORS.TEXT_MUTED;
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Status: ${state.mode}   •   Canvas: ${W}×${H}   •   FPS: ${state.fps}`, W / 2, H - 20);
    ctx.restore();
  }

  return { init, render };
})();
