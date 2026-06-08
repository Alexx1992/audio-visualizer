import { AudioEngine } from '../audio/AudioEngine.js';
import { playbackStates } from '../config.js';
import { ProgressController } from './ProgressController.js';
import { VisualizerRenderer } from '../renderers/VisualizerRenderer.js';

export class AppController {
  constructor(rootDocument, { audioEngine } = {}) {
    this.document = rootDocument;
    this.audioEngine = audioEngine ?? new AudioEngine();
    this.elements = this.#queryElements();
    this.visualizer = new VisualizerRenderer(this.elements.canvas);
    this.progress = new ProgressController(this.elements.progressCircle, () =>
      this.audioEngine.getProgress()
    );
  }

  start() {
    this.elements.addButton.addEventListener('click', () => this.elements.fileInput.click());
    this.elements.fileInput.addEventListener('change', (event) => this.#handleFileChange(event));
    this.elements.playButton.addEventListener('click', () => this.#handlePlayClick());

    this.audioEngine.events.on('statechange', (event) => this.#renderState(event.detail));
    this.#renderState({ state: this.audioEngine.state });
  }

  async #handleFileChange(event) {
    const [file] = event.target.files;

    if (!file) {
      return;
    }

    try {
      await this.audioEngine.loadFile(file);
      this.visualizer.drawIdle();
      this.progress.reset();
      this.progress.render();
    } catch (error) {
      this.#showError(error);
    } finally {
      event.target.value = '';
    }
  }

  async #handlePlayClick() {
    try {
      await this.audioEngine.togglePlayback();
    } catch (error) {
      this.#showError(error);
    }
  }

  #renderState({ state }) {
    this.elements.shell.dataset.state = state;
    this.elements.playButton.disabled = ![
      playbackStates.READY,
      playbackStates.PLAYING,
      playbackStates.PAUSED,
      playbackStates.ENDED
    ].includes(state);

    this.elements.playButton.setAttribute(
      'aria-label',
      state === playbackStates.PLAYING ? 'Pause audio' : 'Play audio'
    );

    if (state === playbackStates.PLAYING) {
      this.visualizer.start(() => this.audioEngine.getFrequencyData());
      this.progress.start();
      return;
    }

    this.visualizer.stop({ clear: state === playbackStates.IDLE });
    this.progress.stop();

    if (state === playbackStates.ENDED) {
      this.progress.reset();
      this.visualizer.drawIdle();
    }
  }

  #showError(error) {
    this.elements.statusMessage.textContent =
      error instanceof Error ? error.message : 'Could not load this audio file.';
  }

  #queryElements() {
    return {
      shell: this.document.querySelector('.app-shell'),
      fileInput: this.document.querySelector('#add-file'),
      addButton: this.document.querySelector('#add'),
      playButton: this.document.querySelector('#controller'),
      canvas: this.document.querySelector('#visualizer'),
      progressCircle: this.document.querySelector('.progress circle'),
      statusMessage: this.document.querySelector('#status-message')
    };
  }
}
