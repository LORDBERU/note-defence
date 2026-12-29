export class NoteEntity {
  constructor(id, lane, hitTime, travelTime, color, side = 'right') {
    this.id = id;
    this.lane = lane;
    this.hitTime = hitTime;
    this.travelTime = travelTime;
    this.color = color;
    this.side = side; // 'right' (front) | 'left' (back)
    this.x = 0;
    this.y = 0;
    this.radius = 18;
    this.alive = true;
    this.resolved = false;
  }
}

export class Particle {
  constructor(x, y, vx, vy, life, size, color) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }
}

export class Shockwave {
  constructor(x, y, maxRadius, color) {
    this.x = x;
    this.y = y;
    this.radius = 12;
    this.maxRadius = maxRadius;
    this.color = color;
    this.life = 0.35;
    this.maxLife = 0.35;
  }

  update(dt) {
    this.life -= dt;
    const progress = 1 - Math.max(0, this.life / this.maxLife);
    this.radius = 12 + (this.maxRadius - 12) * progress;
  }
}

export class FloatingText {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 0.65;
    this.maxLife = 0.65;
  }

  update(dt) {
    this.y -= 48 * dt;
    this.life -= dt;
  }
}
