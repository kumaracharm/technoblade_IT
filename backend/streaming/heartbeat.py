"""
Sensor heartbeat: tracks last_seen per source entity. A sensor silent for
SENSOR_STALE_SECONDS goes UNKNOWN (never 0, never UNAVAILABLE) with ONE
"Sensor offline" incident for that offline episode; when data resumes the
previous status is restored.

At most one open "Sensor offline" incident per entity: a flapping sensor does not
pile them up. When the sensor comes back, an unanalyzed (REPORTED) one is closed
with a note. If incident creation fails, nothing changes for that sensor, so the next
tick retries; a sensor is never left UNKNOWN with no incident.

State is in-memory (shortcut: lost on restart, sensors re-register on next event).
"""
import logging
import threading
import uuid
from datetime import datetime, timedelta
from typing import Dict, Optional
from backend.config import settings
from backend.schemas.common import OperationalStatus, CriticalityLevel, ProvenanceSourceType

logger = logging.getLogger("omnis_x.heartbeat")
HUMAN_SOURCES = {ProvenanceSourceType.REPORTED, ProvenanceSourceType.STUDENT_REPORTED}


CLOSED = ("RESOLVED", "CLOSED", "REJECTED")


def open_incident(db, entity_id, title, description, source_type, priority):
    """Create an incident unless the same one is still open (flapping sensors don't spam the inbox)."""
    from backend.models.incident import IncidentModel
    from backend.schemas.incident import IncidentCreate
    from backend.services.incident_service import incident_service
    if db.query(IncidentModel).filter(IncidentModel.root_entity_id == entity_id, IncidentModel.title == title,
                                      IncidentModel.status.notin_(CLOSED)).first():
        return None
    try:
        return incident_service.create_incident(db, IncidentCreate(
            title=title, description=description, root_entity_id=entity_id,
            source_type=source_type, priority=priority))
    except Exception:  # unknown entity etc.: log, never break ingestion
        logger.exception("could not open incident %r", title)
        db.rollback()
        return None


def close_offline_incidents(db, entity_id, keep_newest=False) -> int:
    """Close never-analyzed (REPORTED) "Sensor offline" incidents for an entity; keep_newest leaves the latest open."""
    from backend.models.incident import IncidentModel
    from backend.schemas.common import IncidentStatus
    from backend.services.incident_service import incident_service
    q = db.query(IncidentModel).filter(IncidentModel.root_entity_id == entity_id,
                                       IncidentModel.title == f"Sensor offline: {entity_id}",
                                       IncidentModel.status == IncidentStatus.REPORTED.value
                                       ).order_by(IncidentModel.created_at.desc())
    rows = q.all()[1 if keep_newest else 0:]
    for inc in rows:
        incident_service.transition_status(db, inc.incident_id, IncidentStatus.CLOSED, None,
                                           "Sensor back online - data gap closed" if not keep_newest
                                           else "Duplicate sensor-offline report closed")
    return len(rows)


def cleanup_duplicate_offline_incidents(db) -> int:
    """One-off: keep only the newest unanalyzed "Sensor offline" incident per entity."""
    from backend.models.incident import IncidentModel
    ids = {e for (e,) in db.query(IncidentModel.root_entity_id).filter(
        IncidentModel.title.like("Sensor offline:%"), IncidentModel.status == "REPORTED").distinct()}
    return sum(close_offline_incidents(db, e, keep_newest=True) for e in ids)


def raise_offline_incident(db, entity_id, description, source_type):
    """One incident per offline episode. Called once per episode by the heartbeat.

    Skipped (returns None) if one for this entity is still open (e.g. already
    analyzed and awaiting a human); the unique source_id keeps episodes separate.
    """
    from backend.models.incident import IncidentModel
    from backend.schemas.incident import IncidentCreate
    from backend.services.incident_service import incident_service
    title = f"Sensor offline: {entity_id}"
    if db.query(IncidentModel).filter(IncidentModel.root_entity_id == entity_id, IncidentModel.title == title,
                                      IncidentModel.status.notin_(CLOSED)).first():
        return None
    return incident_service.create_incident(db, IncidentCreate(
        title=title, description=description,
        root_entity_id=entity_id, source_type=source_type, priority=CriticalityLevel.MEDIUM,
        source_id=f"HB-{entity_id}-{uuid.uuid4().hex[:8]}"[:64],
    ))


