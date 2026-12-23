window.JadeBobbin = window.JadeBobbin || {};

window.JadeBobbin.Hazards = (function () {
  let trail = [];
  let shadowActive = false;
  let shadowPos = null;
  let shadowCooldown = 0;
  let counterweights = [];
  let movers = [];
  let elapsed = 0;

  function init(level) {
    trail = [];
    shadowActive = false;
    shadowPos = null;
    shadowCooldown = 0;
    elapsed = 0;

    counterweights = (level.counterweights || []).map((cw, i) => ({
      id: i,
      x: cw.x,
      y: cw.y,
      r: cw.r,
      cycleSec: cw.cycleSec,
      warnSec: cw.warnSec,
      activeSec: cw.activeSec,
      offset: cw.offset || 0,
      state: 'safe',
      progress: 0,
      cooldown: 0
    }));

    movers = (level.movers || []).map((m) => ({
      ...m,
      x: m.x1,
      y: m.y1
    }));
  }

  function sampleTrail(targetT) {
    if (trail.length === 0) return null;
    if (targetT <= trail[0].t) return trail[0];
    for (let i = 1; i < trail.length; i++) {
      if (trail[i].t >= targetT) {
        const a = trail[i - 1];
        const b = trail[i];
        const f = (targetT - a.t) / Math.max(0.001, b.t - a.t);
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
      }
    }
    return trail[trail.length - 1];
  }

  function update(dt, level, gameCallbacks) {
    elapsed += dt;
    const pointer = window.JadeBobbin.Input.pointer;

    // 1. 3-second trailing shadow
    if (level.shadowDelaySec > 0) {
      trail.push({ t: elapsed, x: pointer.x, y: pointer.y });
      const cutoff = elapsed - level.shadowDelaySec - 2.0;
      while (trail.length > 4 && trail[1].t < cutoff) trail.shift();

      if (shadowCooldown > 0) shadowCooldown = Math.max(0, shadowCooldown - dt);

      if (elapsed >= level.shadowDelaySec) {
        shadowActive = true;
        shadowPos = sampleTrail(elapsed - level.shadowDelaySec);
        if (shadowPos && shadowCooldown <= 0) {
          const dist = Math.hypot(pointer.x - shadowPos.x, pointer.y - shadowPos.y);
          if (dist < 22) {
            shadowCooldown = 1.4;
            if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playHazardHit();
            window.JadeBobbin.Bobbin.applyHazardPenalty(90, 'Caught by 3s Shadow', gameCallbacks);
          }
        }
      }
    }

    // 2. Cracking stone counterweights
    for (const cw of counterweights) {
      if (cw.cooldown > 0) cw.cooldown = Math.max(0, cw.cooldown - dt);
      const localT = (elapsed + cw.offset) % cw.cycleSec;
      const safeSec = Math.max(0.8, cw.cycleSec - cw.warnSec - cw.activeSec);
      const prev = cw.state;

      if (localT < safeSec) {
        cw.state = 'safe';
        cw.progress = localT / safeSec;
      } else if (localT < safeSec + cw.warnSec) {
        cw.state = 'warn';
        cw.progress = (localT - safeSec) / cw.warnSec;
        if (prev !== 'warn' && window.JadeBobbin.Audio) window.JadeBobbin.Audio.playHazardWarn();
      } else {
        cw.state = 'active';
        cw.progress = (localT - safeSec - cw.warnSec) / cw.activeSec;
        if (prev !== 'active' && window.JadeBobbin.Audio) window.JadeBobbin.Audio.playHazardHit();

        const dist = Math.hypot(pointer.x - cw.x, pointer.y - cw.y);
        if (dist < cw.r && cw.cooldown <= 0) {
          cw.cooldown = 1.5;
          window.JadeBobbin.Bobbin.applyHazardPenalty(110, 'Cracking Counterweight', gameCallbacks);
        }
      }
    }

    // 3. Moving jade garden barriers
    for (const m of movers) {
      const s = 0.5 + 0.5 * Math.sin(elapsed * m.speed + (m.phase || 0));
      m.x = m.x1 + (m.x2 - m.x1) * s;
      m.y = m.y1 + (m.y2 - m.y1) * s;
    }
  }

  function renderZones(ctx) {
    for (const cw of counterweights) {
      ctx.save();
      const jx = cw.state === 'warn' ? (Math.random() - 0.5) * 3 : 0;
      const jy = cw.state === 'warn' ? (Math.random() - 0.5) * 3 : 0;
      const cx = cw.x + jx;
      const cy = cw.y + jy;

      if (cw.state === 'safe') {
        ctx.fillStyle = 'rgba(18, 42, 34, 0.45)';
        ctx.strokeStyle = 'rgba(231, 193, 106, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, cw.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (cw.state === 'warn') {
        ctx.fillStyle = `rgba(240, 166, 75, ${(0.18 + cw.progress * 0.25).toFixed(2)})`;
        ctx.strokeStyle = '#f0a64b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, cw.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cracking lines
        ctx.strokeStyle = '#ffe49e';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a) * cw.r * cw.progress, cy + Math.sin(a) * cw.r * cw.progress);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = 'rgba(224, 90, 90, 0.46)';
        ctx.strokeStyle = '#ff6b6b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, cw.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffe4e4';
        ctx.font = 'bold 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CRUSH', cx, cy + 3);
      }
      ctx.restore();
    }

    // Moving garden obstacles
    for (const m of movers) {
      ctx.save();
      ctx.fillStyle = '#184a3b';
      ctx.strokeStyle = '#e7c16a';
      ctx.lineWidth = 2;
      ctx.fillRect(m.x - m.w / 2, m.y - m.h / 2, m.w, m.h);
      ctx.strokeRect(m.x - m.w / 2, m.y - m.h / 2, m.w, m.h);
      ctx.restore();
    }
  }

  function renderShadow(ctx) {
    if (!shadowActive || !shadowPos) return;
    ctx.save();
    ctx.fillStyle = 'rgba(18, 10, 24, 0.88)';
    ctx.strokeStyle = '#e05a5a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(shadowPos.x, shadowPos.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff7b7b';
    ctx.font = 'bold 9.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('3s SHADOW', shadowPos.x, shadowPos.y - 18);
    ctx.restore();
  }

  return {
    init,
    update,
    renderZones,
    renderShadow,
    getMovers() {
      return movers;
    },
    getShadowPosition() {
      return shadowActive ? shadowPos : null;
    }
  };
})();
