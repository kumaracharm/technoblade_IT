from datetime import datetime, timedelta
import pytest
from backend.config import settings
from backend.engines.e2_propagation import propagation_engine
from backend.graph.repository import graph_repository
from backend.models.entity import EntityModel
from backend.models.incident import IncidentModel
from backend.schemas.common import OperationalStatus
from backend.schemas.event import TelemetryEventCreate
from backend.services.event_service import event_service
from backend.streaming import kafka_consumer
from backend.streaming.heartbeat import heartbeat


@pytest.fixture(autouse=True)
def _clean():
    heartbeat.reset()
    yield
    heartbeat.reset()


def _eid(db):
    return db.query(EntityModel).filter_by(operational_status="OPERATIONAL").first().entity_id


def _ingest(db, eid):
    event_service.ingest_event(db, TelemetryEventCreate(entity_id=eid, metric_name="temperature_c", value=24.0))


def test_bad_message_skipped():
    before = kafka_consumer._status["messages"]
    assert kafka_consumer.handle_message(b"not json") is False
    assert kafka_consumer.handle_message(b'{"metric_name": "x"}') is False  # missing entity_id/value
    assert kafka_consumer._status["messages"] == before


def test_stale_sensor_unknown_one_incident_then_restored(db_session):
    eid = _eid(db_session)
    _ingest(db_session, eid)
    late = datetime.utcnow() + timedelta(seconds=settings.SENSOR_STALE_SECONDS + 5)

    assert heartbeat.check(db_session, now=late) == [eid]
    assert heartbeat.check(db_session, now=late + timedelta(seconds=10)) == []  # no duplicate
    ent = db_session.query(EntityModel).filter_by(entity_id=eid).one()
    assert ent.operational_status == OperationalStatus.UNKNOWN.value
    assert graph_repository.graph.nodes[eid]["operational_status"] == "UNKNOWN"
    assert db_session.query(IncidentModel).filter_by(title=f"Sensor offline: {eid}").count() == 1

    _ingest(db_session, eid)  # data resumes
    db_session.refresh(ent)
    assert ent.operational_status == OperationalStatus.OPERATIONAL.value


def test_e2_does_not_cascade_from_unknown(db_session):
    # pick an entity that normally cascades
    root = next(n for n in graph_repository.graph.nodes
                if propagation_engine.analyze_impact("T", n).total_affected > 0)
    graph_repository.graph.nodes[root]["operational_status"] = "UNKNOWN"
    assert propagation_engine.analyze_impact("T", root).total_affected == 0


def test_unknown_left_from_before_restart_recovers_on_data(db_session):
    eid = _eid(db_session)
    ent = db_session.query(EntityModel).filter_by(entity_id=eid).one()
    ent.operational_status = OperationalStatus.UNKNOWN.value  # stuck from a previous run
    db_session.commit()
    _ingest(db_session, eid)  # heartbeat has no memory of it (fresh process)
    db_session.refresh(ent)
    assert ent.operational_status == OperationalStatus.OPERATIONAL.value


def test_second_offline_episode_raises_second_incident(db_session):
    """Stop, Start, Stop again: the second silence must raise its own incident."""
    eid = _eid(db_session)
    late = datetime.utcnow() + timedelta(seconds=settings.SENSOR_STALE_SECONDS + 5)
    _ingest(db_session, eid)
    assert heartbeat.check(db_session, now=late) == [eid]
    _ingest(db_session, eid)  # data resumes
    assert heartbeat.check(db_session, now=late + timedelta(seconds=60)) == [eid]
    assert db_session.query(IncidentModel).filter_by(title=f"Sensor offline: {eid}").count() == 2


def test_failed_incident_is_retried_next_tick(db_session, monkeypatch):
    """If the incident write fails, keep the sensor untouched and retry next tick."""
    from backend.services.incident_service import incident_service
    eid = _eid(db_session)
    late = datetime.utcnow() + timedelta(seconds=settings.SENSOR_STALE_SECONDS + 5)
    _ingest(db_session, eid)

    def boom(*args, **kwargs):
        raise RuntimeError("database is busy")

    monkeypatch.setattr(incident_service, "create_incident", boom)
    assert heartbeat.check(db_session, now=late) == []
    ent = db_session.query(EntityModel).filter_by(entity_id=eid).one()
    assert ent.operational_status == OperationalStatus.OPERATIONAL.value  # no UNKNOWN without an incident

    monkeypatch.undo()
    assert heartbeat.check(db_session, now=late + timedelta(seconds=5)) == [eid]
    assert db_session.query(IncidentModel).filter_by(title=f"Sensor offline: {eid}").count() == 1


