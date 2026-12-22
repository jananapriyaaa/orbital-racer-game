window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Collision = (function () {
  let obstacles = [];
  let loadedLapHazards = new Set();

  function buildObstacle(s, idx) {
    const geom = window.OrbitalRacer.Track.getGeometry();
    const baseOrbitR = geom.midR + (s.radiusOffset || 0);
    return {
      id: idx,
      angle: s.angle || 0,
      baseOrbitR,
      orbitR: baseOrbitR,
      x: geom.cx + Math.cos(s.angle || 0) * baseOrbitR,
      y: geom.cy + Math.sin(s.angle || 0) * baseOrbitR,
      radius: s.r || 15,
      kind: s.kind || 'asteroid',
      pattern: s.pattern || (s.orbitSpeed ? 'orbit' : 'static'),
      orbitSpeed: s.orbitSpeed || 0,
      radialAmp: s.radialAmp || 44,
      radialFreq: s.radialFreq || 1.15,
      radialPhase: s.radialPhase || 0,
      cycleSec: s.cycleSec || 4.8,
      activeSec: s.activeSec || 2.0,
      phaseOffset: s.phaseOffset || 0,
      gateState: 'off', // 'off' | 'warn' | 'active'
      timer: 0,
      rotSpeed: (idx % 2 === 0 ? 1 : -1) * 0.9
    };
  }

  function update(dt) {
    const geom = window.OrbitalRacer.Track.getGeometry();
    for (const ob of obstacles) {
      ob.timer += dt;
      if (ob.pattern === 'orbit') {
        ob.angle += ob.orbitSpeed * dt;
        ob.orbitR = ob.baseOrbitR;
      } else if (ob.pattern === 'radial') {
        ob.orbitR = ob.baseOrbitR + Math.sin(ob.timer * ob.radialFreq + ob.radialPhase) * ob.radialAmp;
        ob.angle += ob.orbitSpeed * dt;
      } else if (ob.pattern === 'gate') {
        const t = (ob.timer + ob.phaseOffset) % ob.cycleSec;
        const offSec = Math.max(0.8, ob.cycleSec - ob.activeSec - 0.9);
        if (t < offSec) {
          ob.gateState = 'off';
        } else if (t < offSec + 0.9) {
          ob.gateState = 'warn';
        } else {
          ob.gateState = 'active';
        }
      }
      ob.x = geom.cx + Math.cos(ob.angle) * ob.orbitR;
      ob.y = geom.cy + Math.sin(ob.angle) * ob.orbitR;
    }
  }

  function init(levelNumber = 1) {
    loadedLapHazards = new Set();
    const level = window.OrbitalRacer.Levels ? window.OrbitalRacer.Levels.getLevel(levelNumber) : null;
    const specs = level ? level.initialObstacles : [
      { angle: 0.25, radiusOffset: -36, r: 15, kind: 'mine' },
      { angle: 1.85, radiusOffset: 34, r: 17, kind: 'asteroid' },
      { angle: 3.55, radiusOffset: 0, r: 16, kind: 'mine' }
    ];
    obstacles = specs.map((s, idx) => buildObstacle(s, idx));
  }

  function spawnLapHazards(levelNumber, lap) {
    if (loadedLapHazards.has(lap)) return;
    loadedLapHazards.add(lap);
    const level = window.OrbitalRacer.Levels ? window.OrbitalRacer.Levels.getLevel(levelNumber) : null;
    const extra = level && level.lapHazards && level.lapHazards[lap];
    if (!extra || extra.length === 0) return;
    extra.forEach((s) => {
      obstacles.push(buildObstacle(s, obstacles.length));
    });
  }

  function circlesOverlap(ax, ay, ar, bx, by, br) {
    const dx = ax - bx;
    const dy = ay - by;
    const minDist = ar + br;
    return dx * dx + dy * dy < minDist * minDist;
  }

  function resolveShipCollisions(ship) {
    const result = {
      hitBoundary: false,
      hitObstacle: false
    };

    // 1. Track boundary collision
    const clamped = window.OrbitalRacer.Track.clampToTrack(ship.x, ship.y, ship.radius + 2);
    if (clamped.clamped) {
      ship.x = clamped.x;
      ship.y = clamped.y;
      result.hitBoundary = true;
    }

    // 2. Obstacle & hazard collisions (circle-based sprite collision + separation)
    for (const ob of obstacles) {
      if (ob.pattern === 'gate' && ob.gateState !== 'active') continue;
      if (circlesOverlap(ship.x, ship.y, ship.radius, ob.x, ob.y, ob.radius)) {
        const dx = ship.x - ob.x;
        const dy = ship.y - ob.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const pushDist = ship.radius + ob.radius + 1;
        ship.x = ob.x + (dx / dist) * pushDist;
        ship.y = ob.y + (dy / dist) * pushDist;

        // Re-clamp to track so separation never pushes ship outside playable area
        const reClamped = window.OrbitalRacer.Track.clampToTrack(ship.x, ship.y, ship.radius + 2);
        ship.x = reClamped.x;
        ship.y = reClamped.y;
        result.hitObstacle = true;
      }
    }

    return result;
  }

  function renderObstacles(ctx, state) {
    const geom = window.OrbitalRacer.Track.getGeometry();
    ctx.save();
    for (const ob of obstacles) {
      // Draw predictable path guide for radial-crossing hazards
      if (ob.pattern === 'radial') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 159, 67, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(
          geom.cx + Math.cos(ob.angle) * (ob.baseOrbitR - ob.radialAmp),
          geom.cy + Math.sin(ob.angle) * (ob.baseOrbitR - ob.radialAmp)
        );
        ctx.lineTo(
          geom.cx + Math.cos(ob.angle) * (ob.baseOrbitR + ob.radialAmp),
          geom.cy + Math.sin(ob.angle) * (ob.baseOrbitR + ob.radialAmp)
        );
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (ob.pattern === 'gate') {
        ctx.save();
        ctx.translate(ob.x, ob.y);
        if (ob.gateState === 'off') {
          ctx.strokeStyle = 'rgba(255, 209, 102, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, ob.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (ob.gateState === 'warn') {
          const p = 0.4 + 0.5 * Math.sin(state.elapsed * 18);
          ctx.strokeStyle = `rgba(255, 180, 60, ${p.toFixed(3)})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, ob.radius, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.shadowColor = '#ff4d6d';
          ctx.shadowBlur = 14;
          ctx.fillStyle = 'rgba(255, 77, 109, 0.42)';
          ctx.strokeStyle = '#ff6b81';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, ob.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
        ctx.restore();
        continue;
      }

      ctx.save();
      ctx.translate(ob.x, ob.y);
      ctx.rotate(state.elapsed * ob.rotSpeed);

      if (ob.kind === 'mine') {
        // Crimson-amber spiked space mine (distinct from cyan player ship)
        ctx.shadowColor = '#ff4d6d';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#591625';
        ctx.strokeStyle = '#ff4d6d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, ob.radius - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Spikes
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (ob.radius - 3), Math.sin(a) * (ob.radius - 3));
          ctx.lineTo(Math.cos(a) * (ob.radius + 4), Math.sin(a) * (ob.radius + 4));
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ff9f43';
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Jagged asteroid hazard
        ctx.fillStyle = '#4a3531';
        ctx.strokeStyle = '#e07a5f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 7; i++) {
          const a = (Math.PI * 2 * i) / 7;
          const r = ob.radius * (i % 2 === 0 ? 1 : 0.78);
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  return {
    init,
    update,
    spawnLapHazards,
    circlesOverlap,
    resolveShipCollisions,
    renderObstacles,
    getObstacles() {
      return obstacles;
    }
  };
})();
