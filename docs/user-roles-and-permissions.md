# LifeLink – User Roles, Permissions & RBAC Matrix

| Specification | Details |
| :--- | :--- |
| **System** | LifeLink Emergency Healthcare & Intelligence Platform |
| **Security Architecture**| Role-Based Access Control (RBAC), Least Privilege & WebSocket Authorization |
| **Document Version** | 1.1.0 (Phase 1 Refinement Deliverable) |
| **Status** | Approved Specification |

---

## 1. Role Personas & System Boundaries

LifeLink defines five (5) formal system roles, each possessing distinct operational boundaries to preserve data integrity and patient confidentiality:

```
+---------------------------------------------------------------------------------------+
|                                    LIFELINK ACTORS                                    |
+---------------------------------------------------------------------------------------+
|  [Citizen User]         --> Public emergency caller; zero mandatory friction         |
|  [Hospital Admin]       --> Institutional manager; manages resources, beds & doctors |
|  [Doctor]               --> Clinical practitioner; manages duty status & incoming cases|
|  [Ambulance Operator]   --> First responder vehicle crew; streams GPS & executes trips|
|  [Super Admin]          --> Platform regulator; verifications, audits & global health |
+---------------------------------------------------------------------------------------+
```

---

## 2. Comprehensive RBAC Permissions Matrix

| Functional Capability | Public / Guest | Citizen User | Hospital Admin | Doctor | Ambulance Operator | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Initiate 1-Tap Emergency SOS (Zero-Reg)** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Interactive Map Pin & Landmark Picker** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Query Ranked Hospitals (Two-Stage Engine)** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **View Helplines Directory** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Chat with AI Triage Assistant** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Manage Personal Profile & Emergency Contacts** | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **View Personal Emergency Request History** | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Request Ambulance Dispatch** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Track Active Dispatched Ambulance** | ✅ (Caller) | ✅ (Caller) | ✅ (Receiving) | ✅ (Assigned) | ✅ (Self) | ✅ |
| **Update Hospital Bed & Ventilator Counts** | ❌ | ❌ | ✅ (Own Hosp) | ❌ | ❌ | ✅ (Override) |
| **Toggle Hospital ED Status (Diversion)** | ❌ | ❌ | ✅ (Own Hosp) | ❌ | ❌ | ✅ (Override) |
| **Manage Hospital Facilities & Departments** | ❌ | ❌ | ✅ (Own Hosp) | ❌ | ❌ | ✅ (Override) |
| **View Hospital Inbound Patient Queue** | ❌ | ❌ | ✅ (Own Hosp) | ✅ (Own Hosp) | ❌ | ✅ |
| **Update Doctor Duty Status** | ❌ | ❌ | ✅ (Staff) | ✅ (Self) | ❌ | ❌ |
| **Accept / Reject Ambulance Dispatch** | ❌ | ❌ | ❌ | ❌ | ✅ (Self) | ❌ |
| **Stream Live Ambulance GPS Telemetry** | ❌ | ❌ | ❌ | ❌ | ✅ (Self) | ❌ |
| **Trigger Demo Simulation Engine** | ❌ | ❌ | ❌ | ❌ | ✅ (Self) | ✅ |
| **Advance Ambulance Mission FSM State** | ❌ | ❌ | ❌ | ❌ | ✅ (Self) | ❌ |
| **View ML Demand & Occupancy Forecasts** | ❌ | ❌ | ✅ (Own Hosp) | ❌ | ❌ | ✅ (All Hosp) |
| **Approve / Reject Hospital Verification** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Approve / Reject Doctor Verification** | ❌ | ❌ | ✅ (Staff) | ❌ | ❌ | ✅ |
| **Approve / Reject Ambulance Verification**| ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Inspect Immutable Audit Logs** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Join Socket Room: `emergency_{id}`** | ✅ (Caller) | ✅ (Caller) | ✅ (Receiving) | ✅ (Assigned) | ✅ (Assigned) | ✅ |
| **Join Socket Room: `hospital_{id}`** | ❌ | ❌ | ✅ (Own Hosp) | ✅ (Own Hosp) | ❌ | ✅ |
| **Join Socket Room: `admin_feed`** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 3. Dedicated Dashboard Specifications by Role

### 3.1 Citizen User Dashboard
- **Active Emergency Widget:** Live progress card, Leaflet tracking map, driver contact link.
- **Request History:** Past emergency logs, hospital visited, ambulance trip summary.
- **Saved Contacts & Medical Profile:** Blood group, allergies, chronic conditions, emergency family contacts.

### 3.2 Hospital Admin Dashboard
- **Resource Management Console:** Sliders for General, ICU, NICU, PICU, and Ventilator bed counts.
- **Emergency Department Status:** Instant toggle between `OPEN`, `CRITICAL_CAPACITY`, and `ON_DIVERSION`.
- **Inbound Patients Queue:** Pre-arrival alerts showing triage category, patient age, ambulance driving ETA, and assigned doctor.
- **Hospital Analytics & Intelligence:** Recharts visualizations showing bed occupancy trends and ML emergency demand forecasts.

### 3.3 Doctor Dashboard
- **Clinical Duty Switch:** Toggle between `ON_DUTY`, `ON_CALL`, `IN_SURGERY`, and `OFF_DUTY`.
- **Assigned Inbound Patients:** Review pre-arrival vitals and emergency category to prepare resuscitation bay.
- **Triage Assessment:** Add clinical triage classification and bed assignment upon arrival.

### 3.4 Ambulance Operator Dashboard
- **Dispatch Mission Queue:** 45-second countdown alert to accept or reject incoming emergency trips.
- **Turn-by-Turn Navigation:** OSRM road map showing route to patient and onward route to receiving hospital.
- **FSM Mission Progression:** Action buttons: `ON_THE_WAY` $\rightarrow$ `ARRIVED` $\rightarrow$ `PATIENT_PICKED_UP` $\rightarrow$ `HOSPITAL_REACHED`.
- **Tracking Mode Selector:** Toggle between `LIVE_GPS` hardware streaming and `SIMULATED_DEMO_TRACKING`.

### 3.5 Super Admin Dashboard
- **Verification Management:** Inspect pending medical licenses for hospitals, doctors, and ambulance operators.
- **Audit Trails:** Search and filter immutable audit logs by actor, IP address, and date range.
- **System Health & Telemetry:** Real-time ping monitors for PostgreSQL, PostGIS, Socket.IO, OSRM, and FastAPI services.
