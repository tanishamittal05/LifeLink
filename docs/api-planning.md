# LifeLink – API Planning & Interface Specification

| Specification | Details |
| :--- | :--- |
| **System** | LifeLink Emergency Healthcare & Intelligence Platform |
| **Protocol** | RESTful JSON over HTTPS + Real-Time Authorized WebSockets (WSS) |
| **Base URI** | `http://localhost:5000/api/v1` (Dev) / `https://api.lifelink.org/api/v1` (Prod) |
| **Document Version** | 1.1.0 (Phase 1 Refinement Deliverable) |
| **Status** | Approved API Specification |

---

## 1. Authentication, CSRF & Security Headers

### 1.1 Protected Endpoints
Require the HTTP `Authorization` header containing a valid Bearer token:
```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
```

### 1.2 Cookie-Based Mutating Requests (Anti-CSRF Header)
To defend against Cross-Site Request Forgery on cookie-authenticated requests, all mutating calls (`POST`, `PUT`, `DELETE`, `PATCH`) must include:
```http
X-Requested-With: XMLHttpRequest
```
or
```http
X-CSRF-Token: <CSRF_TOKEN_FROM_COOKIE>
```

### 1.3 Internal Microservice Bridge
Calls from Node.js to Python FastAPI enforce:
```http
X-Internal-Service-Key: <SHARED_HMAC_SECRET>
```

---

## 2. Refined API Endpoint Catalog

### 2.1 Module 1: Authentication & User Management

#### `POST /auth/register`
- **Access Role:** `PUBLIC`
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "SecurePassword123!",
    "full_name": "Rohan Verma",
    "phone_number": "+919876543210",
    "role": "USER"
  }
  ```
- **Responses:** `201 Created` / `400 Bad Request`.

#### `POST /auth/login`
- **Access Role:** `PUBLIC`
- **Request Body:** `{ "email": "...", "password": "..." }`
- **Responses:** `200 OK` (Sets `httpOnly` refresh cookie, returns JSON access token).

---

### 2.2 Module 2 & 4: Emergency Assistance & Smart Hospital Finder

#### `POST /emergencies`
- **Purpose:** Initiates an emergency session. Can be triggered anonymously with zero registration.
- **Access Role:** `PUBLIC / USER`
- **Request Body:**
  ```json
  {
    "guest_session_id": "gst-8f92a10c",
    "caller_phone": "+919876543210",
    "emergency_category": "Cardiac Emergencies",
    "latitude": 28.6139,
    "longitude": 77.2090,
    "pickup_address": "Connaught Place, New Delhi",
    "location_acquisition_mode": "MANUAL_MAP_PIN"
  }
  ```
- **Responses:**
  - `201 Created`:
    ```json
    {
      "success": true,
      "data": {
        "ticket_number": "EMG-20261127-4821",
        "emergency_id": "781a9802-...",
        "category": "Cardiac Emergencies",
        "status": "INITIATED",
        "location_mode": "MANUAL_MAP_PIN",
        "createdAt": "2026-11-27T17:35:00.000Z"
      }
    }
    ```

#### `POST /hospitals/rank`
- **Purpose:** Executes the Two-Stage Ranking Algorithm, handles stale data penalty, and queries OSRM with automatic Haversine fallback.
- **Access Role:** `PUBLIC / USER`
- **Request Body:**
  ```json
  {
    "emergency_category": "Cardiac Emergencies",
    "latitude": 28.6139,
    "longitude": 77.2090,
    "max_distance_km": 30
  }
  ```
- **Responses:**
  - `200 OK`:
    ```json
    {
      "success": true,
      "data": {
        "routing_mode": "OSRM_REAL_ROAD_NETWORK",
        "ranked_hospitals": [
          {
            "hospital_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
            "name": "Apollo Heart & Trauma Institute",
            "suitability_score": 94.2,
            "driving_distance_km": 6.4,
            "estimated_driving_time_min": 14,
            "ed_status": "OPEN",
            "available_icu_beds": 3,
            "available_emergency_beds": 8,
            "specialists_on_duty": 2,
            "is_synthetic_data": true,
            "stale_data_warning": false,
            "data_age_hours": 0.4,
            "last_updated_at": "2026-11-27T17:15:00.000Z",
            "reasons": [
              "Stage 1 Verified: Operational Emergency Dept & Cardiology",
              "24/7 Cath Lab Verified Active",
              "2 On-Duty Interventional Cardiologists",
              "Fresh Telemetry (Updated 24 mins ago)"
            ],
            "score_breakdown": {
              "emergency_capability": 95.0,
              "department_match": 100.0,
              "doctor_availability": 90.0,
              "bed_availability": 88.0,
              "distance_travel_time": 92.5,
              "ambulance_availability": 85.0
            }
          }
        ]
      }
    }
    ```

---

### 2.3 Module 6: Ambulance Management & Dual-Mode Telemetry

#### `POST /ambulances/:id/telemetry`
- **Purpose:** Ingests live telemetry from driver device or vehicle hardware.
- **Access Role:** `AMBULANCE_OPERATOR`
- **Request Body:**
  ```json
  {
    "latitude": 28.6210,
    "longitude": 77.2150,
    "speed_kmh": 45.2,
    "heading_deg": 182.4,
    "tracking_source": "LIVE_GPS"
  }
  ```

#### `POST /ambulances/:id/simulate`
- **Purpose:** Initiates automated simulation engine for capstone demonstration.
- **Access Role:** `AMBULANCE_OPERATOR / SUPER_ADMIN`
- **Request Body:**
  ```json
  {
    "emergency_request_id": "781a9802-...",
    "speed_multiplier": 1.0,
    "interval_seconds": 3
  }
  ```

---

### 2.4 Module 7: AI Emergency Assistant (Strictly Non-Diagnostic)

#### `POST /ai/chat`
- **Purpose:** Safe first-aid triage assistant with zero diagnosis and immediate escalation.
- **Access Role:** `PUBLIC / USER`
- **Request Body:**
  ```json
  {
    "conversation_id": "conv-3918a",
    "message": "Patient is having severe chest tightness and left arm numbness."
  }
  ```
- **Responses:**
  - `200 OK`:
    ```json
    {
      "success": true,
      "data": {
        "urgency_level": "CRITICAL",
        "red_flag_detected": true,
        "suggested_category": "Cardiac Emergencies",
        "immediate_action_required": true,
        "disclaimer": "LifeLink AI provides first-aid guidance only and does not diagnose diseases or prescribe medication.",
        "first_aid_guidance": [
          "Call 108 or 112 immediately.",
          "Keep the patient resting in a half-sitting position.",
          "Loosen tight clothing around the neck and chest."
        ],
        "trigger_sos_modal": true
      }
    }
    ```

---

### 2.5 Module 8: Machine Learning & Analytics

#### `GET /analytics/hospitals/:id/demand-forecast`
- **Access Role:** `HOSPITAL_ADMIN / SUPER_ADMIN`
- **Responses:**
  - `200 OK`: Returns 24h predictions with `is_synthetic_data: true` provenance flag and evaluation metrics (`mae`, `rmse`, `r2`).
