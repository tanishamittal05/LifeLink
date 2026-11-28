# LifeLink – Module Breakdown & Algorithmic Specifications

| Specification | Details |
| :--- | :--- |
| **System** | LifeLink Emergency Healthcare & Intelligence Platform |
| **Modules Covered** | Complete Specifications for Modules 1 through 10 (Refined) |
| **Document Version** | 1.1.0 (Phase 1 Refinement Deliverable) |
| **Status** | Approved Specification |

---

## 1. System Module Dependency Graph

```mermaid
graph TD
    M1[Module 1: User Auth, RBAC & CSRF Defense] --> M2[Module 2: Emergency Assistance & Geolocation Fallback]
    M1 --> M3[Module 3: Hospital Management & Data Provenance]
    M1 --> M5[Module 5: Bed & Doctor Management]
    M1 --> M6[Module 6: Smart Ambulance - Live & Simulated]
    M1 --> M9[Module 9: Role Dashboards & Authorized Sockets]
    M1 --> M10[Module 10: Admin Panel & System Governance]

    M3 --> M4[Module 4: Two-Stage Ranking & Stale Penalty]
    M5 --> M4
    M6 --> M4
    M2 --> M4

    M2 --> M6
    M2 --> M7[Module 7: AI Safe Triage & Zero-Delay Escalation]

    M3 --> M8[Module 8: ML Analytics & Synthetic Data Tagging]
    M2 --> M8
    M5 --> M8

    M4 --> M9
    M6 --> M9
    M7 --> M9
    M8 --> M9

    M10 -.->|Audits & Verifies| M1
    M10 -.->|Audits & Verifies| M3
    M10 -.->|Audits & Verifies| M5
    M10 -.->|Audits & Verifies| M6
```

---

## 2. Module 1: User Authentication, Role Management & CSRF Defense

### 2.1 Responsibilities
- Manages 5 distinct roles: `USER`, `HOSPITAL_ADMIN`, `DOCTOR`, `AMBULANCE_OPERATOR`, `SUPER_ADMIN`.
- Employs dual-token authentication: short-lived access tokens via JSON headers and refresh tokens via `httpOnly`, `Secure`, `SameSite=Strict` cookies.
- Defends against Cross-Site Request Forgery (CSRF) on cookie sessions by enforcing custom request header verification (`X-CSRF-Token` or `X-Requested-With`) on mutating endpoints.

---

## 3. Module 2: Emergency Assistance & Resilient Location Acquisition

### 3.1 Responsibilities
- Public, friction-free portal for emergency initiation with **zero mandatory registration**.
- Resilient location acquisition:
  - Primary: HTML5 Geolocation API (`navigator.geolocation`).
  - Fallback: If permission is denied or times out, the UI **never blocks the user**. It instantly opens an interactive map pin selector and a searchable text field with landmark shortcuts (metro stations, major intersections, district centers).
- Instant category selection across 9 emergency domains.
- Direct-dial emergency helplines (`112`, `108`, `102`, `1091`, `1078`).

---

## 4. Module 3: Hospital Management System & Data Provenance

### 4.1 Responsibilities
- Profile management, geographic location mapping, departments, and specialized facilities.
- **Data Provenance & Academic Separation:**
  - Every hospital entity contains an explicit `is_synthetic_data` flag.
  - Prototype seed data is marked `is_synthetic_data = TRUE` and rendered with a visible `[DEMO DATA]` indicator in the UI.
- Super Admin verification pipeline (`PENDING` $\rightarrow$ `VERIFIED` $\rightarrow$ active in search).

---

## 5. Module 4: Smart Hospital Finder & Transparent Ranking Engine

### 5.1 Two-Stage Recommendation Pipeline

```
ALL HOSPITALS
     |
     v
+---------------------------------------------------------------------------------+
| STAGE 1: HARD ELIGIBILITY FILTERING                                             |
| Reject hospital if:                                                             |
| 1. verification_status != 'VERIFIED'                                            |
| 2. ed_status != 'OPEN' (Hospital on diversion or closed)                       |
| 3. Mandatory clinical department for emergency category is MISSING              |
| 4. Mandatory specialized critical equipment is NON-OPERATIONAL                  |
| 5. Emergency Beds Available <= 0 AND ICU Beds Available <= 0                   |
+---------------------------------------------------------------------------------+
     |
     v (Eligible Candidates Subset: H_eligible)
+---------------------------------------------------------------------------------+
| STAGE 2: WEIGHTED SUITABILITY RANKING (Raw Score: 0 - 100)                      |
| RawScore = 0.20*S_Emerg + 0.25*S_Dept + 0.15*S_Doc + 0.15*S_Bed +              |
|            0.15*S_Dist + 0.10*S_Amb                                             |
|                                                                                 |
| Distance S_Dist queried via OSRM (with automatic Haversine * 1.41 fallback)     |
+---------------------------------------------------------------------------------+
     |
     v
+---------------------------------------------------------------------------------+
| STALE TELEMETRY PENALTY MULTIPLIER (P_Stale)                                    |
| - If Delta_t <= 2 hours: P_Stale = 1.00 (Fresh, Green Badge)                   |
| - If 2h < Delta_t <= 6h: P_Stale = 0.85 (15% penalty, Yellow Badge)             |
| - If Delta_t > 6 hours:  P_Stale = 0.70 (30% penalty, Orange Warning Badge)     |
|                                                                                 |
| Final Score = RawScore * P_Stale                                                |
+---------------------------------------------------------------------------------+
     |
     v
EXPLAINABLE, SORTED RECOMMENDATION WITH DATA FRESHNESS BADGES
```

