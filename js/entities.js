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
