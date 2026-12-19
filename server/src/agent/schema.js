// Shape of a brief, plus helpers that force any AI output into that shape
// so a malformed response can never break the app.

export const LIST_FIELDS = ['goals', 'targetUsers', 'scopeIn', 'scopeOut', 'deliverables', 'constraints'];
export const TEXT_FIELDS = ['overview', 'timeline', 'budget'];
export const ALL_FIELDS = ['overview', ...LIST_FIELDS, 'timeline', 'budget'];

export const FIELD_LABELS = {
  overview: 'Project overview',
  goals: 'Goals',
  targetUsers: 'Target users',
  scopeIn: 'In scope',
  scopeOut: 'Out of scope',
  deliverables: 'Deliverables',
  constraints: 'Constraints',
  timeline: 'Timeline',
  budget: 'Budget',
};

const clean = (s, max = 600) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function normalizeBrief(input = {}) {
  const out = {};
  for (const f of TEXT_FIELDS) out[f] = clean(input[f], f === 'overview' ? 1500 : 300);
  for (const f of LIST_FIELDS) {
    const v = Array.isArray(input[f]) ? input[f] : input[f] ? [input[f]] : [];
    out[f] = [...new Set(v.map((x) => clean(x, 300)).filter(Boolean))].slice(0, 15);
  }
  return out;
}

export function normalizeReview(input = {}) {
  const sev = ['high', 'medium', 'low'];
  const gaps = (Array.isArray(input.gaps) ? input.gaps : [])
    .map((g) => ({
      field: ALL_FIELDS.includes(g?.field) ? g.field : 'overview',
      issue: clean(g?.issue, 300),
      severity: sev.includes(g?.severity) ? g.severity : 'medium',
    }))
    .filter((g) => g.issue)
    .slice(0, 12);
  const questions = (Array.isArray(input.questions) ? input.questions : [])
    .map((q) => (typeof q === 'string' ? { question: q } : q))
    .map((q) => ({
      question: clean(q?.question, 300),
      field: ALL_FIELDS.includes(q?.field) ? q.field : '',
    }))
    .filter((q) => q.question)
    .slice(0, 10);
  let completeness = Number(input.completeness);
  if (!Number.isFinite(completeness)) completeness = scoreCompleteness(input.brief || {});
  return { gaps, questions, completeness: Math.max(0, Math.min(100, Math.round(completeness))) };
}

// Simple, explainable score: how many brief sections are filled in.
export function scoreCompleteness(brief) {
  const weights = { overview: 10, goals: 15, targetUsers: 10, scopeIn: 15, scopeOut: 5, deliverables: 15, constraints: 5, timeline: 15, budget: 10 };
  let score = 0;
  for (const [f, w] of Object.entries(weights)) {
    const v = brief[f];
    if (Array.isArray(v) ? v.length : String(v || '').trim()) score += w;
  }
  return score;
}

// Extract the first JSON object from a model response (handles ```json fences).
export function parseJson(text) {
  if (!text) throw new Error('Empty AI response');
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('AI response had no JSON');
  return JSON.parse(raw.slice(start, end + 1));
}
