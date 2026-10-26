# Containerize bet-tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Package the bet-tracker CAP backend and React frontend into two Docker images orchestrated by a single `docker-compose.yml` so the full stack runs anywhere with `docker compose up`.

**Architecture:** The backend image runs `cds-serve` in production mode on port 4004 with an embedded SQLite database. The frontend image uses a multi-stage build — Vite compiles the React app, then Nginx serves the static output and reverse-proxies `/odata` requests to the backend container. `docker-compose.yml` at the repo root wires the two containers together on a shared network.

**Tech Stack:** Node.js 22 (Alpine), CAP (`@sap/cds`), SQLite, Nginx Alpine, Vite build, Docker Compose v2.

**Spec:** Brainstorming conversation — 2026-10-26

## Global Constraints

- Node.js base image: `node:22-alpine`
- Nginx base image: `nginx:alpine`
- Docker Compose file version: v2 syntax (no `version:` key)
- Backend port: 4004
- Frontend port: 80 (container), mapped to 3000 on host
- Backend container name: `bet-tracker-backend`
- Frontend container name: `bet-tracker-frontend`
- SQLite database file path inside container: `/app/db.sqlite`
- `node_modules` must never be copied into images — always install fresh
- `.dockerignore` must exclude: `node_modules`, `db.sqlite`, `test/`, `.git`

## Review Focus

- **SQLite persistence:** The database is in-memory by default in CAP dev mode; confirm `cds-serve` in production mode writes to a file path and that the volume mount in compose preserves it across restarts.
- **`/odata` proxy in Nginx:** Vite dev mode proxies `/odata` to `localhost:4004`; the Nginx config must replicate this to the backend container hostname, not `localhost`.
- **CAP production start:** `cds watch` is dev-only; the backend must start with `cds-serve` or `node` pointing to the compiled output — confirm CAP serves TypeScript handlers correctly without `tsx` in production.
- **Frontend build-time env:** The React app must not hardcode `localhost:4004` anywhere — all API calls go through `/odata` relative paths so the proxy handles routing.
- **`@cds-models` at runtime:** The generated `@cds-models/` directory is committed to the repo; confirm it is copied into the backend image and available at runtime.

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `bet-tracker/Dockerfile` | Create | Multi-stage backend image: install deps → copy source → expose 4004 |
| `bet-tracker/.dockerignore` | Create | Exclude node_modules, db.sqlite, test/, .git from backend build context |
| `bet-tracker/app/bet-tracker-react/Dockerfile` | Create | Multi-stage frontend: build stage (Node/Vite) + serve stage (Nginx) |
| `bet-tracker/app/bet-tracker-react/nginx.conf` | Create | Nginx config: serve static files, proxy `/odata` to backend |
| `bet-tracker/app/bet-tracker-react/.dockerignore` | Create | Exclude node_modules, dist, .git from frontend build context |
| `docker-compose.yml` | Create | Orchestrate both containers, shared network, SQLite volume |

---

## Task 1: Backend Dockerfile and .dockerignore

**Files:**
- Create: `bet-tracker/Dockerfile`
- Create: `bet-tracker/.dockerignore`

**Interfaces:**
- Produces: Docker image `bet-tracker-backend` that starts CAP on port 4004

- [ ] **Step 1: Create `bet-tracker/.dockerignore`**

```
node_modules
npm-debug.log
db.sqlite
test/
.git
*.md
```

- [ ] **Step 2: Create `bet-tracker/Dockerfile`**

Two stages: `deps` installs production dependencies; `runtime` copies source and starts the server.

```dockerfile
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 4004
ENV NODE_ENV=production
CMD ["npx", "cds-serve"]
```

- [ ] **Step 3: Verify the image builds without error**

Run from `bet-tracker/` directory:
```bash
docker build -t bet-tracker-backend .
```
Expected: image builds, no errors. Layers for `npm ci` and source copy visible.

- [ ] **Step 4: Smoke-test the backend container**

```bash
docker run --rm -p 4004:4004 bet-tracker-backend
```
Expected: CAP starts, logs show `[cds] - serving BetTrackerService`, accessible at `http://localhost:4004/bet-tracker-service/`.

- [ ] **Step 5: Commit**

