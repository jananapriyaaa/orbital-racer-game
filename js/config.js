window.OrbitalRacer = window.OrbitalRacer || {};

window.OrbitalRacer.Config = Object.freeze({
  TITLE: 'ORBITAL RACER',
  SUBTITLE: 'PHASE 3 — CIRCULAR TRACK & BOUNDARIES',
  LOGICAL_WIDTH: 960,
  LOGICAL_HEIGHT: 640,
  MAX_DT: 0.05,
  STAR_COUNT: 130,
  ORBIT: {
    CENTER_X: 480,
    CENTER_Y: 335,
    INNER_RADIUS: 112,
    OUTER_RADIUS: 248,
    PLANET_RADIUS: 44
  },
  COLORS: {
    SPACE_TOP: '#050814',
    SPACE_BOTTOM: '#0b1430',
    CYAN: '#38e8ff',
    CYAN_SOFT: 'rgba(56, 232, 255, 0.24)',
    GOLD: '#ffd166',
    PLANET_CORE: '#ff9f43',
    PLANET_GLOW: 'rgba(255, 169, 77, 0.32)',
    TEXT_PRIMARY: '#eef6ff',
    TEXT_MUTED: '#93b4d8'
  }
});
