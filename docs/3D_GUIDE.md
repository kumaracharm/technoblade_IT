# TwinCraft 3D guide: click a thing, report it

For the 3D teammate. You own the campus model of Technoblade Institution of Technology and everything inside it. This guide covers your branch, what already exists, the click-to-report feature we want next, and what you can do freely.

---

## 1. Your branch

You work on **`3d-map`**. Your app is already in it: Sandesh imported your `3d-campus-map` branch (Vite + React Three Fiber) into the folder **`twin3d/`**, with your commit history kept. From now on, push to `3d-map`, not `3d-campus-map`. The old branch can be deleted once you've switched over.

Why: `3d-campus-map` had no shared history with `main`, so it could never be merged by PR. `3d-map` starts from `main`, so it can.

```bash
git fetch origin
git switch -c 3d-map origin/3d-map   # first time only
cd twin3d && npm install && npm run dev
git pull --rebase origin main        # every morning
git add twin3d/ && git commit -m "3d: clickable PCs in AIML lab"
git push origin 3d-map
```

When a piece works, open a PR from `3d-map` into `main` with a screenshot or GIF. Keep each PR to one feature.

**You own `twin3d/**`.** Don't touch `backend/`, `tests/` or `frontend/`. If you need a change there, ask Sandesh (backend) or the frontend teammate.

---

## 2. What your app has now, and what's missing

Have:
- Floors, rooms (CR-101 to CR-104, VLSI-201, ROB-202, HV-203, SEM-204, AIML-205, ADM-301, CTR-302, RF-303, SUB-01, UPS-01, SRV-01, BUS-01) and detailed interiors in `RoomFurniture.tsx`.
- Clicking a room opens `RoomSpecModal`. You also have floor isolation, a realistic mode and conduits.

Missing (this is the work):
1. **Furniture isn't clickable.** The PCs, projectors and benches in `RoomFurniture.tsx` have no IDs and no `onClick`.
2. **No backend IDs.** Your room IDs (`CR-101`) aren't the backend's (`CR-201`, `LAB-03-COMP`, …). `POST /incidents` returns **404 "Root entity does not exist"** for any ID the backend doesn't know.
3. **No API calls.** The app is fully offline. It needs a tiny API file (section 4.4).
4. **It's a separate app** (React 18 / R3F 8; the dashboard is Next.js on React 19). We embed it in the dashboard with an `<iframe>` and talk via `postMessage` (section 4.6). No porting needed for the hackathon.

There's also an older three.js canvas inside the dashboard (`frontend/src/components/canvas3d/CampusCanvas3D.tsx`). **Yours replaces it.** Don't spend time on that one.

---

## 3. One ID everywhere: the asset list

Every clickable object must carry an ID that exists in the backend. We do this with one list that both sides read.

**You create** `twin3d/src/data/campus3dAssets.json`:

```json
[
  { "id": "LAB-03-COMP-PC-07",  "label": "PC 07",        "kind": "COMPUTER",   "parent": "LAB-03-COMP" },
  { "id": "CR-201-PROJECTOR",   "label": "Projector",    "kind": "PROJECTOR",  "parent": "CR-201" },
  { "id": "CR-201-SMARTBOARD",  "label": "Smart board",  "kind": "SMARTBOARD", "parent": "CR-201" },
  { "id": "OFF-301-PRINTER",    "label": "Printer",      "kind": "PRINTER",    "parent": "OFF-301" }
]
```

Rules:

