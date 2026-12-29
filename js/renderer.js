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

  getLaneAtY(y) {
    const top = 110;
    const height = CONFIG.CANVAS_HEIGHT - 160;
    if (y < top - 24 || y > top + height + 24) return -1;
    const step = height / CONFIG.LANE_COUNT;
    const idx = Math.floor((y - top) / step);
    return Math.max(0, Math.min(CONFIG.LANE_COUNT - 1, idx));
  }

  render(state) {
    const { ctx } = this;
    const w = CONFIG.CANVAS_WIDTH;
    const h = CONFIG.CANVAS_HEIGHT;
    const level = state.level;

    // Stage concert background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, level ? level.bgTop : '#120f38');
    bg.addColorStop(0.55, '#1d144d');
    bg.addColorStop(1, '#09061d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle beat pulse grid
    const pulse = state.beatPulse || 0;
    this._drawConcertStage(ctx, w, h, pulse, level ? level.accent : '#38e8ff');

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

      // Active lane shield barrier when blocking
      if (activeFlash > 0) {
        ctx.beginPath();
        ctx.arc(CONFIG.HIT_ZONE_X - 4, y, 30 + activeFlash * 4, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = 4.5;
        ctx.stroke();
      }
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

    // Attacking musical notes
    for (const note of state.notes) {
      if (!note.alive) continue;
      ctx.save();

      // Trailing energy streak
      const trail = ctx.createLinearGradient(note.x, note.y, note.x + 56, note.y);
      trail.addColorStop(0, `${note.color}aa`);
      trail.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = trail;
      ctx.fillRect(note.x, note.y - 6, 56, 12);

      // Outer glowing orb
      ctx.beginPath();
      ctx.arc(note.x, note.y, note.radius, 0, Math.PI * 2);
      ctx.fillStyle = note.color;
      ctx.shadowColor = note.color;
      ctx.shadowBlur = 16;
      ctx.fill();

      // Musical note glyph (♪)
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#070812';
      ctx.font = '800 22px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♪', note.x, note.y + 1);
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

  _drawConcertStage(ctx, w, h, pulse, accent) {
    // Giant glowing neon musical note backdrop behind stage
    ctx.save();
    ctx.font = '800 220px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(255, 79, 163, 0.22)';
    ctx.lineWidth = 6;
    ctx.shadowColor = '#ff4fa3';
    ctx.shadowBlur = 28 + pulse * 16;
    ctx.strokeText('♫', w * 0.5, 220);
    ctx.restore();

    // Overhead concert spotlights (blue & magenta cones)
    const spots = [
      { x: w * 0.22, color: 'rgba(56, 232, 255, 0.16)', spread: 140 },
      { x: w * 0.45, color: 'rgba(120, 145, 255, 0.18)', spread: 170 },
      { x: w * 0.62, color: 'rgba(255, 79, 163, 0.15)', spread: 150 },
      { x: w * 0.82, color: 'rgba(56, 232, 255, 0.14)', spread: 140 },
    ];
    for (const s of spots) {
      ctx.save();
      const grad = ctx.createLinearGradient(s.x, 0, s.x, h * 0.88);
      grad.addColorStop(0, s.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(s.x - 18, 0);
      ctx.lineTo(s.x + 18, 0);
      ctx.lineTo(s.x + s.spread, h * 0.9);
      ctx.lineTo(s.x - s.spread, h * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Back stage truss bar & lights
    ctx.fillStyle = '#0e0b26';
    ctx.fillRect(0, 62, w, 10);
    for (let x = 90; x < w; x += 130) {
      ctx.fillStyle = x % 260 === 0 ? '#ff4fa3' : '#38e8ff';
      ctx.beginPath();
      ctx.arc(x, 72, 6 + pulse * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stage floor perspective
    const floorGrad = ctx.createLinearGradient(0, h - 140, 0, h);
    floorGrad.addColorStop(0, '#2a2266');
    floorGrad.addColorStop(1, '#120d30');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, h - 130, w, 130);

    // Stage floor rim glow
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.45 + pulse * 0.25;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h - 130);
    ctx.lineTo(w, h - 130);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Background speaker stacks (left & right of stage)
    this._drawSpeakerStack(ctx, 28, h - 295, 58, 165, pulse);
    this._drawSpeakerStack(ctx, w - 86, h - 295, 58, 165, pulse);
    this._drawSpeakerStack(ctx, w - 165, h - 225, 48, 95, pulse);

    // Lit podium ring beneath musician
    ctx.save();
    ctx.fillStyle = 'rgba(255, 224, 150, 0.22)';
    ctx.strokeStyle = '#ffdf8e';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#ffdf8e';
    ctx.shadowBlur = 16 + pulse * 10;
    ctx.beginPath();
    ctx.ellipse(88, 366, 56, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Foreground cheering crowd silhouettes
    ctx.fillStyle = 'rgba(6, 4, 18, 0.88)';
    for (let x = -10; x < w + 30; x += 48) {
      if (x > 210 && x < w - 210) continue; // keep center stage unobstructed
      const headY = h - 26 - ((x * 13) % 18);
      ctx.beginPath();
      ctx.arc(x, headY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 20, headY + 12, 40, 36);
    }
  }

  _drawSpeakerStack(ctx, x, y, width, height, pulse) {
    ctx.save();
    ctx.fillStyle = '#1b1d3d';
    ctx.strokeStyle = '#5c6bc0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();

    const coneCount = height > 120 ? 2 : 1;
    const step = height / (coneCount + 1);
    for (let i = 1; i <= coneCount; i++) {
      const cy = y + step * i;
      const r = Math.min(width * 0.3, 18) + pulse * 2.5;
      ctx.fillStyle = '#2d336b';
      ctx.beginPath();
      ctx.arc(x + width / 2, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8be9fd';
      ctx.globalAlpha = 0.45 + pulse * 0.35;
      ctx.beginPath();
      ctx.arc(x + width / 2, cy, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}
