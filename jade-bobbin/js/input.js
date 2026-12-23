window.JadeBobbin = window.JadeBobbin || {};

window.JadeBobbin.Input = (function () {
  const keysDown = new Set();
  const keysPressed = new Set();
  const pointer = { x: 480, y: 330, isDown: false, clicked: false };
  let boundCanvas = null;

  function toLogical(clientX, clientY) {
    if (!boundCanvas) return { x: 0, y: 0 };
    const rect = boundCanvas.getBoundingClientRect();
    const { WIDTH, HEIGHT } = window.JadeBobbin.Config;
    return {
      x: ((clientX - rect.left) / rect.width) * WIDTH,
      y: ((clientY - rect.top) / rect.height) * HEIGHT
    };
  }

  function init(canvas) {
    boundCanvas = canvas;
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      if (!keysDown.has(k)) keysPressed.add(k);
      keysDown.add(k);
    });

    window.addEventListener('keyup', (e) => {
      keysDown.delete(e.key.toLowerCase());
    });

    window.addEventListener('blur', () => {
      keysDown.clear();
      keysPressed.clear();
      pointer.isDown = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const pt = toLogical(e.clientX, e.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
    });

    canvas.addEventListener('mousedown', (e) => {
      if (window.JadeBobbin.Audio) window.JadeBobbin.Audio.unlock();
      const pt = toLogical(e.clientX, e.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.isDown = true;
      pointer.clicked = true;
    });

    window.addEventListener('mouseup', () => {
      pointer.isDown = false;
    });
  }

  function isDown(k) {
    return keysDown.has(k.toLowerCase());
  }

  function consumePress(k) {
    const norm = k.toLowerCase();
    if (keysPressed.has(norm)) {
      keysPressed.delete(norm);
      return true;
    }
    return false;
  }

  function endFrame() {
    keysPressed.clear();
    pointer.clicked = false;
  }

  return {
    init,
    isDown,
    consumePress,
    endFrame,
    get pointer() {
      return pointer;
    }
  };
})();
