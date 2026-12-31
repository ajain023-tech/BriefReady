// The client link over real HTTP; the database is replaced by an in-memory list.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Brief from '../src/models/Brief.js';
import { createApp } from '../src/app.js';
import { signToken } from '../src/middleware/auth.js';

process.env.JWT_SECRET = 'test';
const docs = [];
const get = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
Brief.findOne = async (q) => docs.find((d) => Object.entries(q).every(([k, v]) => String(get(d, k)) === String(v))) || null;
Brief.prototype.save = async function save() { await this.validate(); return this; };

const owner = { _id: new mongoose.Types.ObjectId(), name: 'Asha' };
const other = { _id: new mongoose.Types.ObjectId(), name: 'Eve' };
let server, base, doc;
const call = async (method, path, body, user) => {
  const res = await fetch(base + path, { method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(user && { Authorization: `Bearer ${signToken(user)}` }) } });
  return { status: res.status, data: await res.json() };
};

before(async () => {
  doc = new Brief({ user: owner._id, title: 'Bakery', rawRequest: 'PRIVATE client message', clientReplies: 'PRIVATE reply',
    brief: { scopeIn: ['Online payments'], budget: 'Rs 25,000' } });
  docs.push(doc);
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

test('share, comment, approve, change order, revoke', async () => {
  const id = doc._id.toString();
  assert.equal((await call('POST', `/briefs/${id}/share`, {})).status, 401);
  assert.equal((await call('POST', `/briefs/${id}/share`, {}, other)).status, 404);
  const token = (await call('POST', `/briefs/${id}/share`, {}, owner)).data.brief.share.token;
  assert.match(token, /^[a-f0-9]{48}$/);

  const view = (await call('GET', `/share/${token}`)).data;
  assert.ok(!JSON.stringify(view).includes('PRIVATE') && !JSON.stringify(view).includes(String(owner._id)));
  assert.equal(view.estimate, null);                                   // cost stays hidden until the owner shows it

  assert.equal((await call('POST', `/share/${token}/comments`, { name: 'Ravi', text: '' })).status, 400);
  assert.equal((await call('POST', `/share/${token}/comments`, { name: 'Ravi', text: 'Add UPI', field: 'scopeIn' })).data.comments.length, 1);

  assert.equal((await call('POST', `/share/${token}/approve`, { name: 'Ravi', version: 'old' })).status, 409);
  assert.equal((await call('POST', `/share/${token}/approve`, { name: 'Ravi', version: view.version })).data.approval.name, 'Ravi');

  await call('PUT', `/briefs/${id}`, { brief: { ...view.brief, scopeIn: ['Online payments', 'Admin panel'] } }, owner);
  const { changeOrder } = (await call('GET', `/briefs/${id}/plan`, null, owner)).data;
  assert.deepEqual(changeOrder.changes[0].added, ['Admin panel']);
  assert.ok(changeOrder.extraCost > 0);
  assert.equal((await call('GET', `/share/${token}`)).data.changesSinceApproval.length, 1);

  await call('DELETE', `/briefs/${id}/share`, null, owner);
  assert.equal((await call('GET', `/share/${token}`)).status, 404);
});
