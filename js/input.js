window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Input = (function () {
  const keysDown = new Set();
  const keysPressed = new Set();
  const pointer = { x: 0, y: 0, isDown: false, clicked: false };

  let boundCanvas = null;

  function toLogicalCoords(clientX, clientY) {
    if (!boundCanvas) return { x: 0, y: 0 };
    const rect = boundCanvas.getBoundingClientRect();
    const { LOGICAL_WIDTH, LOGICAL_HEIGHT } = window.OrbitalRacer.Config;
    return {
      x: ((clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
      y: ((clientY - rect.top) / rect.height) * LOGICAL_HEIGHT
    };
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (!keysDown.has(key)) {
      keysPressed.add(key);
    }
    keysDown.add(key);
  }

  function handleKeyUp(event) {
    keysDown.delete(event.key.toLowerCase());
  }

  function init(canvas) {
    boundCanvas = canvas;
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', () => {
      keysDown.clear();
      keysPressed.clear();
      pointer.isDown = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const pt = toLogicalCoords(e.clientX, e.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
    });

    canvas.addEventListener('mousedown', (e) => {
      const pt = toLogicalCoords(e.clientX, e.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.isDown = true;
      pointer.clicked = true;
    });

    window.addEventListener('mouseup', () => {
      pointer.isDown = false;
    });
  }

  function isDown(key) {
    return keysDown.has(key.toLowerCase());
  }

  function consumePress(key) {
    const norm = key.toLowerCase();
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
