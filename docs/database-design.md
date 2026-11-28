# LifeLink – Database Design & Schema Specification

| Specification | Details |
| :--- | :--- |
| **Database Engine** | PostgreSQL 16 Enterprise Grade RDBMS |
| **Spatial Extension** | PostGIS 3.4 (EPSG:4326 - WGS 84 Coordinate Reference System) |
| **Normalization Level**| Third Normal Form (3NF) with Spatial GiST Indexing & Provenance Flags |
| **Document Version** | 1.1.0 (Phase 1 Refinement Deliverable) |
| **Status** | Approved Database Architecture |

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o| USER_PROFILES : "has"
    USERS ||--o{ EMERGENCY_CONTACTS : "registers"
    USERS ||--o{ EMERGENCY_REQUESTS : "initiates (optional)"
    USERS ||--o{ AUDIT_LOGS : "triggers"
    USERS ||--o{ NOTIFICATIONS : "receives"

    HOSPITALS ||--o{ HOSPITAL_DEPARTMENTS : "operates"
    HOSPITALS ||--o{ HOSPITAL_FACILITIES : "possesses"
    HOSPITALS ||--o{ HOSPITAL_BEDS : "manages"
    HOSPITALS ||--o{ DOCTORS : "employs"
    HOSPITALS ||--o{ AMBULANCES : "stations"
    HOSPITALS ||--o{ EMERGENCY_REQUESTS : "receives"
    HOSPITALS ||--o{ ML_DEMAND_PREDICTIONS : "forecasted_for"

    DOCTORS ||--o{ DOCTOR_SCHEDULES : "has"
    DOCTORS ||--o{ EMERGENCY_ASSIGNMENTS : "assigned_to"

    AMBULANCES ||--o{ AMBULANCE_LOCATIONS : "streams"
    AMBULANCES ||--o{ EMERGENCY_ASSIGNMENTS : "dispatched_for"

    EMERGENCY_REQUESTS ||--o{ EMERGENCY_ASSIGNMENTS : "results_in"
    EMERGENCY_REQUESTS ||--o{ NOTIFICATIONS : "generates"

    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        varchar phone_number
        varchar role
        varchar status
        timestamptz created_at
    }

    USER_PROFILES {
        uuid id PK
        uuid user_id FK
        varchar blood_group
        text allergies
        text chronic_conditions
        date date_of_birth
        varchar gender
    }

    EMERGENCY_CONTACTS {
        uuid id PK
        uuid user_id FK
        varchar contact_name
        varchar relationship
        varchar phone_number
        boolean notify_on_sos
    }

    HOSPITALS {
        uuid id PK
        varchar name
        varchar license_number UK
        text address
        geometry location_point
        varchar primary_phone
        varchar emergency_phone
        varchar ed_status
        varchar verification_status
        boolean is_synthetic_data
        timestamptz last_resource_update
    }

    HOSPITAL_BEDS {
        uuid id PK
        uuid hospital_id FK
        integer total_general
        integer available_general
        integer total_icu
        integer available_icu
        integer total_nicu
        integer available_nicu
        integer total_picu
        integer available_picu
        integer total_ventilators
        integer available_ventilators
        timestamptz updated_at
    }

    DOCTORS {
        uuid id PK
        uuid user_id FK
        uuid hospital_id FK
        varchar medical_license_no UK
        varchar specialty
        varchar duty_status
        boolean is_synthetic_data
    }

    AMBULANCES {
        uuid id PK
        uuid hospital_id FK
        uuid operator_user_id FK
        varchar vehicle_number UK
        varchar ambulance_type
        varchar current_status
        varchar tracking_source
        boolean is_synthetic_data
        geometry last_known_point
        timestamptz last_ping_at
    }

    EMERGENCY_REQUESTS {
        uuid id PK
        varchar ticket_number UK
        uuid caller_user_id FK "nullable for guest SOS"
        varchar guest_session_id "for unauthenticated callers"
        varchar caller_phone
        varchar emergency_category
        geometry pickup_point
        text pickup_address
        varchar location_acquisition_mode "GPS or MANUAL_PICKER"
        varchar status
        uuid selected_hospital_id FK
        timestamptz created_at
    }

    EMERGENCY_ASSIGNMENTS {
        uuid id PK
        uuid emergency_request_id FK
        uuid ambulance_id FK
        uuid assigned_doctor_id FK
        varchar tracking_mode "LIVE_GPS or SIMULATED"
        timestamptz dispatch_time
        timestamptz arrival_scene_time
        timestamptz hospital_arrival_time
    }

    AUDIT_LOGS {
        uuid id PK
        uuid actor_id FK
        varchar action
        varchar resource_type
        uuid resource_id
        inet ip_address
        text details
        timestamptz created_at
    }
```

---

## 2. Refined Table DDL & Constraints

### 2.1 Extension Activation
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
```

### 2.2 Hospital Entity with Provenance Flag
```sql
CREATE TYPE hospital_ed_status_enum AS ENUM ('OPEN', 'CRITICAL_CAPACITY', 'ON_DIVERSION');
CREATE TYPE hospital_verify_status_enum AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED');

CREATE TABLE hospitals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(200) NOT NULL,
    license_number VARCHAR(100) UNIQUE NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(20) NOT NULL,
    location_point GEOMETRY(Point, 4326) NOT NULL,
    primary_phone VARCHAR(20) NOT NULL,
    emergency_phone VARCHAR(20) NOT NULL,
    ed_status hospital_ed_status_enum NOT NULL DEFAULT 'OPEN',
    verification_status hospital_verify_status_enum NOT NULL DEFAULT 'PENDING',
    trauma_level INTEGER CHECK (trauma_level BETWEEN 1 AND 3),
    is_synthetic_data BOOLEAN NOT NULL DEFAULT FALSE,
    last_resource_update TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_hospitals_location ON hospitals USING GIST (location_point);
CREATE INDEX idx_hospitals_verification ON hospitals(verification_status, ed_status);
CREATE INDEX idx_hospitals_synthetic ON hospitals(is_synthetic_data);
```

### 2.3 Ambulances Entity with Dual Tracking Source
```sql
CREATE TYPE ambulance_type_enum AS ENUM ('ALS', 'BLS', 'PTS');
CREATE TYPE ambulance_status_enum AS ENUM ('AVAILABLE', 'ASSIGNED', 'BUSY', 'MAINTENANCE');
CREATE TYPE tracking_source_enum AS ENUM ('LIVE_GPS', 'SIMULATED_DEMO_TRACKING');

CREATE TABLE ambulances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hospital_id UUID REFERENCES hospitals(id) ON DELETE SET NULL,
    operator_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    vehicle_number VARCHAR(50) UNIQUE NOT NULL,
    ambulance_type ambulance_type_enum NOT NULL DEFAULT 'BLS',
    current_status ambulance_status_enum NOT NULL DEFAULT 'AVAILABLE',
    tracking_source tracking_source_enum NOT NULL DEFAULT 'LIVE_GPS',
    is_synthetic_data BOOLEAN NOT NULL DEFAULT FALSE,
    last_known_point GEOMETRY(Point, 4326),
    last_ping_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ambulances_location ON ambulances USING GIST (last_known_point);
CREATE INDEX idx_ambulances_status ON ambulances(current_status, ambulance_type);
```

### 2.4 Emergency Requests (Friction-Free & Resilient Location)
```sql
CREATE TYPE emergency_status_enum AS ENUM (
    'INITIATED', 'HOSPITAL_SELECTED', 'AMBULANCE_REQUESTED',
    'DISPATCHED', 'EN_ROUTE', 'AT_SCENE', 'PATIENT_PICKED_UP',
    'HOSPITAL_REACHED', 'COMPLETED', 'CANCELLED'
);

CREATE TYPE loc_acquisition_enum AS ENUM ('BROWSER_GPS', 'MANUAL_MAP_PIN', 'LANDMARK_SEARCH', 'IP_FALLBACK');

CREATE TABLE emergency_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_number VARCHAR(50) UNIQUE NOT NULL,
    caller_user_id UUID REFERENCES users(id) ON DELETE SET NULL, -- Nullable for anonymous callers
    guest_session_id VARCHAR(100), -- Cryptographic nonce for unauthenticated visitors
    caller_phone VARCHAR(20),
    emergency_category VARCHAR(100) NOT NULL,
    pickup_point GEOMETRY(Point, 4326) NOT NULL,
    pickup_address TEXT,
    location_acquisition_mode loc_acquisition_enum NOT NULL DEFAULT 'BROWSER_GPS',
    selected_hospital_id UUID REFERENCES hospitals(id) ON DELETE RESTRICT,
    status emergency_status_enum NOT NULL DEFAULT 'INITIATED',
    patient_vitals JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_emergency_requests_location ON emergency_requests USING GIST (pickup_point);
CREATE INDEX idx_emergency_requests_guest ON emergency_requests(guest_session_id);
CREATE INDEX idx_emergency_requests_status ON emergency_requests(status);
```

### 2.5 Machine Learning Predictions Table
```sql
CREATE TABLE ml_demand_predictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
    forecast_timestamp TIMESTAMPTZ NOT NULL,
    predicted_arrivals_6h NUMERIC(5,2),
    predicted_arrivals_24h NUMERIC(5,2),
    predicted_icu_occupancy_pct NUMERIC(5,2),
    model_version VARCHAR(50) NOT NULL,
    is_synthetic_data BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ml_predictions_hosp ON ml_demand_predictions(hospital_id, forecast_timestamp);
```
