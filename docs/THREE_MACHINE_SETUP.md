# Three-machine demo setup

```
Sensor laptop (simulator)  --Kafka 9092-->  Server (Kafka + FastAPI :8000 + frontend :3001)  <--browser--  Dashboard laptop
```

## 0. Network
- Use your own router or a phone hotspot for all 3 machines. Venue Wi-Fi usually isolates clients, so machines can't see each other.
- On the server: `ipconfig` and note the IPv4 of the Wi-Fi adapter, e.g. `192.168.43.10`. Use it below as `<ip>`. Set the server to a **Private** network profile.
- From the other two machines: `ping <ip>`. If it fails, fix this first.

## 1. Server: firewall (admin PowerShell, once)
```powershell
New-NetFirewallRule -DisplayName "TwinCraft" -Direction Inbound -Protocol TCP -LocalPort 8000,9092,3001 -Action Allow
```
(3001 is the frontend, 8000 the API, 9092 Kafka.) Docker Desktop also has to be allowed through the firewall.

## 2. Server: Kafka (single-node KRaft, Docker)
The advertised listener MUST be the server LAN IP. If it says `localhost`, the sensor laptop connects, then is told to reconnect to "localhost" (itself) and hangs.

```bash
docker run -d --name kafka -p 9092:9092 \
  -e KAFKA_NODE_ID=1 \
  -e KAFKA_PROCESS_ROLES=broker,controller \
  -e KAFKA_LISTENERS=PLAINTEXT://:9092,CONTROLLER://:9093 \
  -e KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://<ip>:9092 \
  -e KAFKA_LISTENER_SECURITY_PROTOCOL_MAP=CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT \
  -e KAFKA_CONTROLLER_LISTENER_NAMES=CONTROLLER \
  -e KAFKA_CONTROLLER_QUORUM_VOTERS=1@localhost:9093 \
  -e KAFKA_INTER_BROKER_LISTENER_NAME=PLAINTEXT \
  -e KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR=1 \
  -e KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR=1 \
  -e KAFKA_TRANSACTION_STATE_LOG_MIN_ISR=1 \
  -e KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS=0 \
  apache/kafka:latest

# create the topic (the script is in /opt/kafka/bin inside the image)
docker exec kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 \
  --create --if-not-exists --topic campus.telemetry --partitions 1 --replication-factor 1
```
If you change the IP (new network), `docker rm -f kafka` and rerun with the new IP.

## 3. Server: backend and frontend
```powershell
# repo root
$env:KAFKA_BOOTSTRAP = "<ip>:9092"
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```
`--host 0.0.0.0` is required, otherwise other machines can't reach it. Frontend (finds the API on the same host as the page, so `http://<ip>:3001` uses `<ip>:8000` automatically; override with `NEXT_PUBLIC_API_URL` at build time if needed):
```powershell
cd frontend; npx pnpm@10 exec next start -p 3001 -H 0.0.0.0
```

## 4. Sensor laptop
```bash
pip install "kafka-python>=2.1"
python sensors/simulator.py --kafka <ip>:9092 --api http://<ip>:8000/api/v1
```
Random faults, dropouts and garbage readings happen by themselves. Demo controls typed in the terminal:
`f LAB-02-ROBOTICS` (force a fault now), `d SW-MDF-CORE` (drop that sensor for 30s), `q` (quit).
The `--api` is only used if Kafka fails. Add `--rate 1` for faster ticks, `--seed 7` for repeatable runs.

## 5. Dashboard laptop
Open `http://<ip>:3001` in a browser. The page uses the same host for the API (port 8000), so nothing else is needed.

If the portal runs on the dashboard laptop itself (its own `next start`), it would call its own `localhost:8000`. Point it at the server once:
```
http://localhost:3001/?api=http://<ip>:8000
```
The address is saved in that browser. `NEXT_PUBLIC_API_URL` still works as a build-time default. Order: `?api=` / saved value, then `NEXT_PUBLIC_API_URL`, then the page host on port 8000.

## 6. Live data path
- Sensors -> Kafka or HTTP -> backend -> `GET /api/v1/demo/stream` (server-sent events).
- The admin portal opens that stream once per panel and shows the latest real reading. `/api/v1/demo/state` gives the same tick as one JSON object.
- Incident and work-order lists come from `GET /api/v1/incidents` and `GET /api/v1/work-orders`; the admin page reloads them every 5 s.
- Login is `POST /api/v1/auth/demo-login` with `{ "role": "STUDENT" }` (or `SUPER_ADMIN`, `FACILITY_MANAGER`, `HOD_ACADEMIC`, `TECHNICIAN`). It returns a real token.

## 7. If Kafka breaks: HTTP fallback
Stop caring about Kafka. On the sensor laptop:
```bash
python sensors/simulator.py --api http://<ip>:8000/api/v1
```
Same data, posted straight to `POST /events` (it logs in with the demo-login route). Works with no broker at all.

## 8. Live demo: sensor failure
1. Simulator running, twin shows live values.
2. Unplug the sensor laptop's Wi-Fi or hit Ctrl+C (or type `d <entity_id>` for a single sensor).
3. After about 15 seconds the affected twin nodes go grey **UNKNOWN** (missing data is never shown as 0), and a **"Sensor offline"** incident / maintenance task appears.
4. Reconnect or restart the simulator: data resumes and the nodes leave UNKNOWN.

## 9. Checklist when nothing shows up
- `docker logs kafka` shows started? `docker ps` shows `0.0.0.0:9092->9092`?
- From the sensor laptop: `Test-NetConnection <ip> -Port 9092` (and 8000).
- Advertised listener equals `<ip>` (the usual cause).
- Simulator prints `[net] kafka failed ... falling back to HTTP` when the broker is unreachable.

Note: the Kafka consumer and the 15s staleness logic live in the backend (another workstream); this doc assumes `KAFKA_BOOTSTRAP` is the setting name it reads.
