window.OrbitalRacer = window.OrbitalRacer || {};

(function () {
  function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
      throw new Error('Orbital Racer: #game-canvas element not found.');
    }
    window.OrbitalRacer.Game.start(canvas);

    const restartBtn = document.getElementById('restart-btn');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        if (window.OrbitalRacer.Audio) window.OrbitalRacer.Audio.unlock();
        window.OrbitalRacer.Game.restartLevel();
        restartBtn.blur();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
