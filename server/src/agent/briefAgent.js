// The BriefReady agent. It works in steps instead of one prompt:
//   1. extract  - read the raw request and fill the brief schema
//   2. review   - check its own brief for gaps / vague parts, write client questions
//   3. refine   - merge client answers back in, then review again
// Each step uses Gemini when a key is set, and falls back to the demo engine
// if there is no key or the AI call fails, so the product never breaks.

import { generateJson, geminiEnabled } from './gemini.js';
import { normalizeBrief, normalizeReview, parseJson, scoreCompleteness, ALL_FIELDS } from './schema.js';
import { extractDemo, reviewDemo, refineDemo } from './demo.js';

const BRIEF_SHAPE = `{
  "title": "short project title (max 8 words)",
  "brief": {
    "overview": "2-3 sentence summary of the project",
    "goals": ["business goals / outcomes"],
    "targetUsers": ["who will use it"],
    "scopeIn": ["features / work that IS included"],
    "scopeOut": ["things explicitly NOT included"],
    "deliverables": ["what will be handed over"],
    "constraints": ["requirements, limits, tech or brand rules"],
    "timeline": "deadline or duration, empty if unknown",
    "budget": "budget as stated, empty if unknown"
  }
}`;

const EXTRACT_SYSTEM = `You are BriefReady, an assistant that turns messy client requests into clear project briefs for freelancers and agencies.
Rules:
- Use ONLY information stated or clearly implied in the request. Never invent budgets, dates, numbers or features.
- If something is not mentioned, leave the string empty or the list empty.
- Write short, clear bullet-style items in English, even if the request mixes Hindi/Hinglish.
- Respond with JSON only, exactly in this shape:
${BRIEF_SHAPE}`;

const REVIEW_SYSTEM = `You are the quality-check step of BriefReady. You receive a client's raw request and a draft brief.
Find what is missing, vague or contradictory, and write questions the freelancer should send the client.
Rules:
- Gaps must be concrete (e.g. "No deadline given", "'Modern design' is not measurable").
- Questions must be polite, specific, and answerable in one line. Max 8 questions, most important first.
- "field" must be one of: ${ALL_FIELDS.join(', ')}.
- completeness: 0-100, how ready this brief is to start work.
Respond with JSON only:
{ "gaps": [{"field": "...", "issue": "...", "severity": "high|medium|low"}],
  "questions": [{"question": "...", "field": "..."}],
  "completeness": 0 }`;

const REFINE_SYSTEM = `You are the refine step of BriefReady. You receive the original client request, the current brief, and the client's answers to clarifying questions.
Update the brief using the answers. Keep everything that is still correct, add new details, and fix anything the answers contradict. Never invent facts.
Respond with JSON only, exactly in this shape:
${BRIEF_SHAPE}`;

async function aiOr(fallback, fn) {
  if (!geminiEnabled()) return { ...fallback(), engine: 'demo' };
  try {
    return { ...(await fn()), engine: 'gemini' };
  } catch (err) {
    console.warn('[agent] Gemini failed, using demo engine:', err.message);
    return { ...fallback(), engine: 'demo-fallback' };
  }
}

export async function extract(rawRequest) {
  return aiOr(
    () => extractDemo(rawRequest),
    async () => {
      const text = await generateJson(EXTRACT_SYSTEM, `Client request:\n"""\n${rawRequest}\n"""`);
      const json = parseJson(text);
      return { title: String(json.title || '').slice(0, 140), brief: json.brief || json };
    }
  ).then((r) => ({ ...r, brief: normalizeBrief(r.brief) }));
}

export async function review(rawRequest, brief) {
  const r = await aiOr(
    () => reviewDemo(brief),
    async () => {
      const text = await generateJson(
        REVIEW_SYSTEM,
        `Client request:\n"""\n${rawRequest}\n"""\n\nDraft brief:\n${JSON.stringify(brief, null, 2)}`
      );
      return parseJson(text);
    }
  );
  const out = normalizeReview({ ...r, brief });
  // Keep the score honest: never report more than the filled sections allow.
  out.completeness = Math.min(out.completeness, scoreCompleteness(brief) + 10);
  return { ...out, engine: r.engine };
}

export async function refine(rawRequest, brief, answered, replies = '') {
  const r = await aiOr(
    () => ({ brief: refineDemo(brief, answered, replies) }),
    async () => {
      const qa = answered.map((q) => `Q: ${q.question}\nA: ${q.answer}`).join('\n\n');
      const text = await generateJson(
        REFINE_SYSTEM,
        `Original request:\n"""\n${rawRequest}\n"""\n\nCurrent brief:\n${JSON.stringify(brief, null, 2)}\n\nClient answers:\n${qa || '(none)'}\n\nOther client replies:\n${replies || '(none)'}`
      );
      const json = parseJson(text);
      return { brief: json.brief || json };
    }
  );
  return { brief: normalizeBrief(r.brief), engine: r.engine };
}

// Full pipeline for a new request: extract, then self-review.
export async function analyze(rawRequest) {
  const ex = await extract(rawRequest);
  const rv = await review(rawRequest, ex.brief);
  return {
    title: ex.title || 'Untitled brief',
    brief: ex.brief,
    gaps: rv.gaps,
    questions: rv.questions,
    completeness: rv.completeness,
    engine: ex.engine === rv.engine ? ex.engine : `${ex.engine}/${rv.engine}`,
  };
}
