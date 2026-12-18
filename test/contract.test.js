import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setup } from './helpers.js';

const samples = JSON.parse(readFileSync(new URL('../data/sample_calls.json', import.meta.url), 'utf8'));
const GENERATED_IDS = { escalate_to_coach: ['task', 'task_id'], log_feedback: ['feedback', 'feedback_id'] };

const { http, reset, actionsLogPath } = setup();

beforeEach(() => reset());

for (const sample of samples) {
  test(`sample call: ${sample.tool}`, async () => {
    const res = await http.post(`/tools/${sample.tool}`).send(sample.request).expect(200);
    const expected = structuredClone(sample.response);
    const actual = structuredClone(res.body);
    const generated = GENERATED_IDS[sample.tool];
    if (generated) {
      const [key, idField] = generated;
      assert.equal(typeof actual.data[key][idField], 'string');
      delete actual.data[key][idField];
      delete expected.data[key][idField];
    }
    assert.deepEqual(actual, expected);
  });
}

test('GET /tools describes all eight tools with argument schemas', async () => {
  const res = await http.get('/tools').expect(200);
  const names = res.body.tools.map((t) => t.name);
  assert.deepEqual(names.sort(), [
    'escalate_to_coach', 'get_progress', 'get_roadmap', 'list_sessions',
    'list_students', 'log_feedback', 'reschedule_session', 'search_faqs',
  ]);
  for (const tool of res.body.tools) {
    assert.ok(tool.description.length > 150, `${tool.name} needs a useful description`);
    assert.equal(tool.input_schema.type, 'object');
    assert.equal(tool.input_schema.additionalProperties, false);
    for (const [arg, schema] of Object.entries(tool.input_schema.properties)) {
      assert.ok(schema.description, `${tool.name}.${arg} has no description`);
    }
  }
  assert.equal(res.body.now, '2026-12-21T10:00:00+05:30');
});

test('POST /reset answers ok', async () => {
  const res = await http.post('/reset').expect(200);
  assert.equal(res.body.ok, true);
});

test('actions survive a restart because the log is replayed on boot', async () => {
  await http
    .post('/tools/reschedule_session')
    .send({ caller_id: 'P014', role: 'parent', args: { session_id: 'S005', new_datetime: '2026-12-28T17:30:00+05:30' } })
    .expect(200);

  const restarted = request(createApp({ actionsLogPath }).app);
  const res = await restarted
    .post('/tools/list_sessions')
    .send({ caller_id: 'P014', role: 'parent', args: { student_id: 'ST014', status: 'upcoming' } });
  assert.equal(res.body.data.sessions.find((s) => s.session_id === 'S005').start, '2026-12-28T17:30:00+05:30');

  const res2 = await restarted
    .post('/tools/escalate_to_coach')
    .send({ caller_id: 'P014', role: 'parent', args: { reason: 'other', summary: 'x' } });
  assert.equal(res2.body.data.task.task_id, 'T-0001');
});
