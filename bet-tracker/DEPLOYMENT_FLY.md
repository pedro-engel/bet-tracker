# Fly.io Deployment Plan — bet-tracker

Free, always-on deployment of the **CAP backend + React frontend + SQLite database** as a single Docker container on [Fly.io](https://fly.io).

> **Why this is the simplest free option for your stack:**
> - One container holds everything: CAP serves the OData API *and* the built React app on the same origin → **no CORS, no env-var juggling, one URL**.
> - Fly's free tier covers 3 small VMs + 3 GB persistent volume + 160 GB egress, no credit card required after a small $5 verification hold.
> - SQLite stays — we just put `db.sqlite` on a Fly **persistent volume** so it survives restarts. No Postgres to set up.

---

## 1. Final architecture

```
┌────────────────────────────────────────────────────┐
│ Fly.io VM (shared-cpu-1x, 256 MB)                  │
│                                                    │
│   ┌──────────────────────────────────────────┐     │
│   │ CAP Node server (port 4004)              │     │
│   │  • /odata/v4/bet-tracker/...  ← API      │     │
│   │  • /              ← serves React build   │     │
│   └──────────────────────────────────────────┘     │
│                       │                            │
│                       ▼                            │
│         /data/db.sqlite  (Fly volume, 1 GB)        │
└────────────────────────────────────────────────────┘
            │
            ▼  HTTPS, free *.fly.dev domain
   https://bet-tracker.fly.dev
```

One process, one origin, one persistent volume, $0/month.

---

## 2. Prerequisites (one-time, ~5 min)

1. **Sign up at fly.io** with GitHub — no credit card during signup, you'll be asked for one when you launch your first app (just for fraud prevention; free tier still applies).
2. **Install the CLI** — open a terminal:
   - Windows (PowerShell):
     ```powershell
     iwr https://fly.io/install.ps1 -useb | iex
     ```
   - macOS / Linux:
     ```bash
     curl -L https://fly.io/install.sh | sh
     ```
3. **Login**:
   ```bash
   fly auth login
   ```

---

## 3. Code changes (4 files)

### 3.1 — Make the React app build to a folder CAP can serve

**File:** `bet-tracker/app/bet-tracker-react/vite.config.ts`

Add `build.outDir` so the build lands inside the CAP project, where `cds-serve` will pick it up automatically:

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  // Output the production build into bet-tracker/app/ — CAP serves any
  // index.html under app/ at the root URL by default.
  build: {
    outDir: path.resolve(__dirname, '../bet-tracker-app-dist'),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/odata': {
        target: 'http://localhost:4004',
        changeOrigin: true,
      },
    },
  },
})
```

Then add a static-folder hint in `bet-tracker/package.json` so CAP serves it at `/`:

```jsonc
"cds": {
  "requires": { ... unchanged ... },
  "folders": {
    "app": "app/bet-tracker-app-dist"
  }
}
```

> If you'd rather not edit `vite.config.ts`, an alternative is to keep the default `dist/` and tell CAP about it via `cds.folders.app = "app/bet-tracker-react/dist"`. Either works.

### 3.2 — Make `apiFetch` work both in dev (proxy) and prod (same origin)

**File:** `bet-tracker/app/bet-tracker-react/src/api/client.ts`

No change needed. It already uses the relative path `/odata/v4/bet-tracker`, which works in dev (Vite proxy) *and* in prod (same origin as the CAP server). 🎉

### 3.3 — Add a `Dockerfile` at `bet-tracker/Dockerfile`

```dockerfile
# ---- 1. Build the React frontend ----
FROM node:20-alpine AS frontend
WORKDIR /app/frontend
COPY app/bet-tracker-react/package*.json ./
RUN npm ci
COPY app/bet-tracker-react/ ./
RUN npm run build
# Output is at /app/frontend/../bet-tracker-app-dist (per vite.config.ts)

# ---- 2. Build the CAP backend ----
FROM node:20-alpine AS backend
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Pull the built React app into the place CAP expects
COPY --from=frontend /app/bet-tracker-app-dist ./app/bet-tracker-app-dist
RUN npx cds build --production

