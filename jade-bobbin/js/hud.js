window.JadeBobbin = window.JadeBobbin || {};

window.JadeBobbin.HUD = (function () {
  function drawPanel(ctx, x, y, w, h, border) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 28, 22, 0.88)';
    ctx.strokeStyle = border || 'rgba(231, 193, 106, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 10);
    else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function render(ctx, state, level, bobbinStatus) {
    const { WIDTH: W, HEIGHT: H, COLORS } = window.JadeBobbin.Config;

    // Top-center title
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.GOLD_BRIGHT;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('JADE BOBBIN', W / 2, 34);
    ctx.fillStyle = COLORS.JADE_GLOW;
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillText(`LEVEL ${level.id}: ${level.name.toUpperCase()}  •  ${level.tier.toUpperCase()}`, W / 2, 54);
    ctx.restore();

    // Top-left panel: Level, Score, Timer
    drawPanel(ctx, 16, 14, 180, 82, COLORS.GOLD);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.GOLD;
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText(`SCORE: ${Math.floor(state.score)}`, 28, 36);
    ctx.fillStyle = state.timeRemaining <= 15 ? '#ff7b7b' : COLORS.IVORY;
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText(`TIME: ${formatTime(state.timeRemaining)}`, 28, 60);
    ctx.fillStyle = COLORS.TEXT_MUTED;
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillText(`Best: ${state.bestScore}`, 28, 82);
    ctx.restore();

    // Top-right panel: Spool & Seam Progress
    drawPanel(ctx, W - 196, 14, 180, 82, COLORS.JADE_GLOW);
    ctx.save();
    ctx.textAlign = 'left';
    const pct = bobbinStatus.spoolCapacity > 0 ? bobbinStatus.spoolRemaining / bobbinStatus.spoolCapacity : 0;
    ctx.fillStyle = COLORS.IVORY;
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText(`SILK: ${Math.round(bobbinStatus.spoolRemaining)} / ${bobbinStatus.spoolCapacity}`, W - 184, 34);

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(W - 184, 42, 156, 9);
    ctx.fillStyle = pct < 0.25 ? COLORS.CRIMSON : COLORS.GOLD;
    ctx.fillRect(W - 184, 42, Math.max(2, 156 * pct), 9);

    ctx.fillStyle = COLORS.JADE_GLOW;
    ctx.font = '600 11.5px "Segoe UI", sans-serif';
    ctx.fillText(
      `Seam: ${bobbinStatus.completedEdges}/${bobbinStatus.totalEdges}  (Pat ${bobbinStatus.patternIndex}/${bobbinStatus.patternCount})`,
      W - 184,
      70
    );
    if (bobbinStatus.nextStep) {
      ctx.fillStyle = COLORS.GOLD_BRIGHT;
      ctx.fillText(`Next: ${bobbinStatus.nextStep.from} → ${bobbinStatus.nextStep.to}`, W - 184, 86);
    }
    ctx.restore();

    // Bottom instruction bar
    if (state.mode === 'PLAYING') {
      drawPanel(ctx, 16, H - 56, 600, 42, 'rgba(231, 193, 106, 0.5)');
      ctx.save();
      ctx.textAlign = 'left';
      ctx.fillStyle = COLORS.IVORY;
      ctx.font = '600 12.5px "Segoe UI", sans-serif';
      ctx.fillText(bobbinStatus.lastStatusMsg || level.instruction, 28, H - 31);
      ctx.restore();
    }

    // Modal Overlays
    if (state.mode === 'MENU') {
      renderMenu(ctx, W, H, state, COLORS);
    } else if (state.mode === 'PAUSED') {
      renderSimpleModal(ctx, W, H, COLORS, 'PAUSED', COLORS.JADE_GLOW, [`Level ${level.id}: ${level.name}`], 'Press P to Resume  •  R to Restart  •  M for Menu');
    } else if (state.mode === 'GAME_OVER') {
      renderSimpleModal(ctx, W, H, COLORS, 'LEVEL FAILED', COLORS.CRIMSON, [state.failReason || 'Spool empty or time expired.', `Score: ${Math.floor(state.score)}`], 'Press R / ENTER to Restart  •  M for Menu');
    } else if (state.mode === 'LEVEL_COMPLETE') {
      renderSimpleModal(
        ctx, W, H, COLORS,
        `LEVEL ${level.id} COMPLETE!`,
        COLORS.GOLD_BRIGHT,
        [
          `Score Earned: +${state.lastLevelScore}  •  Total Score: ${Math.floor(state.score)}`,
          `Silk Remaining: ${Math.round(bobbinStatus.spoolRemaining)}  •  Mistakes: ${bobbinStatus.mistakes}`
        ],
        'Press ENTER / SPACE for Next Level  •  R to Replay'
      );
    } else if (state.mode === 'VICTORY') {
      renderSimpleModal(
        ctx, W, H, COLORS,
        'MASTER OF THE JADE BOBBIN!',
        COLORS.GOLD_BRIGHT,
        [
          'Achievement Unlocked: Master of the Jade Bobbin',
          `All 5 Imperial Levels Cleared  •  Final Score: ${Math.floor(state.score)}`,
          `Session Best: ${state.bestScore}`
        ],
        'Press ENTER / M for Menu  •  R to Play Again'
      );
    }
  }

  function renderMenu(ctx, W, H, state, COLORS) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 18, 14, 0.72)';
    ctx.fillRect(0, 0, W, H);
    drawPanel(ctx, W / 2 - 270, H / 2 - 145, 540, 290, COLORS.GOLD);

    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.GOLD_BRIGHT;
    ctx.font = 'bold 36px Georgia, serif';
    ctx.fillText('JADE BOBBIN', W / 2, H / 2 - 86);

    ctx.fillStyle = COLORS.JADE_GLOW;
    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.fillText('ANCIENT IMPERIAL TERRACE GARDEN  •  5 LEVELS', W / 2, H / 2 - 58);

    ctx.fillStyle = COLORS.IVORY;
    ctx.font = '13.5px "Segoe UI", sans-serif';
    ctx.fillText('Click Jade Nodes (or press A–F) to wind the golden seam pattern.', W / 2, H / 2 - 22);
    ctx.fillText('Evade the 3-second trailing shadow & cracking stone counterweights!', W / 2, H / 2 + 2);

    ctx.fillStyle = COLORS.GOLD;
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillText('Select Level (Press 1–5)  •  Unlocked: 1–' + state.highestUnlocked, W / 2, H / 2 + 46);

    ctx.fillStyle = COLORS.JADE_GLOW;
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText('Press ENTER / SPACE to Start Level ' + state.highestUnlocked, W / 2, H / 2 + 92);
    ctx.restore();
  }

  function renderSimpleModal(ctx, W, H, COLORS, title, titleColor, lines, footer) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 18, 14, 0.72)';
    ctx.fillRect(0, 0, W, H);
    drawPanel(ctx, W / 2 - 250, H / 2 - 115, 500, 230, titleColor);

    ctx.textAlign = 'center';
    ctx.fillStyle = titleColor;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(title, W / 2, H / 2 - 58);

    ctx.fillStyle = COLORS.IVORY;
    ctx.font = '500 14px "Segoe UI", sans-serif';
    lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 - 12 + i * 26));

    ctx.fillStyle = COLORS.JADE_GLOW;
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.fillText(footer, W / 2, H / 2 + 82);
    ctx.restore();
  }

  return { render };
})();
