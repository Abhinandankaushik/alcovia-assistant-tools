import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expectError, expectOk, setup } from './helpers.js';

const { call, reset, actionsLogPath } = setup();

const reschedule = (caller, role, sessionId, newDatetime) =>
  call('reschedule_session', caller, role, { session_id: sessionId, new_datetime: newDatetime });

const loggedActions = () =>
  readFileSync(actionsLogPath, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));

beforeEach(() => reset());

test('parent moves their child session; later calls see the new time', async () => {
  const { session } = expectOk(await reschedule('P014', 'parent', 'S005', '2026-12-28T17:30:00+05:30'));
  assert.equal(session.start, '2026-12-28T17:30:00+05:30');
  const { sessions } = expectOk(await call('list_sessions', 'P014', 'parent', { student_id: 'ST014', status: 'upcoming' }));
  assert.equal(sessions.find((s) => s.session_id === 'S005').start, '2026-12-28T17:30:00+05:30');
});

test('a moved session is re-sorted in list_sessions', async () => {
  expectOk(await reschedule('P014', 'parent', 'S005', '2026-12-24T17:00:00+05:30'));
  const { sessions } = expectOk(await call('list_sessions', 'P014', 'parent', { student_id: 'ST014', status: 'upcoming' }));
  assert.deepEqual(sessions.map((s) => s.session_id), ['S005', 'S067']);
});

test('each successful reschedule is appended to the actions log', async () => {
  expectOk(await reschedule('P014', 'parent', 'S005', '2026-12-28T17:30:00+05:30'));
  const [action] = loggedActions();
  assert.equal(action.type, 'reschedule_session');
  assert.equal(action.session_id, 'S005');
  assert.equal(action.caller_id, 'P014');
  assert.equal(action.previous_start, '2026-12-29T16:30:00+05:30');
  assert.equal(action.new_start, '2026-12-28T17:30:00+05:30');
});

test('refused reschedules are not logged and change nothing', async () => {
  expectError(await reschedule('P001', 'parent', 'S005', '2026-12-28T17:30:00+05:30'), 'forbidden');
  expectError(await reschedule('P014', 'parent', 'S005', '2026-12-31T17:30:00+05:30'), 'invalid_request');
  assert.deepEqual(loggedActions(), []);
  const { sessions } = expectOk(await call('list_sessions', 'P014', 'parent', { student_id: 'ST014' }));
  assert.equal(sessions.find((s) => s.session_id === 'S005').start, '2026-12-29T16:30:00+05:30');
});

test('reset restores the original time and clears the log', async () => {
  expectOk(await reschedule('P014', 'parent', 'S005', '2026-12-28T17:30:00+05:30'));
  await reset();
  assert.deepEqual(loggedActions(), []);
  const { sessions } = expectOk(await call('list_sessions', 'P014', 'parent', { student_id: 'ST014' }));
  assert.equal(sessions.find((s) => s.session_id === 'S005').start, '2026-12-29T16:30:00+05:30');
});

test('another family, a sibling, or another coach cannot move the session', async () => {
  expectError(await reschedule('P001', 'parent', 'S005', '2026-12-28T17:30:00+05:30'), 'forbidden');
  expectError(await reschedule('ST005', 'teen', 'S003', '2026-12-23T18:00:00+05:30'), 'forbidden');
  expectError(await reschedule('C01', 'coach', 'S005', '2026-12-28T17:30:00+05:30'), 'forbidden');
});

test('the assigned coach can move the session', async () => {
  expectOk(await reschedule('C02', 'coach', 'S005', '2026-12-28T17:30:00+05:30'));
});

test('unknown session is not_found', async () => {
  expectError(await reschedule('P014', 'parent', 'S999', '2026-12-28T17:30:00+05:30'), 'not_found');
});

test('a session starting in 90 minutes (stored in UTC) cannot be moved: 12h notice', async () => {
  const body = await reschedule('P008', 'parent', 'S007', '2026-12-28T17:30:00+05:30');
  expectError(body, 'forbidden');
  assert.match(body.error.message, /12 hours/);
});

test('completed, cancelled and stale past sessions cannot be moved', async () => {
  expectError(await reschedule('ST001', 'teen', 'S013', '2026-12-28T17:30:00+05:30'), 'invalid_request');
  expectError(await reschedule('P005', 'parent', 'S009', '2026-12-28T17:30:00+05:30'), 'invalid_request');
  expectError(await reschedule('P002', 'parent', 'S006', '2026-12-28T17:30:00+05:30'), 'invalid_request');
});

