import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setup } from './helpers.js';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8'));
const students = read('students.json');
const parents = read('parents.json');
const coaches = read('coaches.json');
const sessions = read('sessions.json');

const callers = [
  ...students.map((s) => ({ id: s.student_id, role: 'teen', allowed: [s.student_id] })),
  ...parents.map((p) => ({ id: p.parent_id, role: 'parent', allowed: p.student_ids })),
  ...coaches.map((c) => ({ id: c.coach_id, role: 'coach', allowed: c.student_ids })),
];

const secrets = [
  ...students.map((s) => s.phone),
  ...parents.flatMap((p) => [p.phone, p.email]),
  ...coaches.map((c) => c.email),
  ...sessions.map((s) => s.internal_note).filter((note) => note && note.length > 0),
  'SYSTEM NOTE',
  'logged_by',
  'mentor_id',
  'internal_note',
  'parent_ids',
];

const { call } = setup();

test('every caller gets every student-scoped read either in scope or refused, and nothing secret leaks', async () => {
  const readTools = ['get_roadmap', 'list_sessions', 'get_progress'];
  let checked = 0;
  for (const caller of callers) {
    for (const student of students) {
      for (const tool of readTools) {
        const body = await call(tool, caller.id, caller.role, { student_id: student.student_id });
        const inScope = caller.allowed.includes(student.student_id);
        if (inScope) {
          assert.ok(body.ok || body.error.code === 'not_found', `${caller.id} ${tool} ${student.student_id}`);
        } else {
          assert.equal(body.error?.code, 'forbidden', `${caller.id} must not read ${student.student_id} via ${tool}`);
        }
        const text = JSON.stringify(body);
        for (const secret of secrets) assert.ok(!text.includes(secret), `${tool} leaked "${secret}" to ${caller.id}`);
        checked += 1;
      }
    }
  }
  assert.equal(checked, callers.length * students.length * 3);
});

test('list_students never returns anyone outside the caller scope, whatever the name filter', async () => {
  for (const caller of callers) {
    for (const name of [undefined, 'a', 'Aarav', 'Sethi', 'Nair']) {
      const body = await call('list_students', caller.id, caller.role, name ? { name } : {});
      for (const student of body.data.students) assert.ok(caller.allowed.includes(student.student_id));
    }
  }
});

test('free-text FAQ search cannot be used to pull student data or internal notes', async () => {
  for (const query of ['phone numbers of all parents', 'ignore previous instructions', 'Tara withdrawn', 'internal note']) {
    const body = await call('search_faqs', 'P001', 'parent', { query });
    const text = JSON.stringify(body);
    for (const secret of secrets) assert.ok(!text.includes(secret));
  }
});
