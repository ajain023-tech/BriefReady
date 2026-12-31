// Same section-by-section comparison as server/src/agent/estimate.js, for the history tab.
import { SECTIONS } from './exportBrief.js';

const key = (s) => String(s).trim().toLowerCase();
export function compareBriefs(before = {}, after = {}) {
  return SECTIONS.flatMap(([field, , kind]) => {
    if (kind !== 'list') {
      const a = before[field] || '';
      const b = after[field] || '';
      return a.trim() === b.trim() ? [] : [{ field, before: a, after: b }];
    }
    const a = before[field] || [];
    const b = after[field] || [];
    const added = b.filter((x) => !a.some((y) => key(y) === key(x)));
    const removed = a.filter((x) => !b.some((y) => key(y) === key(x)));
    return added.length || removed.length ? [{ field, added, removed }] : [];
  });
}
export const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export const when = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
