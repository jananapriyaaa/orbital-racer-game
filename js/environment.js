window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Environment = (function () {
  let stars = [];
  let motes = [];

  const galaxies = [
    { x: 145, y: 120, rx: 58, ry: 22, angle: -0.45, color: 'rgba(130, 90, 255, 0.16)', core: 'rgba(210, 185, 255, 0.35)' },
    { x: 825, y: 525, rx: 68, ry: 26, angle: 0.38, color: 'rgba(56, 232, 255, 0.13)', core: 'rgba(180, 245, 255, 0.32)' }
  ];

  const distantPlanets = [
    { x: 845, y: 118, r: 24, color1: '#4ea8de', color2: '#1d3557', ring: true },
    { x: 115, y: 515, r: 18, color1: '#e07a5f', color2: '#3d1e26', ring: false }
  ];

  function init() {
    const { LOGICAL_WIDTH: W, LOGICAL_HEIGHT: H, STAR_COUNT, ORBIT } = window.OrbitalRacer.Config;

    stars = Array.from({ length: STAR_COUNT }, (_, i) => {
      const h1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      const h2 = Math.sin(i * 93.9898 + 19.133) * 24634.6345;
      return {
        x: (h1 - Math.floor(h1)) * W,
        y: (h2 - Math.floor(h2)) * H,
        radius: i % 5 === 0 ? 2.0 : i % 2 === 0 ? 1.3 : 0.9,
        phase: i * 0.7,
        speed: 1.1 + (i % 5) * 0.35
      };
    });

    motes = Array.from({ length: 24 }, (_, i) => ({
      angle: (Math.PI * 2 * i) / 24,
      radius: ORBIT.INNER_RADIUS + 14 + ((i * 37) % (ORBIT.OUTER_RADIUS - ORBIT.INNER_RADIUS - 28)),
      speed: (i % 2 === 0 ? 1 : -1) * (0.22 + (i % 4) * 0.08),
      size: 1.5 + (i % 3) * 0.6
    }));
  }

  function update(dt) {
    for (const m of motes) {
      m.angle += m.speed * dt;
    }
  }

  function render(ctx, state) {
    const { LOGICAL_WIDTH: W, LOGICAL_HEIGHT: H, ORBIT, COLORS } = window.OrbitalRacer.Config;

    // 1. Deep space backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#030611');
    bg.addColorStop(0.5, '#070d22');
    bg.addColorStop(1, '#040814');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle cosmic nebula glow
    const neb = ctx.createRadialGradient(W * 0.5, H * 0.52, 40, W * 0.5, H * 0.52, 420);
    neb.addColorStop(0, 'rgba(30, 72, 130, 0.22)');
    neb.addColorStop(0.6, 'rgba(42, 24, 92, 0.10)');
    neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, W, H);

    // 2. Distant Galaxies
    for (const g of galaxies) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, g.rx);
      grad.addColorStop(0, g.core);
      grad.addColorStop(0.45, g.color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.scale(1, g.ry / g.rx);
      ctx.beginPath();
      ctx.arc(0, 0, g.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Twinkling Starfield
    for (const star of stars) {
      const alpha = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(state.elapsed * star.speed + star.phase));
      ctx.fillStyle = `rgba(225, 242, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Distant Planets
    for (const p of distantPlanets) {
      ctx.save();
      const pg = ctx.createLinearGradient(p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r);
      pg.addColorStop(0, p.color1);
      pg.addColorStop(1, p.color2);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      if (p.ring) {
        ctx.strokeStyle = 'rgba(180, 225, 255, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r * 1.75, p.r * 0.42, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Circular Orbital Racing Track
    const cx = ORBIT.CENTER_X;
    const cy = ORBIT.CENTER_Y;
    const midR = (ORBIT.INNER_RADIUS + ORBIT.OUTER_RADIUS) / 2;
    const trackWidth = ORBIT.OUTER_RADIUS - ORBIT.INNER_RADIUS;

    ctx.save();
    // Translucent dark metallic track surface
    ctx.strokeStyle = 'rgba(14, 28, 56, 0.72)';
    ctx.lineWidth = trackWidth;
    ctx.beginPath();
    ctx.arc(cx, cy, midR, 0, Math.PI * 2);
    ctx.stroke();

    // Futuristic lane divider
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 14]);
    ctx.lineDashOffset = -state.elapsed * 22;
    ctx.beginPath();
    ctx.arc(cx, cy, midR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing outer & inner track boundaries
    ctx.shadowColor = COLORS.CYAN;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = COLORS.CYAN;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, ORBIT.OUTER_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, ORBIT.INNER_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Start / Finish Energy Gate (top of track)
    const gateY1 = cy - ORBIT.OUTER_RADIUS;
    const gateY2 = cy - ORBIT.INNER_RADIUS;
    ctx.strokeStyle = COLORS.GOLD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, gateY1);
    ctx.lineTo(cx, gateY2);
    ctx.stroke();

    // Ambient futuristic energy motes along the track
    for (const m of motes) {
      const mx = cx + Math.cos(m.angle) * m.radius;
      const my = cy + Math.sin(m.angle) * m.radius;
      ctx.fillStyle = 'rgba(56, 232, 255, 0.48)';
      ctx.beginPath();
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Central Planetary Core
    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, ORBIT.PLANET_RADIUS * 2.5);
    glow.addColorStop(0, COLORS.PLANET_GLOW);
    glow.addColorStop(1, 'rgba(255, 169, 77, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, ORBIT.PLANET_RADIUS * 2.5, 0, Math.PI * 2);
    ctx.fill();

    const coreGrad = ctx.createRadialGradient(cx - 12, cy - 12, 6, cx, cy, ORBIT.PLANET_RADIUS);
    coreGrad.addColorStop(0, '#ffd166');
    coreGrad.addColorStop(0.6, COLORS.PLANET_CORE);
    coreGrad.addColorStop(1, '#c4511b');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, ORBIT.PLANET_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = COLORS.GOLD;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  return { init, update, render };
})();
