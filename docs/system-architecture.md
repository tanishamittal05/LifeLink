# LifeLink – System Architecture Document (SAD)

| Specification | Details |
| :--- | :--- |
| **System** | LifeLink Emergency Healthcare & Intelligence Platform |
| **Architecture Style** | Modular Multi-Tier Distributed Service Architecture |
| **Document Version** | 1.1.0 (Phase 1 Refinement Deliverable) |
| **Status** | Approved Technical Architecture |

---

## 1. Architectural Philosophy & Overview

LifeLink adopts a decoupled, multi-tier distributed service architecture designed specifically to balance high-throughput transactional consistency, ultra-low latency spatial ranking, real-time bidirectional telemetry streaming, and computationally intensive machine learning inference.

The system is partitioned into five primary tiers:
1. **Client Presentation Tier (React.js SPA with Tailwind & Leaflet)**
2. **API Orchestration & Real-Time Tier (Node.js & Express.js with Socket.IO)**
3. **AI & Machine Learning Intelligence Microservice (Python & FastAPI)**
4. **Relational & Spatial Persistence Tier (PostgreSQL 16 with PostGIS 3.4)**
5. **Configurable External Cartography & Telemetry Services (OpenStreetMap & OSRM Engine with Geodesic Fallback)**

---

## 2. Overall System Architecture Diagram

```mermaid
graph TD
    subgraph Client_Tier [Client Presentation Layer - React 18 SPA]
        UI_User[Citizen / Bystander Mobile View - Zero Reg SOS]
        UI_Hospital[Hospital Admin Command Center]
        UI_Doctor[Doctor Clinical Dashboard]
        UI_Ambulance[Ambulance Operator Telemetry View - Live/Simulated]
        UI_SuperAdmin[Super Admin Control Console]
    end

    subgraph Gateway_Tier [Reverse Proxy & Edge Ingress]
        Nginx[Nginx Reverse Proxy / Load Balancer]
        SSL[TLS 1.3 Termination]
        CSRF_Check[CSRF Token Verification for Cookies]
    end

    subgraph Main_Backend [Primary Application Tier - Node.js & Express]
        API_Gateway[Express REST API Router]
        Auth_MW[JWT & RBAC Middleware]
        Rate_Limiter[Express Rate Limiter]
        Ranking_Engine[Two-Stage Hospital Ranking Engine + Stale Data Penalty]
        Dispatch_Service[Ambulance Dispatch Controller - Live & Sim Engine]
        Socket_Server[Authorized Socket.IO Hub with Handshake Verification]
        Audit_Logger[Audit & Activity Logger]
    end

    subgraph AI_ML_Tier [AI & Analytics Microservice - Python FastAPI]
        FastAPI_Core[FastAPI High-Performance Engine]
        AI_Triage[Non-Diagnostic Emergency NLP & Instant Escalator]
        FirstAid_Engine[Deterministic First-Aid Rule Engine]
        ML_Demand[Random Forest / XGBoost Demand Forecaster]
        ML_Occupancy[Bed & ICU Saturation Predictor]
        Synthetic_Flag[Synthetic Data Origin Classifier]
    end

    subgraph Persistence_Tier [Database Layer - PostgreSQL 16 + PostGIS]
        PG_Core[(PostgreSQL Relational DB)]
        PostGIS_Ext[(PostGIS Spatial Extension - GiST Indexes)]
        PG_Pool[pg Connection Pooler]
        DB_Synthetic[(is_synthetic_data Boolean Isolation)]
    end

    subgraph External_Services [Configurable Geospatial Services]
        OSM_Tiles[OpenStreetMap Cartographic Tile Servers]
        OSRM_Routing[Configurable OSRM Engine: OSRM_BASE_URL]
        Geo_Fallback[Haversine Geodesic Distance Fallback * 1.41]
    end

    %% Client to Ingress
    UI_User -->|HTTPS / WSS| Nginx
    UI_Hospital -->|HTTPS / WSS| Nginx
    UI_Doctor -->|HTTPS / WSS| Nginx
    UI_Ambulance -->|HTTPS / WSS| Nginx
    UI_SuperAdmin -->|HTTPS / WSS| Nginx

    Nginx --> SSL
    SSL --> CSRF_Check
    CSRF_Check --> API_Gateway
    CSRF_Check --> Socket_Server

    %% Main Backend Internals
    API_Gateway --> Rate_Limiter
    Rate_Limiter --> Auth_MW
    Auth_MW --> Ranking_Engine
    Auth_MW --> Dispatch_Service
    Auth_MW --> Audit_Logger

    %% Backend to Database
    Ranking_Engine -->|Spatial SQL Queries| PG_Pool
    Dispatch_Service -->|Relational CRUD| PG_Pool
    Audit_Logger -->|Audit Log Insertion| PG_Pool
    PG_Pool --> PG_Core
    PG_Pool --> PostGIS_Ext
    PG_Pool --> DB_Synthetic

    %% Backend to Python FastAPI
    API_Gateway -->|Internal HTTP REST / HMAC Auth| FastAPI_Core
    FastAPI_Core --> AI_Triage
    FastAPI_Core --> FirstAid_Engine
    FastAPI_Core --> ML_Demand
    FastAPI_Core --> ML_Occupancy
    FastAPI_Core --> Synthetic_Flag

    %% Routing Engine with Circuit Breaker Fallback
    Ranking_Engine -->|Try Configured Route| OSRM_Routing
    OSRM_Routing -.->|Timeout > 800ms or 5xx| Geo_Fallback
    Geo_Fallback -.->|Fallback Travel Time Result| Ranking_Engine
    Dispatch_Service -->|Routing Matrix| OSRM_Routing

    UI_User -.->|Map Tiles Vector Rendering| OSM_Tiles
    UI_Ambulance -.->|Map Tiles Vector Rendering| OSM_Tiles
```

