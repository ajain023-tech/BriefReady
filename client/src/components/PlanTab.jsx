import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { rupees } from '../compare.js';
import ChangeList from './ChangeList.jsx';

export default function PlanTab({ id, dirty, updatedAt }) {
  const [plan, setPlan] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');

  const take = (p) => {
    setPlan(p);
    setDraft({ rate: p.estimate.rate, hoursPerWeek: p.estimate.hoursPerWeek, items: p.estimate.items });
  };
  useEffect(() => {
    api(`/briefs/${id}/plan`).then(take).catch((e) => setError(e.message));
  }, [id, updatedAt]);

  const save = () => api(`/briefs/${id}/plan`, { method: 'PUT', body: draft }).then(take).catch((e) => setError(e.message));

  if (error) return <div className="alert">{error}</div>;
  if (!plan) return <div className="loader">Working out the estimate…</div>;
  const { estimate: e, changeOrder: co } = plan;
  return (
    <div className="plan">
      {dirty && <div className="notice">Save the brief to update this estimate.</div>}
      {co?.changed && (
        <section className="card lock">
          <h3>Scope changed after approval</h3>
          <p>
            Change order: <b>{co.extraHours >= 0 ? '+' : '−'}{Math.abs(co.extraHours)} hours, {co.extraCost >= 0 ? '+' : '−'}{rupees(Math.abs(co.extraCost))}</b>
          </p>
          <ChangeList changes={co.changes} />
        </section>
      )}
      <section className="card">
        <div className="stats">
          <div><b>{rupees(e.totals.cost)}</b><span>estimated cost</span></div>
          <div><b>{e.totals.hours} h</b><span>total effort</span></div>
          <div><b>{e.totals.weeks} wk</b><span>at {e.hoursPerWeek} h a week</span></div>
        </div>
        {e.budget && (
          <p className={e.budget.fits ? 'ok' : 'over'}>
            {e.budget.fits ? 'Fits the stated budget of ' : `${rupees(e.budget.gap)} over the stated budget of `}{rupees(e.budget.stated)}.
          </p>
        )}
        {e.milestones.length === 0 && <p className="muted">Add in-scope features to the brief to get an estimate.</p>}
        <ol className="milestones">
          {e.milestones.map((m) => <li key={m.name}><b>{m.name}</b><span>{m.hours} h · {rupees(m.cost)} · by week {m.dueWeek}</span></li>)}
        </ol>
      </section>
      <section className="card">
        <h3>Adjust the numbers</h3>
        <p className="muted small">Starting hours are rough defaults. Change them to match how you work.</p>
        <div className="row wrap gap">
          <label className="small">Rate (₹ per hour)<input type="number" min="0" value={draft.rate} onChange={(x) => setDraft({ ...draft, rate: x.target.value })} /></label>
          <label className="small">Hours per week<input type="number" min="1" value={draft.hoursPerWeek} onChange={(x) => setDraft({ ...draft, hoursPerWeek: x.target.value })} /></label>
        </div>
        {draft.items.map((it, i) => (
          <label className="effort" key={it.name}><span>{it.name}</span>
            <input type="number" min="0" aria-label={`Hours for ${it.name}`} value={it.hours}
              onChange={(x) => setDraft({ ...draft, items: draft.items.map((y, j) => (j === i ? { ...y, hours: x.target.value } : y)) })} />
          </label>
        ))}
        <button className="btn btn-primary mt" onClick={save}>Update estimate</button>
      </section>
    </div>
  );
}