# ---- 3. Runtime image ----
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4004
ENV CDS_REQUIRES_DB_CREDENTIALS_URL=/data/db.sqlite

# Only ship what's needed at runtime
COPY --from=backend /app/gen ./gen
COPY --from=backend /app/node_modules ./node_modules
COPY --from=backend /app/package*.json ./
COPY --from=backend /app/app/bet-tracker-app-dist ./app/bet-tracker-app-dist
COPY --from=backend /app/db ./db
COPY --from=backend /app/test/data ./test/data

# Volume mount-point — must exist before first deploy attaches the disk
RUN mkdir -p /data

EXPOSE 4004
# `cds-serve` runs the compiled model from /app/gen
CMD ["sh", "-c", "npx cds deploy --to sqlite:/data/db.sqlite && npx cds-serve --production"]
```

> The `cds deploy --to sqlite:/data/db.sqlite` on every start is **idempotent** for the schema and re-imports CSVs only when the file is empty. On first boot it seeds `test/data/*.csv` so you have a usable account immediately. Remove that step later if you want a truly empty production DB.

### 3.4 — Add a `.dockerignore` at `bet-tracker/.dockerignore`

Keeps the image small and the build fast:

```
node_modules
**/node_modules
db.sqlite
*.sqlite
*.log
.git
.vscode
.claude
.playwright-mcp
**/dist
**/bet-tracker-app-dist
test/integration
test/unit
playwright-report
test-results
```

### 3.5 — Tiny tweak to `package.json` so production picks up the volume DB

**File:** `bet-tracker/package.json`

```jsonc
"cds": {
  "requires": {
    "db": {
      "kind": "sqlite",
      "[development]": { "credentials": { "url": "db.sqlite" } },
      "[production]":  { "credentials": { "url": "/data/db.sqlite" } },
      "data": [ "db/data", "test/data" ],
      "[clean]": { "data": [] }
    }
  }
}
```

Now `cds watch` locally still uses `./db.sqlite`, and `NODE_ENV=production` (set by Fly) uses the volume path.

---

## 4. Fly.io launch (5 commands)

From `C:\Pedro\projects\bet-tracker\bet-tracker\` (the folder with the `Dockerfile`):

### 4.1 — `fly launch` (interactive)

```bash
fly launch --no-deploy
```

Answers when prompted:
| Prompt | Answer |
|---|---|
| App name? | `bet-tracker` (or anything available) |
| Region? | Pick one near you (e.g. `mad` Madrid, `lhr` London, `iad` Virginia) |
| Postgres? | **No** |
| Redis? | **No** |
| Deploy now? | **No** (we still need the volume) |

This creates a `fly.toml` in the folder.

### 4.2 — Edit `fly.toml`

Replace the generated file with:

```toml
app = "bet-tracker"
primary_region = "mad"   # whatever you picked

[build]

[env]
  NODE_ENV = "production"
  PORT     = "4004"

[http_service]
  internal_port       = 4004
  force_https         = true
  auto_stop_machines  = true   # save free-tier hours when idle
  auto_start_machines = true
  min_machines_running = 0     # 0 = scale to zero; 1 = always-on (still free with 3 VM allowance)

[[vm]]
  cpu_kind = "shared"
  cpus     = 1
  memory_mb = 256

[mounts]
  source      = "bettracker_data"
  destination = "/data"
```

> `auto_stop_machines = true` + `min_machines_running = 0` means the VM hibernates after a few idle minutes and wakes on the first request (~1–2s cold start). That keeps you well inside the free tier. Set `min_machines_running = 1` for true always-on — still free since Fly gives you 3 free VMs.

### 4.3 — Create the persistent volume (1 GB, free)

```bash
fly volumes create bettracker_data --region mad --size 1
```

(Use the same region as in `fly.toml`.)

### 4.4 — Deploy

```bash
fly deploy
```

Fly builds the Dockerfile remotely (no Docker install needed locally), pushes the image, attaches the volume, and starts the VM. First deploy ≈ 3–5 min; subsequent deploys ≈ 1–2 min.

### 4.5 — Open it

```bash
fly open
```

Opens `https://bet-tracker.fly.dev` in your browser. The React app loads, talks to `/odata/v4/bet-tracker/...` on the same origin — no CORS, no env vars.

