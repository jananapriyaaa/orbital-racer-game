window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Player = (function () {
  const ship = {
    x: 480,
    y: 155,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    orbitRadius: 180,
    angularSpeed: 1.45,
    radialVel: 0,
    heading: 0,
    bank: 0,
    radius: 14,
    throttle: 0.65,
    accelState: 'COAST',
    lap: 1,
    totalAngle: 0,
    hitCooldown: 0,
    boundaryCooldown: 0,
    collisions: 0,
    trail: []
  };

  const PHYSICS = {
    MIN_ANGULAR: 0.25,
    START_ANGULAR: 1.35,
    MAX_ANGULAR: 3.35,
    ACCEL_RATE: 2.6,
    BRAKE_RATE: 3.2,
    ANGULAR_FRICTION: 0.28,
    RADIAL_ACCEL: 420,
    RADIAL_MAX: 195,
    RADIAL_FRICTION: 1.65
  };

  function init() {
    const geom = window.OrbitalRacer.Track.getGeometry();
    ship.angle = -Math.PI / 2;
    ship.orbitRadius = geom.midR;
    ship.x = geom.cx + Math.cos(ship.angle) * ship.orbitRadius;
    ship.y = geom.cy + Math.sin(ship.angle) * ship.orbitRadius;
    ship.heading = ship.angle + Math.PI / 2;
    ship.angularSpeed = PHYSICS.START_ANGULAR;
    ship.radialVel = 0;
    ship.bank = 0;
    ship.throttle = 0.4;
    ship.lap = 1;
    ship.totalAngle = 0;
    ship.hitCooldown = 0;
    ship.boundaryCooldown = 0;
    ship.collisions = 0;
    ship.trail = [];
  }

  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  function update(dt) {
    const input = window.OrbitalRacer.Input;
    const geom = window.OrbitalRacer.Track.getGeometry();

    // 1. Momentum-based orbital acceleration, friction & controlled braking
    let accel = 0;
    if (input.isDown('arrowup') || input.isDown('w')) accel += 1;
    if (input.isDown('arrowdown') || input.isDown('s')) accel -= 1;

    if (accel > 0) {
      ship.accelState = 'ACCEL';
      ship.angularSpeed = Math.min(PHYSICS.MAX_ANGULAR, ship.angularSpeed + PHYSICS.ACCEL_RATE * dt);
    } else if (accel < 0) {
      ship.accelState = 'BRAKE';
      ship.angularSpeed = Math.max(PHYSICS.MIN_ANGULAR, ship.angularSpeed - PHYSICS.BRAKE_RATE * dt);
    } else {
      ship.accelState = 'COAST';
      // Maintain momentum with gentle space friction
      ship.angularSpeed = Math.max(
        PHYSICS.MIN_ANGULAR,
        ship.angularSpeed * Math.exp(-PHYSICS.ANGULAR_FRICTION * dt)
      );
    }

    // 2. Momentum-based radial lane steering & drift
    // Excessive orbital speed adds centrifugal outward drift, rewarding controlled braking
    const highSpeedFactor = Math.max(0, (ship.angularSpeed - 2.35) / (PHYSICS.MAX_ANGULAR - 2.35));
    ship.highSpeed = highSpeedFactor > 0.05;
    if (highSpeedFactor > 0) {
      ship.radialVel += highSpeedFactor * 145 * dt;
    }

    let radialInput = 0;
    if (input.isDown('arrowleft') || input.isDown('a')) radialInput -= 1;
    if (input.isDown('arrowright') || input.isDown('d')) radialInput += 1;

    const steerScale = 1 - highSpeedFactor * 0.25;
    if (radialInput !== 0) {
      ship.radialVel += radialInput * PHYSICS.RADIAL_ACCEL * steerScale * dt;
      ship.radialVel = Math.max(-PHYSICS.RADIAL_MAX, Math.min(PHYSICS.RADIAL_MAX, ship.radialVel));
    } else {
      ship.radialVel *= Math.exp(-PHYSICS.RADIAL_FRICTION * dt);
      if (Math.abs(ship.radialVel) < 1.5) ship.radialVel = 0;
    }

    ship.throttle = (ship.angularSpeed - PHYSICS.MIN_ANGULAR) / (PHYSICS.MAX_ANGULAR - PHYSICS.MIN_ANGULAR);

    const prevX = ship.x;
    const prevY = ship.y;

    const dAngle = ship.angularSpeed * dt;
    ship.angle += dAngle;
    ship.totalAngle += dAngle;
    ship.lap = 1 + Math.floor(ship.totalAngle / (Math.PI * 2));

    ship.orbitRadius += ship.radialVel * dt;

    const rawX = geom.cx + Math.cos(ship.angle) * ship.orbitRadius;
    const rawY = geom.cy + Math.sin(ship.angle) * ship.orbitRadius;
    ship.x = rawX;
    ship.y = rawY;

    if (ship.hitCooldown > 0) ship.hitCooldown = Math.max(0, ship.hitCooldown - dt);
    if (ship.boundaryCooldown > 0) ship.boundaryCooldown = Math.max(0, ship.boundaryCooldown - dt);

    // 3. Sprite-based collision detection & penalties
    if (window.OrbitalRacer.Collision) {
      const col = window.OrbitalRacer.Collision.resolveShipCollisions(ship);
      if (col.hitBoundary) {
        ship.radialVel *= -0.25;
        if (ship.boundaryCooldown <= 0) {
          ship.angularSpeed = Math.max(PHYSICS.MIN_ANGULAR, ship.angularSpeed * 0.85);
          ship.boundaryCooldown = 0.35;
        }
      }
      if (col.hitObstacle && ship.hitCooldown <= 0) {
        ship.angularSpeed = Math.max(PHYSICS.MIN_ANGULAR, ship.angularSpeed * 0.55);
        ship.radialVel *= -0.4;
        ship.hitCooldown = 0.8;
        ship.collisions += 1;
      }
    } else {
      const clamped = window.OrbitalRacer.Track.clampToTrack(rawX, rawY, ship.radius + 2);
      ship.x = clamped.x;
      ship.y = clamped.y;
      if (clamped.clamped) ship.radialVel *= -0.25;
    }

    ship.orbitRadius = Math.hypot(ship.x - geom.cx, ship.y - geom.cy);
    ship.angle = Math.atan2(ship.y - geom.cy, ship.x - geom.cx);

    ship.vx = (ship.x - prevX) / Math.max(dt, 0.0001);
    ship.vy = (ship.y - prevY) / Math.max(dt, 0.0001);

    // 4. Smooth rotation & banking
    const moveAngle = Math.hypot(ship.vx, ship.vy) > 5 ? Math.atan2(ship.vy, ship.vx) : ship.angle + Math.PI / 2;
    ship.heading = lerpAngle(ship.heading, moveAngle, Math.min(1, dt * 12));
    ship.bank += ((ship.radialVel / PHYSICS.RADIAL_MAX) * 0.28 - ship.bank) * Math.min(1, dt * 8);

    // Engine exhaust trail
    ship.trail.unshift({ x: ship.x, y: ship.y, life: 1 });
    if (ship.trail.length > 16) ship.trail.pop();
    for (const t of ship.trail) {
      t.life -= dt * 3.2;
    }
    ship.trail = ship.trail.filter((t) => t.life > 0);
  }

  function render(ctx, state) {
    ctx.save();

    // 1. Glowing engine exhaust trail
    for (let i = ship.trail.length - 1; i >= 0; i--) {
      const pt = ship.trail[i];
      ctx.fillStyle = `rgba(56, 232, 255, ${(pt.life * 0.35).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5 * pt.life, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Transform to ship position & smooth heading
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.heading);
    ctx.scale(1, 1 - Math.abs(ship.bank) * 0.25);

    // Highlight halo around player spaceship during movement
    const haloColor = ship.hitCooldown > 0
      ? 'rgba(255, 77, 109, 0.45)'
      : ship.accelState === 'ACCEL'
        ? 'rgba(255, 209, 102, 0.42)'
        : ship.accelState === 'BRAKE'
          ? 'rgba(255, 118, 87, 0.38)'
          : 'rgba(56, 232, 255, 0.26)';
    ctx.strokeStyle = haloColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 21 + Math.sin(state.elapsed * 6) * 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // Retro-thruster braking flares at nose when braking
    if (ship.accelState === 'BRAKE') {
      ctx.fillStyle = 'rgba(255, 120, 80, 0.85)';
      ctx.beginPath();
      ctx.moveTo(16, -4);
      ctx.lineTo(25, -8);
      ctx.lineTo(18, -1);
      ctx.moveTo(16, 4);
      ctx.lineTo(25, 8);
      ctx.lineTo(18, 1);
      ctx.fill();
    }

    // 3. Twin glowing thruster flames
    const flicker = 0.82 + Math.sin(state.elapsed * 38) * 0.18;
    const flameLen = (11 + ship.throttle * 10) * flicker;

    ctx.shadowColor = '#38e8ff';
    ctx.shadowBlur = 12;
    [-5.5, 5.5].forEach((offsetY) => {
      const grad = ctx.createLinearGradient(-10, offsetY, -10 - flameLen, offsetY);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#38e8ff');
      grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-10, offsetY - 2.6);
      ctx.lineTo(-10 - flameLen, offsetY);
      ctx.lineTo(-10, offsetY + 2.6);
      ctx.closePath();
      ctx.fill();
    });
    ctx.shadowBlur = 0;

    // 4. Futuristic delta-wing fuselage (high-contrast pearl-cyan & gold)
    ctx.fillStyle = '#e8f7ff';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(17, 0);        // Nose cone
    ctx.lineTo(-6, -12);      // Left wingtip
    ctx.lineTo(-11, -7);      // Left engine pod
    ctx.lineTo(-8, 0);        // Rear center
    ctx.lineTo(-11, 7);       // Right engine pod
    ctx.lineTo(-6, 12);       // Right wingtip
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing accent stripes
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(-6, -9);
    ctx.moveTo(4, 5);
    ctx.lineTo(-6, 9);
    ctx.stroke();

    // Glowing cockpit canopy
    ctx.fillStyle = '#0b2545';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(3, 0, 5.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  return {
    init,
    update,
    render,
    getState() {
      return { ...ship };
    }
  };
})();