test('new time in the past or under 12 hours away is refused', async () => {
  expectError(await reschedule('ST001', 'teen', 'S001', '2026-12-20T18:00:00+05:30'), 'invalid_request');
  expectError(await reschedule('ST001', 'teen', 'S001', '2026-12-21T18:00:00+05:30'), 'invalid_request');
});

test('new time inside the winter break is refused', async () => {
  expectError(await reschedule('ST001', 'teen', 'S001', '2026-12-31T17:00:00+05:30'), 'invalid_request');
  expectError(await reschedule('ST001', 'teen', 'S001', '2027-01-03T17:00:00+05:30'), 'invalid_request');
});

test('a 3 AM slot (or a UTC time misread as IST) is refused', async () => {
  expectError(await reschedule('ST001', 'teen', 'S001', '2026-12-28T03:00:00+05:30'), 'invalid_request');
  expectError(await reschedule('ST001', 'teen', 'S001', '2026-12-28T20:30:00+05:30'), 'invalid_request');
});

test('UTC input is converted, and a time without offset is read as IST', async () => {
  const utc = expectOk(await reschedule('ST001', 'teen', 'S001', '2026-12-28T12:00:00Z'));
  assert.equal(utc.session.start, '2026-12-28T17:30:00+05:30');
  const local = expectOk(await reschedule('ST001', 'teen', 'S001', '2026-12-28T18:00'));
  assert.equal(local.session.start, '2026-12-28T18:00:00+05:30');
});

test('a date without a time needs clarification; free text is invalid', async () => {
  expectError(await reschedule('ST001', 'teen', 'S001', '2026-12-28'), 'needs_clarification');
  expectError(await reschedule('ST001', 'teen', 'S001', 'next thursday 5pm'), 'invalid_request');
  expectError(await reschedule('ST001', 'teen', 'S001', '2026-02-30T17:00:00+05:30'), 'invalid_request');
});

test('missing arguments are invalid_request', async () => {
  expectError(await call('reschedule_session', 'ST001', 'teen', { session_id: 'S001' }), 'invalid_request');
  expectError(await call('reschedule_session', 'ST001', 'teen', { new_datetime: '2026-12-28T18:00' }), 'invalid_request');
});

test('moving to the same time is refused', async () => {
  expectError(await reschedule('ST001', 'teen', 'S001', '2026-12-22T18:00:00+05:30'), 'invalid_request');
});

test('cannot overlap the student own other session', async () => {
  expectError(await reschedule('P004', 'parent', 'S003', '2026-12-24T17:30:00+05:30'), 'invalid_request');
});

test('cannot double-book the mentor, and the refusal does not reveal the other student', async () => {
  const body = await reschedule('ST001', 'teen', 'S001', '2026-12-26T16:15:00+05:30');
  expectError(body, 'invalid_request');
  assert.doesNotMatch(body.error.message, /ST005|Kabir|S002/);
});

test('fourth reschedule for the same student in a month is refused; a sibling is unaffected', async () => {
  expectOk(await reschedule('P004', 'parent', 'S003', '2026-12-23T18:00:00+05:30'));
  expectOk(await reschedule('P004', 'parent', 'S004', '2026-12-24T18:00:00+05:30'));
  expectOk(await reschedule('P004', 'parent', 'S036', '2026-12-29T17:00:00+05:30'));
  const fourth = await reschedule('ST006', 'teen', 'S003', '2026-12-23T19:00:00+05:30');
  expectError(fourth, 'forbidden');
  assert.match(fourth.error.message, /3/);
  expectOk(await reschedule('P004', 'parent', 'S002', '2026-12-26T19:00:00+05:30'));
  assert.equal(loggedActions().length, 4);
});

test('moving the same session twice counts twice toward the limit', async () => {
  expectOk(await reschedule('ST001', 'teen', 'S001', '2026-12-23T18:00:00+05:30'));
  expectOk(await reschedule('ST001', 'teen', 'S001', '2026-12-24T18:00:00+05:30'));
  expectOk(await reschedule('ST001', 'teen', 'S001', '2026-12-28T18:00:00+05:30'));
  expectError(await reschedule('ST001', 'teen', 'S016', '2027-01-06T17:30:00+05:30'), 'forbidden');
});
