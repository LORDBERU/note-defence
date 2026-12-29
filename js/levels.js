/**
 * 10 unique stage definitions.
 * Expanded in later phases with custom note charts, enemies, and visual themes.
 */
export const LEVELS = [
  { id: 1, name: 'Neon Pulse', bpm: 96, travelTime: 2.4, noteCount: 16, accent: '#38e8ff', bgTop: '#0d1b3a' },
  { id: 2, name: 'Synth Alley', bpm: 104, travelTime: 2.2, noteCount: 20, accent: '#a855f7', bgTop: '#1f103a' },
  { id: 3, name: 'Laser Grid', bpm: 112, travelTime: 2.1, noteCount: 24, accent: '#ff4fa3', bgTop: '#330f2d' },
  { id: 4, name: 'Emerald Drift', bpm: 118, travelTime: 2.0, noteCount: 28, accent: '#34f5a5', bgTop: '#0b2c2a' },
  { id: 5, name: 'Solar Flare', bpm: 124, travelTime: 1.9, noteCount: 32, accent: '#ffbe3d', bgTop: '#362109' },
  { id: 6, name: 'Frost Byte', bpm: 130, travelTime: 1.8, noteCount: 34, accent: '#60f0ff', bgTop: '#0b2438' },
  { id: 7, name: 'Crimson Rush', bpm: 136, travelTime: 1.75, noteCount: 38, accent: '#ff4f6d', bgTop: '#380d1d' },
  { id: 8, name: 'Orbit Break', bpm: 142, travelTime: 1.65, noteCount: 42, accent: '#7c6cff', bgTop: '#17113b' },
  { id: 9, name: 'Overdrive', bpm: 150, travelTime: 1.55, noteCount: 46, accent: '#ff7a2f', bgTop: '#36160a' },
  { id: 10, name: 'Core Finale', bpm: 160, travelTime: 1.45, noteCount: 52, accent: '#f7ff58', bgTop: '#242309' },
];

export function buildLevelChart(level) {
  const beatInterval = 60 / level.bpm;
  const chart = [];
  let time = 1.6;

  for (let i = 0; i < level.noteCount; i++) {
    const lane = (i * 3 + level.id) % 4;
    chart.push({
      id: i,
      lane,
      hitTime: time,
      spawned: false,
    });
    time += beatInterval;
  }
  return chart;
}
