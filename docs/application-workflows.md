# LifeLink – Application Workflows & State Transitions

| Specification | Details |
| :--- | :--- |
| **System** | LifeLink Emergency Healthcare & Intelligence Platform |
| **Workflow Coverage**| 6 Core Distributed End-to-End Operational Workflows (Refined) |
| **Document Version** | 1.1.0 (Phase 1 Refinement Deliverable) |
| **Status** | Approved Specification |

---

## 1. Workflow 1: Emergency SOS Request & Instant Hospital Recommendation (with Location Fallback)

```mermaid
sequenceDiagram
    autonumber
    actor Citizen as Caller (Patient / Bystander)
    participant Client as React SPA (Client)
    participant Node as Node.js Backend API
    participant DB as PostgreSQL + PostGIS
    participant OSRM as Configurable OSRM Engine

    Citizen->>Client: Tap 'START EMERGENCY' (Zero Registration)
    Client->>Client: Request GPS Location (navigator.geolocation)
    
    alt GPS Permission Granted
        Client->>Client: Acquire Lat/Lon from GPS
    else GPS Permission Denied or Timeout
        Client->>Citizen: Display Interactive Map Pin Selector & Landmark Dropdown
        Citizen->>Client: Taps location on map or selects Landmark
    end

    Citizen->>Client: Select Category (e.g. 'Cardiac Emergencies')
    
    Client->>Node: POST /api/v1/emergencies (lat, lon, category, loc_mode)
    Node->>DB: INSERT INTO emergency_requests (...) RETURNING id, ticket_no
    DB-->>Node: EMG-20261127-1048
    
    Note over Node,DB: STAGE 1: Hard Eligibility Filtering
    Node->>DB: Query verified hospitals with OPEN ED and required department/facilities
    DB-->>Node: Set of Eligible Hospitals [H1, H2, H3]
    
    Note over Node,OSRM: Road Network Travel Duration
    Node->>OSRM: GET /table/v1/driving/patient_coords;H1;H2;H3
    alt OSRM Responds (< 800ms)
        OSRM-->>Node: Driving times [H1: 12m, H2: 18m, H3: 9m]
    else OSRM Timeout / Error
        Node->>Node: Fallback to Haversine Distance * 1.41
    end
    
    Note over Node: STAGE 2: Weighted Multi-Criteria Suitability & Stale Penalty
    Node->>Node: Compute S = RawScore * P_Stale (Apply 15% penalty if last_updated > 2h)
    Node-->>Client: 200 OK (Ranked List with Suitability %, Distances, Badges & Explainability)
    
    Client->>Citizen: Renders Interactive Map & Top Recommended Hospital Cards
```

---

## 2. Workflow 2: Smart Ambulance Dispatch & Dual-Mode Telemetry Tracking

```mermaid
sequenceDiagram
    autonumber
    actor Citizen as Caller
    participant Client as Patient React UI
    participant Node as Node.js API & Socket.IO Hub
    participant DB as PostgreSQL + PostGIS
    participant OSRM as OSRM Engine
    actor Driver as Ambulance Operator
    participant AmbUI as Ambulance Driver UI

    Citizen->>Client: Tap 'REQUEST AMBULANCE (ALS)'
    Client->>Node: POST /api/v1/ambulances/request (emergency_id, type: 'ALS')
    
    Node->>DB: Query available ALS ambulances within 20km
    DB-->>Node: Candidate Ambulances [A1, A2, A3]
    
    Node->>OSRM: Query driving durations to patient coordinates
    OSRM-->>Node: Driving times [A1: 8m, A2: 14m, A3: 6m]
    
    Note over Node: Selects A3 (Shortest driving ETA: 6m)
    Node->>DB: UPDATE emergency_requests SET status = 'AMBULANCE_REQUESTED'
    Node->>Node: Emit to Driver Socket Room (ambulance_operator_A3)
    
    Node-->>AmbUI: Authorized Socket Alert: 'INCOMING EMERGENCY DISPATCH - ETA 6m'
    Driver->>AmbUI: Click 'ACCEPT MISSION'
    AmbUI->>Node: PUT /api/v1/ambulances/A3/status { status: 'ACCEPTED' }
    
    Node->>DB: INSERT INTO emergency_assignments (request_id, ambulance_id, dispatch_time)
    Node-->>Client: Socket Event: 'ambulance:accepted' (Driver info, Vehicle No, Initial ETA)
    
    alt Real-World Mode (Live GPS Hardware)
        loop Every 3 Seconds during Transit
            Driver->>AmbUI: Device GPS Auto-Ping
            AmbUI->>Node: Socket: 'ambulance:telemetry' { lat, lon, tracking_source: 'LIVE_GPS' }
            Node-->>Client: Broadcast: 'ambulance:location_stream' (Tagged: LIVE_GPS)
        end
    else Demonstration Mode (Simulated Waypoints)
        Node->>Node: Simulation Engine advances coordinates along OSRM route every 3s
        Node-->>Client: Broadcast: 'ambulance:location_stream' (Tagged: SIMULATED_DEMO_TRACKING)
    end

    Driver->>AmbUI: Advance Status: 'ARRIVED_AT_SCENE' -> 'PATIENT_PICKED_UP' -> 'HOSPITAL_REACHED'
    AmbUI->>Node: PUT /api/v1/ambulances/A3/status
    Node-->>Client: Socket update: 'Hospital Reached - Handover to Emergency Dept'
```

---

