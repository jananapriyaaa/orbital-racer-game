window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.HUD = (function () {
  function drawPanel(ctx, x, y, w, h, borderColor) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 14, 32, 0.82)';
    ctx.strokeStyle = borderColor || 'rgba(56, 232, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 10);
    else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const d = Math.floor((sec * 10) % 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${d}`;
  }

  function render(ctx, state) {
    const { LOGICAL_WIDTH: W, LOGICAL_HEIGHT: H, COLORS, TITLE } = window.OrbitalRacer.Config;
    const ship = window.OrbitalRacer.Player ? window.OrbitalRacer.Player.getState() : null;

    // 1. Top-Center Compact Title
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.TEXT_PRIMARY;
    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(TITLE, W / 2, 34);
    ctx.fillStyle = COLORS.CYAN;
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`SECTOR ${state.level}  •  ORBITAL CIRCUIT`, W / 2, 52);
    ctx.restore();

    // 2. Top-Left Panel: Level, Score, Race Timer
    drawPanel(ctx, 16, 14, 215, 86, 'rgba(56, 232, 255, 0.55)');
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.CYAN;
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`LEVEL ${String(state.level).padStart(2, '0')}`, 30, 34);

    ctx.fillStyle = COLORS.GOLD;
    ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`SCORE  ${String(Math.floor(state.score)).padStart(5, '0')}`, 30, 58);

    ctx.fillStyle = state.timeRemaining <= 15 ? '#ff6b6b' : COLORS.TEXT_PRIMARY;
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`TIME   ${formatTime(state.timeRemaining)}`, 30, 82);
    ctx.restore();

    // 3. Top-Right Panel: Lap Progress & Current Speed
    drawPanel(ctx, W - 231, 14, 215, 86, 'rgba(255, 209, 102, 0.55)');
    ctx.save();
    ctx.textAlign = 'left';
    const lap = ship ? ship.lap : 1;
    const lapProgress = ship ? ((ship.totalAngle % (Math.PI * 2)) / (Math.PI * 2)) : 0;
    const speedKms = ship ? Math.round(ship.angularSpeed * ship.orbitRadius) : 0;
    const thrustPct = ship ? Math.max(0, Math.min(1, ship.throttle)) : 0;

    ctx.fillStyle = COLORS.GOLD;
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`LAP ${Math.min(lap, state.targetLaps)} / ${state.targetLaps}`, W - 216, 35);

    // Lap progress bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(W - 138, 26, 106, 8);
    ctx.fillStyle = COLORS.GOLD;
    ctx.fillRect(W - 138, 26, 106 * lapProgress, 8);

    // Current speed
    ctx.fillStyle = COLORS.TEXT_PRIMARY;
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${speedKms} km/s`, W - 216, 61);

    ctx.fillStyle = ship && ship.highSpeed ? '#ff9f43' : ship && ship.accelState === 'BRAKE' ? '#ff7850' : COLORS.CYAN;
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(ship ? (ship.highSpeed ? 'DRIFT!' : ship.accelState) : 'READY', W - 110, 60);

    // Speed / Thrust bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(W - 216, 74, 184, 8);
    ctx.fillStyle = ship && ship.accelState === 'BRAKE' ? '#ff7850' : COLORS.CYAN;
    ctx.fillRect(W - 216, 74, 184 * thrustPct, 8);
    ctx.restore();

    // 4. Tutorial Prompt Banner (Level 1 during active play)
    const prompt = state.mode === 'PLAYING' && window.OrbitalRacer.Levels ? window.OrbitalRacer.Levels.getTutorialPrompt(state, ship) : null;
    if (prompt) {
      drawPanel(ctx, W / 2 - 270, H - 72, 540, 38, 'rgba(56, 232, 255, 0.55)');
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.GOLD;
      ctx.font = 'bold 10.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(prompt.badge, W / 2, H - 56);
      ctx.fillStyle = COLORS.TEXT_PRIMARY;
      ctx.font = '600 12.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(prompt.text, W / 2, H - 41);
      ctx.restore();
    }

    // 5. Game State Overlays
    if (state.mode === 'MENU') {
      renderSimpleOverlay(
        ctx, W, H, COLORS,
        'ORBITAL RACER',
        COLORS.GOLD,
        ['Master the circular orbital track with momentum & precision.', 'Complete Level 1 (Tutorial) and Level 2 (Advanced Arena).'],
        'Press ENTER / SPACE / Click to Start   •   Press 2 for Level 2'
      );
    } else if (state.mode === 'PAUSED') {
      renderSimpleOverlay(
        ctx, W, H, COLORS,
        'PAUSED',
        COLORS.CYAN,
        [`Level ${state.level}  •  Score: ${Math.round(state.score)}`],
        'Press P to Resume'
      );
    } else if (state.mode === 'GAME_OVER') {
      renderSimpleOverlay(
        ctx, W, H, COLORS,
        'TIME EXPIRED — GAME OVER',
        '#ff6b6b',
        [`Level ${state.level}  •  Final Score: ${Math.round(state.score)}`, `Session Best: ${state.bestScore}`],
        'Press R / ENTER to Retry   •   Press M for Main Menu'
      );
    } else if (state.mode === 'VICTORY' && state.lastSummary) {
      renderLevelComplete(ctx, W, H, state.lastSummary, COLORS, true);
    } else if (state.mode === 'LEVEL_COMPLETE' && state.lastSummary) {
      renderLevelComplete(ctx, W, H, state.lastSummary, COLORS, false);
    }

    // 6. Bottom Controls & FPS Strip
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.TEXT_MUTED;
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    const muted = window.OrbitalRacer.Audio && window.OrbitalRacer.Audio.isMuted();
    ctx.fillText(
      `W / ↑ Accelerate   •   S / ↓ Brake   •   A / D or ← / → Steer   •   P Pause   •   U Sound: ${muted ? 'OFF' : 'ON'}   •   FPS: ${state.fps}`,
      W / 2,
      H - 14
    );
    ctx.restore();
  }

  function renderSimpleOverlay(ctx, W, H, COLORS, heading, headingColor, bodyLines, footer) {
    ctx.save();
    ctx.fillStyle = 'rgba(3, 8, 20, 0.72)';
    ctx.fillRect(0, 0, W, H);
    const pw = 500;
    const ph = 220;
    const px = W / 2 - pw / 2;
    const py = H / 2 - ph / 2;
    drawPanel(ctx, px, py, pw, ph, headingColor);

    ctx.textAlign = 'center';
    ctx.fillStyle = headingColor;
    ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(heading, W / 2, py + 62);

    ctx.fillStyle = COLORS.TEXT_PRIMARY;
    ctx.font = '500 14px "Segoe UI", system-ui, sans-serif';
    bodyLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, py + 106 + i * 24);
    });

    ctx.fillStyle = COLORS.CYAN;
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(footer, W / 2, py + ph - 28);
    ctx.restore();
  }

  function renderLevelComplete(ctx, W, H, summary, COLORS, isVictory) {
    ctx.save();
    ctx.fillStyle = 'rgba(3, 8, 20, 0.72)';
    ctx.fillRect(0, 0, W, H);

    const pw = 460;
    const ph = 310;
    const px = W / 2 - pw / 2;
    const py = H / 2 - ph / 2;
    drawPanel(ctx, px, py, pw, ph, COLORS.GOLD);

    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.CYAN;
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      isVictory ? 'VICTORY — ALL SECTORS CLEARED' : `LEVEL ${String(summary.level).padStart(2, '0')} OBJECTIVE COMPLETE`,
      W / 2,
      py + 34
    );

    ctx.fillStyle = COLORS.GOLD;
    ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars), W / 2, py + 72);

    ctx.fillStyle = COLORS.TEXT_PRIMARY;
    ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
    const lines = [
      `Laps Completed:   ${summary.laps} / ${summary.laps}  (+${summary.lapBonus || 0})`,
      `Race Time:        ${formatTime(summary.time)}`,
      `Smooth Flow:      ${summary.smoothPct}%  (+${summary.momentumBonus})`,
      `Collisions:       ${summary.collisions}  (-${summary.collisionPenalty || 0})`,
      `Final Score:      ${summary.score}`,
      `Session Best:     ${summary.bestScore || summary.score}`
    ];
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, py + 114 + idx * 24);
    });

    ctx.fillStyle = COLORS.CYAN;
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      isVictory ? 'Press ENTER for Main Menu   •   Press R to Play Again' : 'Press ENTER / SPACE for Next Level   •   Press R to Replay',
      W / 2,
      py + ph - 26
    );
    ctx.restore();
  }

  return { render };
})();
