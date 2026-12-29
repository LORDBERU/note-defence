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

    // Stage concert background (unique per level theme)
    const theme = level?.theme || 'concert';
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, level ? level.bgTop : '#120f38');
    bg.addColorStop(
      0.55,
      theme === 'neon_city' ? '#1c1046' : theme === 'festival' ? '#4a1c3f' : '#1d144d'
    );
    bg.addColorStop(1, '#09061d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle beat pulse grid
    const pulse = state.beatPulse || 0;
    const animTime = state.songTime || 0;
    this._drawStageTheme(ctx, w, h, pulse, level ? level.accent : '#38e8ff', theme, animTime);

    // Static & moving stage obstacles
    if (level && Array.isArray(level.obstacles)) {
      for (const ob of level.obstacles) {
        if (ob.type === 'speaker') {
          this._drawSpeakerStack(ctx, ob.x, ob.y, ob.width, ob.height, pulse, true);
        } else if (ob.type === 'drone') {
          const dy = ob.baseY + Math.sin(animTime * ob.speed) * ob.ampY;
          this._drawMovingDrone(ctx, ob.baseX, dy, pulse);
        } else if (ob.type === 'saw') {
          this._drawRotatingSaw(ctx, ob.x, ob.y, ob.radius, animTime);
        } else if (ob.type === 'fire') {
          this._drawCampfire(ctx, ob.x, ob.y, animTime, pulse);
        }
      }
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

  _drawStageTheme(ctx, w, h, pulse, accent, theme, animTime) {
    // Theme-specific backdrop element
    if (theme === 'neon_city') {
      // Futuristic Neon City skyline with glowing windows
      ctx.save();
      const buildings = [
        { x: 20, w: 72, h: 240 },
        { x: 100, w: 58, h: 190 },
        { x: 170, w: 86, h: 290 },
        { x: 270, w: 68, h: 220 },
        { x: 355, w: 94, h: 310 },
        { x: 470, w: 76, h: 260 },
        { x: 560, w: 102, h: 325 },
        { x: 680, w: 74, h: 235 },
        { x: 770, w: 92, h: 295 },
        { x: 875, w: 75, h: 215 },
      ];
      for (const b of buildings) {
        const by = h - 130 - b.h;
        ctx.fillStyle = '#0d0b2b';
        ctx.strokeStyle = 'rgba(56, 232, 255, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.fillRect(b.x, by, b.w, b.h);
        ctx.strokeRect(b.x, by, b.w, b.h);

        // Glowing neon windows
        ctx.fillStyle = b.x % 2 === 0 ? 'rgba(255, 79, 163, 0.5)' : 'rgba(56, 232, 255, 0.45)';
        for (let wy = by + 16; wy < h - 145; wy += 24) {
          for (let wx = b.x + 12; wx < b.x + b.w - 14; wx += 18) {
            if (((wx + wy) % 3) === 0) {
              ctx.fillRect(wx, wy, 8, 12);
            }
          }
        }
      }
      ctx.restore();
    } else if (theme === 'festival') {
      // Ferris wheel silhouette in background
      ctx.save();
      const fx = w * 0.8;
      const fy = 220;
      ctx.strokeStyle = 'rgba(255, 190, 61, 0.32)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fx, fy, 88, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = animTime * 0.4 + (Math.PI * 2 * i) / 8;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + Math.cos(a) * 88, fy + Math.sin(a) * 88);
        ctx.stroke();
      }
      ctx.restore();

      // Festive string lights
      ctx.save();
      for (let x = 40; x < w; x += 65) {
        const y = 78 + Math.sin((x / w) * Math.PI) * 28;
        ctx.fillStyle = x % 130 === 0 ? '#ffbe3d' : '#ff4fa3';
        ctx.beginPath();
        ctx.arc(x, y, 5 + pulse * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Default Concert Stage giant neon musical note backdrop
      ctx.save();
      ctx.font = '800 220px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = `${accent}38`;
      ctx.lineWidth = 6;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 28 + pulse * 16;
      ctx.strokeText('♫', w * 0.5, 220);
      ctx.restore();
    }

    this._drawConcertStage(ctx, w, h, pulse, accent, theme !== 'concert');
  }

  _drawMovingDrone(ctx, x, y, pulse) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#1e1640';
    ctx.strokeStyle = '#ff4fa3';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#ff4fa3';
    ctx.shadowBlur = 16 + pulse * 8;
    ctx.beginPath();
    ctx.roundRect(-24, -14, 48, 28, 8);
    ctx.fill();
    ctx.stroke();

    // Glowing scanner eye
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath();
    ctx.arc(0, 0, 7 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawRotatingSaw(ctx, x, y, radius, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 2.8);
    ctx.fillStyle = '#c8d0e8';
    ctx.strokeStyle = '#ff4fa3';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#ff4fa3';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    const teeth = 12;
    for (let i = 0; i < teeth * 2; i++) {
      const r = i % 2 === 0 ? radius : radius * 0.72;
      const a = (Math.PI * i) / teeth;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1b1d3d';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawCampfire(ctx, x, y, time, pulse) {
    ctx.save();
    const flicker = Math.sin(time * 12) * 5;
    // Logs
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 24, y + 8);
    ctx.lineTo(x + 24, y - 2);
    ctx.moveTo(x + 24, y + 8);
    ctx.lineTo(x - 24, y - 2);
    ctx.stroke();

    // Outer flame
    ctx.fillStyle = '#ff6b2b';
    ctx.shadowColor = '#ffbe3d';
    ctx.shadowBlur = 22 + pulse * 10;
    ctx.beginPath();
    ctx.moveTo(x - 22, y);
    ctx.quadraticCurveTo(x, y - 62 - flicker, x + 22, y);
    ctx.closePath();
    ctx.fill();

    // Inner flame
    ctx.fillStyle = '#ffdf5c';
    ctx.beginPath();
    ctx.moveTo(x - 11, y);
    ctx.quadraticCurveTo(x, y - 38 + flicker * 0.5, x + 11, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawConcertStage(ctx, w, h, pulse, accent, skipDefaultNote = false) {
    if (!skipDefaultNote) {
      // Kept for direct calls
    }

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

  _drawSpeakerStack(ctx, x, y, width, height, pulse, diamond = false) {
    ctx.save();
    ctx.fillStyle = '#1b1d3d';
    ctx.strokeStyle = diamond ? '#7c8cff' : '#5c6bc0';
    ctx.lineWidth = diamond ? 2.5 : 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();

    const coneCount = height > 120 ? 2 : 1;
    const step = height / (coneCount + 1);
    for (let i = 1; i <= coneCount; i++) {
      const cy = y + step * i;
      const r = Math.min(width * 0.3, 18) + pulse * 2.5;
      if (diamond) {
        ctx.fillStyle = '#8be9fd';
        ctx.globalAlpha = 0.5 + pulse * 0.35;
        ctx.beginPath();
        ctx.moveTo(x + width / 2, cy - r);
        ctx.lineTo(x + width / 2 + r * 0.85, cy);
        ctx.lineTo(x + width / 2, cy + r);
        ctx.lineTo(x + width / 2 - r * 0.85, cy);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#c5f4ff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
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
    }
    ctx.restore();
  }
}
