// Public client view. The random token is the only key; the raw request, replies and owner are never sent.
import { Router } from 'express';
import Brief from '../models/Brief.js';
import { buildEstimate, changeOrder, fingerprint } from '../agent/estimate.js';
import { ALL_FIELDS } from '../agent/schema.js';

const router = Router();
const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function clientView(doc) {
  const brief = doc.brief.toObject ? doc.brief.toObject() : doc.brief;
  const approval = doc.approval?.at ? doc.approval : null;
  return {
    title: doc.title,
    brief,
    version: fingerprint(brief),
    estimate: doc.share.showEstimate ? buildEstimate(brief, doc.estimate || {}) : null,
    comments: doc.comments.map((c) => ({ name: c.name, field: c.field, text: c.text, createdAt: c.createdAt })),
    approval: approval && { name: approval.name, at: approval.at },
    changesSinceApproval: approval ? changeOrder(approval.brief, brief, doc.estimate || {}).changes : [],
  };
}

async function find(req, res) {
  const token = String(req.params.token || '');
  const doc = /^[a-f0-9]{48}$/.test(token) ? await Brief.findOne({ 'share.token': token }) : null;
  if (!doc) res.status(404).json({ error: 'This link is not active. Ask your freelancer for a new one.' });
  return doc;
}

router.get('/:token', async (req, res, next) => {
  try {
    const doc = await find(req, res);
    if (doc) res.json(clientView(doc));
  } catch (e) { next(e); }
});

router.post('/:token/comments', async (req, res, next) => {
  try {
    const doc = await find(req, res);
    if (!doc) return;
    const name = text(req.body?.name, 80);
    const body = text(req.body?.text, 1000);
    if (!name || !body) return res.status(400).json({ error: 'Please add your name and a comment.' });
    if (doc.comments.length >= 100) return res.status(400).json({ error: 'This brief has reached its comment limit.' });
    doc.comments.push({ name, text: body, field: ALL_FIELDS.includes(req.body?.field) ? req.body.field : '' });
    await doc.save();
    res.status(201).json(clientView(doc));
  } catch (e) { next(e); }
});

router.post('/:token/approve', async (req, res, next) => {
  try {
    const doc = await find(req, res);
    if (!doc) return;
    const name = text(req.body?.name, 80);
    if (!name) return res.status(400).json({ error: 'Please type your name to approve.' });
    const brief = doc.brief.toObject();
    // The client approves exactly what is on their screen, never a newer edit they have not seen.
    if (req.body?.version !== fingerprint(brief)) {
      return res.status(409).json({ error: 'The brief changed while you were reading. Please review the new version.' });
    }
    doc.approval = { name, at: new Date(), brief };
    doc.versions.push({ brief, note: `Approved by ${name}`, completeness: doc.completeness });
    await doc.save();
    res.json(clientView(doc));
  } catch (e) { next(e); }
});

export default router;