class SensorHeartbeat:
    def __init__(self):
        self._lock = threading.Lock()
        # id -> {last_seen, source_type, prev_status (set while offline), restore_to}
        self._seen: Dict[str, dict] = {}
        self._stop = threading.Event()
        self._thread: Optional[threading.Thread] = None

    def reset(self):
        with self._lock:
            self._seen.clear()

    @staticmethod
    def _set_status(db, entity, status: str):
        from backend.graph.repository import graph_repository
        entity.operational_status = status
        if entity.operational_state:
            entity.operational_state.current_status = status
        db.commit()
        if entity.entity_id in graph_repository.graph:
            graph_repository.graph.nodes[entity.entity_id]["operational_status"] = status

    def on_event(self, db, event, now: Optional[datetime] = None):
        """Called for every ingested event (HTTP and Kafka). Human reports are not sensor data."""
        if event.source_type in HUMAN_SOURCES:
            return
        from backend.models.entity import EntityModel
        now = now or datetime.utcnow()
        with self._lock:
            first = event.entity_id not in self._seen
            st = self._seen.setdefault(event.entity_id, {"prev_status": None, "restore_to": None})
            st["last_seen"], st["source_type"] = now, event.source_type
            prev, st["prev_status"], st["restore_to"] = st["prev_status"], None, None
        # first event since a restart: an UNKNOWN left in the DB from before has no saved status
        if first and not prev:
            prev = OperationalStatus.OPERATIONAL.value
        if prev:
            ent = db.query(EntityModel).filter_by(entity_id=event.entity_id).first()
            # only restore if nothing else (e.g. an incident) changed it meanwhile
            if ent and ent.operational_status == OperationalStatus.UNKNOWN.value:
                self._set_status(db, ent, prev)
                logger.info("Sensor %s back online, status restored to %s", event.entity_id, prev)
            try:
                close_offline_incidents(db, event.entity_id)
            except Exception:
                db.rollback()
                logger.exception("could not close offline incidents for %s", event.entity_id)

    def check(self, db, now: Optional[datetime] = None) -> list:
        """Marks stale sensors UNKNOWN + one incident each. Returns newly-offline ids."""
        from backend.models.entity import EntityModel
        now = now or datetime.utcnow()
        limit = timedelta(seconds=settings.SENSOR_STALE_SECONDS)
        with self._lock:
            stale = [(i, s["source_type"]) for i, s in self._seen.items()
                     if s["prev_status"] is None and now - s["last_seen"] > limit]
        done = []
        for eid, src in stale:
            ent = db.query(EntityModel).filter_by(entity_id=eid).first()
            if not ent:
                continue
            with self._lock:
                restore_to = self._seen[eid].get("restore_to") or ent.operational_status
            if restore_to == OperationalStatus.UNKNOWN.value:  # already grey from an earlier episode
                restore_to = OperationalStatus.OPERATIONAL.value
            try:
                raise_offline_incident(db, eid,
                                       f"No telemetry from {eid} for over {settings.SENSOR_STALE_SECONDS}s. "
                                       f"Status set to UNKNOWN (was {restore_to}); readings are not assumed to be zero.",
                                       src)
            except Exception:
                db.rollback()
                logger.exception("Could not raise 'Sensor offline' incident for %s; retrying next tick", eid)
                continue
            self._set_status(db, ent, OperationalStatus.UNKNOWN.value)
            with self._lock:
                self._seen[eid]["prev_status"] = restore_to
                self._seen[eid]["restore_to"] = restore_to
            logger.warning("Sensor %s offline -> UNKNOWN (was %s)", eid, restore_to)
            done.append(eid)
        return done

    def _loop(self):
        from backend.database import SessionLocal
        while not self._stop.wait(5):
            db = SessionLocal()
            try:
                self.check(db)
            except Exception:
                logger.exception("heartbeat check failed")
            finally:
                db.close()

    def start(self):
        if self._thread and self._thread.is_alive():
            return
        self._stop.clear()
        self._thread = threading.Thread(target=self._loop, name="sensor-heartbeat", daemon=True)
        self._thread.start()

    def stop(self):
        self._stop.set()


heartbeat = SensorHeartbeat()
