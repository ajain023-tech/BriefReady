import { SECTIONS } from '../exportBrief.js';

const LABEL = Object.fromEntries(SECTIONS.map(([k, l]) => [k, l]));

export default function ChangeList({ changes }) {
  if (!changes.length) return <p className="muted">Nothing changed.</p>;
  return (
    <ul className="changes">
      {changes.map((c) => (
        <li key={c.field}>
          <b>{LABEL[c.field]}</b>
          {c.added ? (
            <>
              {c.added.map((x) => <div className="add" key={`a${x}`}>+ {x}</div>)}
              {c.removed.map((x) => <div className="del" key={`r${x}`}>− {x}</div>)}
            </>
          ) : (
            <>
              {c.before && <div className="del">− {c.before}</div>}
              {c.after && <div className="add">+ {c.after}</div>}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
