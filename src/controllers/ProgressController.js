export class ProgressController {
  constructor(progressCircle, progressProvider) {
    this.progressCircle = progressCircle;
    this.progressProvider = progressProvider;
    this.animationFrame = 0;
    this.isRunning = false;
    this.length = 0;

    this.reset();
  }

  start() {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.#tick();
  }

  stop() {
    this.isRunning = false;
    cancelAnimationFrame(this.animationFrame);
    this.render();
  }

  reset() {
    const radius = Number(this.progressCircle.getAttribute('r'));
    this.length = 2 * Math.PI * radius;
    this.progressCircle.style.strokeDasharray = `${this.length}`;
    this.progressCircle.style.strokeDashoffset = `${this.length}`;
  }

  render() {
    const progress = this.progressProvider();
    this.progressCircle.style.strokeDashoffset = `${this.length - this.length * progress}`;
  }

  #tick() {
    if (!this.isRunning) {
      return;
    }

    this.render();
    this.animationFrame = requestAnimationFrame(() => this.#tick());
  }
}
