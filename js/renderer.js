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

    ctx.save();
    if (state.screenShake > 0) {
      const sx = (Math.random() - 0.5) * state.screenShake * 1.6;
      const sy = (Math.random() - 0.5) * state.screenShake * 1.6;
      ctx.translate(sx, sy);
    }

    // Stage concert background (unique per level theme)
    const theme = level?.theme || 'concert';
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, level ? level.bgTop : '#120f38');
    bg.addColorStop(
      0.55,
      theme === 'neon_city'
        ? '#1c1046'
        : theme === 'floating_sky'
          ? '#4ca6e8'
          : theme === 'clockwork_hall'
            ? '#472d14'
            : theme === 'festival'
              ? '#4a1c3f'
              : '#1d144d'
    );
    bg.addColorStop(
      1,
      theme === 'floating_sky' ? '#bfe6ff' : theme === 'clockwork_hall' ? '#170d05' : '#09061d'
    );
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
        } else if (ob.type === 'platform') {
          const py = ob.baseY + Math.sin(animTime * ob.speed) * ob.ampY;
          this._drawMovingPlatform(ctx, ob.baseX, py, ob.width, ob.height, pulse);
        } else if (ob.type === 'gear') {
          this._drawGear(ctx, ob.x, ob.y, ob.radius, animTime * ob.speed, '#d49a3a', '#ffdf8e');
        } else if (ob.type === 'asteroid') {
          const floatY = ob.y + Math.sin(animTime * 1.2 + ob.x) * 12;
          this._drawAsteroid(ctx, ob.x, floatY, ob.radius, animTime * ob.speed);
        } else if (ob.type === 'rune_pillar') {
          const alpha = 0.15 + 0.85 * Math.max(0, Math.sin(animTime * 1.6 + ob.phase));
          this._drawRunePillar(ctx, ob.x, ob.y, ob.width, ob.height, alpha, pulse);
        } else if (ob.type === 'trap') {
          const active = Math.sin(animTime * 2.4 + ob.phase) > 0.35;
          this._drawHiddenTrap(ctx, ob.x, ob.y, active, animTime);
        } else if (ob.type === 'laser') {
          const active = Math.sin(animTime * 2.2 + ob.phase) > 0.1;
          this._drawLaserBeam(ctx, w, ob.y, active, pulse);
        } else if (ob.type === 'robot') {
          const ry = ob.baseY + Math.sin(animTime * ob.speed) * ob.ampY;
          this._drawRobotEnemy(ctx, ob.baseX, ry, pulse);
        } else if (ob.type === 'jellyfish') {
          const jy = ob.y + Math.sin(animTime * 1.6 + ob.phase) * 18;
          this._drawJellyfish(ctx, ob.x, jy, animTime + ob.phase, pulse);
        } else if (ob.type === 'fish') {
          const fx = w + 60 - ((animTime * ob.speed + ob.phase * 200) % (w + 140));
          const fy = ob.baseY + Math.sin(animTime * 3.2 + ob.phase) * 14;
          this._drawSwimmingFish(ctx, fx, fy, animTime);
        } else if (ob.type === 'rift_cube') {
          const idx = Math.floor((animTime * 0.9 + ob.offset)) % ob.spots.length;
          const spot = ob.spots[idx];
          this._drawRiftCube(ctx, spot.x, spot.y, animTime, pulse);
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

    // Final Symphony Boss + Boss Health Bar
    if (level && level.boss) {
      this._drawBoss(ctx, w - 135, 255 + Math.sin(animTime * 2.2) * 14, animTime, pulse);
      this._drawBossHpBar(ctx, w, state.bossHp ?? 100, state.bossMaxHp ?? 100);
    }

    // Attacking musical notes
    for (const note of state.notes) {
      if (!note.alive) continue;
      ctx.save();

      // Trailing energy streak oriented by attack direction
      const trailDir = note.side === 'left' ? -1 : 1;
      const trail = ctx.createLinearGradient(note.x, note.y, note.x + 56 * trailDir, note.y);
      trail.addColorStop(0, `${note.color}aa`);
      trail.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = trail;
      if (trailDir === 1) {
        ctx.fillRect(note.x, note.y - 6, 56, 12);
      } else {
        ctx.fillRect(note.x - 56, note.y - 6, 56, 12);
      }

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

    // Shockwave impact rings
    if (Array.isArray(state.shockwaves)) {
      for (const sw of state.shockwaves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Floating judgement text
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = '700 15px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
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
    } else if (theme === 'floating_sky') {
      // Drifting clouds
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      const clouds = [
        { x: 140, y: 120, r: 34, s: 18 },
        { x: 460, y: 95, r: 28, s: 14 },
        { x: 780, y: 135, r: 38, s: 22 },
      ];
      for (const c of clouds) {
        const cx = ((c.x - animTime * c.s) % (w + 160) + (w + 160)) % (w + 160) - 80;
        ctx.beginPath();
        ctx.arc(cx, c.y, c.r, 0, Math.PI * 2);
        ctx.arc(cx + c.r * 0.85, c.y + 4, c.r * 0.75, 0, Math.PI * 2);
        ctx.arc(cx - c.r * 0.8, c.y + 6, c.r * 0.68, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Floating sky islands
      this._drawFloatingIsland(ctx, 290, 210 + Math.sin(animTime * 1.1) * 10, 120, 62);
      this._drawFloatingIsland(ctx, 730, 320 + Math.sin(animTime * 1.3 + 1) * 12, 140, 74);

      // Sweeping wind streaks
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const speed = 220 + i * 35;
        const wx = ((w + 120) - ((animTime * speed + i * 190) % (w + 260)));
        const wy = 110 + i * 58;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 68 + (i % 2) * 26, wy);
        ctx.stroke();
      }
      ctx.restore();
      return;
    } else if (theme === 'clockwork_hall') {
      // Giant background brass clock face
      ctx.save();
      const cx = w * 0.54;
      const cy = 225;
      const r = 138;
      ctx.fillStyle = 'rgba(245, 226, 184, 0.12)';
      ctx.strokeStyle = '#d49a3a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Clock ticks
      ctx.strokeStyle = '#ffdf8e';
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18));
        ctx.lineTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
        ctx.stroke();
      }

      // Rotating clock hands
      ctx.lineCap = 'round';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(animTime * 0.6 - Math.PI / 2) * 92, cy + Math.sin(animTime * 0.6 - Math.PI / 2) * 92);
      ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(animTime * 0.15 - Math.PI / 2) * 62, cy + Math.sin(animTime * 0.15 - Math.PI / 2) * 62);
      ctx.stroke();
      ctx.restore();

      // Background decorative gears
      this._drawGear(ctx, 180, 145, 68, animTime * 0.4, 'rgba(168,112,40,0.45)', '#d49a3a');
      this._drawGear(ctx, 825, 165, 76, -animTime * 0.35, 'rgba(168,112,40,0.45)', '#d49a3a');
    } else if (theme === 'space_rhythm') {
      // Twinkling starfield
      ctx.save();
      for (let i = 0; i < 42; i++) {
        const sx = (i * 97 + 31) % w;
        const sy = (i * 53 + 17) % (h - 90);
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(animTime * 1.8 + i));
        ctx.fillStyle = `rgba(255,255,255,${tw})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3 === 0 ? 2.2 : 1.2), 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing ringed planet
      const px = w * 0.78;
      const py = 185;
      const pGrad = ctx.createRadialGradient(px - 22, py - 22, 12, px, py, 78);
      pGrad.addColorStop(0, '#78c6ff');
      pGrad.addColorStop(0.55, '#4b3ec7');
      pGrad.addColorStop(1, '#120d3d');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, 74, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(165, 195, 255, 0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(px, py, 118, 24, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    } else if (theme === 'mystic_temple') {
      // Ancient temple stone archway & warm glowing torches
      ctx.save();
      ctx.fillStyle = '#33204a';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.fillRect(180, 120, 44, h - 250);
      ctx.fillRect(740, 120, 44, h - 250);
      ctx.strokeRect(180, 120, 44, h - 250);
      ctx.strokeRect(740, 120, 44, h - 250);

      // Torches
      const torches = [202, 762];
      for (const tx of torches) {
        ctx.fillStyle = '#ff9f43';
        ctx.shadowColor = '#ffbe3d';
        ctx.shadowBlur = 22 + pulse * 12;
        ctx.beginPath();
        ctx.arc(tx, 108, 12 + Math.sin(animTime * 9 + tx) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Glowing mystic rune circle on back wall
      ctx.save();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w * 0.5, 225, 102, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '700 44px "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(255, 190, 61, 0.35)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', w * 0.5, 225);
      ctx.restore();
      return;
    } else if (theme === 'cyber_fortress') {
      // Armored metallic fortress walls & hexagonal grid
      ctx.save();
      ctx.fillStyle = '#141326';
      ctx.strokeStyle = 'rgba(255, 79, 109, 0.25)';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      // Fortress blast door silhouette
      ctx.fillStyle = '#23162b';
      ctx.strokeStyle = '#ff4f6d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(w * 0.36, 110, w * 0.28, h - 240, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    } else if (theme === 'ocean_beat') {
      // Underwater sunlight rays
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const rx = 160 + i * 210;
        const grad = ctx.createLinearGradient(rx, 0, rx + 70, h);
        grad.addColorStop(0, 'rgba(96, 240, 255, 0.16)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(rx - 20, 0);
        ctx.lineTo(rx + 40, 0);
        ctx.lineTo(rx + 140, h);
        ctx.lineTo(rx + 40, h);
        ctx.closePath();
        ctx.fill();
      }
      // Rising ambient bubbles
      ctx.strokeStyle = 'rgba(180, 248, 255, 0.45)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) {
        const bx = (i * 73 + 25) % w;
        const by = h - ((animTime * (45 + (i % 4) * 18) + i * 60) % (h + 40));
        ctx.beginPath();
        ctx.arc(bx + Math.sin(animTime * 2 + i) * 6, by, 4 + (i % 4) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    } else if (theme === 'time_rift') {
      // Swirling concentric time portal
      ctx.save();
      const px = w * 0.56;
      const py = 240;
      for (let i = 0; i < 4; i++) {
        const r = 54 + i * 38 + Math.sin(animTime * 2 + i) * 6;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(168, 85, 247, 0.45)' : 'rgba(56, 232, 255, 0.35)';
        ctx.lineWidth = 4;
        ctx.setLineDash([28, 18]);
        ctx.beginPath();
        ctx.arc(px, py, r, animTime * (i % 2 === 0 ? 1.1 : -0.8), animTime * (i % 2 === 0 ? 1.1 : -0.8) + Math.PI * 1.65);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
      return;
    } else if (theme === 'final_symphony') {
      // Dramatic cosmic arena rays
      ctx.save();
      const grad = ctx.createRadialGradient(w * 0.72, 230, 30, w * 0.72, 230, 380);
      grad.addColorStop(0, 'rgba(255, 79, 163, 0.35)');
      grad.addColorStop(0.5, 'rgba(124, 108, 255, 0.18)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      return;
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

  _drawFloatingIsland(ctx, x, y, width, height) {
    ctx.save();
    // Rocky tapered underside
    ctx.fillStyle = '#5c4c47';
    ctx.beginPath();
    ctx.moveTo(x - width / 2, y);
    ctx.lineTo(x + width / 2, y);
    ctx.lineTo(x + width * 0.22, y + height);
    ctx.lineTo(x - width * 0.12, y + height * 0.85);
    ctx.lineTo(x - width * 0.34, y + height * 0.55);
    ctx.closePath();
    ctx.fill();

    // Lush grassy top
    ctx.fillStyle = '#4ad66d';
    ctx.beginPath();
    ctx.roundRect(x - width / 2 - 4, y - 10, width + 8, 18, 9);
    ctx.fill();

    // Highlight rim
    ctx.fillStyle = '#8ef5a8';
    ctx.beginPath();
    ctx.roundRect(x - width / 2 + 4, y - 8, width - 8, 6, 3);
    ctx.fill();
    ctx.restore();
  }

  _drawMovingPlatform(ctx, x, y, width, height, pulse) {
    ctx.save();
    ctx.fillStyle = '#3b4f7a';
    ctx.strokeStyle = '#9be7ff';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#38e8ff';
    ctx.shadowBlur = 10 + pulse * 6;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();

    // Top turf accent
    ctx.fillStyle = '#4ad66d';
    ctx.fillRect(x + 4, y + 2, width - 8, 5);
    ctx.restore();
  }

  _drawLaserBeam(ctx, w, y, active, pulse) {
    ctx.save();
    // Emitter nodes
    ctx.fillStyle = '#2d1c33';
    ctx.strokeStyle = '#ff4f6d';
    ctx.lineWidth = 2;
    ctx.fillRect(w - 28, y - 10, 28, 20);
    ctx.strokeRect(w - 28, y - 10, 28, 20);

    if (active) {
      ctx.strokeStyle = '#ff4f6d';
      ctx.shadowColor = '#ff4f6d';
      ctx.shadowBlur = 18 + pulse * 10;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(220, y);
      ctx.lineTo(w - 28, y);
      ctx.stroke();

      ctx.strokeStyle = '#ffe5ec';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(220, y);
      ctx.lineTo(w - 28, y);
      ctx.stroke();
    } else {
      ctx.setLineDash([8, 12]);
      ctx.strokeStyle = 'rgba(255, 79, 109, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(220, y);
      ctx.lineTo(w - 28, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBoss(ctx, x, y, time, pulse) {
    ctx.save();
    ctx.translate(x, y);

    // Energy wings
    const wingFlap = Math.sin(time * 4.5) * 12;
    ctx.fillStyle = 'rgba(168, 85, 247, 0.55)';
    ctx.strokeStyle = '#ff4fa3';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ff4fa3';
    ctx.shadowBlur = 22 + pulse * 10;

    ctx.beginPath();
    ctx.moveTo(-20, -20);
    ctx.quadraticCurveTo(-110, -110 + wingFlap, -95, -10);
    ctx.quadraticCurveTo(-70, 20, -20, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(20, -20);
    ctx.quadraticCurveTo(110, -110 + wingFlap, 95, -10);
    ctx.quadraticCurveTo(70, 20, 20, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored torso
    ctx.fillStyle = '#241442';
    ctx.strokeStyle = '#f7ff58';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-42, -52, 84, 96, 18);
    ctx.fill();
    ctx.stroke();

    // Crown / helmet
    ctx.fillStyle = '#f7ff58';
    ctx.beginPath();
    ctx.moveTo(-34, -52);
    ctx.lineTo(-20, -82);
    ctx.lineTo(0, -64);
    ctx.lineTo(20, -82);
    ctx.lineTo(34, -52);
    ctx.closePath();
    ctx.fill();

    // Glowing eyes
    ctx.fillStyle = '#ff4f6d';
    ctx.fillRect(-24, -30, 16, 8);
    ctx.fillRect(8, -30, 16, 8);

    // Pulsing symphony core
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath();
    ctx.arc(0, 8, 16 + pulse * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawBossHpBar(ctx, w, hp, maxHp) {
    const barW = 340;
    const barH = 14;
    const x = (w - barW) / 2;
    const y = 64;
    const ratio = Math.max(0, Math.min(1, maxHp > 0 ? hp / maxHp : 0));

    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 28, 0.85)';
    ctx.strokeStyle = '#f7ff58';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, 7);
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createLinearGradient(x, y, x + barW, y);
    grad.addColorStop(0, '#ff4f6d');
    grad.addColorStop(1, '#f7ff58');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, (barW - 4) * ratio, barH - 4, 5);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MAESTRO BOSS', w / 2, y - 6);
    ctx.restore();
  }

  _drawRiftCube(ctx, x, y, time, pulse) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 2.1);
    ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 16 + pulse * 10;
    ctx.beginPath();
    ctx.roundRect(-18, -18, 36, 36, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawJellyfish(ctx, x, y, time, pulse) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255, 110, 220, 0.72)';
    ctx.strokeStyle = '#9be7ff';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#ff6edc';
    ctx.shadowBlur = 16 + pulse * 8;
    ctx.beginPath();
    ctx.arc(0, 0, 24, Math.PI, 0);
    ctx.quadraticCurveTo(0, 8, -24, 0);
    ctx.fill();
    ctx.stroke();

    // Swaying tentacles
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(155, 231, 255, 0.75)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 8, 2);
      ctx.quadraticCurveTo(
        i * 8 + Math.sin(time * 4 + i) * 8,
        20,
        i * 8 - Math.sin(time * 3 + i) * 6,
        36
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSwimmingFish(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    const tailWag = Math.sin(time * 12) * 5;
    ctx.fillStyle = '#34f5d5';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(28, -9 + tailWag);
    ctx.lineTo(28, 9 + tailWag);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#042a3f';
    ctx.beginPath();
    ctx.arc(-8, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawRobotEnemy(ctx, x, y, pulse) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#252942';
    ctx.strokeStyle = '#ff4f6d';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#ff4f6d';
    ctx.shadowBlur = 12 + pulse * 8;
    ctx.beginPath();
    ctx.roundRect(-24, -22, 48, 44, 8);
    ctx.fill();
    ctx.stroke();

    // Glowing red visor eye
    ctx.fillStyle = '#ff4f6d';
    ctx.fillRect(-16, -6, 32, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -4, 8, 5);
    ctx.restore();
  }

  _drawRunePillar(ctx, x, y, width, height, alpha, pulse) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#2d1c45';
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 12 + pulse * 8;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffdf8e';
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('◈', x + width / 2, y + height * 0.35);
    ctx.fillText('◈', x + width / 2, y + height * 0.68);
    ctx.restore();
  }

  _drawHiddenTrap(ctx, x, y, active, time) {
    ctx.save();
    ctx.translate(x, y);
    if (!active) {
      ctx.globalAlpha = 0.28 + Math.sin(time * 6) * 0.12;
      ctx.strokeStyle = '#ffbe3d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ff4f6d';
      ctx.shadowColor = '#ff4f6d';
      ctx.shadowBlur = 16;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 12 - 5, 4);
        ctx.lineTo(i * 12, -26);
        ctx.lineTo(i * 12 + 5, 4);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawAsteroid(ctx, x, y, radius, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#4f556e';
    ctx.strokeStyle = '#9aa8d6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const pts = 8;
    for (let i = 0; i < pts; i++) {
      const a = (Math.PI * 2 * i) / pts;
      const r = radius * (i % 2 === 0 ? 1 : 0.78);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crater detail
    ctx.fillStyle = '#33384d';
    ctx.beginPath();
    ctx.arc(-radius * 0.25, -radius * 0.15, radius * 0.2, 0, Math.PI * 2);
    ctx.arc(radius * 0.28, radius * 0.22, radius * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawGear(ctx, x, y, radius, angle, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    const teeth = 10;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const r = i % 2 === 0 ? radius : radius * 0.78;
      const a = (Math.PI * i) / teeth;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1b1108';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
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
