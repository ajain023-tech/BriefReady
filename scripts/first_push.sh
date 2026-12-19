#!/usr/bin/env bash
# One-time script: creates the project's commit history with YOUR git identity
# and pushes it to github.com/ajain023-tech/BriefReady.
# Run from the BriefReady folder:  bash scripts/first_push.sh
set -e
REMOTE="https://github.com/ajain023-tech/BriefReady.git"

if [ -d .git ] && git rev-parse HEAD >/dev/null 2>&1; then
  echo "This folder already has commits - push with: git push -u origin main"; exit 1
fi
git config user.name >/dev/null || { echo "Run: git config --global user.name \"Anushka Jain\"  and  git config --global user.email \"<your GitHub email>\""; exit 1; }

git init -b main
git add .gitignore LICENSE
git commit -m "chore: initial project setup"

git add server/package.json server/package-lock.json server/.env.example server/src/models server/src/middleware server/src/index.js server/src/app.js
git commit -m "feat(server): Express API, MongoDB models and JWT auth middleware"

git add server/src/routes/auth.js
git commit -m "feat(server): register, login and session routes"

git add server/src/agent/schema.js server/src/agent/gemini.js
git commit -m "feat(agent): brief schema, output validation and Gemini client"

git add server/src/agent/demo.js server/src/agent/briefAgent.js
git commit -m "feat(agent): multi-step agent (extract, self-review, refine) with demo fallback"

git add server/src/routes/briefs.js
git commit -m "feat(server): briefs API - analyze, edit, refine, review, delete"

git add server/test
git commit -m "test(agent): extraction, gap detection and refine tests"

git add client/package.json client/package-lock.json client/vite.config.js client/index.html client/.env.example client/vercel.json client/src/main.jsx client/src/api.js client/src/App.jsx client/src/styles.css
git commit -m "feat(client): React app shell, routing, API client and styles"

git add client/src/pages/Landing.jsx client/src/pages/AuthPage.jsx client/src/pages/Dashboard.jsx client/src/components/Completeness.jsx
git commit -m "feat(client): landing page, login/signup and briefs dashboard"

git add client/src/pages/NewBrief.jsx
git commit -m "feat(client): new brief page with samples and agent progress"

git add client/src/pages/BriefView.jsx client/src/components/ListEditor.jsx client/src/exportBrief.js
git commit -m "feat(client): brief editor, gaps, client questions, refine, history and export"

git add render.yaml DEPLOY.md
git commit -m "chore: Render blueprint and deployment guide"

git add -A
git commit -m "docs: README, screenshots and Round 2 project PDF"

git remote add origin "$REMOTE"
git push -u origin main
echo "Done! Open https://github.com/ajain023-tech/BriefReady"
