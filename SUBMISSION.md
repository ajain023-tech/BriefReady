# CodeWarriors India 2026 — Round 2 submission

Team **anushkaj2100** · Anushka Jain (team leader, backend & AI) · Yug Thakral (frontend)
Tracks: Agentic AI + Full-Stack Product Engineering

| Item | Link |
|------|------|
| Working project link | _add after deploying (see DEPLOY.md)_ |
| Source code | https://github.com/ajain023-tech/BriefReady |
| Updated project PDF | [docs/BriefReady_Round2_Project.pdf](docs/BriefReady_Round2_Project.pdf) |
| Demo video (optional) | _add if recorded_ |

---

## Project title
BriefReady — paste a messy client request, get a clear, editable project brief

## One-line summary
An AI agent that turns vague client messages (WhatsApp, email, call notes, Hinglish) into a structured project brief, finds what's missing, writes the questions to send back, and updates the brief when the client answers.

## Problem
Most client projects start with a vague or incomplete message. Budget, deadline, target users and must-have features are often never stated, so freelancers, agencies and student teams spend hours rewriting requests into briefs, and the gaps still show up mid-project as rework and scope disputes.

## What we built in Round 2
The central workflow from our Round 1 proposal now works end to end as a usable web product:

1. **Paste** any client request (sample requests included, English and Hinglish).
2. **Extract**: the agent fills a fixed brief schema: overview, goals, target users, scope in/out, deliverables, constraints, timeline and budget. It does not invent facts.
3. **Self-review**: the agent checks its own draft, lists gaps rated high/medium/low, highlights them on the brief, and writes clarifying questions (one-click "Copy message").
4. **Refine**: the user enters the client's answers, or pastes the full reply. The agent merges them into the brief and reviews it again, and the completeness score goes up.
5. **Deliver**: every section is editable, each change is saved to version history, and the brief can be exported as Markdown or PDF.

Also included: secure accounts (bcrypt + JWT), briefs saved per user, a completeness score, rate limiting, and a rule-based fallback engine so the app keeps working if the AI service is unavailable.

## Why it is agentic
Instead of one prompt and one answer, the agent runs in steps (extract → self-review → refine → review again). It checks its own output for missing information and rebuilds the brief when new information arrives. Every model reply is validated against the brief schema before saving.

## Tech stack
React 18 + Vite (Vercel) · Node.js + Express (Render) · MongoDB Atlas · Google Gemini 2.5 Flash (JSON output) · bcrypt, JWT · Node test runner

## How to test the live app (2 minutes)
1. Open the live link and click **Create a free account**.
2. Click **New brief**, pick a sample (e.g. "Bakery website" or "Gym (Hinglish)"), and click **Build my brief**.
3. Look at the **Gaps** panel and the **Questions for your client**.
4. Type an answer to one or two questions (e.g. "Families and office workers in Noida"), then click **Refine brief with answers**. The brief updates and the completeness score rises.
5. Edit any section, then open the **History** and **Export** tabs.

> The free backend sleeps when idle, so the first request after a pause can take 30–50 seconds.

## Round 3 commitments
1. **Timeline & estimate**: milestones with an adjustable effort and cost estimate
2. **Version compare**: side-by-side view of what changed between revisions
3. **Client share link**: client can review, comment on and approve the brief; PDF/DOCX export
