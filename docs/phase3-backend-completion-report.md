# LifeLink – Phase 3: Backend Development Completion Report

**Project Name:** LifeLink – Smart Emergency Healthcare Assistance & Hospital Intelligence Platform  
**Academic Level:** Final-Year B.Tech Major Capstone Project  
**Phase Completed:** Phase 3 – Backend Development  
**Document Date:** November 2026  

---

## 1. Executive Summary

Phase 3 (Backend Development) of the **LifeLink** emergency healthcare intelligence platform has been successfully completed. 

The backend architecture comprises two decoupled, high-performance microservices:
1. **Core REST & Real-Time WebSocket Engine**: Built with **Node.js (v24.14.0)**, **Express.js (v4.21.2)**, and **Socket.IO (v4.8.1)** running on `http://localhost:5000/api/v1`.
2. **AI & Clinical Telemetry Intelligence Microservice**: Built with **Python 3.11.9**, **FastAPI**, **Uvicorn**, and **Scikit-Learn** running on `http://localhost:8000/api/v1`.

All 10 platform modules and five role-based operational dashboards have been implemented and validated with **69 automated unit and integration tests** (63 Jest tests and 6 Pytest tests, 100% passing). In accordance with strict architectural requirements, all data persistence uses an interface-driven in-memory repository pattern, guaranteeing zero premature PostgreSQL or ORM code before Phase 4.

---

## 2. Architecture & Service Decomposition

```
                                  +---------------------------------------+
                                  |     React + Vite + Tailwind Client    |
                                  |     (Phase 2 Completed Frontend)      |
                                  +-------------------+-------------------+
                                                      |
                                       HTTP REST / Authenticated WSS
                                                      |
                                                      v
                                  +---------------------------------------+
                                  |     LifeLink Core Backend Gateway     |
                                  |   (Node.js + Express + Socket.IO)     |
                                  |             Port 5000                 |
                                  +---------+-------------------+---------+
                                            |                   |
                        In-Process REST /   |                   |  WSS Telemetry Rooms:
                        Resilient Fallback  |                   |  - emergency_{id}
                                            v                   |  - hospital_{id}
+-------------------------------------------+---------+         |  - ambulance_{id}
|     LifeLink AI Intelligence Microservice           |         |  - admin_feed
|    (Python 3.11 + FastAPI + Scikit-Learn)           |         |
|                   Port 8000                         |         |
|  - Non-Diagnostic Clinical Triage Engine            |         v
|  - Scikit-Learn Random Forest 24h Bed Forecaster   |  +----------------+
+-----------------------------------------------------+  | Socket Clients |
                                                         +----------------+
```

---

## 3. Implementation of All 10 Modules

### Module 1: Authentication, Authorization & User Management
- **Pre-Seeded Personas:** 5 default personas pre-seeded with bcrypt-hashed passwords (`LifeLink@2026!`):
  - Citizen (`citizen.rohan@lifelink.org`)
  - Hospital Admin (`admin.aiims@lifelink.org` – AIIMS New Delhi)
  - Doctor (`dr.vikram@aiims.edu` – Interventional Cardiology)
  - Ambulance Operator (`driver.suraj@lifelink.org` – ALS Vehicle)
  - Super Administrator (`superadmin@lifelink.gov.in`)
- **Zero-Trust Token Revocation:** Memory-backed token revocation store (`tokenRevocationRepository.js`) invalidates tokens immediately on `POST /api/v1/auth/logout`.
- **Role Provisioning Security:** `POST /api/v1/auth/register` hardcodes `role: 'USER'`, ignoring client-supplied role parameters.

### Module 2: Emergency SOS & Dispatch Core
- **Strict Zero-Registration SOS:** Public `POST /api/v1/emergencies` generates human-readable incident tickets (`EMG-YYYYMMDD-XXXX`) without mandatory account registration.
- **Location Permission Denial Resilience:** Fully supports manual map pins and landmark text descriptions with Delhi-NCR fallback coordinates when GPS is denied.
- **Finite State Machine (FSM):** Strict transition validation across `INITIATED` $\to$ `HOSPITAL_SELECTED` $\to$ `AMBULANCE_REQUESTED` $\to$ `DISPATCHED` $\to$ `ON_THE_WAY` $\to$ `AT_SCENE` $\to$ `PATIENT_PICKED_UP` $\to$ `HOSPITAL_REACHED` $\to$ `COMPLETED` (or `CANCELLED`).
- **Audit Trails & Disclaimers:** All responses explicitly return `"is_prototype_request": true` and prototype safety disclaimers.

### Module 3: Hospital Discovery, Availability & Two-Stage Ranking Engine
- **Stage 1 (Hard Eligibility Filter):** Eliminates unverified hospitals (`verification_status !== 'VERIFIED'`), diverted emergency departments (`ed_status === 'ON_DIVERSION'`), hospitals lacking active required clinical departments, or hospitals with non-operational critical facilities (e.g., Cath Lab for cardiac, Trauma OT for polytrauma).
- **Stage 2 (MCDA Composite Scoring):**
  - Emergency Capability: 20%
  - Department & Facility Match: 25%
  - Doctor Availability: 15%
  - Bed / ICU Availability: 15%
  - Distance & Travel Time: 15%
  - Ambulance Availability: 10%
