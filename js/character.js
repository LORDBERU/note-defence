/**
 * Stylized 2D Musician character with an electric guitar.
 * Supports: idle, blocking, damage, victory, defeated animations.
 */
export class Musician {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.state = 'idle'; // idle | playing | blocking | blocking_front | blocking_rear | jumping | damage | victory | defeated
    this.stateTimer = 0;
    this.animTime = 0;
    this.shieldColor = '#38e8ff';
  }

  setState(nextState, duration = 0, shieldColor = null) {
    if (this.state === 'victory' || this.state === 'defeated') {
      if (nextState !== 'idle' && nextState !== 'victory' && nextState !== 'defeated') return;
    }
    this.state = nextState;
    this.stateTimer = duration;
    if (shieldColor) this.shieldColor = shieldColor;
  }

  update(dt) {
    this.animTime += dt;
    if (this.stateTimer > 0) {
      this.stateTimer -= dt;
      if (
        this.stateTimer <= 0 &&
        (this.state === 'blocking' ||
          this.state === 'blocking_front' ||
          this.state === 'blocking_rear' ||
          this.state === 'jumping' ||
          this.state === 'damage')
      ) {
        this.state = 'idle';
      }
    }
  }

  draw(ctx, beatPulse = 0, accent = '#38e8ff') {
    const t = this.animTime;
    let offsetX = 0;
    let offsetY = 0;
    let bodyTilt = 0;
    let guitarAngle = -0.35;
    let alpha = 1;
    let damageFlash = 0;

    if (this.state === 'idle' || this.state === 'playing') {
      offsetY = Math.sin(t * 3.2) * 3.5 - beatPulse * 5;
      bodyTilt = Math.sin(t * 2.1) * 0.035;
      guitarAngle = -0.35 + Math.sin(t * 3.2) * 0.06;
    } else if (this.state === 'blocking' || this.state === 'blocking_front') {
      offsetX = 7;
      offsetY = -beatPulse * 3;
      bodyTilt = 0.1;
      guitarAngle = -0.05;
    } else if (this.state === 'blocking_rear') {
      offsetX = -7;
      offsetY = -beatPulse * 3;
      bodyTilt = -0.1;
      guitarAngle = -0.55;
    } else if (this.state === 'jumping') {
      offsetY = -28;
      bodyTilt = 0.08;
      guitarAngle = -0.9;
    } else if (this.state === 'damage') {
      offsetX = -10 + Math.sin(t * 50) * 5;
      offsetY = 3;
      bodyTilt = -0.22;
      guitarAngle = -0.65;
      damageFlash = 0.65;
    } else if (this.state === 'victory') {
      offsetY = -Math.abs(Math.sin(t * 6.5)) * 18;
      bodyTilt = Math.sin(t * 4) * 0.06;
      guitarAngle = -1.25 + Math.sin(t * 6) * 0.1;
    } else if (this.state === 'defeated') {
      offsetY = 26;
      bodyTilt = -0.38;
      guitarAngle = 0.7;
      alpha = 0.72;
    }

    ctx.save();
    ctx.translate(this.x + offsetX, this.y + offsetY);
    ctx.globalAlpha = alpha;

    // Ground glow shadow
    ctx.save();
    ctx.fillStyle = this.state === 'damage' ? 'rgba(255,79,109,0.28)' : `${accent}33`;
    ctx.beginPath();
    ctx.ellipse(0, 62 - offsetY * 0.6, 38, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Flowing scarf behind musician
    const scarfWave = Math.sin(t * 5) * (this.state === 'defeated' ? 2 : 7);
    ctx.save();
    ctx.fillStyle = this.state === 'damage' ? '#ff4f6d' : '#ff4fa3';
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.quadraticCurveTo(-30, -14 + scarfWave, -48, -2 - scarfWave * 0.6);
    ctx.quadraticCurveTo(-32, 6 + scarfWave * 0.4, -4, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Apply body tilt around feet
    ctx.rotate(bodyTilt);

    // Legs
    ctx.strokeStyle = '#1d2445';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 22);
    ctx.lineTo(this.state === 'defeated' ? -24 : -16, 56);
    ctx.moveTo(10, 22);
    ctx.lineTo(this.state === 'blocking' ? 24 : 15, 56);
    ctx.stroke();

    // Boots highlight
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath();
    ctx.ellipse(this.state === 'defeated' ? -24 : -14, 58, 9, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(this.state === 'blocking' ? 26 : 17, 58, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jacket / torso
    ctx.fillStyle = damageFlash > 0 ? '#ff4f6d' : '#252d5c';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-20, -22, 40, 48, 12);
    ctx.fill();
    ctx.stroke();

    // Jacket neon stripe
    ctx.fillStyle = '#38e8ff';
    ctx.fillRect(-4, -18, 8, 38);

    // Head
    ctx.fillStyle = '#f5d0b5';
    ctx.beginPath();
    ctx.arc(0, -40, 17, 0, Math.PI * 2);
    ctx.fill();

    // Stylish hair / visor
    ctx.fillStyle = '#181c3a';
    ctx.beginPath();
    ctx.arc(-2, -45, 18, Math.PI, Math.PI * 2);
    ctx.lineTo(18, -40);
    ctx.quadraticCurveTo(2, -52, -20, -39);
    ctx.closePath();
    ctx.fill();

    // Neon sunglasses / visor
    ctx.fillStyle = this.state === 'damage' ? '#ff4f6d' : '#38e8ff';
    ctx.beginPath();
    ctx.roundRect(1, -44, 15, 6, 3);
    ctx.fill();

    // Guitar
    ctx.save();
    ctx.translate(4, 2);
    ctx.rotate(guitarAngle);

    // Neck
    ctx.fillStyle = '#3a2d4d';
    ctx.fillRect(10, -4, 56, 8);
    // Headstock
    ctx.fillStyle = '#ff4fa3';
    ctx.beginPath();
    ctx.roundRect(64, -7, 16, 14, 3);
    ctx.fill();

    // Body
    ctx.fillStyle = damageFlash > 0 ? '#ff99aa' : '#ff4fa3';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 22, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pickguard / glow core
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    // Strings shimmer
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(64, -2);
    ctx.moveTo(-12, 2);
    ctx.lineTo(64, 2);
    ctx.stroke();

    ctx.restore();

    // Blocking shield arc (separate front vs rear)
    if (this.state === 'blocking' || this.state === 'blocking_front') {
      ctx.save();
      ctx.strokeStyle = this.shieldColor;
      ctx.shadowColor = this.shieldColor;
      ctx.shadowBlur = 20;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(30, -4, 58, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.stroke();
      ctx.restore();
    } else if (this.state === 'blocking_rear') {
      ctx.save();
      ctx.strokeStyle = '#ffbe3d';
      ctx.shadowColor = '#ffbe3d';
      ctx.shadowBlur = 20;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(-30, -4, 58, Math.PI * 0.56, Math.PI * 1.44);
      ctx.stroke();
      ctx.restore();
    }

    // Victory sparkles
    if (this.state === 'victory') {
      ctx.fillStyle = '#f7ff58';
      for (let i = 0; i < 4; i++) {
        const a = t * 4 + (Math.PI * 2 * i) / 4;
        const sx = Math.cos(a) * 44;
        const sy = -24 + Math.sin(a) * 28;
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
