# Deploying BriefReady

## Option A (recommended): one Vercel project, frontend + API together

The repo root is set up for Vercel: `vercel.json` builds the React app from `client/` and serves the Express API from `api/index.js` as a serverless function on the same domain. No Render, no CORS setup, no 30-50 s cold start.

1. Get a MongoDB connection string (step 1 below) and, optionally, a Gemini key (step 2 below).
2. Vercel → **Add New → Project** → import `BriefReady`. Leave **Root Directory** as the repo root (`./`); the build settings come from `vercel.json`.
3. **Environment variables:** `MONGODB_URI`, `JWT_SECRET` (any long random text), `GEMINI_API_KEY`, `GEMINI_MODEL` = `gemini-2.5-flash`. Do **not** set `VITE_API_URL`.
4. **Deploy.** Check `https://YOUR-APP.vercel.app/api/health` shows `"ok":true`.

## Option B: Vercel (frontend) + Render (backend), free tiers, ~20 minutes

You'll set up three things in this order: **database → backend → frontend**.

## 1. MongoDB Atlas (database)

1. Go to https://www.mongodb.com/cloud/atlas/register and sign up.
2. Create a **free M0 cluster** (any region, Mumbai is closest).
3. **Database Access** → Add new database user → username + password (save these).
4. **Network Access** → Add IP Address → **Allow access from anywhere** (`0.0.0.0/0`) — needed for Render.
5. **Connect** → Drivers → copy the connection string. Replace `<password>` and add the database name before `?`:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/briefready?retryWrites=true&w=majority
   ```

## 2. Gemini API key (AI)

1. Go to https://aistudio.google.com/apikey and click **Create API key**.
2. Copy it. (Skip this and the app runs in demo mode.)

## 3. Render (backend API)

1. Go to https://render.com and sign in with GitHub.
2. **New → Web Service** → pick the `BriefReady` repo.
3. Settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance type:** Free
4. **Environment variables:**
   | Key | Value |
   |-----|-------|
   | `MONGODB_URI` | your Atlas string from step 1 |
   | `JWT_SECRET` | any long random text |
   | `GEMINI_API_KEY` | your key from step 2 |
   | `GEMINI_MODEL` | `gemini-2.5-flash` |
   | `CLIENT_ORIGIN` | `*` for now (update in step 5) |
5. Click **Create Web Service**. When it's live, open `https://YOUR-API.onrender.com/api/health` — you should see `{"ok":true,...,"engine":"gemini"}`.

> Free Render services sleep after 15 min idle; the first request then takes ~30–50 s. Open the health link once before your demo.

## 4. Vercel (frontend)

1. Go to https://vercel.com and sign in with GitHub.
2. **Add New → Project** → import `BriefReady`.
3. **Root Directory:** `client` (Vite is detected automatically).
4. **Environment variable:** `VITE_API_URL` = `https://YOUR-API.onrender.com` (no trailing slash).
5. **Deploy.** You get a link like `https://briefready.vercel.app` — this is your **working project link**.

## 5. Lock down CORS

Back in Render → Environment → set `CLIENT_ORIGIN` to your Vercel URL (e.g. `https://briefready.vercel.app`) → Save (it redeploys).

## Checklist before submitting

- [ ] Sign up on the live site, create a brief from a sample, answer a question, refine, export
- [ ] Health endpoint shows `"engine":"gemini"`
- [ ] Live link + GitHub link added to the README and the project PDF
