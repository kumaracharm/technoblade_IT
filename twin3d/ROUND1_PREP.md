# Round 1 Judge Preparation — 3D CAD Campus Digital Twin

Use this file to study before the evaluation. It explains the technology, every file, and answers to likely judge questions.

---

## 1. One-minute pitch (say this first)

"This is a 3D digital twin of an engineering college campus, drawn like an architectural CAD blueprint.
It runs fully in the browser with no backend. Four floors are built from code, not from imported 3D models.
Each of the 16 rooms carries real engineering data: load in kW, power bus, network node, equipment list, dimensions.
Power, fiber and HVAC conduits are 3D pipes with animated pulses that connect the substation and server room to the rooms.
The user can separate the floors (exploded view), isolate one floor, click a room to drill inside, and switch between a realistic 3D view and a CAD blueprint view."

---

## 2. Technology stack

| Layer | Technology | Version | Why it is used |
|---|---|---|---|
| Language | TypeScript | 5.7 | Type safety for the room and conduit data model |
| UI library | React | 18.3 | Component model, state, hooks |
| 3D engine | Three.js | 0.173 | WebGL rendering, geometry, materials, camera |
| 3D + React bridge | @react-three/fiber | 8.17 | Declarative 3D: every object is a React component |
| 3D helpers | @react-three/drei | 9.121 | `OrbitControls`, `Html` 3D labels |
| Styling | Tailwind CSS | 3.4 | Utility classes for the HUD panels |
| CSS post-processing | PostCSS + Autoprefixer | 8.5 / 10.4 | Tailwind pipeline, vendor prefixes |
| Build tool | Vite | 6.1 | Dev server, hot reload, production bundle |
| Icons | lucide-react | 0.475 | Small SVG icons in the panels |
| Compiler config | tsc (noEmit) | 5.7 | Type check only; Vite does the bundling |

No backend, no database, no API. All data is static TypeScript (`campusData.ts`). This is a deliberate choice: the twin works offline and loads fast.

Key config facts:
- `vite.config.ts`: dev server on port 3000, React plugin.
- `tsconfig.json`: `strict: true`, `moduleResolution: bundler`, target ES2020.
- Build script: `tsc && vite build` — type check first, then bundle.
- Output size: about 1.1 MB in `dist/` (mostly Three.js).

---

## 3. Folder structure and file-by-file explanation

```
3d_JADE_PALACE/
├── index.html                  Page shell, JetBrains Mono font, root div
├── package.json                Dependencies and scripts
├── vite.config.ts              Vite + React plugin, port 3000
├── tsconfig.json               TypeScript strict config
├── tailwind.config.js          Blueprint colour palette, mono fonts
├── postcss.config.js           Tailwind + Autoprefixer
└── src/
    ├── main.tsx                React root, StrictMode
    ├── App.tsx                 Screen layout, Canvas, all app state
    ├── index.css               Tailwind layers, blueprint grid, CAD panel styles
    ├── types/blueprint.ts      All TypeScript interfaces
    ├── data/campusData.ts      4 layers, 16 rooms, 26 conduits
    ├── context/SceneThemeContext.tsx   Shares render mode + label flag with 3D tree
    └── components/
        ├── GroundPlane.tsx     Terrain, CAD grid, blueprint rings, site boundary
        ├── CampusSite.tsx      Roads, lawns, trees, street lights, benches, pylon
        ├── CampusBuilding.tsx  Loops over the 4 layers, applies exploded offset
        ├── FloorPlane.tsx      Slab, columns, curtain wall, stairs, lift, rooms
        ├── RoomFurniture.tsx   16 custom interiors (desks, racks, robot arms, etc.)
        ├── ConduitSystem.tsx   Power / data / HVAC pipes and moving pulses
        ├── CameraController.tsx Smooth camera movement and view presets
        ├── CADBox.tsx          Shared box primitive, blueprint + realistic modes
        ├── CADPrimitives.tsx   Cylinder, sphere and torus primitives
        ├── HeaderBar.tsx       Render mode switch, view presets, reset
        ├── HUDPanel.tsx        Floor selector, exploded slider, layer toggles
        ├── RoomSpecModal.tsx   Detailed room data card (written, currently not mounted)
        └── FooterBar.tsx       Load / solar / status bar (written, currently not mounted)
```

