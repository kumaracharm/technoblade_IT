"""
Kafka telemetry consumer (background thread, only if KAFKA_BOOTSTRAP is set).
Messages are TelemetryEventCreate JSON and go through the same event_service as POST /events.
"""
import json
import logging
import threading
from datetime import datetime
from fastapi import APIRouter
from backend.config import settings
from backend.schemas.event import TelemetryEventCreate

logger = logging.getLogger("omnis_x.kafka")
router = APIRouter(prefix="/streaming", tags=["Streaming"])

_status = {"kafka": "disabled", "last_message_at": None, "messages": 0}


@router.get("/status")
def streaming_status():
    return dict(_status)


def handle_message(raw: bytes) -> bool:
    """Validate + ingest one message with its own DB session. Bad messages are logged and skipped."""
    from backend.database import SessionLocal
    from backend.services.event_service import event_service
    try:
        event = TelemetryEventCreate(**json.loads(raw))
    except Exception as exc:
        logger.warning("Skipping bad telemetry message: %s", exc)
        return False
    db = SessionLocal()
    try:
        event_service.ingest_event(db, event)
    except Exception:
        logger.exception("Ingest failed for %s, skipped", event.entity_id)
        return False
    finally:
        db.close()
    _status["messages"] += 1
    _status["last_message_at"] = datetime.utcnow().isoformat()
    return True


def _run(stop: threading.Event):
    from kafka import KafkaConsumer
    delay = 1
    while not stop.is_set():
        try:
            consumer = KafkaConsumer(
                settings.KAFKA_TOPIC,
                bootstrap_servers=settings.KAFKA_BOOTSTRAP.split(","),
                group_id="twincraft-backend",
                auto_offset_reset="latest",
                consumer_timeout_ms=1000,
            )
        except Exception as exc:
            _status["kafka"] = "disconnected"
            logger.warning("Kafka unreachable (%s); retrying in %ss", exc, delay)
            stop.wait(delay)
            delay = min(delay * 2, 30)
            continue
        delay = 1
        _status["kafka"] = "connected"
        logger.info("Kafka connected, consuming %s", settings.KAFKA_TOPIC)
        try:
            while not stop.is_set():
                for msg in consumer:  # ends after consumer_timeout_ms idle, then re-loops
                    handle_message(msg.value)
                    if stop.is_set():
                        break
        except Exception as exc:
            logger.warning("Kafka consumer error: %s", exc)
        finally:
            _status["kafka"] = "disconnected"
            try:
                consumer.close()
            except Exception:
                pass


def start_kafka_consumer():
    if not settings.KAFKA_BOOTSTRAP:
        logger.info("KAFKA_BOOTSTRAP not set; Kafka consumer disabled.")
        return None
    _status["kafka"] = "disconnected"
    t = threading.Thread(target=_run, args=(threading.Event(),), name="kafka-consumer", daemon=True)
    t.start()
    return t
