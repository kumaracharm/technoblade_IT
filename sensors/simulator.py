"""TwinCraft sensor simulator: random-walk sensors with truly random faults, dropouts and garbage.

  python sensors/simulator.py --kafka 192.168.1.10:9092
  python sensors/simulator.py --api http://192.168.1.10:8000/api/v1      (HTTP fallback)
  python sensors/simulator.py --selftest

stdin: "f <entity_id>" force fault | "d <entity_id>" drop 30s | "q" quit
Messages are labelled source_type=SYNTHETIC (simulated data, never presented as real).
"""
import argparse, json, os, random, sys, threading, time, urllib.request
from collections import deque
from datetime import datetime, timezone

TOPIC = "campus.telemetry"
BUFFER_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "buffer.jsonl")
BUFFER_MAX = 5000
DRAIN_PER_TICK = 500
# (entity_id, metric, unit, baseline, walk step, (fault lo, fault hi), (clamp lo, clamp hi))
# Fault ranges cross the critical thresholds in backend/engines/e1_detection.py.
SENSORS = [
    ("METER-FEEDER-F1", "voltage_v", "V", 415.0, 1.0, (330, 358), (395, 430)),
    ("METER-FEEDER-F1", "current_a", "A", 60.0, 2.0, (410, 480), (20, 120)),
    ("METER-FEEDER-F1", "active_power_kw", "kW", 40.0, 1.5, (185, 230), (10, 90)),
    ("LAB-02-ROBOTICS", "temperature_c", "C", 22.0, 0.2, (62, 80), (18, 30)),
    ("LAB-01-EE", "temperature_c", "C", 23.0, 0.2, (62, 80), (18, 30)),
    ("ROOM-MDF", "temperature_c", "C", 20.0, 0.15, (62, 85), (16, 28)),
    ("SW-MDF-CORE", "network_latency_ms", "ms", 5.0, 0.4, (160, 400), (1, 15)),
    ("SW-IDF-F1", "packet_loss_pct", "%", 0.2, 0.1, (11, 40), (0, 1)),
]
P_FAULT, P_DROP, P_GARBAGE = 0.02, 0.012, 0.02  # per sensor per tick


class Sensor:
    def __init__(self, spec):
        (self.entity, self.metric, self.unit, self.base, self.step, self.fault, self.clamp) = spec
        self.v = self.base
        self.fault_left = 0   # ticks of fault remaining
        self.silent_until = 0.0

    def tick(self, now, force_fault=False):
        """Return (message dict | None, tag)."""
        if now < self.silent_until:
            return None, "silent"
        if random.random() < P_DROP:
            self.silent_until = now + random.uniform(8, 45)
            return None, "drop-start"
        if force_fault:
            self.fault_left = random.randint(3, 8)
        elif not self.fault_left and random.random() < P_FAULT:
            self.fault_left = random.randint(2, 10)
        quality, tag = 1.0, "ok"
        if self.fault_left:
            self.fault_left -= 1
            self.v, tag = random.uniform(*self.fault), "FAULT"
        else:
            lo, hi = self.clamp  # mean-reverting random walk inside the normal band
            self.v += random.gauss(0, self.step) + 0.1 * (self.base - self.v)
            self.v = min(max(self.v, lo), hi)
        value = self.v
        if random.random() < P_GARBAGE:
            value, quality, tag = random.choice([-999.0, 1e6, -50.0, 99999.0]), 0.1, "GARBAGE"
        return {
            "entity_id": self.entity, "metric_name": self.metric, "value": round(float(value), 2),
            "unit": self.unit, "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f"),
            "source_type": "SYNTHETIC", "source_id": f"SIM-{self.entity}-{self.metric}",
            "quality": quality, "raw_payload": {"simulator": True, "tag": tag},
        }, tag


