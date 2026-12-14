"""
Real sensor readings for the dashboard feed (/demo/stream). Once any real sensor has
reported, the feed shows real values instead of synthetic ones; stale metrics keep
their last reading (never 0) and the feed is labelled SENSOR OFFLINE.
"""
import threading
from datetime import datetime
from typing import Optional

from backend.config import settings

_lock = threading.Lock()
_latest: dict = {}  # metric_name -> {"value", "entity_id", "at"}


def record(event, now: Optional[datetime] = None):
    ts = event.timestamp.replace(tzinfo=None) if getattr(event, "timestamp", None) else None
    with _lock:
        old = _latest.get(event.metric_name)
        if old and ts and old.get("ts") and ts < old["ts"]:
            return  # backfilled reading older than what we show: never overwrite the latest
        _latest[event.metric_name] = {"value": event.value, "entity_id": event.entity_id, "at": now or datetime.utcnow(), "ts": ts}


def reset():
    with _lock:
        _latest.clear()


def overlay(tick: dict, now: Optional[datetime] = None) -> dict:
    """Replace synthetic values in a dashboard tick with real ones. No real data yet: unchanged."""
    with _lock:
        latest = dict(_latest)
    if not latest:
        return tick
    now = now or datetime.utcnow()
    sensors, any_fresh = {}, False
    for metric, r in latest.items():
        fresh = (now - r["at"]).total_seconds() <= settings.SENSOR_STALE_SECONDS
        any_fresh |= fresh
        sensors[metric] = {"entity_id": r["entity_id"], "value": r["value"], "fresh": fresh}
        if metric in tick:
            tick[metric] = r["value"]
        if isinstance(tick.get("telemetry"), dict) and metric in tick["telemetry"]:
            tick["telemetry"][metric] = r["value"]
    label = "LIVE SENSORS" if any_fresh else "SENSOR OFFLINE"
    tick.update(source=label, provenance=label, sensors=sensors)
    tick["event_id"] = f"EVT-LIVE-{tick.get('sequence')}"
    if not any_fresh:
        tick["status"] = tick["feeder_status"] = "SENSOR_OFFLINE"
    return tick
