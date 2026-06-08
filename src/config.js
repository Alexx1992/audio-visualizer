export const playbackStates = Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  READY: 'ready',
  PLAYING: 'playing',
  PAUSED: 'paused',
  ENDED: 'ended',
  ERROR: 'error'
});

export const audioConfig = Object.freeze({
  fftSize: 2048,
  smoothingTimeConstant: 0.82
});

export const visualizerConfig = Object.freeze({
  barWidth: 2,
  barGap: 3,
  maxBarHeight: 130,
  baselineRatio: 0.72,
  reflectionGap: 2,
  reflectionOpacity: 0.45,
  barColor: 'rgba(255, 255, 255, 0.3)',
  idleBarColor: 'rgba(255, 255, 255, 0.12)',
  idleSeed: 22
});
