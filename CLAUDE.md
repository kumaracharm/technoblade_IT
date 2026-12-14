# TwinCraft: project header (read this first)

## Identity
- **Product:** TwinCraft, a dependency-aware campus digital twin for **Technoblade Institution of Technology** (8-hour hackathon; phase 1 done).
- **Analysis core:** the **Redstone engine** (7 modules E1–E7). Theme: blocky pixel, inspired by Minecraft, using **only our own art**. Never use the Minecraft name, logo, textures or fonts. No Kung Fu Panda assets (old `PFP/`, `KungFuPandaProfile`): remove them.
- The old names (OMNIS-X, JADE PALACE, JUDO PALACE) are retired. Keep their architecture, not their names.

## Team and repo
- Repo: `https://github.com/kumaracharm/technoblade_IT` (owner kumaracharm). The user is **Sandesh** (GitHub `SandeshSatishhNaik`), with push access only, no admin. Enabling GitHub Pages needs kumaracharm.
- Ownership: **Sandesh** owns the backend, engines, API, integration and docs. **Frontend teammate** owns `frontend/` dashboards and theme (guide: `docs/FRONTEND_GUIDE.md`). **3D teammate (Suhas)** owns `twin3d/`, a separate Vite + R3F app embedded in the dashboard via iframe + postMessage. 3D work lives on branch **`3d-map`** (his old `3d-campus-map` was imported into `twin3d/` there with history; guide: `docs/3D_GUIDE.md`); merge to main by PR.
- Commits so far show the author "dev" (git identity not set). The user **declined** rewriting history / force-pushing. Ask before any force-push or other risky git operation.

## Local layout (Windows, D:\UBDT)
- `D:\UBDT\tb_repo`: clone of the main repo. **Work here.**
- `D:\UBDT`: local scratch monorepo of the 3 original repos (`prototype-3d/`, `omnis-x/`, `pwa_grevince/`, `docs/architecture.html`). Reference only.
- Main repo layout: `backend/` (FastAPI), `tests/` (pytest, **27 passing**), `frontend/` (Next.js 16.4.6, React 19.3, Tailwind 4, pnpm 10+), `pwa_grevince/` (installable student PWA with offline IndexedDB queue + Python relay `server.py`), `pwa/` (smaller PWA carried from omnis-x, not yet reviewed), `docs/` (`architecture.html`, `FRONTEND_GUIDE.md`), `README.md`.

## Run
- Backend, from the repo root: `pip install -r requirements.txt` then `python -m uvicorn backend.main:app --port 8000` (docs at `/docs`). Tests: `python -m pytest -q tests`.
- Frontend: `cd frontend && npx pnpm@10 install && npx pnpm@10 build && npx pnpm@10 exec next start -p 3001` (port 3000 was taken by someone's Vite server; don't kill it).
- Environment quirks: the network drops often (retry pip/npm/git). `gh` CLI is not installed. A guard blocks `rm -rf`; don't retry blocked commands.

## Already fixed (phase 1)
- Stale seed user IDs replaced everywhere (`USR-SUPER-ADMIN`, `USR-STUDENT`, `USR-TECHNICIAN`).
- Added `joblib`, `scikit-learn`, `numpy`, `pandas` to requirements; ML models retrained on scikit-learn 1.10.0. **Pin `scikit-learn==1.10.0`** (still to do).
- Roles: `SUPER_ADMIN`, `FACILITY_MANAGER`, `HOD_ACADEMIC`, `TECHNICIAN`, `STUDENT`. Demo users are in `backend/seeds/seed_data.py`.

## Architecture (the user's spec, adopted)
People (one PWA, 4 roles: Student, Faculty, Worker, Admin) → Gateway (FastAPI: auth + RBAC, validate, normalise, map to entity ID) → Twin core (3D view + wire view + NetworkX dependency graph, **one shared entity ID** across 3D, graph and DB) → Redstone engine (E1 Detect, E2 Propagate, E3 Risk, E4 Academic impact, E5 Recovery via OR-Tools CP-SAT, E6 Assign, E7 Decide) → **Human approval** (admin; nothing critical auto-executes) → Tasks (created → assigned → acknowledged → in progress → completed) → saved notifications → twin status update.
Demo story: **"Lab 2 goes down"** (12 steps, in README). E5 moves the class to Lab 3.
Rules: no fake data in the demo path; label anything simulated; never present planned features as built; RBAC enforced on the backend; stable entity IDs.

## Known gaps (backend owner)
- `WorkOrderStatus` has no `ACKNOWLEDGED` state.
- Saved notifications table/API missing or partial. `/auth/me`, `/notifications`, `/tasks/{id}/acknowledge`, `/reports` are planned, not built.
- Wire view not connected to the live NetworkX graph; E5 lab reallocation not verified end-to-end.
- Frontend hardcodes `http://127.0.0.1:8000` in 15 places (guide task 1: `NEXT_PUBLIC_API_URL`).
- `JWT_SECRET_KEY` has an insecure default in `backend/config.py`.

## Next work (requested by the user; do these)
1. **Click-to-report in 3D:** every component (e.g., each computer in a lab) is its own entity with a stable ID (child of its room) in the DB and graph. Clicking it in 3D opens a report pre-filled with that entity → `POST /incidents` with `root_entity_id`. Needs: seed equipment entities + relationships, an entity-children endpoint if missing, seed reads `twin3d/src/data/campus3dAssets.json` (3D_GUIDE §3, §9), `GET /incidents?root_entity_id=`, office rooms.
2. **Kafka sensor streaming:** a sensor simulator with **truly random** failures and unavailability (no fixed script) → Kafka topic (e.g., `campus.telemetry`) → backend consumer → E1 Detect → incidents → twin. Keep a broker-free fallback (in-process queue behind the same interface) because running a Kafka broker on a hackathon laptop is a demo risk. Tell the user the tradeoff.
3. **Installable mobile web app:** a PWA (manifest + service worker, mobile layout). Build on `pwa_grevince` or make the Next.js frontend installable. Decide and tell the user.
4. **Sensor connection failure handling** (asked by the judges): per-sensor heartbeat; mark `STALE` / `UNKNOWN` after a timeout, never treating missing data as 0; grey/hatched on the twin; raise a "sensor offline" maintenance task; fall back to human reports for that area; reconnect with backoff; buffer/backfill or a dead-letter topic; don't let one dead sensor trigger false cascades in E2.
5. Then: the gaps above, pin scikit-learn, the 3D teammate's branch review, and GitHub Pages (kumaracharm enables it: Settings → Pages → main / root).

## How the user wants to work
- Talk like a friend, short replies, say plainly when they're wrong. Explain in detail only when asked.
- Frontend: no generic AI-template look. No Figma.
- Confirm before risky or outward actions (force-push, deleting, pushing to others' branches). Report what was and wasn't verified.