def test_dashboard_feed_shows_real_values_and_offline_label():
    from backend.streaming import live
    live.reset()
    tick = {"voltage_v": 415.0, "telemetry": {"voltage_v": 415.0}, "status": "OPERATIONAL", "sequence": 1}
    assert live.overlay(dict(tick)) == tick  # no real data yet: synthetic stays (labelled upstream)
    t0 = datetime.utcnow()
    live.record(TelemetryEventCreate(entity_id="METER-FEEDER-F1", metric_name="voltage_v", value=401.5), t0)
    out = live.overlay({**tick, "telemetry": {"voltage_v": 415.0}}, now=t0)
    assert out["voltage_v"] == out["telemetry"]["voltage_v"] == 401.5 and out["source"] == "LIVE SENSORS"
    late = t0 + timedelta(seconds=settings.SENSOR_STALE_SECONDS + 1)
    out = live.overlay({**tick, "telemetry": {"voltage_v": 415.0}}, now=late)
    assert out["voltage_v"] == 401.5 and out["source"] == "SENSOR OFFLINE" and out["status"] == "SENSOR_OFFLINE"
    live.reset()


def test_garbage_rejected_and_critical_fault_opens_one_incident(db_session):
    from backend.streaming import live
    live.reset()
    r = event_service.ingest_event(db_session, TelemetryEventCreate(entity_id="METER-FEEDER-F1", metric_name="voltage_v", value=1e6))
    assert r.validation_passed is False and live.overlay({"voltage_v": 415.0}) == {"voltage_v": 415.0}
    for _ in range(3):  # sustained fault: still one open incident
        event_service.ingest_event(db_session, TelemetryEventCreate(entity_id="METER-FEEDER-F1", metric_name="voltage_v", value=340.0))
    assert db_session.query(IncidentModel).filter_by(title="Sensor fault: METER-FEEDER-F1 voltage_v", root_entity_id="FEEDER-LABS-F1").count() == 1
    live.reset()


def test_live_feed_keeps_latest_by_timestamp_when_backfilled():
    from backend.streaming import live
    live.reset()
    t = datetime.utcnow()
    mk = lambda v, dt: TelemetryEventCreate(entity_id="METER-FEEDER-F1", metric_name="voltage_v", value=v, timestamp=t + timedelta(seconds=dt))
    live.record(mk(410.0, 0))
    live.record(mk(399.0, -60))  # backfilled older reading arrives later
    assert live.overlay({"voltage_v": 415.0})["voltage_v"] == 410.0
    live.reset()


def test_sender_buffers_when_server_down_and_backfills_in_order(tmp_path, monkeypatch):
    import sys, os
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "sensors"))
    import simulator
    path = tmp_path / "buffer.jsonl"
    up = {"ok": False}
    sent = []

    def fake(self, msg):
        if not up["ok"]:
            return None
        sent.append(msg["n"])
        return "http"
    monkeypatch.setattr(simulator.Transport, "_send_one", fake)
    tr = simulator.Transport(None, "http://x", str(path), buffer_max=5)
    for n in range(3):
        assert tr.send({"n": n}) is None
    assert len(tr.q) == 3 and len(path.read_text().splitlines()) == 3
    tr2 = simulator.Transport(None, "http://x", str(path), buffer_max=5)  # sender restart keeps them
    assert [m["n"] for m in tr2.q] == [0, 1, 2]
    up["ok"] = True
    assert tr2.send({"n": 3}) == "http"
    assert sent == [0, 1, 2, 3] and not path.exists()
    up["ok"] = False
    for n in range(10, 17):  # bounded: oldest dropped
        tr2.send({"n": n})
    assert [m["n"] for m in tr2.q] == [12, 13, 14, 15, 16]
