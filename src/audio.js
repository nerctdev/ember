export class FireCrackle {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.gainNode = null;
    this.nodes = [];
  }

  start() {
    if (this.isPlaying) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = 0.12;
      this.gainNode.connect(this.ctx.destination);

      // Create multiple crackle oscillators
      for (let i = 0; i < 4; i++) {
        this._createCrackle(i * 0.15);
      }

      this.isPlaying = true;
    } catch (e) {
      console.warn('Audio not available:', e);
    }
  }

  _createCrackle(delay) {
    const now = this.ctx.currentTime + delay;

    const crackle = () => {
      if (!this.isPlaying) return;

      const duration = 0.05 + Math.random() * 0.15;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.value = 200 + Math.random() * 2000;

      filter.type = 'bandpass';
      filter.frequency.value = 300 + Math.random() * 3000;
      filter.Q.value = 1 + Math.random() * 3;

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.3 + Math.random() * 0.7, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.gainNode);

      osc.start(now);
      osc.stop(now + duration + 0.01);

      // Schedule next crackle
      const nextDelay = 0.1 + Math.random() * 0.5;
      setTimeout(crackle, nextDelay * 1000);
    };

    // Initial delay
    setTimeout(crackle, delay * 1000);
  }

  stop() {
    this.isPlaying = false;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }
}
