import { useState } from 'react';
import ChangeList from './ChangeList.jsx';
import { compareBriefs, when } from '../compare.js';

export default function CompareVersions({ versions }) {
  const last = versions.length - 1;
  const [a, setA] = useState(Math.max(0, last - 1));
  const [b, setB] = useState(last);
  if (versions.length < 2) return <p className="muted">Compare opens after the first change.</p>;
  const pick = (label, v, set) => (
    <label className="small grow">{label}
      <select value={v} onChange={(e) => set(Number(e.target.value))}>
        {versions.map((x, i) => <option key={i} value={i}>{i + 1}. {x.note} · {when(x.createdAt)}</option>)}
      </select>
    </label>
  );
  return (
    <section className="compare-box">
      <h3>Compare versions</h3>
      <div className="row wrap gap">{pick('From', a, setA)}{pick('To', b, setB)}</div>
      <ChangeList changes={compareBriefs(versions[a]?.brief, versions[b]?.brief)} />
    </section>
  );
}
