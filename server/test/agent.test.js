import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, refine, review } from '../src/agent/briefAgent.js';
import { normalizeBrief, parseJson } from '../src/agent/schema.js';

delete process.env.GEMINI_API_KEY; // tests use the demo engine

const REQUEST = `Hi, I run a small bakery in Noida. I want a website where customers can see our menu
and order cakes online with UPI payment. It should look modern and work well on mobile.
Need it before Diwali. Budget around Rs 25,000.`;

test('analyze extracts key fields from a messy request', async () => {
  const r = await analyze(REQUEST);
  assert.equal(r.engine, 'demo');
  assert.ok(r.brief.deliverables.some((d) => /website/i.test(d)));
  assert.ok(r.brief.scopeIn.includes('Online payments'));
  assert.ok(r.brief.scopeIn.includes('Product catalogue'));
  assert.match(r.brief.timeline, /diwali/i);
  assert.match(r.brief.budget, /25,000/);
  assert.ok(r.completeness > 0 && r.completeness < 100);
});

test('review flags missing sections and writes questions', async () => {
  const r = await analyze(REQUEST);
  assert.ok(r.gaps.some((g) => g.field === 'scopeOut'));
  assert.ok(r.questions.length > 0);
  assert.ok(r.questions.every((q) => q.question.endsWith('?')));
});

test('refine merges client answers and raises completeness', async () => {
  const first = await analyze(REQUEST);
  const answered = first.questions.map((q) => ({ ...q, answer: q.field === 'scopeOut' ? 'No delivery tracking' : 'Families and office workers nearby' }));
  const r = await refine(REQUEST, first.brief, answered);
  assert.ok(r.brief.scopeOut.includes('No delivery tracking'));
  const rv = await review(REQUEST, r.brief);
  assert.ok(rv.completeness >= first.completeness);
});

test('normalizeBrief survives garbage input', () => {
  const b = normalizeBrief({ goals: 'one goal', scopeIn: [null, '', 'x', 'x'], timeline: 42 });
  assert.deepEqual(b.goals, ['one goal']);
  assert.deepEqual(b.scopeIn, ['x']);
  assert.equal(b.timeline, '42');
  assert.deepEqual(b.scopeOut, []);
});

test('parseJson handles fenced JSON', () => {
  assert.deepEqual(parseJson('```json\n{"a":1}\n```'), { a: 1 });
});

test('demo engine picks up ordering, WhatsApp, mobile and plain "users are" lines', async () => {
  const r = await analyze(`Need a site for my cafe where people can order online for pickup and message us on WhatsApp.
It must look good on phones. Customers are mostly college students nearby.`);
  assert.ok(r.brief.scopeIn.includes('Online ordering'));
  assert.ok(r.brief.scopeIn.includes('WhatsApp integration'));
  assert.ok(r.brief.constraints.some((c) => /mobile/i.test(c)));
  assert.ok(r.brief.targetUsers.some((u) => /college students/i.test(u)));
});
