window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Levels = (function () {
  const LEVELS = {
    1: {
      number: 1,
      name: 'ORBITAL RACING TUTORIAL',
      subtitle: 'LEVEL 1 — TUTORIAL CIRCUIT',
      targetLaps: 3,
      timeLimit: 90,
      initialObstacles: [],
      lapHazards: {
        3: [
          { angle: 1.1, radiusOffset: 42, r: 14, kind: 'asteroid' }
        ]
      }
    },
    2: {
      number: 2,
      name: 'ADVANCED ORBITAL ARENA',
      subtitle: 'LEVEL 2 — HAZARD CIRCUIT',
      targetLaps: 4,
      timeLimit: 105,
      initialObstacles: [
        { angle: 0.25, radiusOffset: 0, r: 15, kind: 'mine', pattern: 'radial', radialAmp: 46, radialFreq: 1.15, radialPhase: 0 },
        { angle: 1.75, radiusOffset: 36, r: 17, kind: 'asteroid', pattern: 'orbit', orbitSpeed: 0.2 },
        { angle: 3.15, radiusOffset: -10, r: 22, kind: 'mine', pattern: 'gate', cycleSec: 5.0, activeSec: 1.9, phaseOffset: 0 },
        { angle: 4.55, radiusOffset: 38, r: 15, kind: 'asteroid', pattern: 'orbit', orbitSpeed: -0.16 }
      ],
      lapHazards: {
        2: [
          { angle: 0.95, radiusOffset: 0, r: 14, kind: 'mine', orbitSpeed: 0.26 }
        ],
        3: [
          { angle: 2.55, radiusOffset: -36, r: 15, kind: 'asteroid', orbitSpeed: -0.24 }
        ]
      }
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
