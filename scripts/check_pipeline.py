#!/usr/bin/env python3
"""Prove the backend runs data through the Redstone engine (E1-E7). Stdlib only.
Usage: python scripts/check_pipeline.py [--api http://127.0.0.1:8000/api/v1]
Creates real demo incidents/work orders tagged "[CHECK]"."""
import argparse, json, time, urllib.request, urllib.error
from datetime import datetime, timezone

ap = argparse.ArgumentParser()
ap.add_argument("--api", default="http://127.0.0.1:8000/api/v1")
API = ap.parse_args().api.rstrip("/")
TOKEN = None
results = []

def call(method, path, body=None):
    req = urllib.request.Request(API + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None)
    req.add_header("Content-Type", "application/json")
    if TOKEN:
        req.add_header("Authorization", "Bearer " + TOKEN)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{method} {path} -> HTTP {e.code} {e.read()[:200].decode(errors='replace')}")

def step(name, fn):
    try:
        ok, ev = fn()
    except Exception as e:
        ok, ev = False, f"{type(e).__name__}: {e}"
    results.append((name, ok))
    print(f"[{'PASS' if ok else 'FAIL'}] {name}: {ev}")

def evt(value, metric="voltage_v", entity="METER-FEEDER-F1"):
    return call("POST", "/events", {"entity_id": entity, "metric_name": metric, "value": value,
                                     "unit": "V", "source_id": "[CHECK]"})

def utc_age(ts):  # server stores naive UTC
    return (datetime.now(timezone.utc) - datetime.fromisoformat(ts).replace(tzinfo=timezone.utc)).total_seconds()

state = {}
started = datetime.now(timezone.utc)

def s0():
    global TOKEN
    TOKEN = call("POST", "/auth/demo-login", {"role": "SUPER_ADMIN"})["access_token"]
    return True, "token ok"
def s1():
    h = call("GET", "/health"); st = call("GET", "/streaming/status")
    ev = call("GET", "/events?limit=1")
    age = utc_age(ev[0].get("created_at") or ev[0]["timestamp"]) if ev else 1e9
    return h.get("status") == "HEALTHY" and age <= 30, \
        f"health={h.get('status')} nodes={h.get('graph_nodes_loaded')} kafka={st.get('kafka')} newest_event_age={age:.0f}s"
def s2():
    a, b, c = evt(340), evt(1e6), evt(415)
    state["crit"] = a
    ok = a["is_anomaly"] and not b["validation_passed"] and c["validation_passed"] and not c["is_anomaly"]
    return ok, (f"340V anomaly={a['is_anomaly']}({a['anomaly_type']}); 1e6 validation_passed={b['validation_passed']}"
                f"({b.get('validation_error')}); 415V anomaly={c['is_anomaly']}")
def s3():
    time.sleep(1)
    inc = [i for i in call("GET", "/incidents?root_entity_id=METER-FEEDER-F1&limit=100")
           if i["title"] == "Sensor fault: METER-FEEDER-F1 voltage_v"]
    new = [i for i in inc if datetime.fromisoformat(i["created_at"]).replace(tzinfo=timezone.utc) >= started]
    # open_incident() dedupes against any still-open incident with the same title, so an older one is OK
    open_ = [i for i in inc if i["status"] not in ("CLOSED", "VERIFIED", "REJECTED", "RESOLVED")]
    if not (new or open_):
        return False, "no open 'Sensor fault: METER-FEEDER-F1 voltage_v' incident after critical POST"
    i = (new or open_)[0]
    # analyze needs a REPORTED incident (state machine); pick one, preferring a fault on this entity
    rep = [x for x in call("GET", "/incidents?root_entity_id=METER-FEEDER-F1&status=REPORTED&limit=100")]
    rep.sort(key=lambda x: not x["title"].startswith("Sensor fault"))
    if rep: state["inc"] = rep[0]["incident_id"]
    return True, (f"{'NEW' if new else 'existing open (deduped)'} {i['incident_id']} status={i['status']} "
                  f"created={i['created_at']}; analysis target={state.get('inc')}")
def s4():
    r = call("POST", f"/incidents/{state['inc']}/analyze")
    state["analysis"] = r
    aff = r["impact_analysis"].get("affected_entities") or []
    ra = r["risk_assessment"]; ac = r["academic_impact"]; ro = r["recovery_optimization"]
    asg = r["assignment"]; rec = r.get("recommended_alternative")
    chk = {"E2 affected": bool(aff), "E3 risk": ra.get("rpn") is not None, "E4 academic": bool(ac.get("disrupted_activities")),
           "E5 recovery": bool(ro), "E6 assignment": bool(asg), "E7 decision": bool(rec)}
    return all(chk.values()), (f"{state['inc']} affected={len(aff)} risk={ra.get('normalized_risk_score')}/{ra.get('criticality_category')} "
        f"displaced={ac.get('total_displaced_students')} recovery={ro.get('solver_outcome')} "
        f"assign={'y' if asg else 'n'} decision={'y' if rec else 'n'}; empty: {[k for k,v in chk.items() if not v] or 'none'}")
def s5():
    i = state["inc"]
    recs = call("GET", f"/incidents/{i}/recommendations")
    n_before = len(call("GET", "/work-orders?limit=500"))
    call("POST", f"/incidents/{i}/approve", {"plan_id": state["analysis"]["plan_id"], "decision": "APPROVED", "comments": "[CHECK] pipeline test"})
    wos = call("GET", "/work-orders?limit=500")
    mine = [w for w in wos if w.get("incident_id") == i]
    return bool(mine), f"recs={len(recs) if hasattr(recs,'__len__') else recs} work_orders {n_before}->{len(wos)}, for incident={len(mine)}"
def s6():
    d = call("GET", "/campus/entities/METER-FEEDER-F1/dependencies")
    n = len(d) if isinstance(d, list) else sum(len(v) for v in d.values() if isinstance(v, list))
    return n > 0, f"{n} dependency entries"
def s7():
    m = call("GET", "/ml/models"); models = [x["model_key"] for x in m["models"]]
    p = call("POST", "/ml/predict", {"model_type": "equipment_failure", "features": {
        "temperature_c": 95, "vibration_mm_s": 9, "pressure_bar": 5, "rotational_speed_rpm": 1500,
        "operating_hours": 9000, "maintenance_history": 1}})
    return bool(models) and bool(p), f"models={models}; predict={json.dumps(p)[:120]}"

for n, f in [("0 login", s0), ("1 health+stream", s1), ("2 E1 detection", s2), ("3 incident created", s3)]:
    step(n, f)
for n, f in [("4 analyze E2-E7", s4), ("5 approve->work order", s5)]:
    step(n, f) if "inc" in state else (print(f"[FAIL] {n}: no incident to use"), results.append((n, False)))
step("6 graph deps", s6); step("7 ML", s7)
print(f"\n{sum(ok for _, ok in results)}/{len(results)} passed")
