"""
Load clickable 3D items from the 3D teammate's asset list (docs/3D_GUIDE.md section 3)
so every object you can click in the twin is a real entity with the same ID.
"""
import json
import logging
import os
from pathlib import Path

from backend.schemas.common import EntityType, RelationshipType, CriticalityLevel

logger = logging.getLogger(__name__)

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "twin3d" / "src" / "data" / "campus3dAssets.json"

# 3D "kind" -> backend entity type. Kinds that are rooms create rooms (e.g. offices).
KIND_TO_TYPE = {
    "COMPUTER": EntityType.WORKSTATION, "PROJECTOR": EntityType.PROJECTOR,
    "SMARTBOARD": EntityType.SMARTBOARD, "PRINTER": EntityType.PRINTER,
    "AC": EntityType.HVAC_UNIT, "FAN": EntityType.FAN, "LIGHT": EntityType.LIGHT,
    "SOCKET": EntityType.SOCKET, "DOOR": EntityType.DOOR,
    "ACCESS_POINT": EntityType.ACCESS_POINT, "SERVER_RACK": EntityType.SERVER_RACK,
    "UPS": EntityType.UPS, "LAB_EQUIPMENT": EntityType.LAB_EQUIPMENT,
    "OTHER": EntityType.OTHER_DEVICE,
    "OFFICE": EntityType.OFFICE, "CLASSROOM": EntityType.CLASSROOM,
    "LABORATORY": EntityType.LABORATORY, "ROOM": EntityType.ROOM,
}
ROOM_KINDS = {"OFFICE", "CLASSROOM", "LABORATORY", "ROOM"}


def load_twin3d_assets(known_ids: set, path=None):
    """Return (entities, relationships) for the seed. Bad rows are skipped with a warning."""
    path = Path(path or os.getenv("TWIN3D_ASSETS") or DEFAULT_PATH)
    if not path.exists():
        return [], []
    try:
        rows = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        logger.warning("Skipping 3D asset list %s: %s", path, exc)
        return [], []

    known = set(known_ids)
    entities, rels = [], []
    for row in rows if isinstance(rows, list) else []:
        eid, parent = str(row.get("id", "")).strip(), str(row.get("parent", "")).strip()
        kind = str(row.get("kind", "OTHER")).upper()
        if not eid or len(eid) > 64 or kind not in KIND_TO_TYPE:
            logger.warning("Skipping 3D asset with bad id/kind: %r", row)
            continue
        if eid in known:  # already seeded (e.g. EQ-PROJ-CR201): reuse, don't duplicate
            continue
        if parent not in known:
            logger.warning("Skipping 3D asset %s: unknown parent %r", eid, parent)
            continue
        is_room = kind in ROOM_KINDS
        entities.append({
            "entity_id": eid,
            "entity_type": KIND_TO_TYPE[kind].value,
            "name": str(row.get("label") or eid)[:128],
            "description": f"{kind.title()} placed in the 3D twin",
            "parent_entity_id": parent,
            "location": parent,
            "criticality": (CriticalityLevel.MEDIUM if is_room else CriticalityLevel.LOW).value,
            "metadata_json": {"kind": kind, "source": "twin3d"},
        })
        # Same pattern as the hand-written equipment: container CONTAINS item, no propagation.
        rels.append({
            "relationship_id": f"REL-3D-{eid}"[:64],
            "source_id": parent,
            "target_id": eid,
            "relationship_type": RelationshipType.CONTAINS.value,
            "is_essential": False,
            "redundancy_available": False,
            "dependency_strength": 0.0,
            "propagation_policy": "NONE",
            "metadata_json": {"source": "twin3d"},
        })
        known.add(eid)  # later rows may sit inside a room defined earlier in the list
    return entities, rels
