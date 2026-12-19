import { useState } from 'react';

export default function ListEditor({ items, onChange, placeholder }) {
  const [draft, setDraft] = useState('');
  const update = (i, v) => onChange(items.map((x, j) => (j === i ? v : x)));
  const remove = (i) => onChange(items.filter((_, j) => j !== i));
  const add = () => {
    if (!draft.trim()) return;
    onChange([...items, draft.trim()]);
    setDraft('');
  };
  return (
    <div className="list-editor">
      {items.map((item, i) => (
        <div className="list-row" key={i}>
          <span className="bullet">•</span>
          <input value={item} onChange={(e) => update(i, e.target.value)} />
          <button className="icon-btn" onClick={() => remove(i)} title="Remove" aria-label="Remove item">×</button>
        </div>
      ))}
      <div className="list-row add">
        <span className="bullet">+</span>
        <input
          value={draft}
          placeholder={placeholder || 'Add item and press Enter'}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
          onBlur={add}
        />
      </div>
    </div>
  );
}
