import { describe, expect, it, vi } from 'vitest';
import { AudioEngine } from '../../src/audio/AudioEngine.js';
import { playbackStates } from '../../src/config.js';

class FakeSource {
  constructor() {
    this.onended = null;
    this.buffer = null;
    this.stopped = false;
  }

  connect() {}

  disconnect() {}

  start() {}

  stop() {
    this.stopped = true;
  }
}

class FakeAnalyser {
  constructor() {
    this.frequencyBinCount = 1024;
    this.fftSize = 2048;
    this.smoothingTimeConstant = 0;
  }

  getByteFrequencyData(data) {
    data.fill(128);
  }
}

class FakeAudioContext {
  constructor() {
    this.currentTime = 0;
    this.destination = {};
    this.state = 'running';
    this.sources = [];
  }

  createAnalyser() {
    return new FakeAnalyser();
  }

  createBufferSource() {
    const source = new FakeSource();
    this.sources.push(source);
    return source;
  }

  decodeAudioData() {
    return Promise.resolve({ duration: 10 });
  }

  resume() {
    this.state = 'running';
    return Promise.resolve();
  }

  close() {
    return Promise.resolve();
  }
}

describe('AudioEngine', () => {
  it('moves through load, play, pause, and resume without layering active sources', async () => {
    const engine = new AudioEngine({ AudioContextCtor: FakeAudioContext });
    const file = new File([new Uint8Array([1, 2, 3])], 'track.mp3', { type: 'audio/mpeg' });

    await engine.loadFile(file);
    expect(engine.state).toBe(playbackStates.READY);

    await engine.play();
    expect(engine.state).toBe(playbackStates.PLAYING);
    expect(engine.context.sources).toHaveLength(1);

    engine.context.currentTime = 3;
    engine.pause();
    expect(engine.state).toBe(playbackStates.PAUSED);
    expect(engine.getProgress()).toBeCloseTo(0.3);

    await engine.play();
    expect(engine.state).toBe(playbackStates.PLAYING);
    expect(engine.context.sources).toHaveLength(2);
    expect(engine.context.sources[0].stopped).toBe(true);
  });

  it('emits error state when decoding fails', async () => {
    class FailingContext extends FakeAudioContext {
      decodeAudioData() {
        return Promise.reject(new Error('bad audio'));
      }
    }

    const engine = new AudioEngine({ AudioContextCtor: FailingContext });
    const errorSpy = vi.fn();
    engine.events.on('statechange', (event) => errorSpy(event.detail.state));

    await expect(
      engine.loadFile(new File([new Uint8Array([1])], 'bad.mp3', { type: 'audio/mpeg' }))
    ).rejects.toThrow('bad audio');

    expect(engine.state).toBe(playbackStates.ERROR);
    expect(errorSpy).toHaveBeenCalledWith(playbackStates.ERROR);
  });
});
