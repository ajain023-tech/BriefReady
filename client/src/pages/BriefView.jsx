import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Completeness from '../components/Completeness.jsx';
import ListEditor from '../components/ListEditor.jsx';
import PlanTab from '../components/PlanTab.jsx';
import ShareTab from '../components/ShareTab.jsx';
import CompareVersions from '../components/CompareVersions.jsx';
import { SECTIONS, toMarkdown, questionsMessage, download } from '../exportBrief.js';

const LABEL = Object.fromEntries(SECTIONS.map(([k, l]) => [k, l]));

export default function BriefView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [brief, setBrief] = useState(null);
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState([]);
  const [replies, setReplies] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState('brief');

  const load = (d) => {
    setDoc(d);
    setBrief(d.brief);
    setTitle(d.title);
    setQuestions(d.questions);
    setDirty(false);
  };

  useEffect(() => {
    api(`/briefs/${id}`).then((d) => load(d.brief)).catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const setField = (k, v) => {
    setBrief({ ...brief, [k]: v });
    setDirty(true);
  };
  const setAnswer = (qid, answer) => setQuestions(questions.map((q) => (q._id === qid ? { ...q, answer } : q)));

  async function run(label, fn) {
    setError('');
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  const save = () =>
    run('save', async () => {
      const d = await api(`/briefs/${id}`, { method: 'PUT', body: { title, brief, questions } });
      load(d.brief);
      setToast('Brief saved');
    });

  const recheck = () =>
    run('review', async () => {
      if (dirty) await api(`/briefs/${id}`, { method: 'PUT', body: { title, brief, questions } });
      const d = await api(`/briefs/${id}/review`, { method: 'POST' });
      load(d.brief);
      setToast('Agent re-checked the brief');
    });

  const refine = () =>
    run('refine', async () => {
      if (dirty) await api(`/briefs/${id}`, { method: 'PUT', body: { title, brief } });
      const d = await api(`/briefs/${id}/refine`, { method: 'POST', body: { questions, replies } });
      load(d.brief);
      setReplies('');
      setToast('Brief updated with client answers');
    });

  const remove = () => {
    if (!window.confirm('Delete this brief? This cannot be undone.')) return;
    run('delete', async () => {
      await api(`/briefs/${id}`, { method: 'DELETE' });
      navigate('/');
    });
  };

  const copy = async (text, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast(msg);
    } catch {
      setError('Could not copy - your browser blocked clipboard access.');
    }
  };

  if (error && !doc) return <div className="alert">{error}</div>;
  if (!doc) return <div className="loader">Loading brief…</div>;

  // "Open" = not yet answered in the saved brief (the user may be typing an answer now)
  const openQs = questions.filter((q) => !doc.questions.find((d) => d._id === q._id)?.answer);
  const answeredQs = questions.filter((q) => doc.questions.find((d) => d._id === q._id)?.answer);
  const md = toMarkdown(title, brief, openQs);
  const hasAnswers = openQs.some((q) => q.answer?.trim()) || replies.trim();

  return (
    <div className="brief-page">
      <div className="brief-head card">
        <Completeness value={doc.completeness} size={72} />
        <div className="grow">
          <input className="title-input" value={title} onChange={(e) => { setTitle(e.target.value); setDirty(true); }} />
          <p className="muted small">
            {doc.gaps.length} gap{doc.gaps.length === 1 ? '' : 's'} · {openQs.length} open question{openQs.length === 1 ? '' : 's'} ·
            engine: <span className="badge">{doc.engine}</span>
          </p>
        </div>
        <div className="actions">
          <button className="btn btn-primary" onClick={save} disabled={!dirty || !!busy}>
            {busy === 'save' ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}
          </button>
          <button className="btn btn-ghost" onClick={recheck} disabled={!!busy}>{busy === 'review' ? 'Checking…' : 'Re-check'}</button>
        </div>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="tabs no-print">
        {[['brief', 'Brief'], ['plan', 'Timeline & cost'], ['share', 'Client link'], ['export', 'Export'], ['history', `History (${doc.versions.length})`], ['source', 'Original request']].map(([k, l]) => (
          <button key={k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'brief' && (
        <div className="brief-layout">
          <section className="card editor">
            {SECTIONS.map(([key, label, kind]) => (
              <div className={`field ${doc.gaps.some((g) => g.field === key) ? 'has-gap' : ''}`} key={key}>
                <label className="field-label">
                  {label}
                  {doc.gaps.some((g) => g.field === key) && <span className="gap-pill">needs info</span>}
                </label>
                {kind === 'text' && (
                  <textarea rows={3} value={brief[key]} onChange={(e) => setField(key, e.target.value)} placeholder="Not specified yet" />
                )}
                {kind === 'line' && (
                  <input value={brief[key]} onChange={(e) => setField(key, e.target.value)} placeholder="Not specified yet" />
                )}
                {kind === 'list' && <ListEditor items={brief[key]} onChange={(v) => setField(key, v)} />}
              </div>
            ))}
          </section>

          <aside className="side">
            <div className="card">
              <h3>Gaps found by the agent</h3>
              {doc.gaps.length === 0 ? (
                <p className="muted">No gaps - this brief looks ready to start.</p>
              ) : (
                <ul className="gaps">
                  {doc.gaps.map((g, i) => (
                    <li key={i} className={`sev-${g.severity}`}>
                      <span className="sev">{g.severity}</span>
                      <div><b>{LABEL[g.field] || g.field}</b> - {g.issue}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card">
              <div className="row between">
                <h3>Questions for your client</h3>
                {openQs.length > 0 && (
                  <button className="btn btn-ghost btn-sm" onClick={() => copy(questionsMessage(openQs), 'Questions copied - paste them to your client')}>
                    Copy message
                  </button>
                )}
              </div>
              {openQs.length === 0 && <p className="muted">No open questions.</p>}
              {openQs.map((q, i) => (
                <div className="question" key={q._id}>
                  <p>{i + 1}. {q.question}</p>
                  <input placeholder="Client's answer (optional)" value={q.answer || ''} onChange={(e) => setAnswer(q._id, e.target.value)} />
                </div>
              ))}
              <label className="field-label mt">Or paste the client's full reply</label>
              <textarea rows={3} value={replies} onChange={(e) => setReplies(e.target.value)} placeholder="Paste their WhatsApp/email reply here" />
              <button className="btn btn-primary btn-block mt" onClick={refine} disabled={!hasAnswers || !!busy}>
                {busy === 'refine' ? 'Agent is updating the brief…' : 'Refine brief with answers'}
              </button>
              {answeredQs.length > 0 && (
                <details className="mt">
                  <summary className="muted small">{answeredQs.length} answered question(s)</summary>
                  {answeredQs.map((q) => (
                    <p key={q._id} className="small"><b>{q.question}</b><br />{q.answer}</p>
                  ))}
                </details>
              )}
            </div>
          </aside>
        </div>
      )}

      {tab === 'plan' && <PlanTab id={id} dirty={dirty} updatedAt={doc.updatedAt} />}
      {tab === 'share' && <ShareTab doc={doc} dirty={dirty} onChange={load} onCopy={copy} />}

      {tab === 'export' && (
        <div className="card">
          <div className="row wrap gap no-print">
            <button className="btn btn-primary" onClick={() => copy(md, 'Brief copied as Markdown')}>Copy as Markdown</button>
            <button className="btn btn-ghost" onClick={() => download(`${title.replace(/[^\w-]+/g, '_') || 'brief'}.md`, md)}>Download .md</button>
            <button className="btn btn-ghost" onClick={() => window.print()}>Print / Save as PDF</button>
          </div>
          <article className="preview">
            <h1>{title}</h1>
            {SECTIONS.map(([key, label, kind]) => (
              <section key={key}>
                <h2>{label}</h2>
                {kind === 'list' ? (
                  brief[key].length ? <ul>{brief[key].map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="muted">Not specified</p>
                ) : (
                  <p className={brief[key] ? '' : 'muted'}>{brief[key] || 'Not specified'}</p>
                )}
              </section>
            ))}
            {openQs.length > 0 && (
              <section>
                <h2>Open questions for the client</h2>
                <ol>{openQs.map((q) => <li key={q._id}>{q.question}</li>)}</ol>
              </section>
            )}
          </article>
        </div>
      )}

      {tab === 'history' && (
        <div className="card">
          <CompareVersions versions={doc.versions} />
          <ol className="history">
            {[...doc.versions].reverse().map((v, i) => (
              <li key={i}>
                <div className="row between">
                  <b>{v.note}</b>
                  <span className="muted small">
                    {new Date(v.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    {v.completeness != null && ` · ${v.completeness}%`}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {tab === 'source' && (
        <div className="card">
          <h3>Original client request</h3>
          <pre className="source">{doc.rawRequest}</pre>
          {doc.clientReplies && (
            <>
              <h3 className="mt">Client replies</h3>
              <pre className="source">{doc.clientReplies}</pre>
            </>
          )}
          <button className="btn btn-danger mt" onClick={remove} disabled={!!busy}>Delete brief</button>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
