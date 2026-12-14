"""
Event Ingestion and Telemetry Service.
Validates incoming sensor, synthetic, and reported observations with cryptographic provenance.
"""
import uuid
from datetime import datetime
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import desc
from fastapi import HTTPException
from backend.models.event import TelemetryEventModel
from backend.models.entity import EntityModel
from backend.schemas.event import TelemetryEventCreate
from backend.schemas.engines import DetectionResult
from backend.engines import detection_engine
from backend.streaming.heartbeat import heartbeat, open_incident
from backend.streaming import live
from backend.schemas.common import CriticalityLevel


class EventService:
    """
    Ingests, queries, and validates raw telemetry streams.
    """

    def ingest_event(
        self,
        db: Session,
        event_in: TelemetryEventCreate,
    ) -> DetectionResult:
        event_id = event_in.event_id or f"EVT-{uuid.uuid4().hex[:8].upper()}"

        # 1. Run Engine 1 Detection
        result = detection_engine.analyze_event(event_in)

        # 2. Persist event to telemetry_events table
        model = TelemetryEventModel(
            event_id=event_id,
            entity_id=event_in.entity_id,
            metric_name=event_in.metric_name,
            value=event_in.value,
            unit=event_in.unit,
            timestamp=event_in.timestamp,
            source_type=event_in.source_type.value if hasattr(event_in.source_type, "value") else str(event_in.source_type),
            source_id=event_in.source_id,
            quality=event_in.quality if result.validation_passed else 0.0,  # 0 = rejected reading
            raw_payload=event_in.raw_payload,
        )
        db.add(model)
        db.commit()

        heartbeat.on_event(db, event_in)  # even a garbage reading proves the sensor is connected
        if result.validation_passed:
            live.record(event_in)
        if result.is_anomaly and (result.anomaly_type or "").startswith("CRITICAL"):
            # a meter has no graph edges of its own: the fault belongs to what it measures (its parent)
            ent = db.query(EntityModel).filter_by(entity_id=event_in.entity_id).first()
            root = ent.parent_entity_id if ent and ent.entity_type in ("POWER_METER", "IOT_SENSOR") and ent.parent_entity_id else event_in.entity_id
            open_incident(db, root, f"Sensor fault: {event_in.entity_id} {event_in.metric_name}",
                          f"{result.anomaly_type}: {event_in.metric_name}={event_in.value}{event_in.unit}",
                          event_in.source_type, CriticalityLevel.HIGH)
        return result

    def get_events(
        self,
        db: Session,
        entity_id: Optional[str] = None,
        metric_name: Optional[str] = None,
        limit: int = 100,
    ) -> List[TelemetryEventModel]:
        """
        Query historical telemetry events filtered by entity or metric.
        """
        query = db.query(TelemetryEventModel)
        if entity_id:
            query = query.filter(TelemetryEventModel.entity_id == entity_id)
        if metric_name:
            query = query.filter(TelemetryEventModel.metric_name == metric_name)
        return query.order_by(desc(TelemetryEventModel.timestamp)).limit(limit).all()


event_service = EventService()
