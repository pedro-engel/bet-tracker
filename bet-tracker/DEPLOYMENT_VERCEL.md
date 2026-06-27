# Vercel Deployment Plan

This document describes how to deploy the **bet-tracker** stack (React frontend + CAP backend) to production using Vercel.

> **TL;DR** — Vercel is great for the React frontend, but CAP/SAP CDS is a stateful Node server that *must not* run on Vercel's per-request lambda model and *must not* use SQLite (Vercel's filesystem is read-only/ephemeral). We will:
> - Deploy the **React app to Vercel**.
> - Deploy the **CAP backend to a long-running Node host** (Railway, Render, Fly.io, or Cloud Foundry).
> - Use **Postgres** (Neon / Supabase / Railway) instead of SQLite.

---

## 1. Why we can't put everything on Vercel

| Component | Vercel-compatible? | Reason |
|---|---|---|
| React (Vite) frontend | ✅ Yes | Static build → CDN |
| CAP / `cds run` | ⚠️ Not recommended | CAP is a stateful Express server with model bootstrap; cold starts on serverless are >1s and Vercel's 10s/60s timeouts choke on first compile. SAP officially supports BTP, Cloud Foundry, Kyma, Docker — not Vercel functions. |
| SQLite (`db.sqlite`) | ❌ No | Vercel's FS is read-only at runtime; the file would reset on every cold start. |

---

## 2. Target architecture

```
┌────────────────────┐   HTTPS    ┌──────────────────────┐   pg    ┌─────────────┐
│  Vercel            │ ─────────► │  Backend host        │ ──────► │  Postgres   │
│  (React static)    │            │  (Railway / Render / │         │  (Neon /    │
│  app.example.com   │            │   Fly.io)            │         │   Supabase) │
└────────────────────┘            │  api.example.com     │         └─────────────┘
                                  └──────────────────────┘
```

- Frontend hits `https://api.example.com/odata/v4/bet-tracker/...`
- Backend talks Postgres over the private/SSL connection string

---

## 3. Step-by-step plan

### Step 1 — Provision a Postgres database

Pick one (all have free tiers):
- **Neon** — `neon.tech` (recommended; serverless Postgres, branching, generous free tier)
- **Supabase** — `supabase.com`
- **Railway** — provisioned alongside the backend below

Save the connection string as `DATABASE_URL`, e.g.:
```
postgres://user:pass@ep-xxx.aws.neon.tech/bettracker?sslmode=require
```

### Step 2 — Add the CAP Postgres adapter

In `bet-tracker/`:
```bash
npm install @cap-js/postgres
```

Update `package.json` `cds.requires.db`:
```jsonc
"cds": {
  "requires": {
    "db": {
      "kind": "postgres",
      "impl": "@cap-js/postgres",
      "credentials": {
        "host":     "${DB_HOST}",
        "port":     "${DB_PORT}",
        "database": "${DB_NAME}",
        "user":     "${DB_USER}",
        "password": "${DB_PASSWORD}",
        "ssl":      { "rejectUnauthorized": false }
      }
    }
  }
}
```
> CAP also auto-reads `VCAP_SERVICES` / `DATABASE_URL` if you prefer that route.

Add a deploy script to `package.json`:
```jsonc
"scripts": {
  "deploy:pg": "cds deploy --to postgres",
  "build":     "cds build --production",
  "start":     "cds-serve --production"
}
```

Run `npm run deploy:pg` once locally (with env vars set) to create the schema and seed reference data. Re-run on every schema change.

### Step 3 — Deploy the CAP backend

**Option A — Railway (easiest)**
1. `railway login`
2. From `bet-tracker/`: `railway init` → link to a new project
3. Add a Postgres service in the Railway dashboard (or use Neon and skip)
4. Set environment variables: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `NODE_ENV=production`
5. `railway up` — Railway autodetects Node, runs `npm install`, then `npm start`
6. Add a public domain in the Railway dashboard → note the URL (e.g. `https://bet-tracker-production.up.railway.app`)

**Option B — Render**
- New Web Service → connect GitHub repo → root dir `bet-tracker/`
- Build: `npm install && npm run build`
- Start: `npm start`
- Same env vars as above

**Option C — Fly.io**
- Add a `Dockerfile` in `bet-tracker/`:
  ```dockerfile
  FROM node:20-alpine
  WORKDIR /app
  COPY package*.json ./
  RUN npm ci --omit=dev
  COPY . .
  RUN npx cds build --production
  EXPOSE 4004
  CMD ["npx","cds-serve","--production"]
  ```
- `fly launch` → `fly deploy`

After this step, verify:
```bash
curl https://api.example.com/odata/v4/bet-tracker/Bankrolls
```

### Step 4 — Configure CORS on the backend

