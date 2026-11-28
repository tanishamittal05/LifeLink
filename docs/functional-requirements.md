# LifeLink – Functional Requirements Document (FRD)

| Specification | Details |
| :--- | :--- |
| **System** | LifeLink Emergency Healthcare & Intelligence Platform |
| **Module Coverage** | Modules 1 through 10 (Architecturally Refined) |
| **Document Version** | 1.1.0 (Phase 1 Refinement Deliverable) |
| **Status** | Approved Architectural Specification |

---

## 1. Introduction

This document establishes the comprehensive functional requirements for all ten (10) functional modules of the LifeLink platform, incorporating critical refinements for **frictionless anonymous emergency SOS, resilient location fallback, transparent hospital data integrity, dual-mode GPS/simulated ambulance tracking, non-diagnostic AI safety, synthetic data labeling, configurable routing with fallback, secure WebSocket room authorization, and CSRF protection.**

---

## 2. Module 1: User Authentication, Session Control & CSRF Protection

### 2.1 Scope & Purpose
Provides secure identity management, role-based access control across 5 primary roles, and defense-in-depth against credential theft and cross-site attacks.

### 2.2 Granular Requirements
- **FR-AUTH-01 (Multi-Role Registration & Approval Pipeline):**
  - **Inputs:** Name, Email, Phone Number, Password, Role (`User`, `Hospital Admin`, `Doctor`, `Ambulance Operator`).
  - **Verification:** Self-registered institutional roles (`Hospital Admin`, `Doctor`, `Ambulance Operator`) initialize in `PENDING_VERIFICATION` status and cannot access institutional dashboards until vetted by Super Admin. Standard `User` accounts activate immediately.
- **FR-AUTH-02 (Secure Credential Storage):**
  - Passwords hashed with `bcrypt` (work factor 12) or `Argon2id`.
- **FR-AUTH-03 (Authentication, JWT & Dual Cookie Strategy):**
  - Short-lived Access Token (15 mins) transmitted via `Authorization: Bearer <token>` in JSON response.
  - Refresh Token (7 days) stored in an `httpOnly`, `Secure`, `SameSite=Strict` cookie.
- **FR-AUTH-04 (CSRF Defense for Cookie-Based Sessions):**
  - Mutating REST requests (`POST`, `PUT`, `DELETE`, `PATCH`) validate against a Double-Submit CSRF cookie pattern or verify custom request header (`X-Requested-With: XMLHttpRequest` / `X-CSRF-Token`).
- **FR-AUTH-05 (Profile & Emergency Medical Record):**
  - Registered users can store optional medical details (Blood Group, Allergies, Chronic Conditions, Emergency Contacts).

---

## 3. Module 2: Emergency Assistance & Resilient Location Acquisition

### 3.1 Scope & Purpose
Friction-free, zero-barrier emergency initiation portal designed for high-stress crisis scenarios.

### 3.2 Granular Requirements
- **FR-EMG-01 (Zero-Friction Anonymous SOS Activation):**
  - Landing page features a prominent, single-tap **"START EMERGENCY"** button.
  - **Zero Registration Barrier:** Emergency SOS, hospital ranking, and ambulance summoning **never** require login, registration, or credit card input. Unauthenticated callers are assigned a cryptographically random `guest_session_id` in client `sessionStorage`.
- **FR-EMG-02 (Resilient Multi-Tier Geolocation Acquisition):**
  - *Tier 1 (Browser Geolocation):* Queries `navigator.geolocation` with `enableHighAccuracy: true` (5-second timeout).
  - *Tier 2 (Interactive Map Pin & Landmark Fallback):* If location permission is denied (`PERMISSION_DENIED`), timed out, or unavailable:
    - The system **never** halts or blocks the emergency workflow.
    - Instantly opens an interactive Leaflet map picker allowing the user to tap their current location.
    - Provides a prominent text input with quick-select municipal landmarks, metro stations, and sector buttons.
  - *Tier 3 (IP-Based Rough Geolocation):* Suggests the municipal city center as an initial map focus to minimize user panning effort.