---

## 3. Tier-by-Tier Component Specifications

### 3.1 Tier 1: Client Presentation Layer
- **Core Technology:** React 18, Vite, Tailwind CSS.
- **Zero-Friction Emergency Access:** The application boots directly to the SOS interface without prompting for credentials. If GPS is blocked or denied, an interactive location picker and quick landmark buttons immediately activate.
- **Dual-Mode Ambulance Visualizer:** Renders real-time vehicle movement whether sourced from hardware GPS or the simulated demo engine, with explicit badge labels (`LIVE_GPS` vs `SIMULATED_DEMO_TRACKING`).
- **Safety-First AI Chatbot Interface:** Sticky top banner providing 1-tap SOS trigger, immediate modal escalation upon detecting red-flag symptoms, and visible non-diagnostic disclaimers.

### 3.2 Tier 2: Primary Application Tier (Node.js & Express)
- **Authentication & CSRF Protection:** Access tokens delivered in JSON headers; refresh tokens stored in `httpOnly`, `Secure`, `SameSite=Strict` cookies. Mutating API endpoints require custom header verification (`X-CSRF-Token` or `X-Requested-With`) to defeat CSRF.
- **Authorized Socket.IO Hub:** Handshake middleware validates JWT tokens or transient guest session tokens. Room authorization guards prevent unauthorized listeners from intercepting emergency channels.
- **Two-Stage Ranking Coordinator:** Coordinates PostGIS spatial queries, OSRM road travel calculations, stale-data penalty application, and fallback heuristics.

### 3.3 Tier 3: AI & Machine Learning Microservice (Python FastAPI)
- **Role:** Handles computational NLP triage and machine learning models in an isolated async service.
- **Zero-Delay Safety Protocol:** Intercepts critical symptoms within 1 interaction turn and emits an immediate escalation trigger without conversational delay.
- **Demarcated Synthetic Data:** Models trained on prototype data are explicitly tagged with `DATA_ORIGIN: SYNTHETIC_SIMULATION_DATASET`.

### 3.4 Tier 4: Database Layer (PostgreSQL + PostGIS)
- PostgreSQL 16 with PostGIS 3.4.
- Spatial index optimization via GiST on `location_point` and `last_known_point`.
- Explicit schema columns for data provenance: `is_synthetic_data BOOLEAN DEFAULT FALSE`.

### 3.5 Tier 5: Configurable Routing with Automatic Geodesic Fallback
- Configurable environment variable: `OSRM_BASE_URL` (points to local Docker OSRM or public cluster).
- **Circuit Breaker Fallback:** If OSRM takes $\ge 800\text{ms}$ or fails:
  - System executes Haversine Great-Circle Geodesic Distance multiplied by an urban tortuosity factor ($1.41$).
  - Estimates travel time at an urban average speed of $30\text{ km/h}$.
  - System returns `routing_mode: "HAVERSINE_FALLBACK"` so the UI can notify the user that travel times are estimates.

---

## 4. Interservice Protocols & Authorized Socket.IO Security

```mermaid
sequenceDiagram
    autonumber
    actor Client as React Client (Caller / Operator)
    participant Socket as Socket.IO Hub (Node.js)
    participant Auth as Auth & Room Validator
    participant DB as PostgreSQL Database

    Note over Client,Socket: Handshake & Connection Phase
    Client->>Socket: Connect Handshake { auth: { token: JWT / guestSessionId } }
    Socket->>Auth: Verify JWT Signature or Guest Session Nonce
    alt Handshake Valid
        Auth-->>Socket: Handshake Accepted (Client Connected)
    else Invalid Credentials
        Auth-->>Socket: Connection Rejected (401 Unauthorized)
    end

    Note over Client,Socket: Room Subscription & Authorization Check
    Client->>Socket: Emit 'join_room' { room: 'emergency_EMG-20261127-1048' }
    Socket->>Auth: Validate Room Permissions(user, room_name)
    Auth->>DB: Check: Is user the caller, the assigned driver, or receiving hospital?
    alt Authorized
        DB-->>Auth: Permission Verified
        Auth-->>Socket: Add Socket to Room
        Socket-->>Client: 'room_joined_success'
    else Unauthorized
        DB-->>Auth: Permission Denied
        Auth-->>Socket: Abort Join
        Socket-->>Client: 'error' { code: 'FORBIDDEN_ROOM_ACCESS' }
    end
```

---

## 5. Fault Tolerance & Fallback Matrix

| Subsystem Failure | Failure Impact | Automatic Containment & Fallback Strategy |
| :--- | :--- | :--- |
| **Browser GPS Denied / Unavailable** | Cannot auto-detect coordinates | Instantly opens interactive map pin placement and text landmark search; emergency workflow continues without interruption. |
| **OSRM Routing Engine Unreachable** | Driving time unavailable | Backend times out at 800ms and switches to **Haversine Geodesic Distance $\times 1.41$**; returns `routing_mode: HAVERSINE_FALLBACK`. |
| **Hospital Telemetry Stale ($>2\text{h}$)** | Resource counts may be inaccurate | Stage 2 formula applies automatic progressive penalty (15% to 30% reduction); UI displays visible `STALE_TELEMETRY` warning badge. |
| **Python FastAPI Microservice Down** | AI triage & ML graphs offline | Node.js backend serves static rule-based first-aid emergency cards; core emergency SOS, hospital ranking, and ambulance dispatch function normally. |
| **Ambulance Hardware GPS Offline** | Real-world telemetry lost | Operator dashboard falls back to simulated demo progression or manual milestone progression buttons. |
