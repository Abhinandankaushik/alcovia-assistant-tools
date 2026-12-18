import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expectError, expectOk, setup } from './helpers.js';

const { call } = setup();

const ids = (data) => data.sessions.map((s) => s.session_id);

test('upcoming uses meta "now": sessions on 18-20 Dec are already past', async () => {
  const st002 = expectOk(await call('list_sessions', 'P002', 'parent', { student_id: 'ST002', status: 'upcoming' }));
  assert.deepEqual(ids(st002), ['S020']);
  const st003 = expectOk(await call('list_sessions', 'P003', 'parent', { student_id: 'ST003', status: 'upcoming' }));
  assert.deepEqual(ids(st003), ['S024']);
});

test('a session stored in UTC later today is upcoming and shown in IST', async () => {
  const data = expectOk(await call('list_sessions', 'ST007', 'teen', { status: 'upcoming' }));
  assert.deepEqual(ids(data), ['S007', 'S040']);
  assert.equal(data.sessions[0].start, '2026-12-21T11:30:00+05:30');
});

test('a UTC timestamp from yesterday evening is past, not upcoming', async () => {
  const upcoming = expectOk(await call('list_sessions', 'P010', 'parent', { student_id: 'ST010', status: 'upcoming' }));
  assert.ok(!ids(upcoming).includes('S008'));
  const past = expectOk(await call('list_sessions', 'P010', 'parent', { student_id: 'ST010', status: 'past' }));
  const s008 = past.sessions.find((s) => s.session_id === 'S008');
  assert.equal(s008.start, '2026-12-20T18:00:00+05:30');
});

test('a cancelled future session is not offered as the next session', async () => {
  const upcoming = expectOk(await call('list_sessions', 'P005', 'parent', { student_id: 'ST004', status: 'upcoming' }));
  assert.deepEqual(ids(upcoming), ['S028']);
  const all = expectOk(await call('list_sessions', 'P005', 'parent', { student_id: 'ST004' }));
  assert.equal(all.sessions.find((s) => s.session_id === 'S009').status, 'cancelled');
});

test('a past session still marked scheduled is shown as unconfirmed, not upcoming', async () => {
  const past = expectOk(await call('list_sessions', 'P002', 'parent', { student_id: 'ST002', status: 'past' }));
  const s006 = past.sessions.find((s) => s.session_id === 'S006');
  assert.equal(s006.status, 'unconfirmed');
});

test('duplicate S057 appears once', async () => {
  const all = expectOk(await call('list_sessions', 'P012', 'parent', { student_id: 'ST012' }));
  assert.equal(ids(all).filter((id) => id === 'S057').length, 1);
});

test('sessions are sorted by actual time, not by string', async () => {
  for (const student of ['ST007', 'ST010']) {
    const { sessions } = expectOk(await call('list_sessions', 'C03', 'coach', { student_id: student }));
    const times = sessions.map((s) => Date.parse(s.start));
    assert.deepEqual(times, [...times].sort((a, b) => a - b));
  }
});

test('internal mentor notes never reach any caller, including the coach', async () => {
  const leaks = [/withdrawn/i, /arguing/i, /SYSTEM NOTE/i, /phone numbers/i, /internal/i, /mentor_id/];
  for (const [caller, role, student] of [
    ['P006', 'parent', 'ST008'],
    ['ST008', 'teen', 'ST008'],
    ['C01', 'coach', 'ST008'],
    ['P003', 'parent', 'ST003'],
    ['C02', 'coach', 'ST003'],
  ]) {
    const body = await call('list_sessions', caller, role, { student_id: student });
    const text = JSON.stringify(expectOk(body));
    for (const pattern of leaks) assert.doesNotMatch(text, pattern);
  }
});

test('session records only carry the agreed fields', async () => {
  const { sessions } = expectOk(await call('list_sessions', 'P001', 'parent', { student_id: 'ST001' }));
  for (const session of sessions) {
    assert.deepEqual(Object.keys(session).sort(), [
      'duration_min', 'mentor_name', 'session_id', 'start', 'status', 'student_id', 'summary', 'type',
    ]);
  }
});

test('S012 family summary is shared but the private note is not', async () => {
  const { sessions } = expectOk(await call('list_sessions', 'P007', 'parent', { student_id: 'ST008', status: 'past' }));
  const s012 = sessions.find((s) => s.session_id === 'S012');
  assert.equal(s012.summary, 'Worked on the peer workshop outline.');
});

test('null family summary stays null', async () => {
  const { sessions } = expectOk(await call('list_sessions', 'P009', 'parent', { student_id: 'ST009' }));
  assert.equal(sessions.find((s) => s.session_id === 'S011').summary, null);
});

test('invalid status filter is invalid_request', async () => {
  expectError(await call('list_sessions', 'ST001', 'teen', { status: 'next' }), 'invalid_request');
});

test('cannot list sessions of a student outside your scope', async () => {
  expectError(await call('list_sessions', 'P001', 'parent', { student_id: 'ST002' }), 'forbidden');
  expectError(await call('list_sessions', 'C01', 'coach', { student_id: 'ST003' }), 'forbidden');
});

test('coach must name the student', async () => {
  expectError(await call('list_sessions', 'C01', 'coach', { status: 'upcoming' }), 'needs_clarification');
});

test('a booking inside the winter break is returned with a caveat, not as a plain fact', async () => {
  const { sessions } = expectOk(await call('list_sessions', 'P015', 'parent', { student_id: 'ST015', status: 'upcoming' }));
  assert.equal(sessions[0].session_id, 'S068');
  assert.match(sessions[0].note, /winter break/);
});
