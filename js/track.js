window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Track = (function () {
  function getGeometry() {
    const { ORBIT } = window.OrbitalRacer.Config;
    const innerR = ORBIT.INNER_RADIUS;
    const outerR = ORBIT.OUTER_RADIUS;
    return {
      cx: ORBIT.CENTER_X,
      cy: ORBIT.CENTER_Y,
      innerR,
      outerR,
      midR: (innerR + outerR) / 2,
      width: outerR - innerR
    };
  }

  function isWithinTrack(x, y, margin = 14) {
    const { cx, cy, innerR, outerR } = getGeometry();
    const dist = Math.hypot(x - cx, y - cy);
    return dist >= innerR + margin && dist <= outerR - margin;
  }

  function clampToTrack(x, y, margin = 14) {
    const { cx, cy, innerR, outerR } = getGeometry();
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.hypot(dx, dy);
    const minR = innerR + margin;
    const maxR = outerR - margin;

    if (dist < 0.0001) {
      return { x: cx, y: cy - (minR + maxR) / 2, clamped: true };
    }
    if (dist < minR) {
      const s = minR / dist;
      return { x: cx + dx * s, y: cy + dy * s, clamped: true };
    }
    if (dist > maxR) {
      const s = maxR / dist;
      return { x: cx + dx * s, y: cy + dy * s, clamped: true };
    }
    return { x, y, clamped: false };
  }

  function render(ctx, state) {
    const { COLORS } = window.OrbitalRacer.Config;
    const { cx, cy, innerR, outerR, midR, width } = getGeometry();
    const lane1R = innerR + width / 3;
    const lane2R = innerR + (width * 2) / 3;

    ctx.save();

    // 1. Clearly visible playable racing surface
    ctx.strokeStyle = 'rgba(16, 36, 72, 0.82)';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(cx, cy, midR, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Lane markings (3-lane circular divisions)
    ctx.strokeStyle = 'rgba(147, 180, 216, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([14, 16]);
    ctx.lineDashOffset = -state.elapsed * 26;
    [lane1R, lane2R].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // 3. Directional indicators (8 clockwise chevrons along mid-track)
    const chevronCount = 8;
    const pulse = 0.45 + 0.35 * Math.sin(state.elapsed * 3.5);
    for (let i = 0; i < chevronCount; i++) {
      const angle = (Math.PI * 2 * i) / chevronCount + state.elapsed * 0.12;
      const ax = cx + Math.cos(angle) * midR;
      const ay = cy + Math.sin(angle) * midR;

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(angle + Math.PI / 2); // tangent clockwise
      ctx.strokeStyle = `rgba(56, 232, 255, ${pulse.toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(6, 0);
      ctx.lineTo(-6, 6);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Glowing inner and outer track boundaries
    ctx.shadowColor = COLORS.CYAN;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = COLORS.CYAN;
    ctx.lineWidth = 3.5;

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 5. Start / Finish Energy Gate (top of track)
    ctx.strokeStyle = COLORS.GOLD;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    ctx.lineTo(cx, cy - innerR);
    ctx.stroke();

    ctx.fillStyle = COLORS.GOLD;
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('START / FINISH', cx, cy - outerR - 8);

    ctx.restore();
  }

  return {
    getGeometry,
    isWithinTrack,
    clampToTrack,
    render
  };
})();
