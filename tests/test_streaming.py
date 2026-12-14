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
