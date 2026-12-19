# BriefReady

**Paste a messy client request. Get a clear, editable project brief.**

BriefReady is a full-stack web app with an AI agent at its core. Freelancers, agencies and student teams paste whatever the client sent — a WhatsApp message, an email, call notes, even Hinglish — and the agent turns it into a structured project brief, finds what's missing, and writes the questions to send back to the client.

> Built for **CodeWarriors India 2026** · Tracks: **Agentic AI** + **Full-Stack Product Engineering**
> Team **anushkaj2100** — Anushka Jain (team leader, backend & AI) · Yug Thakral (frontend)

**Live demo:** _add your Vercel link here_ · **Round 2 PDF:** [docs/BriefReady_Round2_Project.pdf](docs/BriefReady_Round2_Project.pdf) · **Submission text:** [SUBMISSION.md](SUBMISSION.md)

![BriefReady brief view](docs/screenshots/brief.png)

---

## The problem

Most projects start with a client message that is vague or incomplete. Budget, deadline, target users and must-have features are often never stated, so someone spends hours rewriting it into a brief — and the gaps still surface mid-project as rework and scope disputes.

## How it works — the agent

Instead of a single prompt, BriefReady's agent works in steps:

| Step | What happens |
|------|--------------|
| **1. Extract** | Reads the raw request and fills a fixed brief schema: overview, goals, target users, in/out of scope, deliverables, constraints, timeline, budget. It never invents facts. |
| **2. Self-review** | Checks its own draft for missing, vague or contradictory parts, rates each gap (high / medium / low) and writes clarifying questions for the client. |
| **3. Refine** | When the client answers (per question, or by pasting their whole reply), the agent merges the answers into the brief and **reviews it again**. |

Every AI output is validated and normalized against the brief schema before it is saved, so a bad model response can never break the app. If no Gemini key is set (or Gemini fails), a built-in rule-based **demo engine** takes over so the product always works.

## Features

- Paste any client request (English or Hinglish) → structured brief in seconds
- Gap detection with severity, highlighted right on the brief
- Ready-to-send client questions (one click "Copy message")
- Refine with answers or a pasted client reply → brief updates and is re-checked
- Fully editable brief (every section, add/remove items)
- Completeness score
- Version history of every change
- Export: copy as Markdown, download `.md`, print / save as PDF
- Accounts with secure login (bcrypt + JWT); briefs saved per user

## Tech stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite, React Router |
| Backend | Node.js, Express |
| Database | MongoDB (Mongoose) |
| AI | Google Gemini (REST, JSON output) + rule-based fallback engine |
| Auth | bcryptjs, JSON Web Tokens |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

```
client (React)  ──►  Express API  ──►  BriefReady agent  ──►  Gemini
                          │              extract → review → refine
                          ▼
                       MongoDB  (users, briefs, versions)
```

## Project structure

```
BriefReady/
├── client/                 React frontend
│   └── src/
│       ├── pages/          Landing, Auth, Dashboard, NewBrief, BriefView
│       ├── components/     ListEditor, Completeness ring
│       ├── api.js          API client
│       └── exportBrief.js  Markdown / message export
├── server/                 Express API
│   ├── src/
│   │   ├── agent/          briefAgent (steps), gemini client, demo engine, schema
│   │   ├── models/         User, Brief
│   │   ├── routes/         auth, briefs
│   │   └── middleware/     JWT auth
│   └── test/               agent tests (node --test)
├── docs/                   Round 2 project PDF, screenshots
│   └── pdf/                PDF source (project.html) + build_pdf.py
└── render.yaml             Render blueprint for the API
```

## API

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in, returns JWT |
| GET | `/api/briefs` | List my briefs |
| POST | `/api/briefs/analyze` | Raw request → agent → saved brief |
| GET | `/api/briefs/:id` | Get one brief |
| PUT | `/api/briefs/:id` | Save edits / answers |
| POST | `/api/briefs/:id/refine` | Merge client answers, re-review |
| POST | `/api/briefs/:id/review` | Re-run the agent's quality check |
| DELETE | `/api/briefs/:id` | Delete brief |

## Run locally

Requirements: Node 18+, a MongoDB connection string (free MongoDB Atlas cluster works).

```bash
# backend
cd server
cp .env.example .env      # fill MONGODB_URI, JWT_SECRET, optional GEMINI_API_KEY
npm install
npm run dev               # http://localhost:5000

# frontend (new terminal)
cd client
cp .env.example .env      # VITE_API_URL=http://localhost:5000
npm install
npm run dev               # http://localhost:5173
```

Run the agent tests: `cd server && npm test`

Rebuild the project PDF with your links: `python docs/pdf/build_pdf.py --live https://YOUR-APP.vercel.app` (needs `pip install playwright && playwright install chromium`)

## Deploy

See **[DEPLOY.md](DEPLOY.md)** for step-by-step instructions (MongoDB Atlas → Render → Vercel, all free tiers).

## Roadmap (Round 3)

1. **Timeline & estimate** — milestones with an adjustable effort and cost estimate
2. **Version compare** — side-by-side view of what changed between revisions
3. **Client share link** — client can review, comment on and approve the brief; PDF/DOCX export

## Team

- **Anushka Jain** — team leader, backend, AI agent
- **Yug Thakral** — frontend, UX

## License

MIT
