window.JadeBobbin = window.JadeBobbin || {};

(function () {
  function boot() {
    const canvas = document.getElementById('jb-canvas');
    if (!canvas) return;
    window.JadeBobbin.Game.start(canvas);

    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', () => {
          if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.unlock();
          fn(el);
          el.blur();
        });
      }
    };

    bind('jb-btn-menu', () => window.JadeBobbin.Game.goMenu());
    bind('jb-btn-pause', () => window.JadeBobbin.Game.togglePause());
    bind('jb-btn-unwind', () => window.JadeBobbin.Bobbin.unwindLast());
    bind('jb-btn-restart', () => window.JadeBobbin.Game.restartLevel());
    bind('jb-btn-sound', (el) => {
      const muted = window.JadeBobbin.Audio.toggleMute();
      el.textContent = muted ? '🔇 Muted' : '🔊 Sound';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
