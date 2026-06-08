import { visualizerConfig } from '../config.js';

/**
 * Canvas 2D renderer for the original bar visualizer look.
 */
export class VisualizerRenderer {
  constructor(canvas, config = visualizerConfig) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.config = config;
    this.animationFrame = 0;
    this.frequencyProvider = () => null;
    this.isRunning = false;
    this.size = { width: 0, height: 0, dpr: 1 };

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);
    this.resize();
    this.drawIdle();
  }

  start(frequencyProvider) {
    this.frequencyProvider = frequencyProvider;

    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.#tick();
  }

  stop({ clear = false } = {}) {
    this.isRunning = false;
    cancelAnimationFrame(this.animationFrame);

    if (clear) {
      this.clear();
      return;
    }

    this.drawIdle();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.max(window.devicePixelRatio || 1, 1);
    const width = Math.round(rect.width * dpr);
    const height = Math.round(rect.height * dpr);

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    this.size = { width: rect.width, height: rect.height, dpr };
    this.context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  clear() {
    this.context.clearRect(0, 0, this.size.width, this.size.height);
  }

  drawIdle() {
    const layout = this.calculateLayout(this.size.width);
    const data = new Uint8Array(layout.barCount);

    for (let index = 0; index < data.length; index += 1) {
      const wave = Math.sin((index + this.config.idleSeed) * 0.27) * 22;
      const ripple = Math.sin(index * 0.09) * 16;
      data[index] = Math.max(12, 58 + wave + ripple);
    }

    this.#drawBars(data, this.config.idleBarColor);
  }

  calculateLayout(width) {
    const stride = this.config.barWidth + this.config.barGap;
    const barCount = Math.max(1, Math.floor(width / stride));
    const contentWidth = barCount * stride - this.config.barGap;
    const startX = Math.max((width - contentWidth) / 2, 0);

    return { stride, barCount, contentWidth, startX };
  }

  destroy() {
    this.stop({ clear: true });
    this.resizeObserver.disconnect();
  }

  #tick() {
    if (!this.isRunning) {
      return;
    }

    this.resize();
    this.#drawBars(this.frequencyProvider(), this.config.barColor);
    this.animationFrame = requestAnimationFrame(() => this.#tick());
  }

  #drawBars(frequencyData, color) {
    this.clear();

    if (!frequencyData) {
      return;
    }

    const { barWidth, maxBarHeight, baselineRatio, reflectionGap, reflectionOpacity } = this.config;
    const layout = this.calculateLayout(this.size.width);
    const baselineY = Math.round(this.size.height * baselineRatio);

    this.context.fillStyle = color;

    for (let index = 0; index < layout.barCount; index += 1) {
      const sourceIndex = Math.floor((index / layout.barCount) * frequencyData.length);
      const value = frequencyData[sourceIndex] ?? 0;
      const height = Math.max(2, (value / 255) * maxBarHeight);
      const x = layout.startX + index * layout.stride;
      const y = baselineY - height;

      this.context.fillRect(x, y, barWidth, height);

      const gradient = this.context.createLinearGradient(
        0,
        baselineY + reflectionGap,
        0,
        baselineY + reflectionGap + height
      );
      gradient.addColorStop(0, `rgba(255, 255, 255, ${reflectionOpacity})`);
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      this.context.fillStyle = gradient;
      this.context.fillRect(x, baselineY + reflectionGap, barWidth, height);
      this.context.fillStyle = color;
    }
  }
}
