// Timeline and cost estimate, version compare and Scope Lock.
// Plain arithmetic, not AI: the same brief always gives the same numbers, and the user can change every one.
import crypto from 'node:crypto';
import { ALL_FIELDS, LIST_FIELDS } from './schema.js';

// Starting effort in hours for common features. A default to edit, not a market benchmark.
const EFFORT = [
  [/payment|upi|checkout|razorpay|stripe/i, 16],
  [/admin|dashboard/i, 24],
  [/booking|appointment|reservation/i, 20],
  [/login|sign ?up|account/i, 10],
  [/cart|online order/i, 16],
  [/track/i, 14],
  [/chat ?bot|ai |recommend/i, 24],
  [/catalog|products?|menu/i, 12],
  [/multilingual|hindi|language/i, 10],
  [/notification|sms|email/i, 8],
  [/whatsapp/i, 6],
  [/search|filter/i, 8],
  [/review|rating/i, 8],
  [/blog|gallery|content/i, 6],
  [/contact|enquir|form/i, 4],
];
const DEFAULT_HOURS = 8;
export const DEFAULTS = { rate: 500, hoursPerWeek: 25 };

const num = (v, min, max, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const key = (s) => String(s).trim().toLowerCase();

export const hoursFor = (feature) => EFFORT.find(([re]) => re.test(feature))?.[1] ?? DEFAULT_HOURS;

/** "Rs 25,000", "₹1.5 lakh", "50k" -> rupees; other currencies or unclear text -> null. */
export function parseRupees(text) {
  const s = String(text || '').replace(/,/g, '');
  if (/\$|usd|eur|€|£/i.test(s)) return null;
  const all = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(k|lakhs?|lacs?|l)?\b/gi)];
  if (!all.length) return null;
  const val = ([, n, u = '']) => Number(n) * (/^k/i.test(u) ? 1e3 : /^l/i.test(u) ? 1e5 : 1);
  const max = Math.max(...all.map(val));
  return max >= 500 ? max : null;
}

/** Build or refresh the estimate. Hours the user already set for a feature are kept. */
export function buildEstimate(brief, saved = {}) {
  const rate = num(saved.rate, 0, 100000, DEFAULTS.rate);
  const hoursPerWeek = num(saved.hoursPerWeek, 1, 100, DEFAULTS.hoursPerWeek);
  const mine = new Map((saved.items || []).map((i) => [key(i.name), i.hours]));
  const items = (brief.scopeIn || []).map((name) => ({
    name,
    hours: Math.round(num(mine.get(key(name)), 0, 2000, hoursFor(name))),
  }));
  const build = items.reduce((s, i) => s + i.hours, 0);
  const milestones = build
    ? [
        { name: 'Design and sign-off', hours: Math.max(4, Math.round(build * 0.2)) },
        { name: 'Build', hours: build },
        { name: 'Testing and launch', hours: Math.max(4, Math.round(build * 0.2)) },
      ]
    : [];
  let done = 0;
  for (const m of milestones) {
    m.cost = m.hours * rate;
    done += m.hours;
    m.dueWeek = Math.max(1, Math.ceil(done / hoursPerWeek));
  }
  const hours = done;
  const cost = hours * rate;
  const budget = parseRupees(brief.budget);
  return {
    rate, hoursPerWeek, items, milestones,
    totals: { hours, cost, weeks: hours ? Math.ceil(hours / hoursPerWeek) : 0 },
    budget: budget ? { stated: budget, fits: cost <= budget, gap: cost - budget } : null,
  };
}

/** What changed between two versions of a brief, section by section. */
export function compareBriefs(before = {}, after = {}) {
  const out = [];
  for (const field of ALL_FIELDS) {
    if (LIST_FIELDS.includes(field)) {
      const a = before[field] || [];
      const b = after[field] || [];
      const ak = new Set(a.map(key));
      const bk = new Set(b.map(key));
      const added = b.filter((x) => !ak.has(key(x)));
      const removed = a.filter((x) => !bk.has(key(x)));
      if (added.length || removed.length) out.push({ field, added, removed });
    } else if (String(before[field] || '').trim() !== String(after[field] || '').trim()) {
      out.push({ field, before: before[field] || '', after: after[field] || '' });
    }
  }
  return out;
}

export function fingerprint(brief) {
  const plain = ALL_FIELDS.map((f) => [f, brief?.[f] ?? '']);
  return crypto.createHash('sha256').update(JSON.stringify(plain)).digest('hex');
}

/** Scope Lock: compare today's brief with the one the client approved and price the difference. */
export function changeOrder(approved, brief, saved = {}) {
  const changes = compareBriefs(approved, brief);
  const before = buildEstimate(approved, saved).totals;
  const after = buildEstimate(brief, saved).totals;
  return { changed: changes.length > 0, changes, extraHours: after.hours - before.hours, extraCost: after.cost - before.cost };
}
