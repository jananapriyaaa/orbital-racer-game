window.JadeBobbin = window.JadeBobbin || {};

window.JadeBobbin.Levels = (function () {
  const LEVELS = [
    {
      id: 1,
      name: 'The First Winding',
      tier: 'Tutorial',
      biome: 'dawn',
      challenge: 'Learn to select jade nodes and wind your first golden seam.',
      instruction: 'Click Node A, then click Node B to wind golden thread (or press Z to unwind).',
      spoolCapacity: 600,
      timeLimit: 90,
      shadowDelaySec: 0,
      nodes: [
        { id: 'A', x: 355, y: 330 },
        { id: 'B', x: 605, y: 330 }
      ],
      patterns: [
        [
          { from: 'A', to: 'B' }
        ]
      ],
      counterweights: [],
      movers: []
    },
    {
      id: 2,
      name: "The Shadow's Return",
      tier: 'Intermediate',
      biome: 'jade',
      challenge: 'Evade the 3-second trailing shadow & cracking stone counterweights.',
      instruction: 'Watch the 3s shadow behind your cursor and complete the triad seam!',
      spoolCapacity: 1100,
      timeLimit: 105,
      shadowDelaySec: 3.0,
      nodes: [
        { id: 'A', x: 480, y: 195 },
        { id: 'B', x: 345, y: 420 },
        { id: 'C', x: 615, y: 420 }
      ],
      patterns: [
        [
          { from: 'A', to: 'B' },
          { from: 'B', to: 'C' },
          { from: 'C', to: 'A' }
        ]
      ],
      counterweights: [
        { x: 480, y: 345, r: 44, cycleSec: 6.4, warnSec: 2.0, activeSec: 1.8, offset: 0 }
      ],
      movers: []
    },
    {
      id: 3,
      name: 'The Tangled Garden',
      tier: 'Intermediate',
      biome: 'blossom',
      challenge: 'Moving garden gates block nodes — plan your winding sequence carefully.',
      instruction: 'Wait for moving jade barriers to clear, then weave the 4-node diamond seam.',
      spoolCapacity: 1280,
      timeLimit: 120,
      shadowDelaySec: 3.0,
      nodes: [
        { id: 'A', x: 480, y: 185 },
        { id: 'B', x: 645, y: 330 },
        { id: 'C', x: 480, y: 475 },
        { id: 'D', x: 315, y: 330 }
      ],
      patterns: [
        [
          { from: 'A', to: 'B' },
          { from: 'B', to: 'D' },
          { from: 'D', to: 'C' },
          { from: 'C', to: 'A' }
        ]
      ],
      counterweights: [
        { x: 398, y: 256, r: 38, cycleSec: 6.2, warnSec: 2.0, activeSec: 1.7, offset: 1.2 }
      ],
      movers: [
        { x1: 480, y1: 235, x2: 480, y2: 425, w: 68, h: 18, speed: 0.95, phase: 0 }
      ]
    },
    {
      id: 4,
      name: 'The Cracking Pavilion',
      tier: 'Advanced',
      biome: 'twilight',
      challenge: 'Two sequential seam patterns under heavy counterweight pressure!',
      instruction: 'Complete Pattern 1/2, then Pattern 2/2 before the spool empties.',
      spoolCapacity: 1950,
      timeLimit: 135,
      shadowDelaySec: 3.0,
      nodes: [
        { id: 'A', x: 480, y: 180 },
        { id: 'B', x: 635, y: 270 },
        { id: 'C', x: 585, y: 455 },
        { id: 'D', x: 375, y: 455 },
        { id: 'E', x: 325, y: 270 }
      ],
      patterns: [
        [
          { from: 'A', to: 'B' },
          { from: 'B', to: 'C' },
          { from: 'C', to: 'D' },
          { from: 'D', to: 'E' }
        ],
        [
          { from: 'E', to: 'B' },
          { from: 'B', to: 'D' },
          { from: 'D', to: 'A' }
        ]
      ],
      counterweights: [
        { x: 410, y: 315, r: 42, cycleSec: 5.8, warnSec: 1.9, activeSec: 1.7, offset: 0 },
        { x: 550, y: 345, r: 42, cycleSec: 5.8, warnSec: 1.9, activeSec: 1.7, offset: 2.9 }
      ],
      movers: [
        { x1: 350, y1: 330, x2: 610, y2: 330, w: 20, h: 64, speed: 1.1, phase: 1.2 }
      ]
    },
    {
      id: 5,
      name: 'The Jade Masterpiece',
      tier: 'Final Challenge',
      biome: 'imperial',
      challenge: 'Master the 6-node Grand Imperial Loom, 3s Shadow & Twin Counterweights!',
      instruction: 'Weave the Imperial Hexagram seam efficiently to become Master of the Jade Bobbin.',
      spoolCapacity: 2450,
      timeLimit: 150,
      shadowDelaySec: 3.0,
      nodes: [
        { id: 'A', x: 480, y: 165 },
        { id: 'B', x: 640, y: 245 },
        { id: 'C', x: 640, y: 415 },
        { id: 'D', x: 480, y: 495 },
        { id: 'E', x: 320, y: 415 },
        { id: 'F', x: 320, y: 245 }
      ],
      patterns: [
        [
          { from: 'A', to: 'C' },
          { from: 'C', to: 'E' },
          { from: 'E', to: 'A' },
          { from: 'A', to: 'B' },
          { from: 'B', to: 'D' },
          { from: 'D', to: 'F' },
          { from: 'F', to: 'A' }
        ]
      ],
      counterweights: [
        { x: 480, y: 330, r: 46, cycleSec: 5.4, warnSec: 1.8, activeSec: 1.7, offset: 0 },
        { x: 390, y: 245, r: 36, cycleSec: 6.0, warnSec: 1.9, activeSec: 1.6, offset: 2.0 },
        { x: 570, y: 415, r: 36, cycleSec: 6.0, warnSec: 1.9, activeSec: 1.6, offset: 4.0 }
      ],
      movers: [
        { x1: 360, y1: 280, x2: 600, y2: 280, w: 20, h: 52, speed: 1.15, phase: 0.5 }
      ]
    }
  ];

  function getLevel(id) {
    return LEVELS.find((l) => l.id === Number(id)) || LEVELS[0];
  }

  return {
    LEVELS,
    getLevel
  };
})();
