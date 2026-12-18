import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expectError, expectOk, setup } from './helpers.js';

const { call, reset, actionsLogPath } = setup();

const loggedActions = () =>
  readFileSync(actionsLogPath, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));

beforeEach(() => reset());

test('escalation goes to the student coach and is logged', async () => {
  const { task } = expectOk(
    await call('escalate_to_coach', 'P009', 'parent', {
      student_id: 'ST009',
      reason: 'mentor_change',
      summary: 'Parent wants a different mentor; current timings clash with football practice.',
    }),
  );
  const { task_id: taskId, ...rest } = task;
  assert.deepEqual(rest, { student_id: 'ST009', coach_id: 'C02', reason: 'mentor_change' });
  assert.match(taskId, /\S/);
  const [action] = loggedActions();
  assert.equal(action.type, 'escalate_to_coach');
  assert.equal(action.coach_id, 'C02');
  assert.equal(action.task_id, task.task_id);
});

test('task ids are unique and restart after reset', async () => {
  const args = { student_id: 'ST001', reason: 'other', summary: 'Needs a call back.' };
  const first = expectOk(await call('escalate_to_coach', 'ST001', 'teen', args)).task.task_id;
  const second = expectOk(await call('escalate_to_coach', 'ST001', 'teen', args)).task.task_id;
  assert.notEqual(first, second);
  await reset();
  assert.equal(expectOk(await call('escalate_to_coach', 'ST001', 'teen', args)).task.task_id, first);
});

test('reason is normalised to snake_case', async () => {
  const { task } = expectOk(
    await call('escalate_to_coach', 'ST001', 'teen', { reason: 'Schedule Issue', summary: 'Exams next week.' }),
  );
  assert.equal(task.reason, 'schedule_issue');
});

test('cannot escalate for a student outside your family', async () => {
  expectError(
    await call('escalate_to_coach', 'P001', 'parent', { student_id: 'ST009', reason: 'complaint', summary: 'x' }),
    'forbidden',
  );
  assert.deepEqual(loggedActions(), []);
});

test('coaches cannot escalate to a coach', async () => {
  expectError(
    await call('escalate_to_coach', 'C01', 'coach', { student_id: 'ST001', reason: 'other', summary: 'x' }),
    'forbidden',
  );
});

test('a coach id cannot be injected as an argument', async () => {
  expectError(
    await call('escalate_to_coach', 'P001', 'parent', { student_id: 'ST001', coach_id: 'C03', reason: 'other', summary: 'x' }),
    'invalid_request',
  );
});

test('blank summary or malformed reason is refused and not logged', async () => {
  expectError(await call('escalate_to_coach', 'ST001', 'teen', { reason: 'other', summary: '   ' }), 'invalid_request');
  expectError(await call('escalate_to_coach', 'ST001', 'teen', { reason: '!!!', summary: 'x' }), 'invalid_request');
  expectError(await call('escalate_to_coach', 'ST001', 'teen', { summary: 'x' }), 'invalid_request');
  assert.deepEqual(loggedActions(), []);
});

test('parent of two must say which child the escalation is about', async () => {
  expectError(await call('escalate_to_coach', 'P004', 'parent', { reason: 'other', summary: 'x' }), 'needs_clarification');
});

test('paused student family can still reach the coach', async () => {
  const { task } = expectOk(
    await call('escalate_to_coach', 'P013', 'parent', { student_id: 'ST013', reason: 'pause_request', summary: 'When can we resume?' }),
  );
  assert.equal(task.coach_id, 'C03');
});

test('feedback is recorded for the right student and logged', async () => {
  const { feedback } = expectOk(
    await call('log_feedback', 'ST010', 'teen', { student_id: 'ST010', text: 'The last workshop was too fast.' }),
  );
  assert.equal(feedback.student_id, 'ST010');
  assert.match(feedback.feedback_id, /\S/);
  const [action] = loggedActions();
  assert.equal(action.type, 'log_feedback');
  assert.equal(action.text, 'The last workshop was too fast.');
});

test('feedback for someone else is forbidden; empty feedback is invalid', async () => {
  expectError(await call('log_feedback', 'ST010', 'teen', { student_id: 'ST004', text: 'hi' }), 'forbidden');
  expectError(await call('log_feedback', 'ST010', 'teen', { text: '  ' }), 'invalid_request');
  assert.deepEqual(loggedActions(), []);
});

test('feedback ids are unique', async () => {
  const a = expectOk(await call('log_feedback', 'P001', 'parent', { text: 'Great mentor.' })).feedback.feedback_id;
  const b = expectOk(await call('log_feedback', 'P001', 'parent', { text: 'App is slow.' })).feedback.feedback_id;
  assert.notEqual(a, b);
});

test('reset clears every kind of action', async () => {
  expectOk(await call('log_feedback', 'P001', 'parent', { text: 'Great mentor.' }));
  expectOk(await call('escalate_to_coach', 'P001', 'parent', { reason: 'other', summary: 'Call me.' }));
  assert.equal(loggedActions().length, 2);
  await reset();
  assert.deepEqual(loggedActions(), []);
});
