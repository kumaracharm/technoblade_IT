# TwinCraft

**The living campus twin of Technoblade Institution of Technology.**

TwinCraft is a dependency-aware digital twin of our campus. It does not just log a problem: it knows what depends on what, works out the knock-on effects, suggests a fix, and waits for a human to approve it before anyone is sent.

> Interactive architecture map: [`docs/architecture.html`](docs/architecture.html). Download it and open it in a browser, or enable GitHub Pages for this repo to view it online.

---

## The problem

A campus is a web of connected things: labs, classrooms, timetables, power, network, faculty, student batches and maintenance staff. When one of them fails, the effects spread. A dead lab means a cancelled practical, a faculty member without a room, a batch of students with nowhere to go, and a technician who needs to be sent.

Most campus tools handle one piece (reporting, timetables, or maintenance). None of them show **how a failure spreads**.

**TwinCraft answers:** when something breaks, what else is affected, what is the best fix, and who should do it?

## How it works

```
People ──► Gateway ──► Twin core ──► Redstone engine ──► Human approval ──► Response
 (app)     (FastAPI)   (3D + graph)   (7 engines)         (admin)            (tasks, notifications)
   ▲                        ▲                                                    │
   └────────────────────────┴──────────── updates go back ◄──────────────────────┘
```

| Layer | What it does |
|---|---|
| **TwinCraft app** | One installable PWA with four roles: Student, Faculty, Worker, Admin. |
| **Gateway** | FastAPI. Login and role checks, validates the report, maps it to a campus entity ID. |
| **Twin core** | A 3D view and a wire (dependency) view of the same campus, sharing one entity ID with the database. |
| **Redstone engine** | Seven coordinated analysis modules that turn an incident into one recommendation. |
| **Human approval** | Nothing critical runs until an authorised admin approves. Every decision is audited. |
| **Response** | Approved actions become tracked tasks; saved notifications go to everyone involved; the twin updates when work is done. |

### One ID everywhere

The 3D object, the graph node and the database row for a lab all use the same ID (for example `LAB_002`). Click a lab in 3D, and the wire view highlights the same node and everything that depends on it.

### The Redstone engine

| Engine | Job | Built with |
|---|---|---|
| E1 Detect | Validate and classify the incident, check severity | Rules + anomaly checks |
| E2 Propagate | Walk the dependency graph to find everything downstream | NetworkX |
| E3 Risk | Priority score from category, criticality and spread (a score, not a probability) | FMEA-style weighting |
| E4 Academic impact | Which sessions, faculty and batches are hit | Timetable lookup |
| E5 Recovery | Find alternatives that fit capacity, time slot and equipment | Google OR-Tools CP-SAT |
| E6 Assign | Draft a task for the right role and person | Role mapping |
| E7 Decide | Rank responses and explain the recommendation; never acts alone | Plan builder |

These are coordinated software modules, not independent AI agents.

## Demo: "Lab 2 goes down"

1. A student reports "Lab 2 is not working" from the app.
2. The gateway checks the login, validates the report and maps it to `LAB_002`.
3. The twin marks `LAB_002` down in both the 3D and wire views.
4. E1 confirms a valid, high-severity lab incident.
5. E2 walks the graph: the practical class, its faculty and a student batch are affected.
6. E3 and E4 score the risk and list the academic impact.
7. E5 finds `LAB_003` fits the capacity, slot and equipment.
8. E6 and E7 draft a maintenance task and a ranked recommendation.
9. The admin reviews the evidence and approves.
10. The task is assigned to a worker; the class moves to `LAB_003`.
11. The worker acknowledges, updates progress and completes the task.
12. The twin turns `LAB_002` green, and everyone is notified.

## Tech stack

| Area | Technology |
|---|---|
| App | Next.js, React, TypeScript, PWA (service worker, manifest) |
| 3D | Three.js, React Three Fiber, Drei |
| Backend | Python, FastAPI, Pydantic |
| Data | SQLite + SQLAlchemy (PostgreSQL later) |
| Intelligence | NetworkX, OR-Tools CP-SAT, scikit-learn, joblib |
| Updates | REST, server-sent events, in-app notifications |
| Security | Password hashing, JWT, role-based access control on every route |

The ML models are trained on **synthetic** data, not real campus data.

## Status

This repository currently holds the project definition and architecture. Code will be added during the hackathon.

**Carried over from our earlier prototype:** FastAPI backend, SQLite, a 31-node / 26-edge campus graph, the seven engine modules, an OR-Tools recovery foundation, synthetic-data ML models, an incident lifecycle with admin approval, and a Next.js 3D twin.

**To build for the demo:**
- Task acknowledgement state for workers
- Saved in-app notifications
- Wire view connected to the live NetworkX graph
- End-to-end lab reallocation through E5

**Later, not in the demo:** live IoT meters, browser push / email / SMS, offline report queue, PostgreSQL, GIS/BIM models, predictive maintenance.

We only claim what the demo actually runs. Anything simulated during the demo is labelled as simulated.

## Team

Technoblade Institution of Technology hackathon team.

**Contributors**

- Sandesh
