import { Link } from 'react-router-dom';

const steps = [
  ['1', 'Paste', 'Drop in the raw client message - WhatsApp, email or call notes.'],
  ['2', 'Understand', 'The AI agent pulls out goals, scope, deliverables, users, timeline and budget.'],
  ['3', 'Clarify', 'It flags what is missing or vague and writes questions for your client.'],
  ['4', 'Deliver', 'Edit the brief, refine it with the client\u2019s answers, and export it.'],
];

export default function Landing() {
  return (
    <div className="landing">
      <section className="hero">
        <p className="kicker">For freelancers, agencies & student teams</p>
        <h1>Turn a messy client request into a clear project brief.</h1>
        <p className="lead">
          Paste what the client sent. BriefReady's AI agent builds a structured brief, finds the gaps, and writes the
          questions you should ask - before any work starts.
        </p>
        <div className="hero-cta">
          <Link to="/register" className="btn btn-primary btn-lg">Create a free account</Link>
          <Link to="/login" className="btn btn-ghost btn-lg">Log in</Link>
        </div>
      </section>

      <section className="compare">
        <div className="compare-card raw">
          <h3>What the client sends</h3>
          <p>
            "hi i need a website for my bakery, people should order cakes online and pay with upi. make it look modern
            and mobile friendly. need before diwali, budget around 25k"
          </p>
        </div>
        <div className="compare-arrow">→</div>
        <div className="compare-card done">
          <h3>What you get</h3>
          <ul>
            <li><b>Deliverables:</b> e-commerce website</li>
            <li><b>In scope:</b> product catalogue, online payments</li>
            <li><b>Timeline:</b> before Diwali · <b>Budget:</b> Rs 25,000</li>
            <li className="warn">Missing: target users, out-of-scope items</li>
            <li className="q">Ask: "Who are your main customers?"</li>
          </ul>
        </div>
      </section>

      <section className="steps">
        {steps.map(([n, t, d]) => (
          <div className="step" key={n}>
            <span className="step-num">{n}</span>
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
