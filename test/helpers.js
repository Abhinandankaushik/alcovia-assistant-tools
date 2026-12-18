import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { createApp } from '../src/app.js';

export function setup() {
  const actionsLogPath = join(mkdtempSync(join(tmpdir(), 'alcovia-')), 'actions_log.jsonl');
  const { app } = createApp({ actionsLogPath });
  const http = request(app);

  async function call(tool, callerId, role, args = {}) {
    const res = await http.post(`/tools/${tool}`).send({ caller_id: callerId, role, args });
    return res.body;
  }

  const reset = () => http.post('/reset').expect(200);

  return { http, call, reset, actionsLogPath };
}

export function expectError(body, code) {
  if (body.ok !== false || body.error?.code !== code) {
    throw new Error(`expected error "${code}", got ${JSON.stringify(body)}`);
  }
  if (typeof body.error.message !== 'string' || !body.error.message) {
    throw new Error('error message must be a non-empty string');
  }
}

export function expectOk(body) {
  if (body.ok !== true) throw new Error(`expected ok, got ${JSON.stringify(body)}`);
  return body.data;
}