---

## 5. Verifying the deploy

```bash
# Watch live logs
fly logs

# SSH into the running VM
fly ssh console
ls -la /data            # should show db.sqlite

# Check health
curl https://bet-tracker.fly.dev/odata/v4/bet-tracker/Bankrolls
```

Then in the browser:
- Sidebar shows your seeded user / bankroll
- Create a bookmaker → reload the tab → it's still there (volume persistence works)
- Settle a bet → P&L updates correctly

---

## 6. Day-2 operations

| Task | Command |
|---|---|
| Deploy a new version | `fly deploy` |
| Roll back | `fly releases` then `fly deploy --image registry.fly.io/bet-tracker:deployment-XXXX` |
| Tail logs | `fly logs` |
| Open a shell in the VM | `fly ssh console` |
| Backup the SQLite file | `fly ssh sftp get /data/db.sqlite ./backup-$(date +%F).sqlite` |
| Restore a backup | `fly ssh sftp shell` → `put backup.sqlite /data/db.sqlite` then `fly apps restart bet-tracker` |
| Scale up if needed | `fly scale memory 512` (still free up to ~3 GB total across machines) |
| Add a custom domain | `fly certs add app.example.com` → add the CNAME Fly tells you |

---

## 7. Free tier guardrails

Fly's free allowance (as of 2026):
- **3 shared-cpu-1x VMs** with 256 MB RAM, always-on
- **3 GB total** persistent volume storage
- **160 GB outbound bandwidth / month**
- **Free TLS certs** (auto-renewed) on `*.fly.dev` and any custom domain

This deploy uses **1 VM + 1 GB volume**, so you're nowhere near the limits. If you ever exceed them Fly emails you first; nothing auto-bills.

If you want **zero risk of charges ever**, you can `fly scale count 1 --max-per-region 1` and `fly scale memory 256` to pin the cheapest config.

---

## 8. Auth note (important for production)

The app currently has no real authentication — anyone with the URL can read/write all bets. Before sharing the URL publicly, pick one:

1. **Cheapest**: enable HTTP basic auth on the Fly side via a tiny middleware in `srv/server.ts` reading `BASIC_AUTH_USER` / `BASIC_AUTH_PASS` from `fly secrets`.
2. **Proper**: add `@sap/cds` mock auth → real auth (BTP IAS, Auth0, Clerk).

For a personal deploy that only you use, basic auth is plenty. I can add it next if you want.

---

## 9. Summary of work

| File | Action |
|---|---|
| `bet-tracker/app/bet-tracker-react/vite.config.ts` | Add `build.outDir` |
| `bet-tracker/package.json` | Add `cds.folders.app` + production DB path profile |
| `bet-tracker/Dockerfile` | **New** |
| `bet-tracker/.dockerignore` | **New** |
| `bet-tracker/fly.toml` | **New** (`fly launch` creates it, you edit it) |

**Commands run once:**
```bash
fly auth login
fly launch --no-deploy
fly volumes create bettracker_data --region <yours> --size 1
fly deploy
fly open
```

**Total time end-to-end:** ~20 min for the first deploy, ~1 min per subsequent deploy.
**Cost:** $0/month within the free tier.

---

## 10. Open questions before I start coding

1. **Which Fly region?** Closest to you for lowest latency. Common picks: `mad` (Madrid), `lhr` (London), `fra` (Frankfurt), `iad` (Virginia). Run `fly platform regions` to see the full list.
2. **App name?** Must be globally unique across all Fly users. `bet-tracker-<yourname>` is a safe pattern.
3. **Auth before going public?** (See §8.) For a personal-only deploy I recommend basic auth — quick to add.
4. **Seed with the test CSVs or start empty?** The Dockerfile currently runs `cds deploy` on every boot, which seeds `test/data/*.csv` on first boot only. Say the word if you'd rather start with a clean DB.
