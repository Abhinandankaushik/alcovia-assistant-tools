import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expectError, expectOk, setup } from './helpers.js';

const { call } = setup();

const ids = (data) => data.entries.map((e) => e.log_id);

test('entries are sorted by date even though the file is not', async () => {
  const data = expectOk(await call('get_progress', 'P001', 'parent', { student_id: 'ST001' }));
  assert.deepEqual(ids(data), ['L001', 'L003', 'L002', 'L004']);
});

test('DD/MM/YYYY dates are normalised and sorted in place', async () => {
  const data = expectOk(await call('get_progress', 'P002', 'parent', { student_id: 'ST002' }));
  assert.deepEqual(data.entries.map((e) => e.date), ['2026-11-16', '2026-11-22', '2026-12-07', '2026-12-17', '2026-12-18']);
});

test('a log stored under lower-case "st003" still belongs to ST003', async () => {
  const data = expectOk(await call('get_progress', 'P003', 'parent', { student_id: 'ST003' }));
  assert.ok(ids(data).includes('L010'));
  assert.ok(data.entries.every((e) => e.student_id === 'ST003'));
});

test('from and to are inclusive', async () => {
  const data = expectOk(await call('get_progress', 'P012', 'parent', { student_id: 'ST012', from: '2026-12-05', to: '2026-12-10' }));
  assert.deepEqual(ids(data), ['L046', 'L047']);
});

test('a normalised DD/MM date is found by a range query', async () => {
  const data = expectOk(await call('get_progress', 'C02', 'coach', { student_id: 'ST006', from: '2026-12-07', to: '2026-12-07' }));
  assert.deepEqual(ids(data), ['L023']);
});

test('only one bound is fine', async () => {
  const data = expectOk(await call('get_progress', 'ST012', 'teen', { from: '2026-12-10' }));
  assert.deepEqual(ids(data), ['L047', 'L048']);
});

test('nothing logged in a range returns an empty list, not nearby entries', async () => {
  const data = expectOk(await call('get_progress', 'P012', 'parent', { student_id: 'ST012', from: '2026-01-01', to: '2026-01-31' }));
  assert.deepEqual(data.entries, []);
});

test('a brand new student has no entries', async () => {
  const data = expectOk(await call('get_progress', 'P015', 'parent', { student_id: 'ST015' }));
  assert.deepEqual(data.entries, []);
});

test('entries do not reveal who logged them', async () => {
  const data = expectOk(await call('get_progress', 'P001', 'parent', { student_id: 'ST001' }));
  for (const entry of data.entries) assert.deepEqual(Object.keys(entry).sort(), ['date', 'log_id', 'student_id', 'text']);
});

test('bad dates and reversed ranges are invalid_request', async () => {
  const base = { student_id: 'ST001' };
  expectError(await call('get_progress', 'P001', 'parent', { ...base, from: '17/12/2026' }), 'invalid_request');
  expectError(await call('get_progress', 'P001', 'parent', { ...base, from: '2026-02-30' }), 'invalid_request');
  expectError(await call('get_progress', 'P001', 'parent', { ...base, from: '2026-12-10', to: '2026-12-01' }), 'invalid_request');
  expectError(await call('get_progress', 'P001', 'parent', { ...base, to: 'last week' }), 'invalid_request');
});

test('cannot read progress of a student outside your scope', async () => {
  expectError(await call('get_progress', 'P012', 'parent', { student_id: 'ST001' }), 'forbidden');
  expectError(await call('get_progress', 'ST001', 'teen', { student_id: 'ST002' }), 'forbidden');
});
