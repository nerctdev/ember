const COLORS = {
  bright: [255, 122, 34],
  mid: [212, 84, 30],
  dim: [138, 58, 18],
  glow: [255, 122, 34],
  bg: [26, 20, 16],
};

export class Ember {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
    this.breathPhase = 0; // 0-1 within current breath cycle
    this.currentSize = 0.3;
    this.targetSize = 0.3;
    this.particles = [];
    this.sparks = [];
    this.smokeParticles = [];
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.canvas.width = w * this.dpr;
    this.canvas.height = h * this.dpr;
    this.width = w;
    this.height = h;
    this.ctx.scale(this.dpr, this.dpr);
  }

  setBreathPhase(phase) {
    this.breathPhase = Math.max(0, Math.min(1, phase));
    // Map phase to size: 0=inhale start (small), 0.5=full inhale (big), 1=exhale complete (small)
    const inhaleProgress = this.breathPhase <= 0.5 ? this.breathPhase * 2 : 1 - (this.breathPhase - 0.5) * 2;
    this.targetSize = 0.2 + inhaleProgress * 0.35;
  }

  update(dt) {
    this.time += dt;
    // Smooth size transition
    this.currentSize += (this.targetSize - this.currentSize) * dt * 4;

    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt * 0.8;
      s.vy -= 0.3 * dt; // rise
      s.vx += (Math.random() - 0.5) * 0.5 * dt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
      }
    }

    // Update smoke
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const s = this.smokeParticles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt * 0.15;
      s.size += dt * 2;
      s.vy -= 0.15 * dt;
      s.vx += (Math.random() - 0.5) * 0.3 * dt;
      if (s.life <= 0) {
        this.smokeParticles.splice(i, 1);
      }
    }

    // Spawn new sparks
    if (Math.random() < dt * 3) {
      this.sparks.push({
        x: (Math.random() - 0.5) * 30,
        y: -10 - Math.random() * 20,
        vx: (Math.random() - 0.5) * 15,
        vy: -20 - Math.random() * 30,
        life: 1 + Math.random() * 2,
        size: 1 + Math.random() * 2.5,
      });
    }

    // Spawn smoke
    if (Math.random() < dt * 1.5) {
      this.smokeParticles.push({
        x: (Math.random() - 0.5) * 60,
        y: -5,
        vx: (Math.random() - 0.5) * 8,
        vy: -5 - Math.random() * 10,
        life: 3 + Math.random() * 4,
        size: 5 + Math.random() * 15,
      });
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w / 2;
    const cy = h / 2;

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Calculate ember radius based on viewport
    const maxR = Math.min(w, h) * 0.22;
    const r = maxR * this.currentSize;

    // Size-based color interpolation
    const sizeRatio = (this.currentSize - 0.2) / 0.35; // 0=small(dim), 1=big(bright)
    const cr = COLORS.bright[0] * sizeRatio + COLORS.dim[0] * (1 - sizeRatio);
    const cg = COLORS.bright[1] * sizeRatio + COLORS.dim[1] * (1 - sizeRatio);
    const cb = COLORS.bright[2] * sizeRatio + COLORS.dim[2] * (1 - sizeRatio);

    // Draw ambient glow
    const glowR = r * 4;
    const gradient = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, glowR);
    gradient.addColorStop(0, `rgba(${cr|0}, ${cg|0}, ${cb|0}, 0.15)`);
    gradient.addColorStop(0.4, `rgba(${cr|0}, ${cg|0}, ${cb|0}, 0.06)`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Draw smoke particles
    for (const s of this.smokeParticles) {
      const alpha = s.life / 7 * 0.15;
      const sx = cx + s.x;
      const sy = cy + s.y;
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.size);
      grad.addColorStop(0, `rgba(80, 60, 40, ${alpha * 0.5})`);
      grad.addColorStop(1, `rgba(40, 30, 20, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw sparks
    for (const s of this.sparks) {
      const alpha = Math.min(1, s.life * 1.5);
      const sx = cx + s.x;
      const sy = cy + s.y;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size * (0.5 + Math.random() * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, ${180 + Math.random() * 75}, ${50 + Math.random() * 50}, ${alpha})`;
      ctx.fill();
    }

    // Draw outer glow
    const outerGrad = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 2);
    outerGrad.addColorStop(0, `rgba(${cr|0}, ${cg|0}, ${cb|0}, 0.3)`);
    outerGrad.addColorStop(0.5, `rgba(${cr|0}, ${cg|0}, ${cb|0}, 0.1)`);
    outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2, 0, Math.PI * 2);
    ctx.fill();

    // Draw ember body — organic rough circle
    const segments = 48;
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const noise = 1 + Math.sin(angle * 5 + this.time * 2) * 0.04
                    + Math.sin(angle * 3 + this.time * 1.5) * 0.03
                    + Math.sin(angle * 7 + this.time * 3) * 0.02;
      const pr = r * noise;
      const px = cx + Math.cos(angle) * pr;
      const py = cy + Math.sin(angle) * pr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    // Fill ember
    const emberGrad = ctx.createRadialGradient(
      cx - r * 0.2, cy - r * 0.2, 0,
      cx, cy, r
    );
    emberGrad.addColorStop(0, `rgba(255, ${200 + sizeRatio * 55}, ${80 + sizeRatio * 50}, 0.95)`);
    emberGrad.addColorStop(0.3, `rgba(${cr|0}, ${cg|0}, ${cb|0}, 0.9)`);
    emberGrad.addColorStop(0.7, `rgba(${Math.max(0, cr-40)|0}, ${Math.max(0, cg-30)|0}, ${Math.max(0, cb-10)|0}, 0.8)`);
    emberGrad.addColorStop(1, `rgba(${Math.max(0, cr-80)|0}, ${Math.max(0, cg-50)|0}, ${Math.max(0, cb-20)|0}, 0.4)`);
    ctx.fillStyle = emberGrad;
    ctx.fill();

    // Draw cracks/veins on ember surface
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 6; i++) {
      const crackAngle = Math.random() * Math.PI * 2;
      const crackLen = r * (0.2 + Math.random() * 0.5);
      const startR = r * (0.2 + Math.random() * 0.3);
      const sx2 = cx + Math.cos(crackAngle) * startR;
      const sy2 = cy + Math.sin(crackAngle) * startR;
      ctx.beginPath();
      ctx.moveTo(sx2, sy2);
      for (let j = 0; j < 4; j++) {
        const a = crackAngle + (Math.random() - 0.5) * 0.8;
        const l = crackLen * (j + 1) / 4;
        ctx.lineTo(
          sx2 + Math.cos(a) * l + (Math.random() - 0.5) * r * 0.1,
          sy2 + Math.sin(a) * l + (Math.random() - 0.5) * r * 0.1
        );
      }
      ctx.strokeStyle = `rgba(180, 80, 20, ${0.1 + Math.random() * 0.15})`;
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.stroke();
    }
    ctx.restore();

    // Hot core
    const coreR = r * (0.2 + sizeRatio * 0.2);
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
    coreGrad.addColorStop(0, `rgba(255, 230, 180, 0.8)`);
    coreGrad.addColorStop(0.5, `rgba(255, 200, 100, 0.4)`);
    coreGrad.addColorStop(1, 'rgba(255, 200, 100, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
  }
}
