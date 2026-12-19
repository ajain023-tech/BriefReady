export const SECTIONS = [
  ['overview', 'Project overview', 'text'],
  ['goals', 'Goals', 'list'],
  ['targetUsers', 'Target users', 'list'],
  ['scopeIn', 'In scope', 'list'],
  ['scopeOut', 'Out of scope', 'list'],
  ['deliverables', 'Deliverables', 'list'],
  ['constraints', 'Constraints', 'list'],
  ['timeline', 'Timeline', 'line'],
  ['budget', 'Budget', 'line'],
];

export function toMarkdown(title, brief, questions = []) {
  const out = [`# ${title}`, ''];
  for (const [key, label, kind] of SECTIONS) {
    const v = brief[key];
    out.push(`## ${label}`);
    if (kind === 'list') out.push(v?.length ? v.map((x) => `- ${x}`).join('\n') : '_Not specified_');
    else out.push(v?.trim() ? v : '_Not specified_');
    out.push('');
  }
  const open = questions.filter((q) => !q.answer?.trim());
  if (open.length) {
    out.push('## Open questions for the client');
    open.forEach((q, i) => out.push(`${i + 1}. ${q.question}`));
    out.push('');
  }
  out.push('---', '_Generated with BriefReady_');
  return out.join('\n');
}

export function questionsMessage(questions) {
  const open = questions.filter((q) => !q.answer?.trim());
  return [
    'Hi! Thanks for sharing the project details. To make sure we get everything right, could you help with a few quick questions?',
    '',
    ...open.map((q, i) => `${i + 1}. ${q.question}`),
    '',
    'Thank you!',
  ].join('\n');
}

export function download(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
