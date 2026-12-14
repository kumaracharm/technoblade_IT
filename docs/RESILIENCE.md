# Resilience: what happens when something is offline?

| Failure | What the system does | Backup |
|---|---|---|
| Sensor dies / goes silent | Heartbeat (`backend/streaming/heartbeat.py`) marks it UNKNOWN (grey, never 0) after `SENSOR_STALE_SECONDS`, raises one "Sensor offline" incident per episode; live feed keeps the last value labelled SENSOR OFFLINE | Humans report via the student portal; status is restored automatically when data resumes |
| Sensor laptop loses network | `sensors/simulator.py` buffers readings (in-memory deque of 5000 + `sensors/buffer.jsonl`), logs `buffer=N` | On reconnect it backfills oldest-first with original timestamps; survives a sender restart. Backend marks the sensor online again; live feed ignores older timestamps so it keeps the newest value |
| Kafka down | Producer fails, sender falls back to HTTP `POST /events`; backend consumer retries with exponential backoff (1s to 30s) and the app runs normally without it | HTTP ingest path (same validation and heartbeat) |
| Backend down | Sender buffers (see above); sensor dashboard (`sensors/dashboard.py`) shows the last data plus an error and the buffered count | Backfill when the backend returns |
| Dashboard laptop down | Backend and sensors are unaffected | Open the web app from any browser on the LAN |
| Bad readings | Plausibility check rejects them (quality 0, not shown live), a garbage value still counts as proof the sensor is alive | Last good value stays on screen |

Limits: the buffer drops the oldest readings beyond 5000 (about 10 minutes at 8 sensors every 2s); heartbeat state is in memory and resets on backend restart. A critical fault inside a backfilled batch still opens its (deduplicated) incident, because it really happened.
