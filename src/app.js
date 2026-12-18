import express from 'express';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { createStore } from './models/store.js';
import { router } from './routes/index.js';

export function createApp(options = {}) {
  const store = createStore(options);
  const app = express();
  app.locals.store = store;

  app.use(express.json({ limit: '100kb' }));
  app.use(router);
  app.use(notFound);
  app.use(errorHandler);

  return { app, store };
}