Total source: about 4,100 lines.

---

## 4. How the 3D part works (the core answer)

**Declarative scene graph.** `@react-three/fiber` turns Three.js objects into React components. `<mesh>`, `<group>`, `<ambientLight>` are real Three.js classes. React owns the scene graph, so state changes re-render the 3D scene.

**One canvas.** `App.tsx` renders one `<Canvas>`: camera position `[32, 23, 36]`, field of view 44, shadows on, `dpr` limited to `[1, 1.5]` for performance. The 3D world and the HTML HUD are separate layers; HTML panels sit above the canvas with absolute CSS.

**Geometry is reused.** `CADBox` creates one unit `BoxGeometry(1,1,1)` plus one `EdgesGeometry` at module level and scales it per instance. So hundreds of boxes share one buffer. `ConduitSystem` does the same with a unit cylinder and a unit sphere. This avoids memory churn while the exploded slider moves.

**Edges = the CAD look.** `THREE.EdgesGeometry` keeps only the sharp boundary lines of a mesh, drawn with `LineBasicMaterial`. The fill is a translucent `meshBasicMaterial` at opacity 0.12 (blueprint) or a `meshStandardMaterial` with roughness and metalness (realistic).

**Two render modes.** `SceneThemeContext` passes `renderMode` down the tree. Each primitive reads it and picks `meshBasicMaterial` with edges (blueprint) or `meshStandardMaterial` with lighting and shadows (realistic).

**Animation loop.** `useFrame` runs once per frame. It is used for three things: camera lerp, conduit pulse positions, and the lift cab moving up and down.

**Camera movement.** `CameraController` keeps a target position and a target look-at point. Each frame it moves the camera toward the target with `1 - exp(-7.5 * delta)` — frame-rate independent easing. Any user drag cancels the automatic move by listening to the OrbitControls `start` event.

**Clicking a room.** The room envelope mesh has `onClick` and `onPointerOver`. `e.stopPropagation()` prevents click-through to rooms behind. State sets `selectedRoom`, which hides other floors and walls and shows the interior.

**3D labels.** `drei`'s `<Html>` puts normal DOM elements at a 3D position, with `distanceFactor` for scaling. Labels can be switched off.

**Conduit pulses.** Every conduit is converted to a `THREE.CurvePath` of straight `LineCurve3` segments. Each pulse is a sphere; its position is `curvePath.getPointAt((t * speed) % 1)`. Two pulses per conduit, with an offset so they are not in step.

**Lighting.** Blueprint mode: ambient 1.2 + one weak directional light. Realistic mode: ambient 0.45, hemisphere light, a shadow-casting directional light (1024² shadow map, bias tuned), and a cool fill light.

---

## 5. Data model (types/blueprint.ts)

- `LayerId` — `'all' | 'ground' | 'floor1' | 'floor2' | 'roof'`.
- `RenderMode` — `'realistic' | 'blueprint'`.
- `MapVisibility` — five on/off flags for overlays.
- `RoomSpec` — id, name, code, layerId, department, capacity, `powerBusConnection`, `networkNode`, `standardLoadKW`, `criticality`, `description`, dimensions (width/depth/height), position [x,y,z], equipment list.
- `ConduitLine` — id, type (`POWER | DATA | HVAC`), source and target room id, array of 3D points, voltage or bandwidth text.
- `LayerInfo` — id, plane number, title, subtitle, `elevationY`, room count, accent code.

Data counts (know these numbers):
- 4 layers (elevations 0, 3.8, 7.6, 11.4 m — floor height 3.8 m).
- 16 rooms: 4 utility + 4 classrooms + 5 labs/hall + 3 roof.
- 26 conduits: 17 power, 5 data fiber, 4 HVAC.
- 13 room interiors with custom furniture (all rooms except RF-303 use full custom sets).