Vercel's frontend will be on a different domain than the backend. Add a CORS allow-list. In `bet-tracker/srv/server.ts` (create if missing):
```ts
import cds from '@sap/cds';

cds.on('bootstrap', (app) => {
  app.use((req, res, next) => {
    const origin = req.headers.origin as string;
    const allowed = (process.env.CORS_ORIGINS ?? '').split(',');
    if (allowed.includes(origin)) {
      res.header('Access-Control-Allow-Origin', origin);
      res.header('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      res.header('Access-Control-Allow-Credentials', 'true');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
});
```
Set `CORS_ORIGINS=https://bet-tracker.vercel.app,https://app.example.com` on the backend host.

### Step 5 — Make the frontend point at the deployed backend

Currently `src/api/client.ts` hardcodes `/odata/v4/bet-tracker` and relies on the Vite dev proxy. In production we need the absolute URL.

Edit `bet-tracker/app/bet-tracker-react/src/api/client.ts`:
```ts
const BASE = `${import.meta.env.VITE_API_URL ?? ''}/odata/v4/bet-tracker`
```

Create `bet-tracker/app/bet-tracker-react/.env.production`:
```
VITE_API_URL=https://api.example.com
```
(Leave `.env.development` empty so the Vite proxy keeps working locally.)

### Step 6 — Deploy the React frontend to Vercel

1. `npm i -g vercel` (one-off)
2. From `bet-tracker/app/bet-tracker-react/`:
   ```bash
   vercel link
   vercel --prod
   ```
3. In the Vercel dashboard, set:
   - **Root Directory**: `bet-tracker/app/bet-tracker-react`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
   - **Environment Variable**: `VITE_API_URL = https://api.example.com`
4. Add `vercel.json` for SPA fallback (so `react-router-dom` deep links work):
   ```jsonc
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/" }]
   }
   ```
   Place it at `bet-tracker/app/bet-tracker-react/vercel.json`.

### Step 7 — Wire up domains (optional)

- Vercel dashboard → Domains → add `app.bet-tracker.com`
- Backend host dashboard → add `api.bet-tracker.com`
- Update `VITE_API_URL` and `CORS_ORIGINS` to match → redeploy frontend

### Step 8 — Smoke test

- Open `https://app.bet-tracker.com` → should load the bets list
- Network tab: requests to `https://api.bet-tracker.com/odata/v4/bet-tracker/...` return 200
- Create a bookmaker → reload page → still there (Postgres persistence works)
- Create a bet → settle it → P&L updates

---

## 4. CI/CD (optional but recommended)

- **Frontend**: Vercel auto-deploys on every push to `main` once the GitHub integration is connected.
- **Backend**: Railway / Render also auto-deploy on push. For Fly.io, add a GitHub Action:
  ```yaml
  - uses: superfly/flyctl-actions/setup-flyctl@master
  - run: flyctl deploy --remote-only
    working-directory: bet-tracker
    env:
      FLY_API_TOKEN: ${{ secrets.FLY_API_TOKEN }}
  ```

---

## 5. Cost estimate (free / hobby tier)

| Service | Free tier covers |
|---|---|
| Vercel Hobby | unlimited static deploys, 100 GB bandwidth/month |
| Neon Free | 0.5 GB storage, 1 project, autosuspend |
| Railway Hobby | $5/month credit (≈ small Node service running 24/7) |
| Render Free | sleeps after 15 min idle (cold start ~30s) — fine for personal use |
| Fly.io | 3 shared-cpu-1x VMs free |

Cheapest fully-always-on option: **Neon (free) + Fly.io (free)**.

---

## 6. Rollback

- Vercel: every deploy gets a unique URL; one click to **Promote** an old build.
- Backend: Railway/Render/Fly.io all keep deploy history — redeploy the previous tag.
- Database: take a manual `pg_dump` before each `cds deploy --to postgres` if the migration is destructive.

---

## 7. What changes in the codebase

| File | Change |
|---|---|
| `bet-tracker/package.json` | Add `@cap-js/postgres`, add `start` / `build` / `deploy:pg` scripts, swap `db.kind` to `postgres` |
| `bet-tracker/srv/server.ts` (new) | CORS middleware reading `CORS_ORIGINS` |
| `bet-tracker/app/bet-tracker-react/src/api/client.ts` | Read `VITE_API_URL` env var |
| `bet-tracker/app/bet-tracker-react/.env.production` (new) | `VITE_API_URL=https://api.example.com` |
| `bet-tracker/app/bet-tracker-react/vercel.json` (new) | SPA rewrites |
| `bet-tracker/Dockerfile` (only for Fly.io) | Containerize CAP |

---

## 8. Open questions / decisions for the user

1. **Backend host**: Railway, Render, or Fly.io? (Default recommendation: **Railway** for simplicity; **Fly.io** if you want fully free.)
2. **Database**: Neon vs Supabase vs Railway-Postgres? (Default: **Neon**.)
3. **Auth**: There's no real auth in the app today. Do we want to gate the production deployment behind something (Vercel Password Protection, basic auth on the backend, or proper SAP IAS/XSUAA)?
4. **Custom domain or `*.vercel.app` / `*.up.railway.app` for now?**