- **Stale Telemetry Decay Penalty:** Applies an approved $0.85$ multiplier (-15%) when hospital resource data is older than 2 hours.
- **Unknown Data Rule:** Unknown beds, doctors, or ambulances are treated as unconfirmed (0 points), not assumed available.

### Module 4: Hospital Capacity & Resource Management
- **Bed Inventory Updates:** Protected `PATCH /api/v1/hospitals/:id/beds` for hospital admins to update general, ICU, and ventilator availability. Resets stale data decay timer.
- **ED Load Control:** Operational toggle between `OPEN`, `CRITICAL_CAPACITY`, and `ON_DIVERSION`.
- **Verification Authority:** Strictly restricted to Super Admin (`PATCH /api/v1/hospitals/:id/verification`).

### Module 5: Doctor On-Duty Roster
- Roster management across specialties.
- Protected duty status toggle (`ON_DUTY`, `ON_CALL`, `IN_SURGERY`, `OFF_DUTY`).
- Direct integration with Stage 2 doctor availability sub-score.

### Module 6: Ambulance Management & Simulated Movement Telemetry
- **Simulated Demonstration Tracking:** All vehicles explicitly tagged with `trackingSource: 'SIMULATED_DEMO_TRACKING'` and `is_synthetic_data: true`.
- **Route Computation:** Integrated OSRM routing with automatic geodesic Haversine fallback.
- **Simulated Step Playback:** `POST /api/v1/ambulances/:id/simulate-step` shifts coordinates along pre-computed waypoints, updates ETA, and broadcasts real-time position over WebSockets.

### Module 7: AI Clinical Emergency Assistant (FastAPI)
- **Strictly Non-Diagnostic:** Formulated for clinical triage guidance only; does not provide formal diagnosis.
- **Immediate Red-Flag Escalation:** Pattern-matches acute symptoms (e.g. crushing chest pain, facial droop, asphyxia) and immediately prompts 1-click SOS escalation.
- **Resilient Fallback:** Express backend has built-in in-process triage fallback if FastAPI service is unreachable.

### Module 8: Hospital Bed & ER Demand Forecasting (FastAPI)
- **Machine Learning Architecture:** Scikit-Learn Multi-Target Random Forest Regressor trained on 90 days of synthetic hourly admission telemetry (2,160 observations).
- **Transparent Evaluation Metrics:** Reports $R^2$, MAE, and RMSE alongside projections.
- **24-Hour Horizon:** Generates hourly predictions for ER arrivals, general bed needs, and critical care ICU demand.
- **Synthetic Attribution:** Explicitly labeled with `"is_synthetic_training_data": true`.

### Module 9: Role Dashboards (5 Dedicated Protected Endpoints)
1. **Citizen Dashboard** (`GET /api/v1/dashboard/user`): Active emergencies, past incident history, saved hospitals, and emergency contacts.
2. **Hospital Admin Dashboard** (`GET /api/v1/dashboard/hospital-admin`): Live bed telemetry, ventilator counts, occupancy rates, on-duty doctors, and active incoming ambulances.
3. **Doctor Dashboard** (`GET /api/v1/dashboard/doctor`): Upcoming shift schedules, duty status, and assigned emergency tickets.
4. **Ambulance Operator Dashboard** (`GET /api/v1/dashboard/ambulance-operator`): Active mission details, pickup coordinates, hospital destination, ETA, and equipment checklist.
5. **Super Admin Platform Dashboard** (`GET /api/v1/dashboard/super-admin`): Ecosystem-wide KPIs, pending hospital verifications, and real-time security audit logs.

### Module 10: Platform Admin, Audit Logs & WebSockets
- **Centralized Security Audit Logging:** Captures actor ID, role, action, target resource, timestamp, and IP address across all critical operations.
- **Socket.IO Handshake Security:** JWT handshake verification prevents unauthorized access to privileged hospital and ambulance rooms.

---

## 4. Test Verification Summary

### Node.js Express Backend (Jest & Supertest)
```
PASS tests/ai.test.js
PASS tests/dashboard.test.js
PASS tests/ambulance.test.js
PASS tests/auth.test.js
PASS tests/hospital.test.js
PASS tests/foundation.test.js
PASS tests/emergency.test.js

Test Suites: 7 passed, 7 total
Tests:       63 passed, 63 total
Snapshots:   0 total
Time:        6.197 s
```

### Python FastAPI AI Microservice (Pytest)
```
tests/test_ai_service.py ...... [100%]
======================== 6 passed, 2 warnings in 2.94s ========================
```

**Total Automated Tests:** 69 Passed | 0 Failed.

---

## 5. How to Run the Services

### 1. Run Node.js Core Backend
```bash
cd E:\Lifelink\backend
npm install
npm run dev
# Server runs on http://localhost:5000/api/v1
```

### 2. Run Python FastAPI AI Microservice
```bash
cd E:\Lifelink\ai-service
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
# Microservice runs on http://localhost:8000/api/v1
```

### 3. Run Automated Tests
```bash
# Node.js backend tests
cd E:\Lifelink\backend
npm test

# Python FastAPI tests
cd E:\Lifelink\ai-service
python -m pytest tests/
```

### 4. Postman Collection
The full, tested collection of requests is saved in:
`E:\Lifelink\docs\postman_collection.json`
