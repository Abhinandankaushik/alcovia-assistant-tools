import express from 'express';
import { invalidRequest, notFound, toErrorResponse } from './utils/errors.js';
import { listTools, runTool } from './runner.js';
import { createStore } from './models/store.js';
import { toIST } from './utils/time.js';

export function createApp(options = {}) {
  const store = createStore(options);
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (req, res) => {
    res.json({ service: 'alcovia-assistant-tools', status: 'ok' });
  });

  app.get('/tools', (req, res) => {
    res.json({ now: toIST(store.data.now), timezone: store.data.timezone, tools: listTools() });
  });

  app.post('/tools/:name', (req, res) => {
    res.json(runTool(store, req.params.name, req.body));
  });

  app.post('/reset', (req, res) => {
    store.reset();
    res.json({ ok: true, data: { reset: true } });
  });

  app.use((req, res) => {
    res.status(404).json(toErrorResponse(notFound(`No route ${req.method} ${req.path}.`)));
  });

  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json(toErrorResponse(invalidRequest('Body is not valid JSON.')));
    }
    console.error(err);
    res.status(500).json(toErrorResponse(invalidRequest('Unexpected server error. Do not retry the same call.')));
  });

  return { app, store };
}