- **FR-EMG-03 (Emergency Category Selection):**
  - 9 structured emergency categories with clear symptoms:
    1. *Cardiac Emergencies*
    2. *Stroke & Neurological*
    3. *Road Accidents & Polytrauma*
    4. *Breathing Difficulties*
    5. *Severe Burns*
    6. *Blood Pressure Crisis*
    7. *Pregnancy Complications*
    8. *Pediatric Emergencies*
    9. *Other Uncategorized Emergencies*
- **FR-EMG-04 (Unique Emergency Identifier):**
  - Format: `EMG-YYYYMMDD-XXXX` (e.g., `EMG-20261127-9104`).
- **FR-EMG-05 (Direct-Dial Helpline Integration):**
  - Direct 1-tap links to `112`, `108`, `102`, `1091`, and `1078`.
- **FR-EMG-06 (Consent-Based Family Alerting):**
  - For logged-in users with saved contacts, generates a 1-tap pre-formatted SMS/WhatsApp link containing live emergency tracking URL and coordinates.

---

## 4. Module 3: Hospital Management System & Data Integrity

### 4.1 Scope & Purpose
Institutional registry managing capacity, operational status, specialized equipment, and verification integrity.

### 4.2 Granular Requirements
- **FR-HOSP-01 (Institutional Onboarding & Verification):**
  - Hospital Admins submit hospital license, address, coordinates, and contact details. Defaults to `PENDING` verification.
- **FR-HOSP-02 (Synthetic vs Verified Real-World Data Separation):**
  - Every hospital record includes an `is_synthetic_data` boolean flag.
  - Seeded prototype hospitals for testing are explicitly tagged `is_synthetic_data = TRUE`.
  - All public views render a clear `[SYNTHETIC PROTOTYPE DATA]` indicator on demo hospitals to preserve academic and production integrity.
- **FR-HOSP-03 (Department & Facility Configuration):**
  - Manages operational status for critical units: ICU, NICU, PICU, Cath Lab, CT Scanner, MRI, Blood Bank, Emergency Operation Theatres (OT), and 24/7 Pharmacy.
- **FR-HOSP-04 (Emergency Department Diversion Switch):**
  - Instant status toggle: `OPEN`, `CRITICAL_CAPACITY`, or `ON_DIVERSION`. Diverted hospitals are excluded from emergency recommendation.

---

## 5. Module 4: Smart Hospital Finder & Transparent Ranking Engine

### 5.1 Scope & Purpose
Core algorithmic matching engine implementing a strict Two-Stage Multi-Criteria Decision Pipeline with comprehensive handling of stale and unverified data.

### 5.2 Granular Requirements
- **FR-RANK-01 (Stage 1: Hard Eligibility Filtering):**
  - A hospital is evaluated as eligible **if and only if**:
    1. `verification_status = 'VERIFIED'`.
    2. Emergency Department status is `OPEN`.
    3. The hospital possesses the mandatory department for the emergency category.
    4. Required critical specialized equipment (e.g., Cath Lab for Cardiac, CT/MRI for Stroke) is marked `is_operational = TRUE`.
    5. At least one emergency-capable bed (General Emergency or ICU) is available.
  - *Quarantine Policy:* Unverified or diverted hospitals are never presented as recommended destinations; they are quarantined or accessible only under a separate non-emergency informational directory.
- **FR-RANK-02 (Stage 2: Weighted Multi-Criteria Suitability Scoring):**
  - Formula ($0.0 \text{ to } 100.0$ points):
    $$\text{Raw Score} = 0.20 \cdot S_{\text{Emergency}} + 0.25 \cdot S_{\text{Dept}} + 0.15 \cdot S_{\text{Doctor}} + 0.15 \cdot S_{\text{Bed}} + 0.15 \cdot S_{\text{Distance}} + 0.10 \cdot S_{\text{Ambulance}}$$
