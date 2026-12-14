"""Dashboard for the TwinCraft sensor sender: view the data and start/stop the sender.

  python sensors/dashboard.py --api http://192.168.0.116:8000/api/v1
  open http://127.0.0.1:8090

The Start button runs sensors/simulator.py as a child process of this server.
The Stop button terminates only that child. Standard library only.
"""
import argparse
import json
import os
import subprocess
import sys
import threading
import urllib.error
import urllib.request
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from simulator import BUFFER_PATH, SENSORS  # noqa: E402  (module defines data only, no side effects)

HERE = os.path.dirname(os.path.abspath(__file__))
SIM_PATH = os.path.join(HERE, "simulator.py")
STALE_SECONDS = 15
FEED_ROWS = 40
DEFAULT_API = os.getenv("TWINCRAFT_API", "http://127.0.0.1:8000/api/v1")

_lock = threading.Lock()
_token = None

# The one sender this dashboard owns. Nothing else is started or stopped.
_sender = {"proc": None, "started": None, "rate": 2.0, "lines": []}
_sender_lock = threading.Lock()


# ---------------------------------------------------------------- backend calls
def _post(api, path, body):
    req = urllib.request.Request(
        api.rstrip("/") + path, json.dumps(body).encode(),
        {"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=6) as r:
        return json.load(r)


def _get(api, path, token):
    req = urllib.request.Request(
        api.rstrip("/") + path, headers={"Authorization": "Bearer " + token}
    )
    with urllib.request.urlopen(req, timeout=6) as r:
        return json.load(r)


def _auth(api, force=False):
    global _token
    with _lock:
        if _token is None or force:
            _token = _post(api, "/auth/demo-login", {"role": "SUPER_ADMIN"})["access_token"]
        return _token


def _fetch(api, path):
    try:
        return _get(api, path, _auth(api))
    except urllib.error.HTTPError as exc:
        if exc.code == 401:
            return _get(api, path, _auth(api, force=True))
        raise


# ---------------------------------------------------------------- sender control
def _pump(proc):
    """Collect the sender console output for the page."""
    for line in proc.stdout:
        with _sender_lock:
            _sender["lines"].append(line.rstrip())
            del _sender["lines"][:-200]


def _buffered():
    """Readings waiting on disk for the server to come back (sender backfills them in order)."""
    try:
        with open(BUFFER_PATH, encoding="utf-8") as f:
            return sum(1 for _ in f)
    except OSError:
        return 0


def sender_state():
    with _sender_lock:
        proc = _sender["proc"]
        alive = proc is not None and proc.poll() is None
        return {
            "running": alive,
            "pid": proc.pid if alive else None,
            "started_at": _sender["started"] if alive else None,
            "rate": _sender["rate"],
            "lines": list(_sender["lines"][-14:]),
            "buffered": _buffered(),
        }


def start_sender(api, rate):
    with _sender_lock:
        proc = _sender["proc"]
        if proc is not None and proc.poll() is None:
            return {"ok": False, "error": "The sender is already streaming."}
        proc = subprocess.Popen(
            [sys.executable, "-u", SIM_PATH, "--api", api, "--rate", str(rate)],
            cwd=os.path.dirname(HERE),
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
        )
        _sender.update(proc=proc, rate=rate, lines=[], started=datetime.now().strftime("%H:%M:%S"))
    threading.Thread(target=_pump, args=(proc,), daemon=True).start()
    return {"ok": True, "pid": proc.pid}


def stop_sender():
    with _sender_lock:
        proc = _sender["proc"]
        running = proc is not None and proc.poll() is None
    if not running:
        return {"ok": False, "error": "The sender is not running."}
    proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()
    with _sender_lock:
        _sender["started"] = None
    return {"ok": True}


# ---------------------------------------------------------------- data for the page
def _age_seconds(stamp):
    if not stamp:
        return None
    try:
        then = datetime.fromisoformat(stamp)
    except ValueError:
        return None
    if then.tzinfo is not None:
        then = then.astimezone(timezone.utc).replace(tzinfo=None)
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    return round(max(0.0, (now - then).total_seconds()), 1)  # clocks differ by a fraction


def build_payload(api):
    events = _fetch(api, "/events?limit=200")
    entities = _fetch(api, "/campus/entities")
    incidents = _fetch(api, "/incidents?limit=30")

    entity_status = {e["entity_id"]: e["operational_status"] for e in entities}
    latest = {}
    for event in events:  # newest first
        key = (event["entity_id"], event["metric_name"])
        latest.setdefault(key, event)

    sensors = []
    for spec in SENSORS:
        entity, metric, unit = spec[0], spec[1], spec[2]
        event = latest.get((entity, metric))
        age = _age_seconds(event["created_at"]) if event else None
        tag = ((event or {}).get("raw_payload") or {}).get("tag")
        if not event:
            status = "NO DATA"
        elif age is not None and age > STALE_SECONDS:
            status = "SILENT"
        elif tag in ("FAULT", "GARBAGE"):
            status = tag
        else:
            status = "OK"
        sensors.append({
            "entity": entity,
            "metric": metric,
            "value": event["value"] if event else None,
            "unit": unit,
            "quality": event["quality"] if event else None,
            "age": age,
            "tag": tag or "—",
            "status": status,
            "entity_status": entity_status.get(entity, "UNKNOWN"),
        })

    feed = [{
        "time": e["created_at"][11:19],
        "entity": e["entity_id"],
        "metric": e["metric_name"],
        "value": e["value"],
        "tag": ((e.get("raw_payload") or {}).get("tag") or "—"),
    } for e in events[:FEED_ROWS]]

    conditions = [e["created_at"] for e in events]
    recent_60 = sum(1 for t in conditions
                    if (_age_seconds(t) is not None and _age_seconds(t) <= 60))

    offline = [
        i for i in incidents
        if i["title"].startswith("Sensor offline")
        and i["status"] not in ("CLOSED", "RESOLVED", "COMPLETED")
    ]
    unknown_nodes = sorted(eid for eid, st in entity_status.items() if st == "UNKNOWN")

    return {
        "ok": True,
        "api": api,
        "fetched_at": datetime.now().strftime("%H:%M:%S"),
        "sender": sender_state(),
        "sensors": sensors,
        "feed": feed,
        "counts": {
            "recent_60": recent_60,
            "ok": sum(1 for s in sensors if s["status"] == "OK"),
            "fault": sum(1 for s in sensors if s["status"] == "FAULT"),
            "silent": sum(1 for s in sensors if s["status"] in ("SILENT", "NO DATA")),
            "offline_incidents": len(offline),
        },
        "unknown_nodes": unknown_nodes,
        "offline": [
            {"time": i["created_at"][11:19], "entity": i["root_entity_id"], "status": i["status"]}
            for i in offline[:6]
        ],
    }


class Handler(BaseHTTPRequestHandler):
    api = DEFAULT_API
    rate = 2.0

    def _send(self, body, ctype):
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):  # noqa: N802 (stdlib hook name)
        if self.path.split("?")[0] == "/data":
            try:
                body = json.dumps(build_payload(self.api)).encode()
            except Exception as exc:  # noqa: BLE001 - report any failure to the page
                body = json.dumps({
                    "ok": False, "api": self.api,
                    "error": f"{type(exc).__name__}: {exc}",
                }).encode()
            self._send(body, "application/json")
        else:
            with open(os.path.join(HERE, "dashboard.html"), "rb") as fh:
                self._send(fh.read(), "text/html; charset=utf-8")

    def do_POST(self):  # noqa: N802 (stdlib hook name)
        if self.path.split("?")[0] != "/control":
            self.send_error(404)
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
            body = json.loads(self.rfile.read(length) or b"{}")
            action = body.get("action")
            if action == "start":
                result = start_sender(self.api, self.rate)
            elif action == "stop":
                result = stop_sender()
            else:
                result = {"ok": False, "error": "Unknown action."}
        except Exception as exc:  # noqa: BLE001
            result = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
        result["sender"] = sender_state()
        self._send(json.dumps(result).encode(), "application/json")

    def log_message(self, *args):  # quiet
        pass


def main():
    ap = argparse.ArgumentParser(description="Dashboard for the TwinCraft sensor sender.")
    ap.add_argument("--api", default=DEFAULT_API, help="backend base URL (default: %(default)s)")
    ap.add_argument("--host", default="127.0.0.1", help="bind address (default: %(default)s)")
    ap.add_argument("--port", type=int, default=8090, help="port (default: %(default)s)")
    ap.add_argument("--rate", type=float, default=2.0, help="sender tick seconds (default: %(default)s)")
    ap.add_argument("--autostart", action="store_true", help="start the sender now")
    args = ap.parse_args()

    Handler.api, Handler.rate = args.api, args.rate
    if args.autostart:
        start_sender(args.api, args.rate)
    srv = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"dashboard: http://{args.host}:{args.port}  -> api {args.api}", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