---

## 6. Feature list and where it is implemented

| Feature | File |
|---|---|
| Exploded view (0–8 m slider) | `HUDPanel.tsx` sets value, `CampusBuilding.tsx` offsets each floor by `index * distance` |
| Floor isolation | `selectedLayerId` dims or hides other floors |
| Room drill-down | `FloorPlane.tsx` isolated-room branch with solid walls + point light |
| Realistic / blueprint switch | `HeaderBar.tsx` + `SceneThemeContext.tsx` + each primitive |
| View presets: ISO, Plan, Front, West | `HeaderBar.tsx` → `CameraController.tsx` |
| Overlay toggles (power, data, HVAC, labels, site) | `HUDPanel.tsx` → `App.tsx` → `ConduitSystem` / `FloorPlane` |
| Animated utility pulses | `ConduitSystem.tsx` `useFrame` |
| Moving lift cab | `FloorPlane.tsx` `AnimatedElevatorCab` |
| Hover highlight + cursor change | `FloorPlane.tsx` pointer events |
| Room callout pill | `App.tsx` bottom-centre |

---

## 7. Likely judge questions and short answers

### About technology

1. **Why React Three Fiber and not plain Three.js?**
   Plain Three.js needs manual scene building and cleanup. R3F lets each object be a component with props and state, so the twin updates automatically when the data or UI state changes. Less code, fewer bugs.

2. **Why TypeScript?**
   The room and conduit records have 13 fields. A typo in a field name would break the scene at runtime. TypeScript catches it at build time. We also get autocomplete in the editor.

3. **Why Vite?**
   Fast hot reload during development and a small, tree-shaken production bundle. The build also runs `tsc` first, so broken types can never ship.

4. **Is this WebGL? Which version?**
   Yes. Three.js uses WebGL 2 by default in this version. Rendering happens on the GPU.

5. **Does it need internet or a server?**
   No. It is a static site. Only the font comes from Google Fonts; if that fails the browser uses a local monospace font.

6. **How do you deploy it?**
   `npm run build` creates `dist/`. Upload that folder to any static host (Netlify, Vercel, GitHub Pages, IIS). No server code.

### About 3D and graphics

7. **How do you draw the blueprint lines?**
   `EdgesGeometry` extracts the sharp edges of a mesh and `LineBasicMaterial` draws them in white. That is the classic CAD wireframe look, and it is cheaper than a full wireframe of every triangle.

8. **Why do the transparent room boxes not flicker?**
   With transparency, draw order matters. We set `depthWrite={false}` on the transparent fill, give edges `renderOrder` one higher, and keep the fills very low opacity. That keeps lines crisp on top.

9. **How do you keep it fast with hundreds of objects?**
   Shared unit geometry (one box, one cylinder, one sphere), scaled per instance instead of created per instance. No per-frame object creation in the render path. `dpr` is capped at 1.5. Geometry created with `useMemo` is disposed in `useEffect` cleanup.

10. **What is the frame rate and how do you know?**
    Say what you measured, or say honestly: "I have not measured FPS yet; it stays smooth on this laptop at 1080p." Do not invent a number.

11. **How does the exploded view work mathematically?**
    Each floor is a group at `elevationY + index * explodedDistance`. Conduit points are shifted with the same rule, based on their y value, so pipes stay attached to their floors.

12. **How does the camera easing work?**
    `position.lerp(target, 1 - exp(-7.5 * dt))`. Exponential damping is independent of frame rate, so the move takes the same time on a fast or a slow machine.

13. **Why are the walls hidden when you click a room?**
    `FloorPlane` checks `isIsolatedMode`. It hides the whole floor, then draws a solid floored room with three walls, a point light, and the furniture. The fourth side is left open so you can look in.

14. **Where does the lighting come from in realistic mode?**
    Ambient + hemisphere + one shadow-casting directional light + one cool fill. Shadows use a 1024×1024 map with a small negative bias to stop shadow acne.

### About the data and engineering content