- **FR-RANK-03 (Transparent Stale Data Degradation):**
  - Telemetry freshness is measured by $\Delta t = \text{NOW}() - \text{last\_resource\_update}$.
  - Penalty Multiplier ($P_{\text{Stale}}$):
    - $\Delta t \le 2\text{ hours}$: $P_{\text{Stale}} = 1.0$ (Fresh Data, Green Badge)
    - $2\text{ hours} < \Delta t \le 6\text{ hours}$: $P_{\text{Stale}} = 0.85$ (15% penalty, Yellow Badge: `DATA_OLDER_THAN_2_HOURS`)
    - $\Delta t > 6\text{ hours}$: $P_{\text{Stale}} = 0.70$ (30% penalty, Orange Badge: `STALE_TELEMETRY - VERIFY BY PHONE`)
  $$\text{Final Suitability Score} = \text{Raw Score} \times P_{\text{Stale}}$$
- **FR-RANK-04 (Configurable Routing Engine & Geodesic Fallback):**
  - Travel time $S_{\text{Distance}}$ queries the OSRM service defined by `OSRM_BASE_URL`.
  - If OSRM is unreachable or exceeds an 800ms timeout:
    - Automatically falls back to **Haversine Geodesic Distance** multiplied by an urban tortuosity factor ($1.41$) at an assumed urban speed of $30\text{ km/h}$.
    - Flags the response payload with `routing_mode: "HAVERSINE_FALLBACK"` and displays an approximate travel time label.
- **FR-RANK-05 (Explainability Breakdown):**
  - UI displays exact sub-score components, distance, travel time, available beds, on-duty doctor counts, and last updated timestamps.

---

## 6. Module 5: Bed & Doctor Availability Management

### 6.1 Granular Requirements
- **FR-BED-01 (Bed Capacity Telemetry):**
  - Tracks General Emergency, ICU, NICU, PICU, and Ventilator beds.
  - Updates require `HOSPITAL_ADMIN` role and update `last_resource_update` timestamp.
- **FR-DOC-01 (Doctor Roster Management):**
  - Doctor profiles: Name, Medical License, Specialty, Phone, and Duty Status (`ON_DUTY`, `ON_CALL`, `IN_SURGERY`, `OFF_DUTY`).
  - Clinicians can update their own status; Hospital Admins can update their hospital's roster.

---

## 7. Module 6: Smart Ambulance Management & Dual-Mode Tracking

### 7.1 Granular Requirements
- **FR-AMB-01 (Ambulance Fleet & Hardware Integration):**
  - Tracks vehicle type (`ALS`, `BLS`, `PTS`), current status, and coordinates.
- **FR-AMB-02 (Dual-Mode Tracking Telemetry Architecture):**
  - **Live GPS Mode (Real-World):** Driver's smartphone / in-vehicle GPS terminal emits real-world coordinates via `watchPosition` or HTTP POST to `/api/v1/ambulances/:id/telemetry`.
  - **Simulated Demonstration Mode (Academic Prototype):** For evaluation and demonstration without physical moving vehicles, an automated simulation engine interpolates waypoints along the OSRM route at 3-second intervals.
  - **Transparent Labeling:** Every telemetry payload and UI map marker displays an explicit tag: `TRACKING_MODE: LIVE_GPS` or `TRACKING_MODE: SIMULATED_DEMO_TRACKING`.
- **FR-AMB-03 (Linear FSM State Machine):**
  - Enforces sequence: `REQUESTED` $\rightarrow$ `ACCEPTED` $\rightarrow$ `ON_THE_WAY` $\rightarrow$ `ARRIVED` $\rightarrow$ `PATIENT_PICKED_UP` $\rightarrow$ `HOSPITAL_REACHED`.

---

## 8. Module 7: AI-Based Emergency Assistant & Safety Guardrails