class Transport:
    """Store-and-forward: readings that cannot be delivered are kept (memory + buffer.jsonl) and
    re-sent in order, with their ORIGINAL timestamps, once the server is back."""

    def __init__(self, kafka, api, buffer_path=BUFFER_PATH, buffer_max=BUFFER_MAX):
        self.kafka, self.api, self.producer, self.token = kafka, api.rstrip("/"), None, None
        self.backoff, self.retry_at = 1.0, 0.0
        self.path, self.q = buffer_path, deque(maxlen=buffer_max)
        if os.path.exists(self.path):  # sender restarted while offline: reload what was never delivered
            with open(self.path, encoding="utf-8") as f:
                for line in f:
                    try:
                        self.q.append(json.loads(line))
                    except ValueError:
                        pass  # torn last line from a crash

    def _rewrite(self):
        with open(self.path, "w", encoding="utf-8") as f:
            f.writelines(json.dumps(m) + "\n" for m in self.q)

    def send(self, msg):
        """Queue msg and flush oldest-first. Returns transport used for the newest send, or None
        (msg stays buffered). shortcut: file rewrite on partial drain; fine at demo rates."""
        self.q.append(msg)
        n0, via = len(self.q), None
        for _ in range(DRAIN_PER_TICK):
            if not self.q or not (v := self._send_one(self.q[0])):
                break
            via = v
            self.q.popleft()
        sent = n0 - len(self.q)
        if not self.q:
            if os.path.exists(self.path):
                os.remove(self.path)
        elif sent or len(self.q) == self.q.maxlen or not os.path.exists(self.path):
            self._rewrite()
        else:
            with open(self.path, "a", encoding="utf-8") as f:
                f.write(json.dumps(msg) + "\n")
        return via

    def _connect_kafka(self):
        from kafka import KafkaProducer
        self.producer = KafkaProducer(
            bootstrap_servers=self.kafka, value_serializer=lambda m: json.dumps(m).encode(),
            key_serializer=str.encode, request_timeout_ms=5000, max_block_ms=5000, retries=3)

    def _post(self, path, body, auth=True):
        h = {"Content-Type": "application/json"}
        if auth:
            h["Authorization"] = "Bearer " + self.token
        req = urllib.request.Request(self.api + path, json.dumps(body).encode(), h)
        with urllib.request.urlopen(req, timeout=5) as r:
            return json.load(r)

    def _send_one(self, msg):
        """Returns transport name used, or None if it failed (backoff applies)."""
        if time.time() < self.retry_at:
            return None
        try:
            if self.kafka:
                if not self.producer:
                    self._connect_kafka()
                self.producer.send(TOPIC, key=msg["entity_id"], value=msg).get(timeout=5)
                self.backoff = 1.0
                return "kafka"
        except Exception as e:
            print(f"[net] kafka failed ({type(e).__name__}); falling back to HTTP", flush=True)
            self.producer = None
        try:
            if not self.token:
                self.token = self._post("/auth/demo-login", {"role": "SUPER_ADMIN"}, auth=False)["access_token"]
            self._post("/events", msg)
            self.backoff = 1.0
            return "http"
        except Exception as e:
            if getattr(e, "code", None) == 401:
                self.token = None
            self.retry_at = time.time() + self.backoff
            print(f"[net] send failed ({e}); retry in {self.backoff:.0f}s", flush=True)
            self.backoff = min(self.backoff * 2, 15)
            return None


def selftest():
    random.seed(1)
    global P_FAULT, P_DROP, P_GARBAGE
    P_FAULT, P_DROP, P_GARBAGE = 0.3, 0.1, 0.2
    sensors = [Sensor(s) for s in SENSORS]
    seen = set()
    now = 0.0
    for _ in range(200):
        now += 2
        for s in sensors:
            m, tag = s.tick(now)
            seen.add(tag)
            if m:
                assert isinstance(m["value"], float) and isinstance(m["entity_id"], str) and m["metric_name"]
                assert 0.0 <= m["quality"] <= 1.0 and m["source_type"] == "SYNTHETIC"
                datetime.fromisoformat(m["timestamp"])
                json.dumps(m)
    assert {"ok", "FAULT", "GARBAGE", "drop-start", "silent"} <= seen, seen
    forced = Sensor(SENSORS[0])
    P_DROP = 0
    m, tag = forced.tick(0, force_fault=True)
    assert tag in ("FAULT", "GARBAGE") and (m["value"] < 360 or tag == "GARBAGE")
    print("selftest OK", sorted(seen))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--kafka", help="host:9092")
    ap.add_argument("--api", default="http://127.0.0.1:8000/api/v1")
    ap.add_argument("--rate", type=float, default=2.0)
    ap.add_argument("--seed", type=int)
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    if a.seed is not None:
        random.seed(a.seed)
    sensors = {}
    for spec in SENSORS:
        s = Sensor(spec)
        sensors[f"{s.entity}/{s.metric}"] = s
    cmds = []

    def reader():
        for line in sys.stdin:
            cmds.append(line.strip())
            if line.strip() == "q":
                break

    threading.Thread(target=reader, daemon=True).start()
    tr = Transport(a.kafka, a.api)
    print(f"simulator: {len(sensors)} sensors, every {a.rate}s, kafka={a.kafka or '-'} api={a.api}. cmds: f <id> | d <id> | q", flush=True)
    forced = set()
    while True:
        now = time.time()
        while cmds:
            c = cmds.pop(0).split()
            if c[:1] == ["q"]:
                return print("bye")
            if len(c) == 2 and c[0] in "fd":
                hit = [s for s in sensors.values() if s.entity == c[1]]
                if not hit:
                    print("unknown entity", c[1])
                for s in hit:
                    if c[0] == "f":
                        forced.add(s)
                    else:
                        s.silent_until = now + 30
                        print(f"{s.entity}/{s.metric} DROPPED 30s", flush=True)
        for s in sensors.values():
            msg, tag = s.tick(now, force_fault=s in forced)
            forced.discard(s)
            if msg is None:
                if tag == "drop-start":
                    print(f"{s.entity}/{s.metric} DROPOUT begins ({s.silent_until - now:.0f}s)", flush=True)
                continue
            via = tr.send(msg)
            print(f"{datetime.now():%H:%M:%S} {s.entity:16} {s.metric:19} {msg['value']:>9} {tag:7} {via or 'BUFFERED'} buffer={len(tr.q)}", flush=True)
        time.sleep(a.rate)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
