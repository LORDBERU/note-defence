import { CONFIG } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  getLaneY(laneIndex) {
    const top = 110;
    const height = CONFIG.CANVAS_HEIGHT - 160;
    const step = height / CONFIG.LANE_COUNT;
    return top + step * laneIndex + step / 2;
  }

  render(state) {
    const { ctx } = this;
    const w = CONFIG.CANVAS_WIDTH;
    const h = CONFIG.CANVAS_HEIGHT;
    const level = state.level;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, level ? level.bgTop : '#0d1b3a');
    bg.addColorStop(1, '#050712');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle beat pulse grid
    const pulse = state.beatPulse || 0;
    ctx.strokeStyle = `rgba(255,255,255,${0.03 + pulse * 0.05})`;
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Lanes
    for (let i = 0; i < CONFIG.LANE_COUNT; i++) {
      const y = this.getLaneY(i);
      const color = CONFIG.LANE_COLORS[i];
      const activeFlash = state.laneFlashes[i] || 0;

      ctx.strokeStyle = activeFlash > 0 ? color : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = activeFlash > 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(CONFIG.HIT_ZONE_X, y);
      ctx.lineTo(w, y);
      ctx.stroke();

      // Hit zone ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(CONFIG.HIT_ZONE_X, y, 22 + activeFlash * 6, 0, Math.PI * 2);
      ctx.fillStyle = activeFlash > 0 ? `${color}44` : 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.restore();

      // Lane key label
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(CONFIG.LANE_KEYS[i], CONFIG.HIT_ZONE_X, y);
    }

    // Core defence line
    ctx.strokeStyle = level ? level.accent : '#38e8ff';
    ctx.globalAlpha = 0.35 + pulse * 0.25;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(CONFIG.HIT_ZONE_X - 48, 86);
    ctx.lineTo(CONFIG.HIT_ZONE_X - 48, h - 30);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Musician character
    if (state.musician) {
      state.musician.draw(ctx, pulse, level ? level.accent : '#38e8ff');
    }

    // Notes
    for (const note of state.notes) {
      if (!note.alive) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(note.x, note.y, note.radius, 0, Math.PI * 2);
      ctx.fillStyle = note.color;
      ctx.shadowColor = note.color;
      ctx.shadowBlur = 14;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(note.x, note.y, note.radius * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#070812';
      ctx.shadowBlur = 0;
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating judgement text
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = '700 15px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }
}