### 5.2 Routing Engine Configuration & Geodesic Fallback
- Configured via environment variable: `OSRM_BASE_URL`.
- If OSRM fails or times out ($\ge 800\text{ms}$), the ranking engine calculates travel time via **Haversine Geodesic Distance $\times 1.41$** (urban tortuosity factor) assuming $30\text{ km/h}$ average urban speed, returning a `routing_mode: HAVERSINE_FALLBACK` payload flag.

---

## 6. Module 5: Bed & Doctor Availability Management

### 6.1 Responsibilities
- Real-time inventory of General Emergency, ICU, NICU, PICU, and Ventilator beds.
- Every bed update updates `last_resource_update` timestamp, resetting the stale-data decay timer.
- Doctor roster management with real-time duty status (`ON_DUTY`, `ON_CALL`, `IN_SURGERY`, `OFF_DUTY`).

---

## 7. Module 6: Smart Ambulance Management & Dual-Mode Telemetry

### 7.1 Responsibilities & Dual Telemetry Architecture
- **Real-World Live GPS Mode:** Ingests live telemetry from driver devices or vehicle GPS terminals emitting coordinates to `/api/v1/ambulances/:id/telemetry`.
- **Simulated Demonstration Mode:** For capstone presentations without physical vehicles, an internal simulation engine smoothly moves the vehicle along the OSRM route at 3-second intervals.
- **Academic Transparency:** Every telemetry broadcast and UI vehicle pin contains an explicit tag: `TRACKING_MODE: LIVE_GPS` vs `TRACKING_MODE: SIMULATED_DEMO_TRACKING`.
- Enforces linear state machine: `REQUESTED` $\rightarrow$ `ACCEPTED` $\rightarrow$ `ON_THE_WAY` $\rightarrow$ `ARRIVED` $\rightarrow$ `PATIENT_PICKED_UP` $\rightarrow$ `HOSPITAL_REACHED`.

---

## 8. Module 7: AI-Based Emergency Assistant & Safety Guardrails

### 8.1 Responsibilities & Safety Mandates
- Microservice built with Python 3.11 and FastAPI.
- **Zero-Delay Escalation:** Immediately recognizes red-flag symptom keywords (e.g., crushing chest pain, stroke signs, severe hemorrhage, respiratory arrest) in the very first turn and automatically triggers the Emergency SOS modal.
- **Strictly Non-Diagnostic:** Prohibited from naming diseases or prescribing medications.
- **Prominent Disclaimers & Sticky Actions:** A persistent top bar in the chat window allows instantaneous 1-tap SOS initiation or dialing `112` / `108`.

---

## 9. Module 8: Machine Learning & Predictive Analytics

### 9.1 Responsibilities
- Forecasts 6h, 12h, and 24h emergency arrivals and bed/ICU occupancy saturation.
- Benchmark models: **Linear Regression** (baseline), **Random Forest** (primary), and **XGBoost** (benchmark).
- **Synthetic Data Tagging:** All ML training records and forecast visualizations carry an explicit tag: `DATA_ORIGIN: SYNTHETIC_SIMULATION_DATASET`.

---

## 10. Module 9: Role-Based Dashboards & Authorized Socket.IO

### 10.1 Responsibilities & WebSocket Security
- Five distinct single-page application dashboards with scoped permissions.
- **Authorized Socket.IO Telemetry:**
  - Connection handshake validates JWT or guest session token.
  - Dynamic room join authorization:
    - `emergency_{id}`: Caller, assigned driver, or receiving hospital staff only.
    - `hospital_{id}`: Verified staff of that hospital only.
    - `ambulance_{id}`: Assigned operator only.
    - `admin_feed`: Super Admin role only.

---

## 11. Module 10: Admin Panel, Security & System Monitoring

### 11.1 Responsibilities
- Super Admin verification workflows for hospitals, doctors, and ambulance operators.
- Immutable audit logging for all critical data mutations.
- Multi-tier rate limiting and system health monitoring endpoint (`/api/v1/health`).
