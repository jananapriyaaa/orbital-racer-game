window.OrbitalRacer = window.OrbitalRacer || {};

(function () {
  function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
      throw new Error('Orbital Racer: #game-canvas element not found.');
    }
    window.OrbitalRacer.Game.start(canvas);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
