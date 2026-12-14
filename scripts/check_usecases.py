#!/usr/bin/env python3
"""QA: sensor-offline grey + per-role use cases, mirroring frontend calls. Stdlib only.
Usage: python scripts/check_usecases.py [--api http://127.0.0.1:8000/api/v1]
Creates real demo incidents tagged "[UC]"."""
import argparse, json, re, sys, time, urllib.request, urllib.error
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("--api", default="http://127.0.0.1:8000/api/v1")
API = ap.parse_args().api.rstrip("/")
FE = Path(__file__).resolve().parent.parent / "frontend" / "src"
results, S = [], {}

def call(method, path, body=None, tok=None):
    req = urllib.request.Request(API + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None)
    req.add_header("Content-Type", "application/json")
    if tok: req.add_header("Authorization", "Bearer " + tok)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{method} {path} -> HTTP {e.code} {e.read()[:160].decode(errors='replace')}")

def step(name, fn):
    try: ok, ev = fn()
    except Exception as e: ok, ev = False, f"{type(e).__name__}: {e}"
    results.append(ok); print(f"[{'PASS' if ok else 'FAIL'}] {name}: {ev}")

def login(role): return call("POST", "/auth/demo-login", {"role": role})["access_token"]
def post_evt(v=24):
    return call("POST", "/events", {"entity_id": "CR-202", "metric_name": "temperature_c", "value": v,
                                     "unit": "C", "source_type": "SYNTHETIC", "source_id": "[UC]"}, S["admin"])
def status(): return call("GET", "/campus/entities/CR-202", tok=S["admin"]).get("operational_status")
def wait(target, tmax=40):
    t = time.time()
    while time.time() - t < tmax:
        if status() == target: return True, round(time.time() - t, 1)
        time.sleep(2)
    return False, status()
def offline_incs():
    return [i for i in call("GET", "/incidents?root_entity_id=CR-202&limit=200", tok=S["admin"])
            if i["title"] == "Sensor offline: CR-202" and i["status"] not in ("CLOSED", "REJECTED", "RESOLVED")]

def a0():
    for r in ("SUPER_ADMIN", "STUDENT", "TECHNICIAN", "HOD_ACADEMIC", "FACILITY_MANAGER"):
        S[r.lower()] = login(r)
    S["admin"] = S["super_admin"]; return True, "5 roles logged in"
def a1():
    post_evt(); post_evt(); st = status()
    return st == "OPERATIONAL", f"after 2 events status={st}"
def a2():
    ok, ev = wait("UNKNOWN"); return ok, f"UNKNOWN reached after {ev}s" if ok else f"still {ev}"
def a3():
    time.sleep(1); n = offline_incs()
    return len(n) == 1, f"{len(n)} open 'Sensor offline: CR-202' incident(s)"
def a4():
    post_evt(); ok, ev = wait("OPERATIONAL", 15); return ok, f"back to OPERATIONAL in {ev}s" if ok else f"status {ev}"
def a5():
    adm = (FE / "app/admin/page.tsx").read_text(encoding="utf-8")
    tw = (FE / "components/twin3d/CampusTwin.tsx").read_text(encoding="utf-8")
    cd = (FE / "components/twin3d/data/campusData.ts").read_text(encoding="utf-8")
    m1 = re.search(r'"UNKNOWN".*?=\s*"unknown"', adm)
    m2 = "backendEntityId" in tw and re.search(r"id:\s*'CR-102'.*?backendEntityId:\s*'CR-202'", cd, re.S)
    return bool(m1 and m2), f"admin UNKNOWN->unknown={bool(m1)}; CR-102 backendEntityId CR-202={bool(m2)}"

