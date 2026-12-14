# TwinCraft 3D guide: click a thing, report it

For the 3D teammate. You own the campus model of Technoblade Institution of Technology and everything inside it. This guide covers your branch, what already exists, the click-to-report feature we want next, and what you can do freely.

---

## 1. Your branch

You work on **`3d-map`**. Only 3D work goes there, never frontend screens or dashboard work.

```bash
git fetch origin
git switch 3d-map                    # first time: git switch -c 3d-map origin/3d-map
git pull --rebase origin main        # every morning, so you don't drift from main
# ...work...
git add <your files> && git commit -m "3d: clickable PCs in LAB-03"
git push origin 3d-map
```

When a piece works, open a PR from `3d-map` into `main` and say what you changed, with a screenshot or GIF. Keep each PR to one feature.

**Files you own** (only touch these):

| Path | What it is |
|---|---|
| `frontend/src/components/canvas3d/**` | The current 3D canvas (`CampusCanvas3D.tsx`, 2.2k lines of three.js) |
| `frontend/src/components/twin3d/**` | New: the `<CampusTwin>` wrapper and the report popup (section 4) |
| `frontend/src/data/campus3d*.ts` | Room layout and the new asset list (section 3) |
| `frontend/public/models/**` | Any models or textures you add (each under 300 KB, original art only) |

**Don't touch:** `backend/`, `tests/`, the dashboard panels, `src/services/api.ts`. If you need a change there, ask Sandesh (backend) or the frontend teammate.

If you add an npm package, say so in the PR, because the lockfile changes for everyone.

---

## 2. What already exists (don't rewrite it)

`CampusCanvas3D.tsx` already does most of the hard work:

- Floors, rooms and 33 kinds of selectable items: desks, projectors, smartboards, server racks, UPS, transformers, robot arms, EV chargers and more.
- A raycaster on click (around line 1440). It reads `userData` on the hit mesh and calls `onSelectEntity(id)`.
- View presets (iso, top, front), floor isolation, and power and data conduit toggles.
- Rooms map to backend IDs through `backendEntityId` in `src/data/campus3dData.ts`, for example `ROB-202 → LAB-02-ROBOTICS`.

**The one real problem:** items inside rooms use IDs that only the 3D model knows, such as `CR-101-PROJECTOR` or `VLSI-201-BENCH-3`. The backend has never heard of them, and `POST /incidents` returns **404 "Root entity does not exist"** for an unknown ID. So clicking a PC today can't create a real report. Section 3 fixes this.

---

## 3. One ID everywhere: the asset list

Every clickable object must carry an ID that exists in the backend. We do this with one list that both sides read.

**You create** `frontend/src/data/campus3dAssets.json`:

```json
[
  { "id": "LAB-03-COMP-PC-07",  "label": "PC 07",        "kind": "COMPUTER",   "parent": "LAB-03-COMP" },
  { "id": "CR-201-PROJECTOR",   "label": "Projector",    "kind": "PROJECTOR",  "parent": "CR-201" },
  { "id": "CR-201-SMARTBOARD",  "label": "Smart board",  "kind": "SMARTBOARD", "parent": "CR-201" },
  { "id": "OFF-301-PRINTER",    "label": "Printer",      "kind": "PRINTER",    "parent": "OFF-301" }
]
```

Rules:

- **ID = `<backend room id>-<KIND>[-NN]`**. Use the room's `backendEntityId`, not the 3D room ID. That means `CR-201-PROJECTOR`, not `CR-101-PROJECTOR`.
- `parent` must be a backend room ID (see `backend/seeds/seed_data.py`). If you need a new room, such as an office, add it to the list with `"parent": "FLOOR-2"` and tell Sandesh.
- `kind` comes from this list: `COMPUTER, PROJECTOR, SMARTBOARD, PRINTER, AC, FAN, LIGHT, SOCKET, DOOR, ACCESS_POINT, SERVER_RACK, UPS, LAB_EQUIPMENT, OTHER`.
- In the canvas, set `userData.backendEntityId` from this list instead of building the ID from the 3D room ID.

**Sandesh does (backend):** the seed script reads this same JSON, so every item becomes a real entity with a parent room and a node in the dependency graph. You add an item, re-seed, and it can be reported. Nobody types IDs twice.

Existing backend items keep their IDs (`EQ-PROJ-CR201`, `EQ-GPU-CLUSTER`, …). For those, put the existing ID in the list instead of inventing a new one.

---

## 4. The feature: click → popup → report

The person (student, faculty, attendant) is on their dashboard, looks at the room they're in, clicks the broken PC and reports it. Nothing else.

### 4.1 Flow

```
hover   → object gets a white block outline + name tag ("PC 07 · LAB-03")
click   → camera eases toward it (~400 ms), popup opens anchored to the object
popup   → name, room, status block, open issues count
          [ Report a problem ]   [ Details ]
report  → pick a problem chip, optional note, Send
sent    → popup shows "Reported · INC-xxxx", object turns gold (reported)
error   → popup shows the error and keeps what they typed. Never fake success.
```

### 4.2 The popup ("block sign")

- Anchor it to the object: project the object's world position to the screen every frame, or use `CSS2DRenderer` from `three/examples`. It moves with the camera.
- On a narrow screen (under 640 px) it becomes a bottom sheet instead, because the mobile web app uses the same component.
- Use the shared theme components from the frontend guide (`BlockPanel`, `BlockButton`, `StatusBadge`). Don't style it separately.
- Esc, a click outside or the X closes it. Focus goes to the first chip, and the form is fully usable by keyboard.

