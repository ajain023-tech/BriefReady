import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import ChangeList from '../components/ChangeList.jsx';
import { SECTIONS } from '../exportBrief.js';
import { rupees, when } from '../compare.js';

export default function SharedBrief() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [name, setName] = useState('');
  const [field, setField] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const load = () => api(`/share/${token}`).then(setD).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [token]);

  const send = async (path, body, done) => {
    setError('');
    try { setD(await api(`/share/${token}/${path}`, { method: 'POST', body })); done?.(); }
    catch (e) { setError(e.message); if (/changed while/.test(e.message)) api(`/share/${token}`).then(setD).catch(() => {}); }
  };

  if (!d) return error ? <div className="alert">{error}</div> : <div className="loader">Loading brief…</div>;
  const pending = !d.approval || d.changesSinceApproval.length > 0;
  return (
    <div className="narrow shared">
      <p className="muted">Project brief for your review</p>
      <h1>{d.title}</h1>
      {d.approval && <p className="ok">Approved by {d.approval.name} on {when(d.approval.at)}.</p>}
      {d.changesSinceApproval.length > 0 && (
        <section className="card lock"><h3>Changed since you approved it</h3><ChangeList changes={d.changesSinceApproval} /></section>
      )}
      <article className="card preview">
        {SECTIONS.map(([k, label, kind]) => (
          <section key={k}><h2>{label}</h2>
            {kind === 'list' && d.brief[k].length > 0 ? <ul>{d.brief[k].map((x) => <li key={x}>{x}</li>)}</ul>
              : <p className={d.brief[k]?.length ? '' : 'muted'}>{(kind !== 'list' && d.brief[k]) || 'Not specified'}</p>}
          </section>
        ))}
        {d.estimate && (
          <section><h2>Timeline and cost (estimate)</h2>
            <ol className="milestones">{d.estimate.milestones.map((m) => <li key={m.name}><b>{m.name}</b><span>{rupees(m.cost)} · by week {m.dueWeek}</span></li>)}</ol>
            <p><b>{rupees(d.estimate.totals.cost)}</b>, about {d.estimate.totals.weeks} weeks</p></section>
        )}
      </article>
      <section className="card mt">
        <h3>Your response</h3>
        <label className="small">Your name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></label>
        <label className="small">About
          <select value={field} onChange={(e) => setField(e.target.value)}><option value="">The whole brief</option>{SECTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>
        <label className="small">Comment<textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} /></label>
        {error && <div className="alert" role="alert">{error}</div>}
        <div className="row wrap gap mt">
          <button className="btn btn-ghost" disabled={!name.trim() || !text.trim()} onClick={() => send('comments', { name, field, text }, () => setText(''))}>Send comment</button>
          {pending && <button className="btn btn-primary" disabled={!name.trim()} onClick={() => send('approve', { name, version: d.version })}>Approve this brief</button>}
        </div>
      </section>
      {d.comments.length > 0 && <section className="card mt"><h3>Comments</h3>{d.comments.map((c, i) => <p className="comment" key={i}><b>{c.name}</b> <span className="muted small">{when(c.createdAt)}</span><br />{c.text}</p>)}</section>}
    </div>
  );
}
