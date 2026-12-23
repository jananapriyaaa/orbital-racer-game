window.JadeBobbin = window.JadeBobbin || {};

window.JadeBobbin.Bobbin = (function () {
  let levelRef = null;
  let patternIndex = 0;
  let activeNode = null;
  let completedEdges = []; // [{ from, to, cost }]
  let spoolCapacity = 600;
  let spoolRemaining = 600;
  let threadUsed = 0;
  let mistakes = 0;
  let flash = null; // { x1, y1, x2, y2, color, life }
  let particles = [];
  let rotationAngle = 0;
  let lastStatusMsg = '';

  const NODE_RADIUS = 24;

  function init(level) {
    levelRef = level;
    patternIndex = 0;
    activeNode = null;
    completedEdges = [];
    spoolCapacity = level.spoolCapacity;
    spoolRemaining = level.spoolCapacity;
    threadUsed = 0;
    mistakes = 0;
    flash = null;
    particles = [];
    rotationAngle = 0;
    lastStatusMsg = '';
  }

  function getCurrentPattern() {
    if (!levelRef || !levelRef.patterns) return [];
    return levelRef.patterns[patternIndex] || [];
  }

  function getNode(id) {
    return levelRef && levelRef.nodes.find((n) => n.id === id);
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = 45 + Math.random() * 95;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.75,
        color
      });
    }
  }

  function unwindLast() {
    if (completedEdges.length > 0) {
      const popped = completedEdges.pop();
      spoolRemaining = Math.min(spoolCapacity, spoolRemaining + popped.cost);
      threadUsed = Math.max(0, threadUsed - popped.cost);
      activeNode = getNode(popped.from);
      lastStatusMsg = `Unwound ${popped.from}→${popped.to}`;
      if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playUnwind();
      return true;
    }
    if (activeNode) {
      activeNode = null;
      lastStatusMsg = 'Released anchor';
      if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playUnwind();
      return true;
    }
    return false;
  }

  function isLineBlockedByMover(x1, y1, x2, y2, movers) {
    if (!movers || movers.length === 0) return false;
    for (const m of movers) {
      // Sample points along the segment against the moving obstacle rect
      for (let t = 0.1; t <= 0.9; t += 0.1) {
        const px = x1 + (x2 - x1) * t;
        const py = y1 + (y2 - y1) * t;
        if (px >= m.x - m.w / 2 && px <= m.x + m.w / 2 && py >= m.y - m.h / 2 && py <= m.y + m.h / 2) {
          return true;
        }
      }
    }
    return false;
  }

  function handleNodeClick(node, gameCallbacks) {
    const pattern = getCurrentPattern();
    const nextStep = pattern[completedEdges.length];
    if (!nextStep) return;

    if (!activeNode) {
      if (node.id !== nextStep.from) {
        mistakes += 1;
        lastStatusMsg = `Start at Node ${nextStep.from}!`;
        spawnParticles(node.x, node.y, '#e05a5a', 10);
        if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playError();
        return;
      }
      activeNode = node;
      lastStatusMsg = `Anchored at Node ${node.id} → connect to ${nextStep.to}`;
      spawnParticles(node.x, node.y, '#ffe49e', 10);
      if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playSelect();
      return;
    }

    if (activeNode.id === node.id) {
      activeNode = null;
      lastStatusMsg = 'Released anchor';
      if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playUnwind();
      return;
    }

    const cost = Math.round(Math.hypot(node.x - activeNode.x, node.y - activeNode.y));
    const movers = window.JadeBobbin.Hazards ? window.JadeBobbin.Hazards.getMovers() : [];

    // Check moving garden obstacle collision
    if (isLineBlockedByMover(activeNode.x, activeNode.y, node.x, node.y, movers)) {
      mistakes += 1;
      lastStatusMsg = 'Path blocked by moving jade barrier!';
      flash = { x1: activeNode.x, y1: activeNode.y, x2: node.x, y2: node.y, color: '#f0a64b', life: 0.4 };
      spawnParticles((activeNode.x + node.x) / 2, (activeNode.y + node.y) / 2, '#f0a64b', 12);
      if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playError();
      return;
    }

    // Validate exact seam sequence
    if (activeNode.id !== nextStep.from || node.id !== nextStep.to) {
      mistakes += 1;
      lastStatusMsg = `Wrong seam! Expected ${nextStep.from} → ${nextStep.to}`;
      flash = { x1: activeNode.x, y1: activeNode.y, x2: node.x, y2: node.y, color: '#e05a5a', life: 0.4 };
      spawnParticles(node.x, node.y, '#e05a5a', 12);
      if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playError();
      return;
    }

    // Check spool capacity
    if (spoolRemaining < cost) {
      lastStatusMsg = 'Spool empty!';
      if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playError();
      gameCallbacks.onLose('Your thread spool ran empty before completing the seam!');
      return;
    }

    // Valid thread winding!
    spoolRemaining -= cost;
    threadUsed += cost;
    completedEdges.push({ from: activeNode.id, to: node.id, cost });
    flash = { x1: activeNode.x, y1: activeNode.y, x2: node.x, y2: node.y, color: '#ffe49e', life: 0.35 };
    spawnParticles(node.x, node.y, '#ffe49e', 16);
    if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playWind();
    lastStatusMsg = `Wound ${activeNode.id}→${node.id} (-${cost} silk)`;

    // Check if current pattern is complete
    if (completedEdges.length >= pattern.length) {
      if (patternIndex + 1 < levelRef.patterns.length) {
        patternIndex += 1;
        completedEdges = [];
        activeNode = null;
        spawnParticles(480, 330, '#46d9a8', 24);
        lastStatusMsg = `Pattern ${patternIndex} complete! Begin Pattern ${patternIndex + 1}.`;
        if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.playSelect();
      } else {
        spawnParticles(480, 330, '#ffe49e', 30);
        gameCallbacks.onLevelWin();
      }
      return;
    }

    const following = pattern[completedEdges.length];
    activeNode = following && following.from === node.id ? node : null;

    // Check if remaining thread can't cover next edge
    if (following) {
      const na = getNode(following.from);
      const nb = getNode(following.to);
      if (na && nb && spoolRemaining < Math.round(Math.hypot(nb.x - na.x, nb.y - na.y))) {
        gameCallbacks.onLose('Insufficient thread remaining to complete the final seam!');
      }
    }
  }

  function applyHazardPenalty(amount, reason, gameCallbacks) {
    spoolRemaining = Math.max(0, spoolRemaining - amount);
    mistakes += 1;
    lastStatusMsg = `${reason} (-${amount} thread)`;
    if (spoolRemaining <= 0) {
      gameCallbacks.onLose(reason + ' — your thread spool snapped empty!');
    }
  }

  function update(dt, input, gameCallbacks) {
    if (!levelRef) return;
    rotationAngle += dt * (activeNode ? 2.4 : 0.65);

    if (flash) {
      flash.life -= dt;
      if (flash.life <= 0) flash = null;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    if (input.consumePress('z') || input.consumePress('backspace')) {
      unwindLast();
    }

    // Keyboard quick-select nodes by letter (A-F)
    for (const n of levelRef.nodes) {
      if (input.consumePress(n.id)) {
        handleNodeClick(n, gameCallbacks);
        return;
      }
    }

    // Mouse node click
    if (input.pointer.clicked) {
      const clicked = levelRef.nodes.find(
        (n) => Math.hypot(input.pointer.x - n.x, input.pointer.y - n.y) <= NODE_RADIUS + 8
      );
      if (clicked) {
        handleNodeClick(clicked, gameCallbacks);
      }
    }
  }

  function render(ctx, state) {
    if (!levelRef) return;
    const pointer = window.JadeBobbin.Input.pointer;
    const pattern = getCurrentPattern();
    const nextStep = pattern[completedEdges.length];

    ctx.save();

    // 1. Subtle dashed blueprint guide along target pattern
    pattern.forEach((step, idx) => {
      if (idx < completedEdges.length) return;
      const a = getNode(step.from);
      const b = getNode(step.to);
      if (!a || !b) return;
      const isNext = idx === completedEdges.length;
      ctx.strokeStyle = isNext ? 'rgba(70, 217, 168, 0.55)' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = isNext ? 3 : 1.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // 2. Completed golden silk threads
    completedEdges.forEach((edge) => {
      const a = getNode(edge.from);
      const b = getNode(edge.to);
      if (!a || !b) return;
      ctx.shadowColor = 'rgba(255, 228, 158, 0.7)';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#e7c16a';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
    });

    // 3. Live tensioned thread from active node to pointer
    if (activeNode) {
      const dist = Math.hypot(pointer.x - activeNode.x, pointer.y - activeNode.y);
      const tense = dist > 280;
      ctx.strokeStyle = tense ? '#ff7850' : '#ffe49e';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(activeNode.x, activeNode.y);
      ctx.lineTo(pointer.x, pointer.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 4. Flash line feedback
    if (flash) {
      ctx.strokeStyle = flash.color;
      ctx.lineWidth = 6;
      ctx.globalAlpha = Math.max(0, flash.life / 0.4);
      ctx.beginPath();
      ctx.moveTo(flash.x1, flash.y1);
      ctx.lineTo(flash.x2, flash.y2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 5. Octagonal Jade-Tablet Bobbin Nodes
    levelRef.nodes.forEach((n) => {
      const isAnchored = activeNode && activeNode.id === n.id;
      const isTargetFrom = nextStep && !activeNode && nextStep.from === n.id;
      const isTargetTo = nextStep && activeNode && nextStep.to === n.id;

      if (isAnchored || isTargetFrom || isTargetTo) {
        ctx.strokeStyle = isAnchored ? '#ffe49e' : '#46d9a8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(n.x, n.y, NODE_RADIUS + 7 + Math.sin(state.elapsed * 5) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotating carved jade outer rim
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.rotate(isAnchored ? rotationAngle : rotationAngle * 0.2);
      ctx.fillStyle = isAnchored ? '#257d62' : '#134939';
      ctx.strokeStyle = isAnchored ? '#ffe49e' : '#e7c16a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i + Math.PI / 8;
        const px = Math.cos(a) * NODE_RADIUS;
        const py = Math.sin(a) * NODE_RADIUS;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Inner dark jade hub & label
      ctx.fillStyle = '#0c2820';
      ctx.beginPath();
      ctx.arc(n.x, n.y, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe49e';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.id, n.x, n.y + 0.5);
    });

    // 6. Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  return {
    init,
    update,
    render,
    unwindLast,
    applyHazardPenalty,
    getStatus() {
      const pattern = getCurrentPattern();
      return {
        patternIndex: patternIndex + 1,
        patternCount: levelRef ? levelRef.patterns.length : 1,
        completedEdges: completedEdges.length,
        totalEdges: pattern.length,
        spoolCapacity,
        spoolRemaining,
        threadUsed,
        mistakes,
        activeNodeId: activeNode ? activeNode.id : null,
        lastStatusMsg,
        nextStep: pattern[completedEdges.length] || null
      };
    }
  };
})();
