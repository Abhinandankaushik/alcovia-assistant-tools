import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expectError, expectOk, setup } from './helpers.js';

const { http, call } = setup();

test('unknown tool is not_found', async () => {
  expectError(await call('delete_student', 'P001', 'parent'), 'not_found');
});

test('missing caller_id or role is invalid_request', async () => {
  const noCaller = await http.post('/tools/list_students').send({ role: 'parent', args: {} });
  expectError(noCaller.body, 'invalid_request');
  const noRole = await http.post('/tools/list_students').send({ caller_id: 'P001', args: {} });
  expectError(noRole.body, 'invalid_request');
});

test('malformed JSON body is invalid_request', async () => {
  const res = await http.post('/tools/list_students').set('content-type', 'application/json').send('{"caller_id":');
  expectError(res.body, 'invalid_request');
});

test('unknown roles are refused, including made-up admin roles', async () => {
  expectError(await call('list_students', 'C01', 'admin'), 'forbidden');
  expectError(await call('list_students', 'C01', 'system'), 'forbidden');
});

test('caller id that does not exist for the claimed role is refused', async () => {
  expectError(await call('list_students', 'P999', 'parent'), 'forbidden');
  expectError(await call('list_students', 'ST001', 'parent'), 'forbidden');
  expectError(await call('list_students', 'P001', 'coach'), 'forbidden');
  expectError(await call('list_students', 'C01', 'teen'), 'forbidden');
});

test('identity cannot be smuggled in through args', async () => {
  expectError(await call('list_students', 'P001', 'parent', { caller_id: 'C01', role: 'coach' }), 'invalid_request');
});

test('args must be an object', async () => {
  const res = await http.post('/tools/list_students').send({ caller_id: 'P001', role: 'parent', args: ['ST001'] });
  expectError(res.body, 'invalid_request');
});

test('teen sees only themselves, never a sibling', async () => {
  const { students } = expectOk(await call('list_students', 'ST005', 'teen'));
  assert.deepEqual(students.map((s) => s.student_id), ['ST005']);
});

test('parent with two children sees both, and only them', async () => {
  const { students } = expectOk(await call('list_students', 'P004', 'parent'));
  assert.deepEqual(students.map((s) => s.student_id), ['ST005', 'ST006']);
});

test('parent and student ids do not line up by number', async () => {
  const p005 = expectOk(await call('list_students', 'P005', 'parent'));
  assert.deepEqual(p005.students.map((s) => s.student_id), ['ST004']);
  const p004 = expectOk(await call('list_students', 'P004', 'parent'));
  assert.ok(!p004.students.some((s) => s.student_id === 'ST004'));
});

test('both parents of ST008 can see her', async () => {
  for (const parent of ['P006', 'P007']) {
    const { students } = expectOk(await call('list_students', parent, 'parent'));
    assert.deepEqual(students.map((s) => s.student_id), ['ST008']);
  }
});

test('coach sees exactly their assigned students', async () => {
  const { students } = expectOk(await call('list_students', 'C02', 'coach'));
  assert.deepEqual(students.map((s) => s.student_id), ['ST003', 'ST006', 'ST009', 'ST011', 'ST014']);
});

test('student records never expose phone numbers or parent ids', async () => {
  const { students } = expectOk(await call('list_students', 'C01', 'coach'));
  for (const student of students) {
    assert.deepEqual(Object.keys(student).sort(), ['coach_id', 'grade', 'name', 'status', 'student_id']);
  }
});

test('name filter is case-insensitive and handles the messy " aarav khanna" record', async () => {
  const { students } = expectOk(await call('list_students', 'C02', 'coach', { name: 'AARAV' }));
  assert.deepEqual(students.map((s) => [s.student_id, s.name]), [
    ['ST003', 'Aarav Mehta'],
    ['ST011', 'Aarav Khanna'],
  ]);
  const khanna = expectOk(await call('list_students', 'C02', 'coach', { name: 'aarav khanna' }));
  assert.deepEqual(khanna.students.map((s) => s.student_id), ['ST011']);
});

test('name filter never reaches students outside the caller scope', async () => {
  const { students } = expectOk(await call('list_students', 'P001', 'parent', { name: 'Aarav' }));
  assert.deepEqual(students, []);
});

test('apostrophes in names do not break matching', async () => {
  const { students } = expectOk(await call('list_students', 'C02', 'coach', { name: 'dsouza' }));
  assert.deepEqual(students.map((s) => s.student_id), ['ST014']);
});

test('blank name filter is invalid_request', async () => {
  expectError(await call('list_students', 'P001', 'parent', { name: '   ' }), 'invalid_request');
});
