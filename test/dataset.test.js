import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDataset } from '../src/models/dataset.js';
import { normalizeLogDate, parseDateTime, toIST } from '../src/utils/time.js';

const data = loadDataset();

test('"now" comes from meta.json, not the system clock', () => {
  assert.equal(toIST(data.now), '2026-12-21T10:00:00+05:30');
});

test('duplicate S057 row is loaded once', () => {
  assert.equal(data.sessions.filter((s) => s.session_id === 'S057').length, 1);
  assert.equal(data.sessions.length, 68);
});

test('UTC session times are read as instants and shown in IST', () => {
  const s007 = data.sessions.find((s) => s.session_id === 'S007');
  assert.equal(toIST(s007.start), '2026-12-21T11:30:00+05:30');
  assert.ok(s007.start > data.now, 'S007 is 90 minutes after now, so it is still upcoming');
});

test('empty family summaries become null', () => {
  const s001 = data.sessions.find((s) => s.session_id === 'S001');
  assert.equal(s001.summary_for_family, null);
});

test('internal notes are never loaded into memory', () => {
  for (const session of data.sessions) assert.equal('internal_note' in session, false);
});

test('progress dates in DD/MM/YYYY are normalised', () => {
  const byId = Object.fromEntries(data.progress.map((e) => [e.log_id, e]));
  assert.equal(byId.L006.date, '2026-12-17');
  assert.equal(byId.L023.date, '2026-12-07');
  assert.equal(byId.L042.date, '2026-11-09');
});

test('lower-case student ids in progress logs are normalised', () => {
  assert.equal(data.progress.find((e) => e.log_id === 'L010').student_id, 'ST003');
});

test('student name with stray whitespace and casing is cleaned', () => {
  assert.equal(data.studentsById.get('ST011').name, 'Aarav Khanna');
  assert.equal(data.studentsById.get('ST014').name, "Kiara D'Souza");
});

test('older duplicate FAQs are dropped in favour of the newest', () => {
  const ids = data.faqs.map((f) => f.faq_id);
  assert.ok(!ids.includes('F002') && ids.includes('F017'));
  assert.ok(!ids.includes('F003') && ids.includes('F018'));
});

test('date helpers reject impossible or ambiguous input', () => {
  assert.equal(normalizeLogDate('31/02/2026'), null);
  assert.equal(normalizeLogDate('2026-13-01'), null);
  assert.deepEqual(parseDateTime('2026-12-28'), { dateOnly: true });
  assert.equal(parseDateTime('next thursday'), null);
  assert.equal(toIST(parseDateTime('2026-12-28T17:30').date), '2026-12-28T17:30:00+05:30');
  assert.equal(toIST(parseDateTime('2026-12-28T12:00:00Z').date), '2026-12-28T17:30:00+05:30');
});
