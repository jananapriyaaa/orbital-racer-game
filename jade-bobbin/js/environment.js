window.JadeBobbin = window.JadeBobbin || {};

window.JadeBobbin.Environment = (function () {
  const petals = Array.from({ length: 34 }, (_, i) => ({
    x: (i * 97) % 960,
    y: (i * 53) % 640,
    vx: -10 - (i % 4) * 5,
    vy: 12 + (i % 3) * 6,
    phase: i * 0.6,
    size: 2.6 + (i % 3) * 0.9,
    blossom: i % 2 === 0
  }));

  const PALETTES = {
    dawn: { sky1: '#15342b', sky2: '#235243', courtyard: '#1b4135', rim: '#e7c16a' },
    jade: { sky1: '#0e2b23', sky2: '#1a473a', courtyard: '#16382e', rim: '#46d9a8' },
    blossom: { sky1: '#232833', sky2: '#2f4542', courtyard: '#1c3a33', rim: '#f4a9b8' },
    twilight: { sky1: '#1a1f2e', sky2: '#273a3d', courtyard: '#1b2f31', rim: '#e7a96a' },
    imperial: { sky1: '#122922', sky2: '#1f4d3f', courtyard: '#173b31', rim: '#ffe49e' }
  };

  function update(dt) {
    for (const p of petals) {
      p.phase += dt * 1.9;
      p.x += (p.vx + Math.sin(p.phase) * 9) * dt;
      p.y += p.vy * dt;
      if (p.x < -12) p.x = 972;
      if (p.y > 652) {
        p.y = -10;
        p.x = (p.x + 210) % 960;
      }
    }
  }

  function render(ctx, state, level) {
    const { WIDTH: W, HEIGHT: H, ARENA } = window.JadeBobbin.Config;
    const pal = (level && PALETTES[level.biome]) || PALETTES.dawn;

    // 1. Soft Ancient Imperial Garden Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, pal.sky1);
    bg.addColorStop(1, pal.sky2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle stone courtyard pattern
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Distant Imperial Pagoda silhouette
    drawPagoda(ctx, 112, 190, 0.85);
    drawPagoda(ctx, 848, 190, 0.85);

    // Flowering Cherry Blossom Branches (left & right decorative trees)
    drawBlossomTree(ctx, 72, 520, state.elapsed);
    drawBlossomTree(ctx, 888, 520, state.elapsed + 1.5);

    // 2. Central Carved Jade Terrace Arena
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.fillRect(ARENA.x + 8, ARENA.y + 10, ARENA.w, ARENA.h);

    ctx.fillStyle = pal.courtyard;
    ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

    // Ornamental jade inlay circle in center
    const cx = ARENA.x + ARENA.w / 2;
    const cy = ARENA.y + ARENA.h / 2;
    ctx.strokeStyle = 'rgba(231, 193, 106, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.stroke();

    // Terrace golden-jade border
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
    ctx.strokeStyle = 'rgba(70, 217, 168, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ARENA.x + 8, ARENA.y + 8, ARENA.w - 16, ARENA.h - 16);

    // Corner jade medallions
    [
      [ARENA.x, ARENA.y],
      [ARENA.x + ARENA.w, ARENA.y],
      [ARENA.x, ARENA.y + ARENA.h],
      [ARENA.x + ARENA.w, ARENA.y + ARENA.h]
    ].forEach(([px, py]) => {
      ctx.fillStyle = '#1b5c47';
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e7c16a';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    ctx.restore();

    // 3. Drifting Cherry Blossom & Jade Petals
    for (const p of petals) {
      ctx.fillStyle = p.blossom ? 'rgba(248, 194, 212, 0.58)' : 'rgba(130, 235, 195, 0.42)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.6, p.phase, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPagoda(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(8, 22, 18, 0.52)';
    for (let i = 0; i < 3; i++) {
      const w = 54 - i * 12;
      const ty = -i * 22;
      ctx.fillRect(-w * 0.36, ty - 14, w * 0.72, 14);
      ctx.beginPath();
      ctx.moveTo(-w * 0.62, ty - 14);
      ctx.lineTo(0, ty - 25);
      ctx.lineTo(w * 0.62, ty - 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(-2, -82, 4, 16);
    ctx.restore();
  }

  function drawBlossomTree(ctx, x, y, t) {
    ctx.save();
    const sway = Math.sin(t * 1.4) * 3;
    ctx.strokeStyle = '#3b2820';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + 60);
    ctx.quadraticCurveTo(x + sway, y, x + (x < 480 ? 18 : -18) + sway, y - 55);
    ctx.stroke();

    const canopyX = x + (x < 480 ? 14 : -14) + sway;
    const canopyY = y - 62;
    [
      [0, 0, 26],
      [-20, 12, 19],
      [20, 10, 20],
      [0, -18, 17]
    ].forEach(([ox, oy, r]) => {
      ctx.fillStyle = 'rgba(244, 175, 198, 0.42)';
      ctx.beginPath();
      ctx.arc(canopyX + ox, canopyY + oy, r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  return { update, render };
})();
