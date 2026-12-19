import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const SAMPLES = [
  {
    label: 'Bakery website',
    text: `hi i need a website for my bakery in noida. people should see our menu and order cakes online and pay with upi. make it look modern and mobile friendly. need before diwali, budget around 25k`,
  },
  {
    label: 'Coaching app',
    text: `Hello, we run a coaching institute for class 11-12 students. We want an app where students can watch recorded lectures, take weekly tests and see their scores. Parents should also get updates. We already have videos on YouTube. Please tell how soon you can do it.`,
  },
  {
    label: 'Gym (Hinglish)',
    text: `bhai mere gym ke liye ek website chahiye jisme members online membership le sake aur trainer ka slot book kar sake. whatsapp pe reminder bhi jaye toh accha hai. jaldi chahiye`,
  },
];

const STAGES = ['Reading the request…', 'Extracting goals, scope and deliverables…', 'Checking for gaps and vague parts…', 'Writing questions for your client…'];

export default function NewBrief() {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!busy) return;
    setStage(0);
    const t = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 1800);
    return () => clearInterval(t);
  }, [busy]);

  async function analyze() {
    setError('');
    setBusy(true);
    try {
      const { brief } = await api('/briefs/analyze', { method: 'POST', body: { rawRequest: text } });
      navigate(`/briefs/${brief._id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="narrow">
      <h1>New brief</h1>
      <p className="muted">Paste the client's message exactly as you received it - any format, English or Hinglish.</p>
      <div className="card">
        <textarea
          className="big-input"
          placeholder="e.g. Hi, I need a website for my shop where customers can…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={busy}
          maxLength={12000}
        />
        <div className="row between wrap">
          <div className="samples">
            <span className="muted small">Try a sample:</span>
            {SAMPLES.map((s) => (
              <button key={s.label} className="chip" onClick={() => setText(s.text)} disabled={busy}>{s.label}</button>
            ))}
          </div>
          <span className="muted small">{text.length}/12000</span>
        </div>
        {error && <div className="alert">{error}</div>}
        {busy ? (
          <div className="agent-progress">
            {STAGES.map((s, i) => (
              <div key={s} className={`agent-step ${i < stage ? 'done' : i === stage ? 'active' : ''}`}>
                <span className="dot" /> {s}
              </div>
            ))}
          </div>
        ) : (
          <button className="btn btn-primary btn-lg btn-block" onClick={analyze} disabled={text.trim().length < 20}>
            Build my brief
          </button>
        )}
      </div>
    </div>
  );
}
