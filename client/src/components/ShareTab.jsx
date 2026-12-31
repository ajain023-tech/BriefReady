import { useState } from 'react';
import { api } from '../api.js';
import { SECTIONS } from '../exportBrief.js';
import { when } from '../compare.js';

const LABEL = Object.fromEntries(SECTIONS.map(([k, l]) => [k, l]));

export default function ShareTab({ doc, dirty, onChange, onCopy }) {
  const [error, setError] = useState('');
  const token = doc.share?.token;
  const link = token ? `${window.location.origin}/s/${token}` : '';
  const call = (method, body) =>
    api(`/briefs/${doc._id}/share`, { method, body }).then((d) => onChange(d.brief)).catch((e) => setError(e.message));

  return (
    <div className="card">
      {error && <div className="alert">{error}</div>}
      <h3>Client link</h3>
      <p className="muted">Your client can read, comment on and approve the brief without an account. They never see the original request.</p>
      {dirty && <div className="notice">Save the brief before you share or change the link.</div>}
      {!token && <button className="btn btn-primary" disabled={dirty} onClick={() => call('POST', { showEstimate: false })}>Create client link</button>}
      {token && (
        <>
          <input readOnly value={link} aria-label="Client link" onFocus={(e) => e.target.select()} />
          <div className="row wrap gap mt">
            <button className="btn btn-primary" onClick={() => onCopy(link, 'Client link copied')}>Copy link</button>
            <label className="row small"><input type="checkbox" className="check" disabled={dirty} checked={!!doc.share.showEstimate}
              onChange={(e) => call('POST', { showEstimate: e.target.checked })} /> Show timeline and cost</label>
            <button className="btn btn-danger" disabled={dirty} onClick={() => call('DELETE')}>Turn off link</button>
          </div>
        </>
      )}
      <h3 className="mt">Approval</h3>
      {doc.approval?.at ? <p className="ok">Approved by {doc.approval.name} on {when(doc.approval.at)}. Later changes appear as a change order.</p>
        : <p className="muted">Not approved yet.</p>}
      <h3 className="mt">Client comments ({doc.comments?.length || 0})</h3>
      {(doc.comments || []).map((c, i) => (
        <p className="comment" key={i}><b>{c.name}</b> {c.field && <span className="badge">{LABEL[c.field]}</span>} <span className="muted small">{when(c.createdAt)}</span><br />{c.text}</p>
      ))}
    </div>
  );
}
