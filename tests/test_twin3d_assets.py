"""Clickable 3D items become real entities, can be reported, and can be looked up by item."""
import json

from backend.api.incidents import list_incidents, report_incident
from backend.models.entity import EntityModel, RelationshipModel
from backend.models.user import UserModel
from backend.schemas.incident import IncidentCreate
from backend.seeds.seed_data import seed_database
from backend.seeds.twin3d_assets import load_twin3d_assets

ASSETS = [
    {"id": "OFF-301-DEAN", "label": "Dean's office", "kind": "OFFICE", "parent": "FLOOR-2"},
    {"id": "OFF-301-DEAN-PRINTER", "label": "Printer", "kind": "PRINTER", "parent": "OFF-301-DEAN"},
    {"id": "LAB-03-COMP-PC-07", "label": "PC 07", "kind": "COMPUTER", "parent": "LAB-03-COMP"},
    {"id": "EQ-PROJ-CR201", "label": "Projector", "kind": "PROJECTOR", "parent": "CR-201"},
    {"id": "GHOST-PC", "kind": "COMPUTER", "parent": "NO-SUCH-ROOM"},
    {"id": "BAD-KIND", "kind": "TOASTER", "parent": "CR-201"},
]


def test_loader_skips_bad_rows(tmp_path):
    f = tmp_path / "a.json"
    f.write_text(json.dumps(ASSETS))
    ents, rels = load_twin3d_assets({"FLOOR-2", "LAB-03-COMP", "CR-201", "EQ-PROJ-CR201"}, f)
    assert [e["entity_id"] for e in ents] == ["OFF-301-DEAN", "OFF-301-DEAN-PRINTER", "LAB-03-COMP-PC-07"]
    assert len(rels) == 3
    assert load_twin3d_assets(set(), tmp_path / "missing.json") == ([], [])


def test_seeded_item_can_be_reported_and_filtered(db_session, tmp_path, monkeypatch):
    f = tmp_path / "a.json"
    f.write_text(json.dumps(ASSETS))
    monkeypatch.setenv("TWIN3D_ASSETS", str(f))
    seed_database(db_session)

    pc = db_session.query(EntityModel).filter_by(entity_id="LAB-03-COMP-PC-07").one()
    assert pc.parent_entity_id == "LAB-03-COMP" and pc.entity_type == "WORKSTATION"
    assert db_session.query(RelationshipModel).filter_by(target_id="LAB-03-COMP-PC-07").count() == 1

    admin = db_session.query(UserModel).filter_by(user_id="USR-SUPER-ADMIN").one()
    report_incident(
        IncidentCreate(title="PC 07 · Won't turn on", description="chip", root_entity_id="LAB-03-COMP-PC-07"),
        request=None, db=db_session, current_user=admin,
    )
    hits = list_incidents(root_entity_id="LAB-03-COMP-PC-07", db=db_session, current_user=admin)
    assert [i.root_entity_id for i in hits] == ["LAB-03-COMP-PC-07"]
    assert list_incidents(root_entity_id="CR-202", db=db_session, current_user=admin) == []
