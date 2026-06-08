# Repository Guidelines

## Project Overview

This is a Vite-based native JavaScript rewrite of the Audio Visualizer project. It uses ES modules, the Web Audio API for playback and frequency data, Canvas 2D for rendering, Vitest/jsdom for unit tests, and Playwright for end-to-end checks.

The worktree may already contain user changes from the rewrite. Do not revert, restore, or remove existing changes unless the user explicitly asks for that.

## Common Commands

- `npm run dev` starts the local Vite server on `127.0.0.1:5173`.
- `npm run lint` runs ESLint.
- `npm run test` runs Vitest unit tests in jsdom.
- `npm run build` creates the production build.
- `npm run test:e2e` runs Playwright tests; the config starts/reuses the Vite dev server.
- `npm run format` runs Prettier across the project. Use it only when a whole-project format pass is intentional.

For documentation-only changes, tests are usually not required. For code changes, prefer at least `npm run lint`, `npm run test`, and `npm run build`; add `npm run test:e2e` for UI, canvas, playback, or responsive behavior changes.

## Architecture Notes

- `src/audio/AudioEngine.js` owns Web Audio setup, decoded buffers, playback state transitions, progress calculation, and analyser frequency data.
- `src/renderers/VisualizerRenderer.js` owns Canvas 2D drawing, idle bars, resize handling, device-pixel-ratio scaling, and animation-frame lifecycle.
- `src/controllers/AppController.js` connects DOM controls, file input, playback events, progress ring, and renderer behavior.
- `src/controllers/ProgressController.js` renders the circular playback progress indicator.
- `src/core/EventBus.js` wraps `EventTarget` for typed state-change style events.
- `src/config.js` is the source of truth for playback states plus audio and visualizer constants.

Keep these boundaries intact: audio code should not manipulate DOM, renderer code should not own playback state, and the controller should coordinate rather than duplicate engine or renderer logic.

## Change Guidelines

- Do not reintroduce the old deleted `js/` files, SVG control assets, Howler files, or ID3 scripts unless the user explicitly requests legacy restoration.
- Preserve the playback state machine in `playbackStates`; update tests when adding or changing states.
- Avoid layering multiple active audio sources. `AudioEngine` should disconnect/stop the previous source before starting a new one.
- Keep accessibility behavior intact: preserve meaningful `aria-label` values, `role="status"`, `role="alert"`, and the `.sr-only` pattern.
- For canvas work, account for `ResizeObserver`, DPR scaling via `setTransform`, mobile viewports, and `prefers-reduced-motion`.
- Keep the original visual character unless the user asks for a redesign.
- Use existing native browser APIs and small focused modules; avoid adding dependencies for behavior the project already implements simply.

## Testing Expectations

- Unit-test audio state transitions and renderer layout/math in `tests/unit`.
- E2E-test shell loading, console errors, responsive canvas presence, and user-visible playback controls in `tests/e2e`.
- When changing `VisualizerRenderer`, include coverage for layout calculations or verify with Playwright screenshots if visual behavior changes.
- When changing `AudioEngine`, cover load/play/pause/resume/end/error paths and ensure stale `onended` callbacks cannot change current state.
