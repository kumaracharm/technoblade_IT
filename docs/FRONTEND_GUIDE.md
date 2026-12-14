# TwinCraft frontend and dashboard guide

For: the teammate who owns the **dashboard and frontend**.
Read time: 15 minutes. Keep it open while you work.

Architecture map: [`docs/architecture.html`](architecture.html). Project overview: [`README.md`](../README.md).

---

## 1. Who owns what

We are three people working in one repo: `kumaracharm/technoblade_IT`.

| Area | Owner | Folders |
|---|---|---|
| Dashboards, app shell, role screens, theme, PWA | **You (frontend)** | `frontend/src/app/`, `frontend/src/components/` (except `twin3d/`), `frontend/src/styles/` |
| 3D campus and wire view | 3D teammate | `twin3d/` (separate Vite app, branch `3d-map`; see `docs/3D_GUIDE.md`) |
| Backend, engines, API, database, integration | Backend owner (Sandesh) | `backend/`, `docs/` |

Rule: **edit only your folders**. If you need something changed in another area, open an issue or ask in the group, and don't edit it yourself. This is what stops merge conflicts.

---

## 2. Where to start

The earlier prototype (OMNIS-X) already has a working Next.js dashboard. The backend owner will move it into this repo as `frontend/`. Once it's there, start from it: **do not rewrite from scratch**.

What already exists (Next.js 16.4.6, React 19.3, TypeScript, Tailwind 4):

| Existing | What it is | What to do with it |
|---|---|---|
| `app/command/page.tsx` + `CommandWorkspace` | Ops command view | Becomes the **Admin** dashboard |
| `app/response/page.tsx` + `ResponseWorkspace` | Response / recovery view | Fold into Admin: recommendations + tasks |
| `app/twin/page.tsx` + `CampusCanvas3D` | 3D twin page | **3D teammate owns it**; you only own the panels around it |
| `GlassLoginModal`, `services/auth.ts` | Login | Re-skin to the new theme |
| `ReportIncidentModal` | Report form | Base for the **Student / Faculty** report screen |
| `InboxDrawer` | Message inbox | Base for the **Notifications** centre |
| `EntityInspector` | Entity detail side panel | Keep; re-skin |
| `DependencyGraphView` (Cytoscape) | Graph view | Coordinate with the 3D teammate: the wire view may replace it |
| `TelemetryTimeline` (ECharts), `FloorPlanCanvas` (2D SVG), `SimulationPanel` | Extra views | **Not in the demo path.** Hide them from navigation; don't delete them |
| `CinematicIntro`, `landing/*` | Intro animation | Optional. Cut it to 5 seconds or skip it |
| `KungFuPandaProfile`, `/PFP` images | Old theme | **Remove.** These are copyrighted characters. Replace with pixel avatars (section 4) |

Run it locally:

```bash
cd frontend
pnpm install          # pnpm 10 or newer
cp .env.example .env.local   # then set NEXT_PUBLIC_API_URL
pnpm dev              # http://localhost:3000
```

Backend (the backend owner keeps this running on the shared machine or gives you the URL):

```bash
python -m uvicorn backend.main:app --port 8000   # from the repo root
# API docs: http://127.0.0.1:8000/docs
```

---

## 3. First fix: no hardcoded API URL

The old frontend has `http://127.0.0.1:8000` hardcoded in **15 places**. Replace every one with a single setting:

```ts
// src/services/config.ts
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";
```

```bash
# frontend/.env.example (commit this one; never commit .env.local)
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Then every call becomes `fetch(`${API_URL}/api/v1/incidents`)`. Do this in your first PR, because the demo machine's IP will differ from yours.

---

## 4. The theme: blocky pixel world

The look is **inspired by** block-building games: pixel type, blocky panels, a hotbar, hearts. Everything must be **our own**.

**Never use:** the word "Minecraft", its logo, its textures, its font files, mob or character art, sounds, or any image ripped from the game. Also no Kung Fu Panda characters. All pixel icons are drawn by us in code (see `docs/architecture.html` for the 8×8 pixel-art approach).

### 4.1 Colour tokens

Use the same tokens as the architecture page so everything matches. Put them in `src/app/globals.css` (Tailwind 4 `@theme`):

```css
@import "tailwindcss";

