import { audioConfig, playbackStates } from '../config.js';
import { EventBus } from '../core/EventBus.js';

/**
 * Owns Web Audio playback state and exposes analyser data for renderers.
 */
export class AudioEngine {
  constructor({ AudioContextCtor = window.AudioContext || window.webkitAudioContext } = {}) {
    if (!AudioContextCtor) {
      throw new Error('Web Audio API is not supported in this browser.');
    }

    this.AudioContextCtor = AudioContextCtor;
    this.events = new EventBus();
    this.state = playbackStates.IDLE;

    this.context = null;
    this.analyser = null;
    this.frequencyData = null;
    this.buffer = null;
    this.source = null;

    this.startedAt = 0;
    this.pausedAt = 0;
    this.playSessionId = 0;
  }

  async loadFile(file) {
    if (!file) {
      return;
    }

    this.#setState(playbackStates.LOADING);
    this.stop({ reset: true, emit: false });

    try {
      const context = await this.#ensureContext();
      const arrayBuffer = await file.arrayBuffer();
      const decodedBuffer = await context.decodeAudioData(arrayBuffer.slice(0));

      this.buffer = decodedBuffer;
      this.pausedAt = 0;
      this.#setState(playbackStates.READY, {
        fileName: file.name,
        duration: decodedBuffer.duration
      });
    } catch (error) {
      this.buffer = null;
      this.#setState(playbackStates.ERROR, { error });
      throw error;
    }
  }

  async play() {
    if (!this.buffer) {
      return;
    }

    const context = await this.#ensureContext();
    if (context.state === 'suspended') {
      await context.resume();
    }

    if (this.state === playbackStates.PLAYING) {
      return;
    }

    this.#disconnectSource();

    const offset = this.pausedAt % this.buffer.duration;
    const source = context.createBufferSource();
    const sessionId = this.playSessionId + 1;

    this.playSessionId = sessionId;
    this.source = source;
    this.startedAt = context.currentTime - offset;

    source.buffer = this.buffer;
    source.connect(this.analyser);
    source.connect(context.destination);
    source.onended = () => this.#handleEnded(sessionId);
    source.start(0, offset);

    this.#setState(playbackStates.PLAYING);
  }

  pause() {
    if (this.state !== playbackStates.PLAYING || !this.context) {
      return;
    }

    this.pausedAt = this.context.currentTime - this.startedAt;
    this.#disconnectSource();
    this.#setState(playbackStates.PAUSED);
  }

  stop({ reset = true, emit = true } = {}) {
    this.#disconnectSource();

    if (reset) {
      this.pausedAt = 0;
      this.startedAt = this.context?.currentTime ?? 0;
    }

    if (emit && this.buffer) {
      this.#setState(playbackStates.READY);
    }
  }

  togglePlayback() {
    if (this.state === playbackStates.PLAYING) {
      this.pause();
      return Promise.resolve();
    }

    return this.play();
  }

  getProgress() {
    if (!this.buffer) {
      return 0;
    }

    const elapsed =
      this.state === playbackStates.PLAYING && this.context
        ? this.context.currentTime - this.startedAt
        : this.pausedAt;

    return Math.min(Math.max(elapsed / this.buffer.duration, 0), 1);
  }

  getFrequencyData() {
    if (!this.analyser || !this.frequencyData) {
      return null;
    }

    this.analyser.getByteFrequencyData(this.frequencyData);
    return this.frequencyData;
  }

  getDuration() {
    return this.buffer?.duration ?? 0;
  }

  dispose() {
    this.#disconnectSource();
    this.context?.close();
    this.context = null;
    this.analyser = null;
    this.frequencyData = null;
    this.buffer = null;
    this.#setState(playbackStates.IDLE);
  }

  async #ensureContext() {
    if (!this.context) {
      this.context = new this.AudioContextCtor();
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = audioConfig.fftSize;
      this.analyser.smoothingTimeConstant = audioConfig.smoothingTimeConstant;
      this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);
    }

    return this.context;
  }

  #disconnectSource() {
    if (!this.source) {
      return;
    }

    const source = this.source;
    this.source = null;
    source.onended = null;

    try {
      source.stop();
    } catch {
      // Already ended or not started; both are safe during cleanup.
    }

    source.disconnect();
  }

  #handleEnded(sessionId) {
    if (sessionId !== this.playSessionId) {
      return;
    }

    this.source?.disconnect();
    this.source = null;
    this.pausedAt = 0;
    this.#setState(playbackStates.ENDED);
  }

  #setState(state, detail = {}) {
    this.state = state;
    this.events.emit('statechange', { state, ...detail });
  }
}
