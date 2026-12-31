import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildEstimate, changeOrder, compareBriefs, fingerprint, parseRupees } from '../src/agent/estimate.js';
import { normalizeBrief } from '../src/agent/schema.js';

const brief = normalizeBrief({ scopeIn: ['Online payments', 'Product catalogue'], budget: 'Rs 25,000', timeline: '4 weeks' });

test('estimate adds up and checks the budget', () => {
  const e = buildEstimate(brief);
  assert.equal(e.totals.hours, 16 + 12 + 6 + 6);
  assert.equal(e.totals.cost, 40 * 500);
  assert.equal(e.milestones.reduce((s, m) => s + m.cost, 0), e.totals.cost);
  assert.deepEqual(e.budget, { stated: 25000, fits: true, gap: -5000 });
});

test('user hours are kept and bad input is ignored', () => {
  const e = buildEstimate(brief, { rate: 'abc', hoursPerWeek: 0, items: [{ name: 'online payments', hours: 30 }] });
  assert.equal(e.items[0].hours, 30);
  assert.equal(e.rate, 500);
  assert.equal(e.hoursPerWeek, 1);
});

test('empty scope gives an empty estimate, not a made-up one', () => {
  assert.deepEqual(buildEstimate(normalizeBrief({})).totals, { hours: 0, cost: 0, weeks: 0 });
});

test('rupee parsing', () => {
  assert.equal(parseRupees('₹1.5 lakh'), 150000);
  assert.equal(parseRupees('20k to 30k'), 30000);
  assert.equal(parseRupees('$500'), null);
  assert.equal(parseRupees('flexible'), null);
});

test('scope lock prices what was added after approval', () => {
  const now = normalizeBrief({ ...brief, scopeIn: [...brief.scopeIn, 'Admin panel'] });
  const co = changeOrder(brief, now);
  assert.equal(co.changed, true);
  assert.deepEqual(co.changes, [{ field: 'scopeIn', added: ['Admin panel'], removed: [] }]);
  assert.ok(co.extraHours > 24 && co.extraCost === co.extraHours * 500);
  assert.equal(changeOrder(brief, brief).changed, false);
});

test('compare and fingerprint notice a text change', () => {
  const b = { ...brief, timeline: '6 weeks' };
  assert.deepEqual(compareBriefs(brief, b), [{ field: 'timeline', before: '4 weeks', after: '6 weeks' }]);
  assert.notEqual(fingerprint(brief), fingerprint(b));
});