- **ID = `<backend room id>-<KIND>[-NN]`**, e.g. `CR-201-PROJECTOR`. Add a `backendEntityId` to each room in `campusData.ts` (the dashboard's old canvas already has the mapping in `frontend/src/data/campus3dData.ts`: CR-101→CR-201, ROB-202→LAB-02-ROBOTICS, … copy it). Rooms with no backend twin yet (AIML-205, ADM-301, CTR-302, RF-303): pick an ID and tell Sandesh to seed it.
- `parent` must be a backend room ID (see `backend/seeds/seed_data.py`). If you need a new room, such as an office, add it to the list with `"parent": "FLOOR-2"` and tell Sandesh.
- `kind` comes from this list: `COMPUTER, PROJECTOR, SMARTBOARD, PRINTER, AC, FAN, LIGHT, SOCKET, DOOR, ACCESS_POINT, SERVER_RACK, UPS, LAB_EQUIPMENT, OTHER`, or for a new room `OFFICE, CLASSROOM, LABORATORY, ROOM`. Rows with an unknown kind or parent are skipped (check the backend log).
- In `RoomFurniture.tsx`, give each clickable mesh its ID from this list and an `onClick` (R3F: `onClick={(e) => { e.stopPropagation(); select(id) }}`), plus `onPointerOver`/`onPointerOut` for hover.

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

- On a narrow screen (under 640 px) it becomes a bottom sheet instead, because the mobile web app uses the same component.
- Use drei's `<Html>` anchored at the object: it follows the camera for free.
- Match the theme tokens in `docs/FRONTEND_GUIDE.md` section 4 (colours, pixel border, fonts) so it looks like part of the dashboard.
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

Put this in `twin3d/src/api.ts`. The API URL and login token come from the dashboard (section 4.6). For running standalone, use `?api=http://127.0.0.1:8000&token=<jwt>` in the URL (dev only).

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

The field names are `root_entity_id` and `priority`. Don't copy the dashboard's old `reportIncident()`: it sends `source_entity_id`/`severity`, which the backend rejects, and then fakes a success.

### 4.5 Colours on objects

The dashboard sends `statusById` (section 4.6). You only paint:

| Status | Look |
|---|---|
| normal | default |
| reported (open incident, not yet confirmed) | gold outline, slow pulse |
| failed / UNAVAILABLE | red fill |
| backup | gold fill |
| alternative | green outline |
| fixed | green fill for 3 s, then normal |
| UNKNOWN (sensor offline) | grey with a dashed outline. It is **not** red: "no data" isn't "broken" |

### 4.6 Talking to the dashboard (iframe + postMessage)

The dashboard shows your built app in an `<iframe src="/twin3d/">`. Messages:

| Direction | Message | When |
|---|---|---|
| dashboard → you | `{ type: "init", apiUrl, token, role }` | once on load |
| dashboard → you | `{ type: "status", statusById: { [id]: EntityStatus } }` | whenever statuses change |
| dashboard → you | `{ type: "focus", id }` | user picked something in a list; fly to it |
| you → dashboard | `{ type: "select", id }` | an object was clicked |
| you → dashboard | `{ type: "reported", incident }` | a report was sent (dashboard refreshes its lists) |

Check `event.origin` on both sides. Build output goes to `frontend/public/twin3d/` (`vite build --base=/twin3d/ --outDir ../frontend/public/twin3d`).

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

1. Switch to `3d-map`, run your app (`npm run dev` in `twin3d/`) and the backend (`python -m uvicorn backend.main:app --port 8000` from the repo root). Get a token from `POST /api/v1/auth/login` with a demo user from `backend/seeds/seed_data.py`.
2. Add `backendEntityId` to rooms, then write `campus3dAssets.json` for 3 rooms first: the computer lab, CR-201 and the dean's office (ADM-301). Send it to Sandesh, who seeds the backend.
3. Make furniture in those rooms clickable with IDs from the list.
4. Add the hover outline and name tag.
5. Build the popup and the report form; post to the real endpoint.
6. Add the status colours from `statusById`.
7. Add the postMessage bridge (section 4.6). PR to `main`. Then fill in the rest of the rooms.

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
| Seed reads `twin3d/src/data/campus3dAssets.json`; items become entities + graph nodes (room `CONTAINS` item). Re-seed: restart the backend | **done** |
| Rooms (offices etc.) can be added in the same list with kind `OFFICE`/`CLASSROOM`/`LABORATORY` and a `FLOOR-x` parent | **done** |
| `GET /incidents?root_entity_id=…` (so the popup can show "already reported, +1?") | **done** |
| `UNKNOWN` status when a sensor stops reporting | to build (sensor failure work) |