### 4.3 Problem chips per kind

| Kind | Chips |
|---|---|
| COMPUTER | Won't turn on · No internet · Screen broken · Very slow · Keyboard/mouse |
| PROJECTOR | No display · Blurry · Remote missing · Cable missing |
| SMARTBOARD | Not responding · Pen missing · No display |
| AC / FAN | Not working · Noisy · Leaking |
| LIGHT / SOCKET | Not working · Sparking ⚠ |
| PRINTER | Paper jam · Out of toner · Offline |
| anything | Other (note required) |

"Sparking" and anything about fire, smoke or water send `priority: "HIGH"`. Everything else sends `MEDIUM`.

### 4.4 The call

Use the shared API client, which already adds the login token. Don't use `fetch` with a hardcoded URL.

```ts
POST /api/v1/incidents
{
  "title": "PC 07 · Won't turn on",
  "description": "<chip> — <note or empty>",
  "root_entity_id": "LAB-03-COMP-PC-07",
  "source_type": "REPORTED",
  "priority": "MEDIUM",
  "metadata_json": { "kind": "COMPUTER", "chip": "Won't turn on", "via": "3d-click" }
}
→ 200 { incident_id, status: "REPORTED", ... }
→ 404 the ID isn't in the backend yet: show "This item isn't registered yet" and tell Sandesh
→ 401 not logged in: send them to login
```

The field names are `root_entity_id` and `priority`. The old `DigitalTwinApi.reportIncident` in `api.ts` sends `source_entity_id` and `severity`, which the backend rejects. `ReportIncidentModal` then shows a **fake** success. The frontend teammate is fixing that function; use the fixed version and don't copy the old one.

### 4.5 Colours on objects

The dashboard passes `statusById` into `<CampusTwin>`. You only paint:

| Status | Look |
|---|---|
| normal | default |
| reported (open incident, not yet confirmed) | gold outline, slow pulse |
| failed / UNAVAILABLE | red fill |
| backup | gold fill |
| alternative | green outline |
| fixed | green fill for 3 s, then normal |
| UNKNOWN (sensor offline) | grey with a dashed outline. It is **not** red: "no data" isn't "broken" |

### 4.6 The interface (unchanged from the frontend guide, plus one prop)

```tsx
<CampusTwin
  mode="3d" | "wire"
  selectedId={string | null}
  statusById={Record<string, EntityStatus>}
  onSelect={(id: string) => void}
  onReported={(incident) => void}   // new: so the dashboard can refresh its lists
/>
```

Build `CampusTwin` as a thin wrapper around `CampusCanvas3D` plus the popup. Don't rewrite the canvas.

---

## 5. What you can add on your own (nice, not required)

Pick these only after section 4 works end to end.

- **Find:** a search box ("PC 07", "CR-201") that flies the camera to the item.
- **Heat view:** tint rooms by open issue count, so you can see at a glance where things are breaking.
- **Wire mode:** the same objects as lines, coloured by the power and data conduits you already draw. Keep `selectedId` when switching modes.
- **"You are here":** if the URL has `?room=LAB-03-COMP` (from a QR code on the lab door), open the twin focused on that room.
- **Instancing:** if desks or PCs go past ~200 meshes, use `InstancedMesh` and keep the ID lookup by instance index.

Don't build these: first-person walking, physics or a full GIS map. They're too big for the hackathon.

---

## 6. Ground rules

- **Original art only.** Blocky and pixel style is fine. No Minecraft textures, fonts, sounds or mob models, and no Kung Fu Panda images.
- **No fake data.** Demo or mock statuses only behind `NEXT_PUBLIC_USE_MOCKS=1`, with a visible "MOCK" tag.
- Clicks must work with touch (tap) and keyboard (Tab through the list of items in the current room, Enter to open).
- Keep 60 fps on a mid laptop: dispose geometries and materials when a room unloads.

---

## 7. Order of work

1. Pull `3d-map`, run the frontend (`pnpm dev` in `frontend/`) and the backend (`python -m uvicorn backend.main:app --port 8000` from the repo root).
2. Write `campus3dAssets.json` for 3 rooms first: LAB-03-COMP, CR-201 and one office. Send it to Sandesh, who seeds the backend.
3. Switch the canvas to read IDs from the list.
4. Add the hover outline and name tag.
5. Build the popup and the report form; post to the real endpoint.
6. Add the status colours from `statusById`.
7. PR to `main`. Then fill in the rest of the rooms.

## 8. Done means

- Click PC 07 in LAB-03 → popup → report → the incident appears in the admin inbox with `root_entity_id = LAB-03-COMP-PC-07`.
- Reload: the PC shows as reported (gold).
- Backend down: the popup shows an error, not a fake incident ID.
- It works with a mouse, touch and the keyboard.

## 9. What Sandesh (backend) delivers for this

| Item | Status |
|---|---|
| `POST /incidents` validates the entity ID (404 if unknown) | exists |
| `GET /campus/entities?parent_entity_id=LAB-03-COMP` (items in a room) | exists |
| Seed reads `campus3dAssets.json`; items become graph nodes | to build |
| Office rooms (`OFF-xxx`) in the seed | to build |
| `GET /incidents?root_entity_id=…` (so the popup can show "already reported, +1?") | to build |
| `UNKNOWN` status when a sensor stops reporting | to build (sensor failure work) |
