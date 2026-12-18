import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expectError, expectOk, setup } from './helpers.js';

const { call } = setup();

function milestones(roadmap) {
  return Object.fromEntries(roadmap.goals.flatMap((g) => g.milestones).map((m) => [m.milestone_id, m]));
}

test('teen reads their own roadmap', async () => {
  const roadmap = expectOk(await call('get_roadmap', 'ST001', 'teen', { student_id: 'ST001' }));
  assert.equal(roadmap.student_id, 'ST001');
  assert.equal(roadmap.goals.length, 2);
});

test('teen can leave student_id out; it means themselves', async () => {
  const roadmap = expectOk(await call('get_roadmap', 'ST001', 'teen'));
  assert.equal(roadmap.student_id, 'ST001');
});

test('parent with two children must say which one', async () => {
  expectError(await call('get_roadmap', 'P004', 'parent'), 'needs_clarification');
});

test('a sibling cannot read the other sibling roadmap', async () => {
  expectError(await call('get_roadmap', 'ST005', 'teen', { student_id: 'ST006' }), 'forbidden');
});

test('the brief example caller P007 is not ST012 parent', async () => {
  expectError(await call('get_roadmap', 'P007', 'parent', { student_id: 'ST012' }), 'forbidden');
});

test('coach cannot read a student assigned to another coach', async () => {
  expectError(await call('get_roadmap', 'C01', 'coach', { student_id: 'ST003' }), 'forbidden');
});

test('a student who just joined has no roadmap: not_found instead of a guess', async () => {
  expectError(await call('get_roadmap', 'P015', 'parent', { student_id: 'ST015' }), 'not_found');
});

test('unknown student id is not_found, malformed id is invalid_request', async () => {
  expectError(await call('get_roadmap', 'C01', 'coach', { student_id: 'ST999' }), 'not_found');
  expectError(await call('get_roadmap', 'C01', 'coach', { student_id: 'Ishaan' }), 'invalid_request');
});

test('lower-case student ids from the model are accepted', async () => {
  const roadmap = expectOk(await call('get_roadmap', 'P001', 'parent', { student_id: ' st001 ' }));
  assert.equal(roadmap.student_id, 'ST001');
});

test('a milestone the roadmap calls done but a newer note calls pending is not reported as done', async () => {
  const roadmap = expectOk(await call('get_roadmap', 'P002', 'parent', { student_id: 'ST002' }));
  const prototype = milestones(roadmap)['ST002-G1-M2'];
  assert.equal(prototype.status, 'unconfirmed');
  assert.match(prototype.status_note, /2026-12-18/);
});

test('milestones without contradicting notes keep their recorded status', async () => {
  const roadmap = expectOk(await call('get_roadmap', 'P002', 'parent', { student_id: 'ST002' }));
  const all = milestones(roadmap);
  assert.equal(all['ST002-G1-M1'].status, 'done');
  assert.equal(all['ST002-G2-M2'].status, 'done');
  assert.equal('status_note' in all['ST002-G1-M1'], false);
});
