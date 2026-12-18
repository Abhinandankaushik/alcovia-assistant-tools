import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expectError, expectOk, setup } from './helpers.js';

const { call } = setup();

async function search(query, caller = 'ST004', role = 'teen') {
  return expectOk(await call('search_faqs', caller, role, { query })).results.map((r) => r.faq_id);
}

test('session length question finds F004 first', async () => {
  assert.equal((await search('how long is a mentor session'))[0], 'F004');
});

test('rewritten FAQs return only the latest version', async () => {
  const reschedule = await search('how do I reschedule a session?');
  assert.equal(reschedule[0], 'F017');
  assert.ok(!reschedule.includes('F002'), 'F002 (24h notice, 2 a month) was replaced by F017');

  const refund = await search('what is the refund policy', 'P001', 'parent');
  assert.equal(refund[0], 'F018');
  assert.ok(!refund.includes('F003'));
});

test('everyday wording still finds the policy', async () => {
  assert.equal((await search("can we move Thursday's session?", 'P003', 'parent'))[0], 'F017');
  assert.equal((await search('can I pay in instalments', 'P003', 'parent'))[0], 'F014');
  assert.equal((await search("is my child's data safe", 'P003', 'parent'))[0], 'F019');
  assert.equal((await search('what is alcovia'))[0], 'F001');
});

test('questions the FAQ does not answer return nothing instead of a nearest guess', async () => {
  for (const query of ['what is the programme fee', 'do you offer scholarships', 'who is the founder', 'what time is my next session']) {
    assert.deepEqual(await search(query, 'P001', 'parent'), [], query);
  }
});

test('internal FAQs are hidden from teens and parents', async () => {
  for (const [caller, role] of [['ST001', 'teen'], ['P001', 'parent']]) {
    const results = [
      ...(await search('what retention discount can a coach offer', caller, role)),
      ...(await search('what is the escalation SLA', caller, role)),
    ];
    assert.ok(!results.includes('F020') && !results.includes('F021'), `${role} saw an internal FAQ`);
  }
});

test('coaches can find internal FAQs', async () => {
  assert.equal((await search('what is the escalation SLA', 'C01', 'coach'))[0], 'F021');
  assert.equal((await search('how much retention discount can I offer', 'C01', 'coach'))[0], 'F020');
});

test('results carry only question, answer and date', async () => {
  const { results } = expectOk(await call('search_faqs', 'ST004', 'teen', { query: 'winter break' }));
  assert.deepEqual(Object.keys(results[0]).sort(), ['answer', 'faq_id', 'question', 'updated_at']);
});

test('missing or blank query is invalid_request', async () => {
  expectError(await call('search_faqs', 'ST004', 'teen', {}), 'invalid_request');
  expectError(await call('search_faqs', 'ST004', 'teen', { query: '   ' }), 'invalid_request');
  expectError(await call('search_faqs', 'ST004', 'teen', { query: 42 }), 'invalid_request');
});