```bash
git add bet-tracker/Dockerfile bet-tracker/.dockerignore
git commit -m "feat: add backend Dockerfile and .dockerignore"
```

---

## Task 2: Frontend Dockerfile, nginx.conf, and .dockerignore

**Files:**
- Create: `bet-tracker/app/bet-tracker-react/Dockerfile`
- Create: `bet-tracker/app/bet-tracker-react/nginx.conf`
- Create: `bet-tracker/app/bet-tracker-react/.dockerignore`

**Interfaces:**
- Consumes: Built React static files from `dist/`
- Produces: Docker image `bet-tracker-frontend` that serves on port 80, proxying `/odata` to `http://bet-tracker-backend:4004`

- [ ] **Step 1: Create `bet-tracker/app/bet-tracker-react/.dockerignore`**

```
node_modules
dist
.git
*.md
```

- [ ] **Step 2: Create `bet-tracker/app/bet-tracker-react/nginx.conf`**

```nginx
server {
    listen 80;

    root /usr/share/nginx/html;
    index index.html;

    # Proxy OData API calls to the backend container
    location /odata {
        proxy_pass http://bet-tracker-backend:4004;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # React SPA: serve index.html for all non-file routes
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

- [ ] **Step 3: Create `bet-tracker/app/bet-tracker-react/Dockerfile`**

```dockerfile
# Stage 1: build
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: serve
FROM nginx:alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

- [ ] **Step 4: Verify the frontend image builds without error**

Run from `bet-tracker/app/bet-tracker-react/`:
```bash
docker build -t bet-tracker-frontend .
```
Expected: TypeScript compiles, Vite builds, Nginx stage starts. No errors.

- [ ] **Step 5: Commit**

```bash
git add bet-tracker/app/bet-tracker-react/Dockerfile \
        bet-tracker/app/bet-tracker-react/nginx.conf \
        bet-tracker/app/bet-tracker-react/.dockerignore
git commit -m "feat: add frontend Dockerfile, nginx.conf, and .dockerignore"
```

---

## Task 3: docker-compose.yml and end-to-end smoke test

**Files:**
- Create: `docker-compose.yml` (repo root: `bet-tracker/` parent)

**Interfaces:**
- Consumes: `bet-tracker-backend` and `bet-tracker-frontend` images built in Tasks 1–2
- Produces: Both containers running together, frontend reachable at `http://localhost:3000`

- [ ] **Step 1: Create `docker-compose.yml` at repo root (`C:\Pedro\projects\bet-tracker\`)**

```yaml
services:
  backend:
    build:
      context: ./bet-tracker
      dockerfile: Dockerfile
    container_name: bet-tracker-backend
    ports:
      - "4004:4004"
    volumes:
      - sqlite_data:/app/db.sqlite
    networks:
      - bet-tracker-net
    restart: unless-stopped

  frontend:
    build:
      context: ./bet-tracker/app/bet-tracker-react
      dockerfile: Dockerfile
    container_name: bet-tracker-frontend
    ports:
      - "3000:80"
    depends_on:
      - backend
    networks:
      - bet-tracker-net
    restart: unless-stopped

volumes:
  sqlite_data:

networks:
  bet-tracker-net:
    driver: bridge
```

- [ ] **Step 2: Build and start both containers**

Run from repo root:
```bash
docker compose up --build
```
Expected: both containers start, no crash loops. Backend logs show CAP serving. Frontend logs show Nginx accepting connections.

- [ ] **Step 3: Verify frontend loads**

Open `http://localhost:3000` in a browser.
Expected: Bet Tracker React app loads, no blank screen or console errors about failed API calls.

- [ ] **Step 4: Verify backend API is reachable through the proxy**

```bash
curl http://localhost:3000/odata/v4/bet-tracker-service/
```
Expected: JSON OData metadata response from CAP, HTTP 200.

- [ ] **Step 5: Verify direct backend access still works**

```bash
curl http://localhost:4004/bet-tracker-service/
```
Expected: HTTP 200.

- [ ] **Step 6: Commit**

```bash
git add docker-compose.yml
git commit -m "feat: add docker-compose.yml to orchestrate backend and frontend containers"
```
