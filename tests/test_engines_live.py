"""Redstone engines on live-sensor incidents (Sensor fault / Sensor offline)."""
import pytest
from fastapi import HTTPException
from backend.services.incident_service import incident_service
from backend.schemas.incident import IncidentCreate
from backend.schemas.common import ProvenanceSourceType
from backend.schemas.event import TelemetryEventCreate
from backend.engines.e1_detection import detection_engine

ROOTS = ["FEEDER-LABS-F1", "LAB-01-EE", "LAB-02-ROBOTICS", "ROOM-MDF"]


@pytest.mark.parametrize("metric,bad", [("voltage_v", 340), ("current_a", 450), ("active_power_kw", 200),
                                         ("temperature_c", 70), ("network_latency_ms", 200), ("packet_loss_pct", 20)])
def test_e1_every_simulator_metric_has_critical_threshold(metric, bad):
    r = detection_engine.analyze_event(TelemetryEventCreate(
        entity_id="X", metric_name=metric, value=bad, source_type=ProvenanceSourceType.SYNTHETIC))
    assert (r.anomaly_type or "").startswith("CRITICAL"), (metric, r)


@pytest.mark.parametrize("root", ROOTS)
def test_analyze_sensor_fault_full_pipeline(db_session, root):
    inc = incident_service.create_incident(db_session, IncidentCreate(
        title=f"Sensor fault: X {root}", description="d", root_entity_id=root,
        source_type=ProvenanceSourceType.SYNTHETIC), user_id="USR-SUPER-ADMIN")
    plan = incident_service.analyze_incident(db_session, inc.incident_id, "USR-SUPER-ADMIN")
    d = plan.model_dump(mode="json")
    assert d["recommended_alternative"]["steps"] and d["recommended_alternative"]["title"]
    assert d["assignment"]["primary_assignee"]["staff_id"] == "USR-TECHNICIAN"
    assert d["outstanding_information"] is not None
    if root == "LAB-02-ROBOTICS":  # E4 from timetable, E5 moves the class to another lab
        assert d["academic_impact"]["total_displaced_students"] > 0
        assert d["recommended_alternative"]["reallocations"] == {"ACT-AI401-LAB": "LAB-01-EE"}
    if root == "FEEDER-LABS-F1":  # E2 non-empty; E3 label consistent with HIGH priority
        assert d["impact_analysis"]["total_affected"] > 0
        assert d["risk_assessment"]["criticality_category"] in ("HIGH", "MISSION_CRITICAL")


def test_sensor_offline_is_data_gap_not_failure(db_session):
    from backend.models.entity import EntityModel
    from backend.graph.repository import graph_repository
    e = db_session.query(EntityModel).filter_by(entity_id="METER-FEEDER-F1").first()
    e.operational_status = "UNKNOWN"
    db_session.commit()
    graph_repository.build_graph_from_db(db_session)
    inc = incident_service.create_incident(db_session, IncidentCreate(
        title="Sensor offline: METER-FEEDER-F1", description="d", root_entity_id="METER-FEEDER-F1"), user_id="USR-SUPER-ADMIN")
    plan = incident_service.analyze_incident(db_session, inc.incident_id, "USR-SUPER-ADMIN")
    assert plan.detection_summary.is_anomaly is False  # no phantom 0 V reading
    assert plan.impact_analysis.total_affected == 0
    db_session.refresh(e)
    assert e.operational_status == "UNKNOWN"


def test_it_incident_still_gets_a_technician(db_session):
    inc = incident_service.create_incident(db_session, IncidentCreate(
        title="Sensor fault: SW-MDF-CORE network_latency_ms", description="d", root_entity_id="SW-MDF-CORE"), user_id="USR-SUPER-ADMIN")
    plan = incident_service.analyze_incident(db_session, inc.incident_id, "USR-SUPER-ADMIN")
    assert plan.assignment.primary_assignee is not None


def test_analyze_non_reported_is_clear_4xx(db_session):
    inc = incident_service.create_incident(db_session, IncidentCreate(
        title="t", description="d", root_entity_id="LAB-01-EE"), user_id="USR-SUPER-ADMIN")
    incident_service.analyze_incident(db_session, inc.incident_id, "USR-SUPER-ADMIN")
    with pytest.raises(HTTPException) as e:
        incident_service.analyze_incident(db_session, inc.incident_id, "USR-SUPER-ADMIN")
    assert 400 <= e.value.status_code < 500 and "REPORTED" in str(e.value.detail)


def test_no_work_order_before_admin_approves(db_session):
    from backend.models.incident import WorkOrderModel
    from backend.schemas.common import RoleEnum
    count = lambda i: db_session.query(WorkOrderModel).filter_by(incident_id=i).count()
    inc = incident_service.create_incident(db_session, IncidentCreate(
        title="Sensor fault: X FEEDER-LABS-F1", description="d", root_entity_id="FEEDER-LABS-F1"), user_id="USR-SUPER-ADMIN")
    iid = inc.incident_id
    with pytest.raises(HTTPException) as e:  # unanalyzed: cannot approve
        incident_service.approve_recommendation(db_session, iid, None, "USR-SUPER-ADMIN", RoleEnum.SUPER_ADMIN)
    assert e.value.status_code == 409 and count(iid) == 0
    incident_service.analyze_incident(db_session, iid, "USR-SUPER-ADMIN")
    db_session.refresh(inc)
    assert inc.status in ("AWAITING_APPROVAL", "RECOMMENDATION_READY") and count(iid) == 0  # analysis alone creates nothing
    incident_service.approve_recommendation(db_session, iid, None, "USR-SUPER-ADMIN", RoleEnum.SUPER_ADMIN)
    db_session.refresh(inc)
    assert inc.status == "ASSIGNED" and count(iid) == 1
