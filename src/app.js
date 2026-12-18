import express from 'express';
import { invalidRequest, notFound, toErrorResponse } from './errors.js';

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (req, res) => {
    res.json({ service: 'alcovia-assistant-tools', status: 'ok' });
  });

  app.get('/tools', (req, res) => {
    res.json({ tools: [] });
  });

  app.post('/tools/:name', (req, res) => {
    res.json(toErrorResponse(notFound(`Unknown tool "${req.params.name}". Call GET /tools for the list.`)));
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

  return { app };
}
