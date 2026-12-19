// Demo engine: a rule-based version of the agent used when no GEMINI_API_KEY
// is set (or Gemini fails). It keeps the app fully usable for testing.

import { scoreCompleteness, FIELD_LABELS } from './schema.js';

const sentencesOf = (text) =>
  text
    .replace(/\r/g, '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/^[-*\u2022\d.)\s]+/, '').trim())
    .filter((s) => s.length > 3);

const has = (s, re) => re.test(s.toLowerCase());
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const DELIVERABLES = [
  ['e-commerce website', /e-?commerce|online store|online shop|sell (?:my |our )?products online|order [a-z ]{0,20}online|buy [a-z ]{0,20}online/],
  ['Mobile app', /mobile app|android|ios|play ?store|app store/],
  ['Website', /website|web ?site|webpage|web page/],
  ['Landing page', /landing page/],
  ['Web app / dashboard', /dashboard|web app|portal|admin panel/],
  ['Logo / branding', /logo|branding|brand identity/],
  ['UI/UX design', /ui|ux|figma|design mockups?|wireframe/],
  ['Chatbot', /chatbot|chat bot/],
];

const FEATURES = [
  ['User login / signup', /login|log in|sign ?up|signin|account/],
  ['Online payments', /payment|pay online|upi|razorpay|stripe|checkout/],
  ['Booking / appointments', /booking|appointment|reservation|schedule/],
  ['Product catalogue', /catalog|catalogue|products?|menu/],
  ['Shopping cart', /cart/],
  ['Search & filters', /search|filter/],
  ['Online ordering', /\border(?:s|ing)?\b[a-z ]{0,20}online|online order|place (?:an )?orders?/],
  ['Pickup / delivery options', /pick ?up|home delivery|deliver(?:y|ies) (?:option|slot|charge)/],
  ['WhatsApp integration', /whatsapp/],
  ['Contact form / enquiries', /contact|enquir|inquir/],
  ['Blog / content pages', /blog|articles?|news/],
  ['Image gallery', /gallery|photos|portfolio/],
  ['Notifications', /notification|sms|email alerts?|reminder/],
  ['Admin panel', /admin/],
  ['Reviews / ratings', /review|rating|testimonial/],
  ['Order tracking', /track(?:ing)? (?:orders?|delivery)|delivery status/],
  ['Multilingual support', /hindi|multilingual|languages?/],
];

function findTimeline(text) {
  const t = text.toLowerCase();
  const m =
    t.match(/\b(?:within|in|by|before|under)\s+(?:the\s+)?(?:next\s+)?(\d+\s*(?:days?|weeks?|months?))/) ||
    t.match(/\b(\d+\s*(?:days?|weeks?|months?))\b/) ||
    t.match(/\b(?:by|before)\s+((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:\s+\d{1,2})?|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|diwali|christmas|new year|next week|next month|end of (?:the )?(?:month|year))/) ||
    t.match(/\b(asap|urgent(?:ly)?|as soon as possible|jaldi)\b/);
  return m ? cap(m[1].trim()) : '';
}

function findBudget(text) {
  const m =
    text.match(/(?:₹|rs\.?|inr)\s?[\d,]+(?:\.\d+)?\s*(?:k|lakh|lakhs|l)?/i) ||
    text.match(/\$\s?[\d,]+(?:\.\d+)?\s*k?/i) ||
    text.match(/[\d,]+(?:\.\d+)?\s*(?:k|lakh|lakhs|rupees|inr|usd|dollars)\b/i) ||
    text.match(/budget (?:is|of|around|about)?\s*([^.,\n]{2,40})/i);
  return m ? (m[1] && !m[0].match(/[\d₹$]/) ? m[1] : m[0]).trim() : '';
}

export function extractDemo(raw) {
  const sents = sentencesOf(raw);
  const lower = raw.toLowerCase();

  const deliverables = DELIVERABLES.filter(([, re]) => re.test(lower)).map(([d]) => d);
  if (deliverables.includes('e-commerce website')) {
    const i = deliverables.indexOf('Website');
    if (i > -1) deliverables.splice(i, 1);
  }
  const scopeIn = FEATURES.filter(([, re]) => re.test(lower)).map(([f]) => f);

  const isLogistics = (s) => /budget|deadline|\b\d+\s*k\b|₹|\brs\.?\s?\d/i.test(s) && s.split(' ').length < 12;
  const goals = sents
    .filter((s) => !isLogistics(s))
    .map(cap)
    .filter((s) => has(s, /\b(want|need|chahiye|goal|aim|looking for|should|help|increase|improve|grow|reach|so that|allow|let)\b/))
    .slice(0, 5);

  const targetUsers = [];
  const userRe = /\b(?:for|target(?:ing)?|aimed at|used by|our)\s+((?:local\s+|small\s+|young\s+|college\s+|working\s+)?(?:customers|clients|users|students|parents|patients|shoppers|businesses|kids|children|women|men|professionals|families|tourists|buyers|members|employees|people)\b[^.,;\n]{0,40})/gi;
  let m;
  while ((m = userRe.exec(raw)) && targetUsers.length < 4) targetUsers.push(cap(m[1].trim()));

  // Plain-language "users are ..." / "customers will be ..." statements
  const userIsRe = /\b(?:users|customers|audience|target audience|clients)\s+(?:are|will be|is|would be)\s+(?:mostly\s+|mainly\s+)?([^.\n]{3,70})/gi;
  while ((m = userIsRe.exec(raw)) && targetUsers.length < 4) targetUsers.push(cap(m[1].trim()));

  const constraints = sents
    .filter((s) => has(s, /\b(must|only|cannot|can't|without|limited|existing|mobile[- ]friendly|responsive|simple|easy to use|no more than|at least|compatible|secure)\b/))
    .map(cap)
    .filter((s) => !goals.includes(s))
    .slice(0, 5);
  if (/\b(?:phones?|mobiles?|mobile[- ]friendly|responsive)\b/i.test(raw) && !/mobile app|android|ios/i.test(raw)) {
    constraints.unshift('Must work well on mobile phones (responsive design)');
  }

  const overview = sents.filter((s) => !isLogistics(s)).slice(0, 2).map(cap).join(' ');
  return {
    title: deliverables[0] ? `${cap(deliverables[0])} project` : cap(sents[0]?.split(' ').slice(0, 6).join(' ') || 'New project'),
    brief: {
      overview,
      goals,
      targetUsers,
      scopeIn,
      scopeOut: [],
      deliverables,
      constraints,
      timeline: findTimeline(raw),
      budget: findBudget(raw),
    },
  };
}

const QUESTION_FOR = {
  overview: 'Could you describe the project and your business in two or three sentences?',
  goals: 'What is the main result you want from this project (e.g. more sales, more bookings, less manual work)?',
  targetUsers: 'Who are the main customers or users this is for?',
  scopeIn: 'Which features are must-haves for the first version?',
  scopeOut: 'Is there anything you specifically do NOT need in the first version?',
  deliverables: 'What exactly should be delivered at the end (website, app, designs, source code, hosting)?',
  constraints: 'Are there any requirements we must follow (brand colours, existing systems, languages, devices)?',
  timeline: 'What is your deadline, and is it fixed or flexible?',
  budget: 'What budget range do you have in mind for this project?',
};

const SEVERITY = { goals: 'high', scopeIn: 'high', deliverables: 'high', timeline: 'high', budget: 'high', targetUsers: 'medium', overview: 'medium', scopeOut: 'low', constraints: 'low' };

export function reviewDemo(brief) {
  const gaps = [];
  const questions = [];
  for (const field of Object.keys(QUESTION_FOR)) {
    const v = brief[field];
    const empty = Array.isArray(v) ? v.length === 0 : !String(v || '').trim();
    if (empty) {
      gaps.push({ field, issue: `${FIELD_LABELS[field]} not mentioned in the request.`, severity: SEVERITY[field] });
      questions.push({ question: QUESTION_FOR[field], field });
    }
  }
  if (/asap|urgent|as soon as possible|jaldi/i.test(brief.timeline)) {
    gaps.push({ field: 'timeline', issue: 'Deadline is "ASAP" - no actual date given.', severity: 'medium' });
    questions.push({ question: 'You mentioned ASAP - what is the latest date that still works for you?', field: 'timeline' });
  }
  const vague = (brief.goals || []).find((g) => /\b(modern|nice|good|attractive|professional|best|cool|simple)\b/i.test(g));
  if (vague) {
    gaps.push({ field: 'goals', issue: `Vague wording: "${vague.slice(0, 80)}" - needs a measurable goal.`, severity: 'medium' });
    questions.push({ question: 'Can you share 2-3 example websites or apps you like, and what you like about them?', field: 'constraints' });
  }
  const order = { high: 0, medium: 1, low: 2 };
  gaps.sort((a, b) => order[a.severity] - order[b.severity]);
  return { gaps, questions, completeness: scoreCompleteness(brief) };
}

export function refineDemo(brief, answered, replies = '') {
  const next = JSON.parse(JSON.stringify(brief));
  for (const { field, answer, question } of answered) {
    const a = String(answer || '').trim();
    if (!a) continue;
    if (field === 'timeline' || field === 'budget' || field === 'overview') {
      next[field] = field === 'overview' && next.overview ? `${next.overview} ${a}` : a;
    } else if (field && Array.isArray(next[field])) {
      a.split(/\n|;|,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean).forEach((x) => next[field].push(cap(x)));
    } else {
      next.constraints.push(`${question.replace(/\?$/, '')}: ${a}`);
    }
  }
  if (replies.trim()) {
    const extra = extractDemo(replies).brief;
    for (const f of ['timeline', 'budget']) if (!next[f] && extra[f]) next[f] = extra[f];
    for (const f of ['goals', 'targetUsers', 'scopeIn', 'deliverables', 'constraints']) {
      for (const x of extra[f]) if (!next[f].includes(x)) next[f].push(x);
    }
  }
  return next;
}
