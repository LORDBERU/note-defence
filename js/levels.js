/**
 * 10 unique stage definitions.
 * Expanded in later phases with custom note charts, enemies, and visual themes.
 */
export const LEVELS = [
  {
    id: 1,
    name: 'Concert Stage',
    songTitle: 'Aura 10/10',
    audioFile: 'js/assets/audio/level1.mp3',
    theme: 'concert',
    bpm: 84,
    travelTime: 3.0,
    noteCount: 16,
    accent: '#38e8ff',
    bgTop: '#120f38',
    obstacles: [
      { type: 'speaker', x: 320, y: 278, width: 62, height: 145 },
      { type: 'speaker', x: 760, y: 278, width: 62, height: 145 },
    ],
  },
  {
    id: 2,
    name: 'Neon City',
    songTitle: 'Cry For Me',
    audioFile: 'js/assets/audio/level2.mp3',
    theme: 'neon_city',
    bpm: 116,
    travelTime: 1.9,
    noteCount: 24,
    accent: '#ff4fa3',
    bgTop: '#0b0a2a',
    dualSides: true,
    obstacles: [
      { type: 'drone', baseX: 430, baseY: 210, ampY: 85, speed: 2.2 },
      { type: 'drone', baseX: 690, baseY: 280, ampY: 95, speed: 2.8 },
    ],
  },
  {
    id: 3,
    name: 'Floating Sky',
    songTitle: 'God Mode',
    audioFile: 'js/assets/audio/level 3.mp3',
    theme: 'floating_sky',
    bpm: 112,
    travelTime: 2.0,
    noteCount: 24,
    accent: '#38e8ff',
    bgTop: '#1b64c2',
    flyingNotes: true,
    windEffect: true,
    obstacles: [
      { type: 'platform', baseX: 420, baseY: 270, width: 96, height: 18, ampY: 42, speed: 1.8 },
      { type: 'platform', baseX: 680, baseY: 225, width: 110, height: 18, ampY: 50, speed: 2.3 },
    ],
  },
  {
    id: 4,
    name: 'Clockwork Hall',
    songTitle: 'Ice Boy',
    audioFile: 'js/assets/audio/level 4.mp3',
    theme: 'clockwork_hall',
    bpm: 118,
    travelTime: 2.0,
    noteCount: 28,
    accent: '#ffbe3d',
    bgTop: '#2a1a0d',
    timedAttacks: true,
    obstacles: [
      { type: 'gear', x: 350, y: 205, radius: 44, speed: 1.2 },
      { type: 'gear', x: 740, y: 315, radius: 52, speed: -0.95 },
    ],
  },
  {
    id: 5,
    name: 'Space Rhythm',
    songTitle: 'Naanga Nallu Peru',
    audioFile: 'js/assets/audio/level5.mp3',
    theme: 'space_rhythm',
    bpm: 124,
    travelTime: 1.9,
    noteCount: 32,
    accent: '#7c6cff',
    bgTop: '#05061a',
    curvedProjectiles: true,
    zeroGravity: true,
    obstacles: [
      { type: 'asteroid', x: 430, y: 185, radius: 28, speed: 0.9 },
      { type: 'asteroid', x: 690, y: 310, radius: 34, speed: -0.7 },
      { type: 'asteroid', x: 560, y: 385, radius: 20, speed: 1.3 },
    ],
  },
  {
    id: 6,
    name: 'Mystic Temple',
    songTitle: 'Pavazha Malli',
    audioFile: 'js/assets/audio/level 6.mp3',
    theme: 'mystic_temple',
    bpm: 130,
    travelTime: 1.8,
    noteCount: 34,
    accent: '#c084fc',
    bgTop: '#211138',
    magicalNotes: true,
    obstacles: [
      { type: 'rune_pillar', x: 390, y: 245, width: 42, height: 150, phase: 0 },
      { type: 'rune_pillar', x: 670, y: 245, width: 42, height: 150, phase: 2.1 },
      { type: 'trap', x: 520, y: 395, phase: 0.7 },
    ],
  },
  {
    id: 7,
    name: 'Cyber Fortress',
    songTitle: 'Starboy',
    audioFile: 'js/assets/audio/level 7.mp3',
    theme: 'cyber_fortress',
    bpm: 138,
    travelTime: 1.7,
    noteCount: 38,
    accent: '#ff4f6d',
    bgTop: '#1f0b18',
    rapidAttacks: true,
    obstacles: [
      { type: 'laser', y: 175, phase: 0 },
      { type: 'laser', y: 315, phase: 1.8 },
      { type: 'robot', baseX: 700, baseY: 255, ampY: 55, speed: 2.4 },
    ],
  },
  {
    id: 8,
    name: 'Ocean Beat',
    songTitle: 'Sweater Weather',
    audioFile: 'js/assets/audio/level 8.mp3',
    theme: 'ocean_beat',
    bpm: 142,
    travelTime: 1.65,
    noteCount: 42,
    accent: '#34f5d5',
    bgTop: '#042a3f',
    bubbleNotes: true,
    obstacles: [
      { type: 'jellyfish', x: 410, y: 185, phase: 0 },
      { type: 'jellyfish', x: 700, y: 270, phase: 1.8 },
      { type: 'fish', baseY: 365, speed: 95, phase: 0.5 },
    ],
  },
  {
    id: 9,
    name: 'Time Rift',
    songTitle: 'Watcha Udhatha',
    audioFile: 'js/assets/audio/level 9.mp3',
    theme: 'time_rift',
    bpm: 150,
    travelTime: 1.55,
    noteCount: 46,
    accent: '#a855f7',
    bgTop: '#160933',
    dualSides: true,
    timeDistortion: true,
    obstacles: [
      { type: 'rift_cube', spots: [{ x: 380, y: 185 }, { x: 640, y: 315 }, { x: 520, y: 205 }], offset: 0 },
      { type: 'rift_cube', spots: [{ x: 710, y: 195 }, { x: 430, y: 340 }, { x: 600, y: 265 }], offset: 1.5 },
    ],
  },
  {
    id: 10,
    name: 'Final Symphony',
    songTitle: 'West Coast',
    audioFile: 'js/assets/audio/level 10.mp3',
    theme: 'final_symphony',
    bpm: 160,
    travelTime: 1.45,
    noteCount: 52,
    accent: '#f7ff58',
    bgTop: '#240a3d',
    boss: true,
    dualSides: true,
    rapidAttacks: true,
    curvedProjectiles: true,
    obstacles: [],
  },
];

export function buildLevelChart(level) {
  const beatInterval = 60 / level.bpm;
  const chart = [];
  let time = 1.6;
  let id = 0;

  for (let i = 0; i < level.noteCount; i++) {
    const lane = (i * 3 + level.id) % 4;
    if (level.dualSides) {
      // Fire two simultaneous notes from both front (right) and back (left)
      chart.push({ id: id++, lane, hitTime: time, side: 'right', spawned: false });
      const backLane = (lane + 2) % 4;
      chart.push({ id: id++, lane: backLane, hitTime: time, side: 'left', spawned: false });
    } else {
      chart.push({ id: id++, lane, hitTime: time, side: 'right', spawned: false });
    }
    if (level.timedAttacks && (i + 1) % 4 === 0) {
      // Clockwork timed burst pause before next volley
      time += beatInterval * 1.75;
    } else if (level.rapidAttacks && (i % 5 === 1 || i % 5 === 2)) {
      // Rapid double-speed laser fortress attacks
      time += beatInterval * 0.55;
    } else {
      time += beatInterval;
    }
  }
  return chart;
}