# ---- role use cases
def b1():
    ents = call("GET", "/campus/entities", tok=S["student"])
    S["room"] = "CR-202"
    r = call("POST", "/incidents", {"title": "[UC] Projector issue at CR-202", "description": "[UC] projector dead",
        "root_entity_id": S["room"], "priority": "HIGH", "source_type": "STUDENT_REPORTED",
        "metadata_json": {"category": "AV", "via": "student-portal"}}, S["student"])
    S["inc"] = r["incident_id"]
    mine = [i for i in call("GET", "/incidents", tok=S["student"]) if i["incident_id"] == S["inc"]]
    return bool(mine), f"{len(ents)} entities; created {S['inc']} status={r['status']}; visible to student={bool(mine)}"
def b2():
    r = call("POST", f"/incidents/{S['inc']}/analyze", tok=S["admin"]); S["plan"] = r
    return True, f"analyze ok keys={list(r)[:6]}"
def b3():
    r = call("POST", f"/incidents/{S['inc']}/approve", {"reason": "Approved by Admin"}, S["admin"])
    return True, f"approve ok status={r['status']}"
def b4():
    wos = [w for w in call("GET", "/work-orders", tok=S["technician"]) if w["incident_id"] == S["inc"]]
    if not wos:  # frontend has no create-WO button after approve; flag it
        wos = [call("POST", f"/incidents/{S['inc']}/work-orders", {"title": "[UC] fix", "description": "x",
               "assigned_department": "FACILITIES", "target_entity_id": S["room"]}, S["admin"])]
        S["wo_created_manually"] = True
    S["wo"] = wos[0]["work_order_id"]
    return not S.get("wo_created_manually"), f"WO {S['wo']} status={wos[0]['status']} auto-created by approve={not S.get('wo_created_manually')}"
def b5():
    out = []
    for st in ("IN_PROGRESS", "PENDING_PARTS", "IN_PROGRESS", "COMPLETED"):
        r = call("PATCH", f"/work-orders/{S['wo']}", {"status": st, "notes": "[UC] note"}, S["technician"])
        out.append(r["status"])
    wo = call("GET", f"/work-orders/{S['wo']}", tok=S["technician"])
    notes = wo.get("resolution_notes")
    return out[-1] == "COMPLETED" and bool(notes), f"{out} resolution_notes={notes!r} (UI sends 'notes' not 'resolution_notes')"
def b6():
    inc = call("GET", f"/incidents/{S['inc']}", tok=S["admin"])
    return inc["status"] in ("VERIFICATION", "RESOLVED", "CLOSED"), f"incident status after WO COMPLETED={inc['status']}"
def b7():
    fac = call("GET", "/incidents", tok=S["hod_academic"])
    mine = [i for i in fac if i["incident_id"] == S["inc"]]
    ok = bool(mine) and bool(mine[0].get("source_entity_id") or mine[0].get("entity_id"))
    return ok, f"faculty sees incident={bool(mine)}; has source_entity_id/entity_id (faculty page reads these)={ok}; keys has root_entity_id={'root_entity_id' in (mine[0] if mine else {})}"
def b8():  # faculty report form payload exactly as faculty/page.tsx sends it
    call("POST", "/incidents", {"title": "[UC] Academic disruption at CR-202", "description": "[UC]", "severity": "HIGH",
        "source_entity_id": "CR-202"}, S["hod_academic"]); return True, "faculty report accepted"

for n, f in [("login all roles", a0), ("2 events -> OPERATIONAL", a1), ("stale -> UNKNOWN (<=40s)", a2),
             ("exactly one 'Sensor offline: CR-202' incident", a3), ("new event -> OPERATIONAL", a4),
             ("frontend grey mapping (admin + CampusTwin)", a5), ("student reports issue", b1),
             ("admin analyze", b2), ("admin approve", b3), ("technician sees work order", b4),
             ("technician status walk", b5), ("incident advanced after WO complete", b6),
             ("faculty sees impact/room", b7), ("faculty report form payload", b8)]:
    step(n, f)
print(f"\n{sum(results)}/{len(results)} passed"); sys.exit(0 if all(results) else 1)
