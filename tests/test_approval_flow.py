"""Approval gate, reject, work-order transitions, workflow-step, offline-incident dedupe, fault-specific plans."""
from datetime import datetime, timedelta
import pytest
from fastapi import HTTPException
from backend.api.incidents import advance_workflow_step, WorkflowStepUpdate
from backend.config import settings
from backend.engines.e5_optimization import fault_kind
from backend.models.entity import EntityModel
from backend.models.incident import IncidentModel, WorkOrderModel
from backend.models.user import UserModel
from backend.schemas.common import RoleEnum
from backend.schemas.event import TelemetryEventCreate
from backend.services.event_service import event_service
from backend.services.incident_service import incident_service
from backend.streaming.heartbeat import heartbeat, cleanup_duplicate_offline_incidents

FM = {"X-User-Id": "USR-FACILITY-MGR"}
SA = {"X-User-Id": "USR-SUPER-ADMIN"}
TECH = {"X-User-Id": "USR-TECHNICIAN"}


def _report(client, ent="CR-201"):
    r = client.post("/api/v1/incidents", json={"title": "Projector dead", "description": "d", "root_entity_id": ent, "priority": "HIGH"}, headers=SA)
    assert r.status_code == 200
    return r.json()["incident_id"]


def _analyzed(client):
    iid = _report(client)
    assert client.post(f"/api/v1/incidents/{iid}/analyze", headers=FM).status_code == 200
    return iid


def _status(db, iid):
    db.expire_all()
    return db.query(IncidentModel).filter_by(incident_id=iid).one().status


@pytest.mark.parametrize("headers", [FM, SA])
def test_admin_and_master_admin_approve_fully(client, db_session, headers):
    iid = _analyzed(client)
    r = client.post(f"/api/v1/incidents/{iid}/approve", json={"notes": "go", "selected_alternative_id": "x"}, headers=headers)
    assert r.status_code == 200
    assert r.json()["status"] == "ASSIGNED"
    assert not [a for a in db_session.query(IncidentModel).filter_by(incident_id=iid).one().approvals if a.status == "PENDING"]
    assert db_session.query(WorkOrderModel).filter_by(incident_id=iid).count() == 1


def test_reject_over_api(client, db_session):
    iid = _analyzed(client)
    r = client.post(f"/api/v1/incidents/{iid}/reject", json={"comments": "false alarm"}, headers=FM)
    assert r.status_code == 200, r.json()
    assert _status(db_session, iid) == "REJECTED"
    assert db_session.query(EntityModel).filter_by(entity_id="CR-201").one().operational_status == "OPERATIONAL"
    # a rejected incident cannot be rejected or approved again
    assert client.post(f"/api/v1/incidents/{iid}/reject", json={}, headers=FM).status_code == 409
    assert client.post(f"/api/v1/incidents/{iid}/approve", json={}, headers=FM).status_code == 409


def test_work_order_transitions_and_ownership(client, db_session):
    iid = _analyzed(client)
    client.post(f"/api/v1/incidents/{iid}/approve", json={}, headers=SA)
    wo = db_session.query(WorkOrderModel).filter_by(incident_id=iid).one().work_order_id
    p = lambda body, h=TECH: client.patch(f"/api/v1/work-orders/{wo}", json=body, headers=h)

    r = p({"status": "COMPLETED"})  # ASSIGNED -> COMPLETED skips IN_PROGRESS
    assert r.status_code == 409 and "Illegal work order transition" in r.json()["detail"]
    assert p({"status": "CANCELLED"}).status_code == 403  # admin only

    other = UserModel(user_id="USR-TECH-2", username="tech2", email="t2@x.io", full_name="T2", role="TECHNICIAN", hashed_password="x", department="d")
    db_session.add(other)
    db_session.commit()
    assert p({"status": "IN_PROGRESS"}, {"X-User-Id": "USR-TECH-2"}).status_code == 403

    assert p({"status": "IN_PROGRESS"}).status_code == 200
    assert _status(db_session, iid) == "IN_PROGRESS"
    assert p({"status": "COMPLETED"}).status_code == 200
    assert _status(db_session, iid) == "VERIFICATION"
    assert p({"status": "ASSIGNED"}).status_code == 409
    assert client.post(f"/api/v1/incidents/{iid}/verify", headers=FM).status_code == 200
    assert _status(db_session, iid) == "CLOSED"


def test_workflow_step_uses_valid_statuses(client, db_session):
    iid = _report(client)
    user = db_session.query(UserModel).filter_by(user_id="USR-HOD-ACADEMIC").one()
    for step, expect in (("HOD_REVIEW", "VALIDATING"), ("FACULTY_COORDINATION", "CONFIRMED"), ("HOD_REVIEW", "CONFIRMED")):
        advance_workflow_step(iid, WorkflowStepUpdate(step=step), None, db_session, user)
        assert _status(db_session, iid) == expect
    assert client.post(f"/api/v1/incidents/{iid}/analyze", headers=FM).status_code == 200  # still analyzable


def test_offline_incident_dedupe_and_autoclose(db_session):
    heartbeat.reset()
    eid = db_session.query(EntityModel).filter_by(operational_status="OPERATIONAL").first().entity_id
    ing = lambda: event_service.ingest_event(db_session, TelemetryEventCreate(entity_id=eid, metric_name="temperature_c", value=24.0))
    q = lambda: db_session.query(IncidentModel).filter_by(title=f"Sensor offline: {eid}")
    late = datetime.utcnow() + timedelta(seconds=settings.SENSOR_STALE_SECONDS + 5)

    ing(); heartbeat.check(db_session, now=late)
    assert q().count() == 1
    ing()  # back online: the unanalyzed incident is closed
    assert q().one().status == "CLOSED"
    heartbeat.check(db_session, now=late + timedelta(days=1))
    assert q().filter(IncidentModel.status != "CLOSED").count() == 1  # a new episode opens exactly one
    heartbeat.reset()


def test_cleanup_keeps_newest_duplicate(db_session):
    for i in range(3):
        db_session.add(IncidentModel(incident_id=f"INC-D{i}", title="Sensor offline: CR-201", description="d", root_entity_id="CR-201",
                                     status="REPORTED", priority="MEDIUM", source_type="SYNTHETIC",
                                     created_at=datetime.utcnow() + timedelta(seconds=i)))
    db_session.commit()
    assert cleanup_duplicate_offline_incidents(db_session) == 2
    assert [i.incident_id for i in db_session.query(IncidentModel).filter_by(status="REPORTED")] == ["INC-D2"]


def test_plan_text_follows_fault_kind(client):
    assert fault_kind("Sensor fault: X temperature_c") == "thermal"
    assert fault_kind("Sensor fault: SW network_latency_ms") == "network"
    assert fault_kind("Feeder voltage_v") == "electrical"
    r = client.post("/api/v1/incidents", json={"title": "Sensor fault: CR-201 temperature_c", "description": "CRITICAL temperature_c=99", "root_entity_id": "CR-201"}, headers=SA)
    a = client.post(f"/api/v1/incidents/{r.json()['incident_id']}/analyze", headers=FM).json()
    text = str(a["recovery_optimization"]).lower() + str(a["required_approvals"]).lower()
    assert "breaker" not in text and "hvac" in text