@theme {
  --font-display: "Pixelify Sans", monospace;  /* big titles only */
  --font-pixel: "VT323", monospace;            /* labels, buttons, numbers */
  --font-body: "Rubik", system-ui, sans-serif; /* sentences */
}

:root {
  color-scheme: light dark;
  --bg:     light-dark(#efe8d8, #0f1220);   /* sand by day, night sky */
  --band:   light-dark(#e4dcc8, #151929);
  --panel:  light-dark(#fbf7ec, #22263a);
  --line:   light-dark(#b3a78a, #3d4360);
  --ink:    light-dark(#1f1a12, #f1f1ea);
  --mute:   light-dark(#6b604c, #a3a8bd);
  --red:    light-dark(#c81e14, #ff3b2a);   /* redstone: requests, failures */
  --cyan:   light-dark(#0e8f8c, #4fe3e0);   /* live data */
  --emerald:light-dark(#18924a, #3ccf63);   /* fixed, success */
  --gold:   light-dark(#a87a00, #f5c542);   /* approval, selected, backup */
  --stone:  light-dark(#9a9a9a, #6f7385);   /* storage, disabled */
  --lapis:  light-dark(#3d63c9, #4a74e0);   /* rooms in normal state */
}
```

Load the fonts once in `app/layout.tsx` with `next/font/google` (`Pixelify_Sans`, `VT323`, `Rubik`).

**Font sizes:** VT323 is small, so never set it below 16px; use 18–22px for buttons and labels. Pixelify Sans is for titles of 32px and up only, because its "C" looks like an "O" at small sizes.

### 4.2 Core components (build these first, reuse everywhere)

| Component | Look | Notes |
|---|---|---|
| `BlockPanel` | 3px solid border `--line`, square corners, inner bevel: `box-shadow: inset 2px 2px 0 rgb(255 255 255/.2), inset -2px -2px 0 rgb(0 0 0/.2)` | Replaces every card |
| `BlockButton` | Same bevel; primary = `--emerald`; danger = `--red`; min height 44px; VT323 21px | Visible focus: `outline: 3px solid var(--gold)` |
| `Hotbar` | Row of 48×48 square slots with an icon and a small number; active slot gets a gold outline | Main navigation inside each dashboard; keys 1–9 switch tabs |
| `Hearts` | 10 pixel hearts = campus health (e.g. 10 − open critical incidents, minimum 0) | Grey heart = lost; animate a small hop when one is lost |
| `XpBar` | Segmented green bar | Task or incident progress |
| `Tooltip` | Dark purple panel `#1b1028`, border `#2a0f5c`, inner line `#5021a8` | For entity details on hover/click |
| `Toast` | Dark grey block, yellow small title "Achievement unlocked", white text | On: incident resolved, task completed, recommendation approved |
| `StatusBadge` | Square pill, VT323 | Colours in 4.3 |
| `PixelIcon` | 8×8 grid rendered as SVG rects with `shape-rendering: crispEdges` | Phone, gate, torch, chest, book, grass, map, pickaxe, bell, seal. Reuse the drawings from `architecture.html` |
| `PixelAvatar` | Generated 8×8 face from the user id (seeded colours) | Replaces the Kung Fu Panda profile images |

Background: the 16px grid used on the architecture page (`linear-gradient` lines on `--band`).

Motion: small and blocky. Use `steps()` timing for pixel feel, 150–300ms for UI, and drop-in "place block" animation for panels appearing. Everything off under `prefers-reduced-motion`.

### 4.3 Status colours (one mapping, used everywhere)

Incident statuses come from the backend (`backend/schemas/common.py` → `IncidentStatus`, `WorkOrderStatus`). Map them once in `src/lib/status.ts`:

| Meaning | Statuses | Colour |
|---|---|---|
| New / waiting | `REPORTED`, `VALIDATING`, `CREATED` | `--stone` |
| Being analysed | `CONFIRMED`, `ANALYZING`, `RECOMMENDATION_READY` | `--cyan` |
| Needs a human | `AWAITING_APPROVAL` | `--gold` |
| Work happening | `ASSIGNED`, `IN_PROGRESS`, `PENDING_PARTS` | `--lapis` |
| Done | `VERIFICATION`, `COMPLETED`, `VERIFIED`, resolved/closed states | `--emerald` |
| Problem | rejected, cancelled, failed rooms | `--red` |

If the API returns a status not in the map, show it in `--stone` with its raw name. Never crash on it.

---

## 5. Screens to build

One app, four roles. After login, read the role from the token or `/auth/me` and route to that dashboard. **The backend also enforces roles**: hiding a button is not security.

Backend roles today: `SUPER_ADMIN` (principal), `FACILITY_MANAGER`, `HOD_ACADEMIC`, `TECHNICIAN`, `STUDENT`. Map them to:

| Dashboard | Backend roles | Route |
|---|---|---|
| Student | `STUDENT` | `/student` |
| Faculty | `HOD_ACADEMIC` | `/faculty` |
| Worker | `TECHNICIAN` | `/worker` |
| Admin | `SUPER_ADMIN`, `FACILITY_MANAGER` | `/admin` (old `/command`) |

Demo logins are in `backend/seeds/seed_data.py` (`SEED_USERS`). Don't copy passwords into frontend code.

### Student (`/student`), phone-first
Hotbar: **Report · My reports · Alerts · Profile**
1. **Report**: pick a location (list or tap on a simple block map), pick a category (Lab, Classroom, Electrical, Network, Water, Equipment, Safety), write a description, optional photo. Big green "Send report" button. Then a success toast.
2. **My reports**: list with `StatusBadge`; tap to see the status timeline.
3. **Alerts**: notifications, unread first, with a "mark as read" action.

### Faculty (`/faculty`)
Hotbar: **Report · My classes affected · Alerts**
- "My classes affected": sessions hit by incidents and the room they moved to.

### Worker (`/worker`), phone-first
Hotbar: **My tasks · Alerts**
- A task card shows the title, location, priority and a mini map position. Buttons follow the lifecycle: **Acknowledge → Start → Complete**, plus an optional note on completion.
- Use `XpBar` for task progress.
- Note: the backend has no "acknowledged" state yet (the backend owner is adding it). Until then, show the button but label it clearly if it's not wired.

### Admin (`/admin`), desktop-first, the main demo screen
Hotbar: **Overview · Incidents · Twin · Approvals · Tasks · Audit**
1. **Overview**: hearts (campus health), open incidents by severity, tasks in progress, last 5 events.
2. **Incidents**: table, then a detail view showing affected entities (from E2), risk (E3), academic impact (E4) and recovery options (E5).
3. **Twin**: embeds the 3D teammate's `<CampusTwin />` (section 7) with the inspector panel on the right.
4. **Approvals**: the recommendation from E7 with its evidence, plus **Approve** (green) and **Reject** (red, asks for a reason). This is the most important button in the demo, so make it obvious.
5. **Tasks**: all tasks with status, assignee and progress.
6. **Audit**: who did what, newest first.

### Shared
- **Login**: a blocky panel with the TwinCraft title and the school name: "Technoblade Institution of Technology".
- **Notifications bell** in the top bar with an unread count.
- **Loading** state: a pixel spinner (rotating block). **Error** state: a red block panel with a retry button. **Empty** state: a friendly line ("No reports yet").

---

## 6. API: use only what exists

Base: `${API_URL}/api/v1`. Live docs: `${API_URL}/docs` (always check there; it's the truth).

**Exists today** (from the old frontend and backend):

| Need | Endpoint |
|---|---|
| Login | `POST /auth/token` |
| Report / list incidents | `POST /incidents`, `GET /incidents`, `GET /incidents/{id}` |
| Run analysis | `POST /incidents/{id}/analyze` |
| Approve / reject | `POST /incidents/{id}/...` (see `/docs` for the exact approve/reject routes) |
| Work orders (tasks) | `GET /work-orders`, `GET /work-orders/{id}`, `PATCH` status |
| Campus entities and graph | `GET /campus/entities`, `GET /campus/entities/{id}`, `GET /campus/graph` |
| Overview numbers | `GET /analytics/overview` |
| Audit | `GET /audit` |
| Inbox / messages | `GET /inbox/messages`, `POST /inbox/dispatch` |
| Live updates | `GET /demo/stream` (server-sent events) |

**Planned, ask the backend owner before using:** `/auth/me`, `/notifications` (saved notifications), `/tasks/{id}/acknowledge`, `/reports` as separate from incidents.

Rules:
1. Put all calls in `src/services/` (one file per area). Components never call `fetch` directly.
2. Type every response in `src/types/`. Keep field names exactly as the API returns them.
3. **Use entity IDs as the API returns them.** Do not invent IDs (the docs say `LAB_002`, but the seed data uses its own format). Never hardcode one.
4. **No fake data in the demo path.** If you need a mock while an endpoint is missing, put it behind `NEXT_PUBLIC_USE_MOCKS=1` and show a small "sample data" label on screen.
5. Handle 401 (redirect to login), 403 (show "not allowed"), and network errors (retry button).

---

## 7. Working with the 3D teammate

You own the **panels around** the 3D view; they own the **3D app** (`twin3d/`, a separate Vite app). Embed its build in an iframe and talk only through `postMessage`. The full message table is in `docs/3D_GUIDE.md` section 4.6:

```tsx
// src/components/twin/CampusTwin.tsx (yours: a thin iframe wrapper)
<iframe src="/twin3d/" />
// send:    { type: "init", apiUrl, token, role }, { type: "status", statusById }, { type: "focus", id }
// receive: { type: "select", id }, { type: "reported", incident }
```

Click-to-report (click a PC, popup, send) lives inside the 3D app. When you get `reported`, refresh the incident lists.

Colour meaning inside the twin must match section 4.3: failed = red, backup = gold, alternative = green outline, fixed = green, unknown = grey dashed.

When the user switches between 3D and wire mode, keep `selectedId`; the same entity stays selected.

---

## 8. Git workflow

1. Never push to `main` directly. Create a branch named for your work, e.g. `frontend/theme-tokens` or `frontend/admin-approvals`.
2. Keep PRs small: one screen or one component set per PR. Write what you changed and add a screenshot in the PR description.
3. Before you start each day, run `git pull --rebase origin main`.
4. Never commit `node_modules/`, `.next/`, `.env.local`, browser profile folders, or large images (keep images under 300 KB).
5. Run `pnpm lint` and `pnpm build` before opening a PR. A broken build can't be merged.
6. The backend owner reviews and merges.

---

## 9. Order of work (demo first)

| # | Task | Done when |
|---|---|---|
| 1 | API URL setting (section 3) | No `127.0.0.1` left in `src/` |
| 2 | Theme tokens, fonts, `BlockPanel`, `BlockButton`, `StatusBadge` | Login screen re-skinned |
| 3 | Role routing after login | Each demo user lands on their dashboard |
| 4 | Student report + My reports | A report shows up in `GET /incidents` |
| 5 | Admin incidents + detail + **Approve/Reject** | Approving changes the incident status in the API |
| 6 | Worker tasks + lifecycle buttons | Status changes are saved in the API |
| 7 | Admin twin page around `<CampusTwin />` | Clicking a room opens the inspector |
| 8 | Notifications bell + alerts list | Unread count updates |
| 9 | Hotbar, hearts, XP bar, toasts | Polish pass |
| 10 | Hide non-demo views, remove Kung Fu Panda assets | Nav shows only demo screens |

The demo story to support end-to-end is in the README ("Lab 2 goes down"). If a screen isn't part of that story, it waits.

---

## 10. Definition of done (every screen)

- Works at 360px wide (phones) and 1440px (projector).
- Has loading, error and empty states.
- Keyboard: every button reachable with Tab, visible gold focus ring.
- Text contrast is readable in both light and dark mode.
- Animations respect `prefers-reduced-motion`.
- Uses real API data, or shows a "sample data" label.
- No console errors.

---

## 11. Open questions (answer in the group chat)

1. Does the Student report go to `POST /incidents` directly, or do we add a separate `/reports` step? (Backend owner decides.)
2. Do we keep Cytoscape for the graph, or does the 3D teammate's wire view replace it?
3. Is the photo upload in scope for the demo?
4. Who presents the demo, and on which screen size (laptop or projector)?