## 3. Workflow 3: Hospital Bed & Resource Telemetry Management

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Hospital Administrator
    participant UI as Hospital Admin Dashboard
    participant API as Node.js REST API
    participant DB as PostgreSQL Database
    participant Sockets as Socket.IO Hub
    participant PublicUsers as Public Citizen Users

    Admin->>UI: Adjusts Slider: ICU Beds (Available: 2 -> 0)
    Admin->>UI: Click 'UPDATE CAPACITY'
    
    UI->>API: PUT /api/v1/hospitals/:id/beds (Auth: Bearer Token, Header: X-Requested-With)
    API->>API: Verify Hospital Admin Ownership & Anti-CSRF Header
    
    API->>DB: UPDATE hospital_beds SET available_icu = 0, updated_at = NOW() WHERE hospital_id = :id
    API->>DB: UPDATE hospitals SET last_resource_update = NOW() WHERE id = :id
    API->>DB: INSERT INTO audit_logs (actor_id, action: 'BEDS_UPDATED', details)
    DB-->>API: 200 OK
    
    API->>Sockets: Broadcast 'hospital:beds_updated' { hospital_id, available_icu: 0, timestamp: NOW() }
    Sockets-->>PublicUsers: Update dynamic bed counters on active map markers (Reset fresh timer)
    API-->>UI: 200 OK ('Capacity updated successfully')
```

---

## 4. Workflow 4: AI Triage & Safe Emergency Escalation (Non-Diagnostic)

```mermaid
sequenceDiagram
    autonumber
    actor User as Distressed User / Bystander
    participant Web as React Chat Interface
    participant Node as Node.js Proxy
    participant Py as Python FastAPI AI Microservice

    Note over User,Web: Persistent Sticky Banner: [1-Tap Emergency SOS] or [Call 112/108]
    User->>Web: Enters message: "Patient has severe chest crushing pain and is sweating"
    Web->>Node: POST /api/v1/ai/chat { message }
    Node->>Py: POST /internal/v1/triage { message, key: HMAC }
    
    Note over Py: NLP Tokenizer & Regex Red-Flag Matching
    Py->>Py: Red Flags Detected: ['severe chest pain', 'sweating']
    Py->>Py: Urgency Level: CRITICAL | Category: Cardiac Emergencies
    
    Py-->>Node: { urgency: 'CRITICAL', red_flag_detected: true, category: 'Cardiac Emergencies', safe_card: 'Keep patient resting. Do not allow exertion. Loosen tight clothes.', trigger_sos: true, disclaimer: 'Non-diagnostic first aid only.' }
    Node-->>Web: 200 OK
    
    Web->>User: Displays Immediate Escalation Modal: 'CRITICAL WARNING DETECTED'
    Web->>User: Auto-opens Emergency SOS Dialog & Pre-selects 'Cardiac Emergencies'
    Web->>User: Displays Safe First-Aid Card with Non-Diagnostic Disclaimer
```

---

## 5. Workflow 5: Institutional Onboarding & Super Admin Verification

```mermaid
sequenceDiagram
    autonumber
    actor HospAdmin as New Hospital Administrator
    participant Portal as Registration Portal
    participant API as Node.js Backend API
    participant DB as PostgreSQL
    actor SuperAdmin as Platform Super Administrator
    participant AdminUI as Super Admin Dashboard

    HospAdmin->>Portal: Submits Hospital Name, Medical License, Geo-Location, Documents
    Portal->>API: POST /api/v1/auth/register (Role: HOSPITAL_ADMIN, verification_status: PENDING)
    API->>DB: INSERT INTO users (...), INSERT INTO hospitals (verification_status: 'PENDING')
    DB-->>API: 201 Created
    
    API-->>AdminUI: Socket Alert: 'New Hospital Verification Pending: City Trauma Center'
    SuperAdmin->>AdminUI: Reviews License Number & Location Validity
    
    alt Approved
        SuperAdmin->>AdminUI: Click 'APPROVE INSTITUTION'
        AdminUI->>API: PUT /api/v1/admin/verifications/:id/approve
        API->>DB: UPDATE hospitals SET verification_status = 'VERIFIED'
        API->>DB: INSERT INTO audit_logs (actor_id, action: 'HOSPITAL_VERIFIED')
        API-->>HospAdmin: Notification: 'Account Approved - Active in Emergency Search'
    else Rejected
        SuperAdmin->>AdminUI: Click 'REJECT' (Reason: Invalid License)
        AdminUI->>API: PUT /api/v1/admin/verifications/:id/reject
        API->>DB: UPDATE hospitals SET verification_status = 'REJECTED'
    end
```

---

## 6. Workflow 6: Machine Learning Demand Forecast Execution

```mermaid
sequenceDiagram
    autonumber
    participant Cron as Scheduled Background Job (Node.js)
    participant API as Node.js Analytics Router
    participant PyML as Python FastAPI ML Engine
    participant DB as PostgreSQL Database

    Cron->>API: Trigger Periodic Forecast (Hourly)
    API->>PyML: POST /internal/v1/predict/demand { hospital_id, current_hour, weather, calendar }
    
    Note over PyML: Feature Pipeline & Random Forest Inference
    PyML->>PyML: Load saved model 'random_forest_demand.pkl'
    PyML->>PyML: Predict: Next 6h Arrivals, 24h Arrivals, ICU Saturation Probability
    
    PyML-->>API: 200 OK { predictions: [...], metrics: { MAE: 0.82, RMSE: 1.14, R2: 0.89 }, is_synthetic_data: true }
    API->>DB: INSERT INTO ml_demand_predictions (...)
    DB-->>API: Persisted
    
    Note over API: Data ready for Hospital Admin Analytics Dashboard with [DEMO DATA] Badge
```
