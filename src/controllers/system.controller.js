import { tools } from '../tools/index.js';
import { toIST } from '../utils/time.js';

export function health(req, res) {
  res.json({ service: 'alcovia-assistant-tools', status: 'ok' });
}

export function listTools(req, res) {
  const { data } = req.app.locals.store;
  res.json({
    now: toIST(data.now),
    timezone: data.timezone,
    tools: tools.map(({ name, description, inputSchema }) => ({ name, description, input_schema: inputSchema })),
  });
}

export function reset(req, res) {
  req.app.locals.store.reset();
  res.json({ ok: true, data: { reset: true } });
}
