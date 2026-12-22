window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Levels = (function () {
  const LEVELS = {
    1: {
      number: 1,
      name: 'ORBITAL RACING TUTORIAL',
      subtitle: 'LEVEL 1 — TUTORIAL CIRCUIT',
      targetLaps: 3,
      initialObstacles: [],
      lapHazards: {
        3: [
          { angle: 1.1, radiusOffset: 42, r: 14, kind: 'asteroid' }
        ]
      }
    },
    2: {
      number: 2,
      name: 'ASTEROID BELT SPRINT',
      subtitle: 'LEVEL 2 — HAZARD CIRCUIT',
      targetLaps: 3,
      initialObstacles: [
        { angle: 0.25, radiusOffset: -36, r: 15, kind: 'mine' },
        { angle: 1.85, radiusOffset: 34, r: 17, kind: 'asteroid' },
        { angle: 3.55, radiusOffset: 0, r: 16, kind: 'mine' }
      ],
      lapHazards: {}
    }
  };

  function getLevel(levelNumber) {
    return LEVELS[levelNumber] || LEVELS[1];
  }

  function getTutorialPrompt(state, ship) {
    if (state.level !== 1 || !ship) return null;
    if (ship.lap === 1) {
      if (state.elapsed < 6) {
        return {
          badge: 'TUTORIAL 1 / 4',
          text: 'Welcome to the circular track! Hold W / ↑ to accelerate.'
        };
      }
      return {
        badge: 'TUTORIAL 2 / 4',
        text: 'Use A / D or ← / → to steer smoothly between the inner & outer lanes.'
      };
    }
    if (ship.lap === 2) {
      return {
        badge: 'TUTORIAL 3 / 4',
        text: 'Release W / ↑ to glide with momentum, or hold S / ↓ to brake smoothly.'
      };
    }
    return {
      badge: 'TUTORIAL 4 / 4',
      text: 'Final Lap! Your first orbital hazard has appeared — dodge it to finish!'
    };
  }

  return {
    getLevel,
    getTutorialPrompt
  };
})();