### 8.1 Scope & Purpose
Python FastAPI microservice providing instant emergency first-aid triage guidance while strictly enforcing non-diagnostic safety boundaries.

### 8.2 Granular Requirements & Strict Safety Mandates
- **FR-AI-01 (Zero-Delay Emergency Escalation):**
  - The assistant must **never** engage in multi-turn conversational loops during life-threatening crises.
  - High-priority red-flag terms (e.g., "crushing chest pain", "unconscious", "profuse bleeding", "difficulty breathing", "stroke signs") immediately trigger an alert card and an automatic modal to initiate the Emergency SOS workflow.
- **FR-AI-02 (Strictly Non-Diagnostic & Non-Prescriptive):**
  - Programmatic filters intercept and reject any model output containing disease diagnoses or drug prescriptions.
  - Mandatory permanent disclaimer banner: *"LifeLink AI provides first-aid guidance only. It does not diagnose diseases or prescribe medication. In an emergency, summon professional medical aid immediately."*
- **FR-AI-03 (Persistent Emergency Quick-Action Bar):**
  - The AI chat interface maintains an unmissable sticky top banner: **"Experiencing an emergency? [1-Tap Emergency SOS] or [Call 112 / 108]"**.

---

## 9. Module 8: Machine Learning & Hospital Intelligence

### 9.1 Granular Requirements
- **FR-ML-01 (Predictive Analytics Objectives):**
  - Hourly emergency arrival forecasting (6h, 12h, 24h horizons).
  - Bed and ICU occupancy saturation probabilities.
- **FR-ML-02 (Model Benchmark Suite):**
  - Compares **Linear Regression** (baseline), **Random Forest Regressor** (primary candidate), and **XGBoost Regressor** (high-performance benchmark).
  - Evaluated on MAE, RMSE, and $R^2$.
- **FR-ML-03 (Clear Synthetic Data Demarcation):**
  - All prototype ML training datasets and visual analytics charts are explicitly labeled: `DATA_ORIGIN: SYNTHETIC_SIMULATION_DATASET`.

---

## 10. Module 9: Role-Based Dashboards & Authorized WebSockets

### 10.1 Granular Requirements
- **FR-DASH-01 (Five Dedicated Role Dashboards):**
  1. *User Dashboard:* Emergency history, saved contacts, personal medical profile.
  2. *Hospital Admin Dashboard:* Bed inventory sliders, doctor roster, incoming patient queue, ML analytics.
  3. *Doctor Dashboard:* Duty status toggle, assigned emergency case pre-arrival vitals.
  4. *Ambulance Operator Dashboard:* Dispatch offers with 45s timer, OSRM turn-by-turn navigation, FSM buttons, tracking mode toggle.
  5. *Super Admin Dashboard:* Verification queue, user management, audit logs, system telemetry.
- **FR-NOTIF-01 (Authenticated & Authorized Socket.IO Telemetry):**
  - WebSocket handshake authenticates client JWT or guest session token.
  - Enforces strict room authorization checks:
    - Room `emergency_{id}`: Accessible only to the caller, assigned ambulance operator, and receiving hospital.
    - Room `hospital_{id}`: Accessible only to verified staff of that hospital.
    - Room `ambulance_{id}`: Accessible only to assigned operator.
    - Room `admin_feed`: Accessible only to Super Admins.

---

## 11. Module 10: Security, Audit Logging & System Monitoring

### 11.1 Granular Requirements
- **FR-SEC-01 (Immutable Audit Logging):**
  - Records every administrative change, bed update, verification, and role escalation with actor ID, IP address, user agent, and timestamp.
- **FR-SEC-02 (Multi-Tier Rate Limiting):**
  - Auth: 5 req/min. Public SOS: 30 req/min. Standard APIs: 100 req/min.
- **FR-SEC-03 (System Health & Uptime Endpoint):**
  - `/api/v1/health` reports status of PostgreSQL, PostGIS, Socket.IO, OSRM connectivity, and FastAPI microservice health.