15. **Where does the data come from?**
    It is reference data written by us: typical values for an 11 kV substation, 240 kVA UPS, Tier-III server room, and lab loads. It is meant to look and behave like real plant data, not to be a record of an existing campus.

16. **Are the dimensions realistic?**
    Yes, the building is 34 m × 19 m per floor with 3.8 m floor-to-floor height. Rooms are 9.5 m × 7.2 m classrooms, 6-8 seats per row, 72 seats. Transformer room 11 m × 7.5 m.

17. **Why is `standardLoadKW` negative for RF-303?**
    The rooftop solar array generates power, so its load is minus 38 kW. That lets the load balance subtract it.

18. **What do the conduit types mean?**
    POWER = 415 V / 230 V electrical distribution. DATA = fiber and Cat6A network. HVAC = chilled-water pipes. Radius and color differ per type: HVAC thickest, DATA thinnest.

19. **How is criticality used?**
    It sets the room wall colour, and it marks the priority of a room in the specification data (CRITICAL, HIGH, MEDIUM, STANDARD).

20. **Is this a real digital twin?**
    Be honest: it is a static-data digital twin. It shows the structure and the utility topology of a campus. A full twin also reads live sensor data, which is the next step.

### About process and future work (be ready, do not oversell)

21. **What is not finished yet?**
    - The detailed room data card (`RoomSpecModal`) and the footer telemetry bar (`FooterBar`) are written but not mounted in `App.tsx`. The bottom pill carries a short version of the data now.
    - `powerCutRoomIds` exists as state but nothing can switch it yet, so the power-cut visual is not reachable from the UI.
    - No live sensor feed, no backend.

22. **What is next?**
    Mount the room modal and footer, add a power-cut simulation control, connect a small API or WebSocket for live load and temperature values, and add a search box to jump to a room code.

23. **How did you test it?**
    Say the truth: "It type-checks with `tsc` and builds with Vite; I checked the flows by hand in the browser." Do not claim automated tests — there are none.

---

## 8. Demo script (keep it to 3–4 minutes)

1. Open in the **3D REALISTIC** view. Say the pitch line.
2. Press **CAD BLUEPRINT** to show the wireframe style. Mention `EdgesGeometry`.
3. Drag the **Exploded View** slider to 4 m. Floors separate, conduits stay attached.
4. Click **PLANE 01: UTILITY CORE**. Say: substation, UPS, datacenter, bus bay.
5. Turn **Fiber Data** off and on in the overlay grid. Pipes disappear and return.
6. Click room **CR-103**. The camera flies in, the room opens, desks and monitors appear.
7. Press **Back to Campus**, then **PLAN (TOP)** and **ELEV (FRONT)** to show drafting views.
8. Finish with **Reset View**.

---

## 9. Weak spots — fix or admit them

| Weak spot | Risk if a judge asks | Suggested move |
|---|---|---|
| `RoomSpecModal` and `FooterBar` not mounted | "I see unused files." | Mount them, or delete them, before the demo |
| `powerCutRoomIds` can never change | "How do I test the power cut?" | Add a toggle, or do not mention the feature |
| No live data | "A twin needs live data." | Say it is phase 1, structure only |
| No tests | "How is it verified?" | Say manual + type check; do not overclaim |
| Large `RoomFurniture.tsx` (951 lines) | "Why one giant file?" | Say it is a library of interiors; it can be split per room |

---

## 10. Vocabulary to use correctly

- **Digital twin**: a digital copy of a physical asset that holds its data.
- **Scene graph**: the tree of objects that the renderer draws.
- **Mesh**: geometry plus material.
- **Geometry**: the shape (vertices). **Material**: the surface (colour, shine, opacity).
- **Edges geometry**: the outline lines of a shape.
- **Conduit / riser**: a pipe or shaft that carries power, data or water between floors.
- **Exploded view**: floors moved apart to show each level.
- **LOD / DPR**: level of detail; device pixel ratio.
- **Draw call**: one draw instruction to the GPU. Fewer is faster.
