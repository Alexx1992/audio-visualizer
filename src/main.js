import { AppController } from './controllers/AppController.js';

const app = new AppController(document);
app.start();

window.audioVisualizer = app;
