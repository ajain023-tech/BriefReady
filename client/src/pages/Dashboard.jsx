import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Completeness from '../components/Completeness.jsx';

export default function Dashboard() {
  const [briefs, setBriefs] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/briefs').then((d) => setBriefs(d.briefs)).catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Your briefs</h1>
          <p className="muted">Every client request you've turned into a brief.</p>
        </div>
        <Link to="/briefs/new" className="btn btn-primary">+ New brief</Link>
      </div>
      {error && <div className="alert">{error}</div>}
      {!briefs && !error && <div className="loader">Loading…</div>}
      {briefs?.length === 0 && (
        <div className="empty card">
          <h3>No briefs yet</h3>
          <p className="muted">Paste your first client request and let the agent build the brief.</p>
          <Link to="/briefs/new" className="btn btn-primary">Create your first brief</Link>
        </div>
      )}
      <div className="grid">
        {briefs?.map((b) => (
          <Link to={`/briefs/${b.id}`} key={b.id} className="card brief-card">
            <Completeness value={b.completeness} size={56} />
            <div>
              <h3>{b.title}</h3>
              <p className="muted small">
                {b.openGaps ? `${b.openGaps} open gap${b.openGaps > 1 ? 's' : ''}` : 'No open gaps'} · updated{' '}
                {new Date(b.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
