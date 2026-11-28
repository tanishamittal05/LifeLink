# LifeLink – Complete API Specification & WebSocket Reference (Phase 3)
**Smart Emergency Healthcare Assistance & Hospital Intelligence Platform**
*Version: 1.0.0 | Environment: In-Memory Datastore / Development Seed*

---

## 1. Architectural Overview

LifeLink provides an emergency response and hospital intelligence API backend built with **Node.js/Express** (`http://localhost:5000/api/v1`), supported by an **AI Intelligence Microservice** built with **FastAPI/Python** (`http://localhost:8000/api/v1` or reverse-proxied via Express `/api/v1/ai`).

### Base URLs
- **Core Platform API (Node.js/Express):** `http://localhost:5000/api/v1`
- **Real-Time WebSocket Engine (Socket.IO):** `ws://localhost:5000` / `http://localhost:5000/socket.io/`
- **AI Intelligence Microservice (FastAPI direct):** `http://localhost:8000/api/v1`

### Security Headers & Anti-CSRF
- `X-Requested-With: XMLHttpRequest` required on mutating requests to defend against cross-site request forgery.
- `Authorization: Bearer <JWT_TOKEN>` for authenticated role-protected routes.
- Helmet security headers (Content Security Policy, XSS filtering, frameguard).

### Global Standard Response Formats

#### Success Response Envelope (HTTP 200, 201)
```json
{
  "success": true,
  "message": "Resource retrieved or operation completed successfully.",
  "data": { ... }
}
```

#### Error Response Envelope (HTTP 400, 401, 403, 404, 429, 500)
```json
{
  "success": false,
  "message": "Human readable explanation of the failure.",
  "error": {
    "code": "ERROR_CODE_IDENTIFIER",
    "details": null
  }
}
```

### Standard HTTP Status Codes
| Code | Identifier | Description |
|---|---|---|
| `200` | OK | Request succeeded. Response body contains payload in `data`. |
| `201` | Created | Resource successfully created (e.g. emergency incident, user account). |
| `400` | BAD_REQUEST | Missing parameters, validation failure, or illegal state transition. |
| `401` | UNAUTHORIZED | Token missing, invalid, expired, or revoked. |
| `403` | FORBIDDEN | Authenticated user lacks required RBAC role or resource ownership. |
| `404` | NOT_FOUND | Target resource, ticket number, or route does not exist. |
| `429` | TOO_MANY_REQUESTS | Rate limit exceeded (global IP limit or SOS burst limiter). |
| `500` | SERVER_ERROR | Internal system fault; sensitive stack trace suppressed in production. |

---

## 2. Core REST Endpoint Reference

### Module 1: Foundation & System Health
#### `GET /api/v1/health`
- **Auth:** Public.
- **Description:** Returns server operational telemetry, uptime, Node environment, and current in-memory store counts.
- **Response `200`:**
```json
{
  "success": true,
  "message": "LifeLink API service is operational",
  "data": {
    "status": "ONLINE",
    "timestamp": "2026-11-27T16:00:00.000Z",
    "uptimeSeconds": 142.3,
    "environment": "development",
    "inMemoryStore": {
      "usersCount": 5,
      "hospitalsCount": 10,
      "ambulancesCount": 5,
      "doctorsCount": 10,
      "emergenciesCount": 0,
      "note": "In-memory data resets on server restart"
    }
  }
}
```

---

### Module 2: Authentication & User Accounts

#### `POST /api/v1/auth/login`
- **Auth:** Public.
- **Body:**
```json
{
  "email": "citizen.rohan@lifelink.org",
  "password": "LifeLink@2026!"
}
```
- **Response `200`:** Returns JWT bearer token and user profile.
- **Response `401`:** Invalid credentials or account suspended.

#### `POST /api/v1/auth/register`
- **Auth:** Public.
- **Body:**
```json
{
  "email": "user@example.com",
  "password": "StrongPassword123!",
  "fullName": "Pooja Sen",
  "phone": "+91-98765-43210",
  "medicalProfile": {
    "bloodGroup": "B+",
    "allergies": ["Penicillin"],
    "chronicConditions": []
  }
}
```
- **Response `201`:** Account created with `USER` role.

#### `GET /api/v1/auth/me`
- **Auth:** Bearer Token (`USER`, `HOSPITAL_ADMIN`, `DOCTOR`, `AMBULANCE_OPERATOR`, `SUPER_ADMIN`).
- **Response `200`:** Full profile of the currently authenticated user.

#### `POST /api/v1/auth/logout`
- **Auth:** Bearer Token.
- **Description:** Revokes current JWT token; adds it to the token revocation store.
- **Response `200`:** `{ "success": true, "message": "Successfully logged out. Token revoked." }`

---

### Module 3: Emergency Assistance & Public SOS

#### `POST /api/v1/emergencies`
- **Auth:** Public (optional auth; guest callers supported with zero registration).
- **Rate Limit:** Dedicated `sosLimiter` (10 requests per 15 minutes per IP).
- **Body:**
```json
{
  "callerPhone": "+91-98765-43210",
  "callerName": "Aarav Sharma",
  "type": "CARDIAC",
  "severity": "CRITICAL",
  "location": {
    "address": "Connaught Place, New Delhi",
    "lat": 28.6328,
    "lon": 77.2197,
    "acquisitionMode": "BROWSER_GPS"
  },
  "patientDetails": {
    "name": "Self",
    "age": 45,
    "symptoms": "Crushing chest pain radiating to left shoulder"
  }
}
```
*Note: If GPS is denied or unavailable, `lat` and `lon` can be omitted, resulting in `acquisitionMode: "LANDMARK_TEXT"` or `"UNKNOWN"` with `hasCoordinates: false`.*
- **Response `201`:** Returns incident record with unique `ticketNumber` (e.g. `EMG-20261127-4821`). For anonymous callers (`userId: null`), returns a cryptographically secure `guestAccessToken` required for real-time WebSocket room subscriptions.

#### `GET /api/v1/emergencies/:idOrTicketNumber`
- **Auth:** Public.
- **Description:** Fetches active or historical incident by ID or ticket number.
- **Response `200`:** Emergency details with assigned hospital, ambulance telemetry, and current lifecycle status.
- **Response `404`:** Emergency ticket not found.

#### `POST /api/v1/emergencies/:id/select-hospital`
- **Auth:** Public / Optional Auth.
- **Body:** `{ "hospitalId": "hosp-001" }`
- **Response `200`:** Updates incident status to `HOSPITAL_SELECTED` and attaches hospital metadata.

#### `POST /api/v1/emergencies/:id/request-ambulance`
- **Auth:** Public / Optional Auth.
- **Body:** `{ "ambulanceType": "ALS" }`
- **Response `200`:** Auto-allocates nearest available ambulance, generates route waypoints, and updates status to `DISPATCHED`.

#### `PATCH /api/v1/emergencies/:id/status`
- **Auth:** Optional Auth / Role Protected.
- **Body:** `{ "status": "ON_THE_WAY" }`
- **Permitted Lifecycle States:** `INITIATED`, `HOSPITAL_SELECTED`, `AMBULANCE_REQUESTED`, `DISPATCHED`, `ON_THE_WAY`, `AT_SCENE`, `PATIENT_PICKED_UP`, `HOSPITAL_REACHED`, `COMPLETED`, `CANCELLED`.
- **Response `200`:** Updated incident.

#### `POST /api/v1/emergencies/:id/cancel`
- **Auth:** Optional Auth.
- **Body:** `{ "reason": "Patient stable; transport no longer required." }`
- **Response `200`:** Sets status to `CANCELLED` and frees any assigned ambulance.

#### `GET /api/v1/emergencies`
- **Auth:** Bearer Token (`SUPER_ADMIN`, `HOSPITAL_ADMIN`, `DOCTOR`, `AMBULANCE_OPERATOR`, `USER`).
- **Response `200`:** Paginated/filtered incident list scoped to the requesting user's role.

---

### Module 4: Hospitals & Two-Stage MCDA Ranking

#### `GET /api/v1/hospitals`
- **Auth:** Public.
- **Query Params:** `search`, `city`, `ed_status`, `type`
- **Response `200`:** List of hospital records.

#### `GET /api/v1/hospitals/:id`
- **Auth:** Public.
- **Response `200`:** Complete institutional record including active bed inventory, specialties, and doctor roster.

#### `GET /api/v1/hospitals/ranked`
- **Auth:** Public.
- **Query Params:**
  - `lat` (number, required)
  - `lon` (number, required)
  - `categoryId` (string, optional, e.g. `cardiac`, `trauma`, `stroke`, `burns`)
- **Ranking Engine Specification:**
  - **Stage 1 (Hard Eligibility):**
    - `verification_status === 'VERIFIED'`
    - `ed_status === 'OPEN'`
    - Relevant specialty operational (e.g. `Cardiology` for `cardiac`)
    - Relevant critical facility active (e.g. `Cath Lab` for `cardiac`, `Trauma OT` for `trauma`)
  - **Partitioning:** Ineligible hospitals are strictly excluded from `eligibleHospitals` and placed in `excludedHospitals` with explicit `eliminationReasons`.
  - **Stage 2 (MCDA Scoring):**
    - Emergency Capability: 20%
    - Department/Facility Match: 25%
    - Doctor Availability: 15% (unreported/unknown scores 0)
    - Bed/ICU Availability: 15% (unreported/unknown scores 0)
    - Distance/Travel Time: 15% (decay curve over Haversine/OSRM distance)
    - Ambulance Availability: 10% (unreported/unknown scores 0)
    - Telemetry Stale Decay: 0.85 multiplier if `last_resource_update` is older than 2 hours.
- **Response `200`:**
```json
{
  "success": true,
  "message": "Hospitals evaluated and ranked successfully",
  "data": {
    "categoryEvaluated": "cardiac",
    "totalEvaluated": 10,
    "eligibleCount": 6,
    "excludedCount": 4,
    "eligibleHospitals": [
      {
        "id": "hosp-001",
        "name": "AIIMS - All India Institute of Medical Sciences",
        "totalScore": 92.4,
        "distanceKm": 4.2,
        "isStale": false,
        "confirmedResourceAvailability": {
          "isIcuConfirmed": true,
          "isDoctorConfirmed": true,
          "isAmbulanceConfirmed": true
        }
      }
    ],
    "excludedHospitals": [
      {
        "id": "hosp-009",
        "name": "Metro Emergency Clinic",
        "eliminationReasons": ["Emergency Department is currently marked CLOSED (Diversion)."]
      }
    ]
  }
}
```

#### `POST /api/v1/hospitals/compare`
- **Auth:** Public.
- **Body:** `{ "hospitalIds": ["hosp-001", "hosp-002", "hosp-004"] }`
- **Response `200`:** Side-by-side array of hospital objects for comparative analysis.

#### `PATCH /api/v1/hospitals/:id/beds`
- **Auth:** Bearer Token (`HOSPITAL_ADMIN`, `SUPER_ADMIN`).
- **Body:** `{ "availableIcu": 8, "availableGeneral": 24, "ventilatorsTotal": 12 }`
- **Response `200`:** Updated bed inventory; resets stale data decay timestamp.

#### `PATCH /api/v1/hospitals/:id/ed-status`
- **Auth:** Bearer Token (`HOSPITAL_ADMIN`, `SUPER_ADMIN`).
- **Body:** `{ "ed_status": "OPEN" }` (or `CLOSED`, `DIVERTING`)
- **Response `200`:** Updated emergency department status.

#### `PATCH /api/v1/hospitals/:id/verification`
- **Auth:** Bearer Token (`SUPER_ADMIN`).
- **Body:** `{ "verification_status": "VERIFIED" }` (or `REJECTED`, `PENDING_REVIEW`)
- **Response `200`:** Updated hospital verification status.

---

### Module 5: Doctors & On-Call Roster

#### `GET /api/v1/doctors`
- **Auth:** Public.
- **Response `200`:** List of doctors with specialties and duty status.

#### `GET /api/v1/doctors/hospital/:hospitalId`
- **Auth:** Public.
- **Response `200`:** Doctors assigned to a specific hospital.

#### `PATCH /api/v1/doctors/:id/duty-status`
- **Auth:** Bearer Token (`DOCTOR`, `HOSPITAL_ADMIN`, `SUPER_ADMIN`).
- **Body:** `{ "isOnDuty": true }`
- **Response `200`:** Updated doctor on-duty status.

---

### Module 6: Ambulances & Simulated Fleet Telemetry

#### `GET /api/v1/ambulances`
- **Auth:** Public.
- **Response `200`:** Fleet of ambulances with location, type, and operational status.

#### `GET /api/v1/ambulances/:id`
- **Auth:** Public.
- **Response `200`:** Single ambulance telemetry record.

#### `PATCH /api/v1/ambulances/:id/status`
- **Auth:** Bearer Token (`AMBULANCE_OPERATOR`, `HOSPITAL_ADMIN`, `SUPER_ADMIN`).
- **Body:** `{ "currentStatus": "ON_THE_WAY" }`
- **Response `200`:** Updated ambulance status.

#### `POST /api/v1/ambulances/:id/dispatch`
- **Auth:** Bearer Token (`AMBULANCE_OPERATOR`, `HOSPITAL_ADMIN`, `SUPER_ADMIN`).
- **Body:** `{ "emergencyId": "emg-001" }`
- **Response `200`:** Assigns ambulance to emergency incident.

#### `POST /api/v1/ambulances/:id/simulate-step`
- **Auth:** Public / Optional Auth.
- **Description:** Advances simulated GPS movement along predefined route waypoints for demonstration tracking.
- **Response `200`:** Updated coordinates, remaining minutes, and current trip progress percentage.

---

### Module 7: Role-Protected Dashboards

All dashboard endpoints require `Authorization: Bearer <JWT_TOKEN>`.

| Route | Authorized Roles | Content |
|---|---|---|
| `GET /api/v1/dashboard/user` | `USER`, `SUPER_ADMIN` | Personal emergency history, medical profile summary, nearest hospital recommendations. |
| `GET /api/v1/dashboard/hospital-admin` | `HOSPITAL_ADMIN`, `SUPER_ADMIN` | Hospital ED status, bed occupancy %, on-duty doctors count, incoming emergency incidents. |
| `GET /api/v1/dashboard/doctor` | `DOCTOR`, `SUPER_ADMIN` | Doctor shift status, hospital ICU load, pending assigned emergency cases. |
| `GET /api/v1/dashboard/ambulance-operator` | `AMBULANCE_OPERATOR`, `SUPER_ADMIN` | Active vehicle status, current dispatch mission, turn-by-turn ETA, patient pickup status. |
| `GET /api/v1/dashboard/super-admin` | `SUPER_ADMIN` | Platform-wide KPIs: active emergencies, total verified hospitals, fleet status, recent audit logs. |

---

### Module 8: Audit Logs (Super Admin)

#### `GET /api/v1/audit-logs`
- **Auth:** Bearer Token (`SUPER_ADMIN`).
- **Query Params:** `action`, `userId`, `resourceType`, `limit` (default: 50).
- **Response `200`:** Chronological security and clinical audit trails.

---

### Module 9: AI Intelligence Microservice

#### `POST /api/v1/ai/triage` (Gateway) / `POST :8000/api/v1/triage` (FastAPI Direct)
- **Auth:** Public / Optional Auth.
- **Body:**
```json
{
  "symptoms": "Sudden severe chest pain radiating to neck, breathlessness, profuse sweating",
  "duration": "15 minutes"
}
```
- **Response `200`:**
```json
{
  "success": true,
  "message": "AI triage evaluation completed",
  "data": {
    "urgency": "CRITICAL",
    "redFlagDetected": true,
    "suggestedCategory": "Cardiac Emergencies",
    "categoryId": "cardiac",
    "safeGuidance": [
      "Keep patient resting in a seated position.",
      "Loosen tight clothing around chest and neck.",
      "Do NOT administer oral medications unless prescribed by a cardiologist."
    ],
    "disclaimer": "LifeLink AI provides first-aid guidance only and does NOT diagnose diseases or prescribe medication.",
    "triggerImmediateSos": true
  }
}
```

#### `GET /api/v1/ai/forecast/beds?hours=24` (Gateway)
- **Auth:** Public / Optional Auth.
- **Response `200`:** Linear extrapolation and historical trend forecast of bed occupancy over the specified horizon.

---

## 3. Real-Time WebSocket Reference (Socket.IO)

The platform operates real-time WebSocket channels managed by `src/socket/socketManager.js`.

### Handshake Authentication
Clients connect via Socket.IO:
```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'eyJhbGci...' }, // Optional for public SOS tracking
  transports: ['websocket'],
});
```
- If a token is provided and has been revoked via `tokenRevocationRepository`, the connection is immediately rejected: `Authentication failed: Token is revoked.`

### Room Subscription Events & RBAC Authorization Rules

| Room Name | Join Event | Allowed Callers | Rejection Behavior |
|---|---|---|---|
| `emergency_<id>` | `join_emergency` (`{ emergencyId, ticketNumber, guestAccessToken }`) | 1. `SUPER_ADMIN`<br>2. `HOSPITAL_ADMIN` of assigned hospital<br>3. `DOCTOR` assigned to incident<br>4. `AMBULANCE_OPERATOR` assigned to incident<br>5. Registered `USER` who created incident<br>6. Anonymous Guest with valid, cryptographically secure `guestAccessToken` matching this incident | Emits `error`: `{ code: 'UNAUTHORIZED' }` (missing token), `{ code: 'INVALID_TOKEN' }` (tampered token), `{ code: 'TOKEN_EXPIRED' }` (expired token), or `{ code: 'FORBIDDEN' }` (unauthorized user or token from another incident). |
| `hospital_<id>` | `join_hospital` (`{ hospitalId }`) | 1. `SUPER_ADMIN`<br>2. `HOSPITAL_ADMIN` or `DOCTOR` assigned to that `hospitalId` | Emits `error`: `{ code: 'UNAUTHORIZED' }` or `{ code: 'FORBIDDEN' }` |
| `ambulance_<id>` | `join_ambulance` (`{ ambulanceId }`) | 1. `SUPER_ADMIN`<br>2. `HOSPITAL_ADMIN` of ambulance's hospital<br>3. Assigned `AMBULANCE_OPERATOR` | Emits `error`: `{ code: 'FORBIDDEN' }` |
| `admin_feed` | `join_admin_feed` | Strictly `SUPER_ADMIN` | Emits `error`: `{ code: 'FORBIDDEN' }` |

### Server-Emitted Broadcast Events

| Event Name | Target Room | Payload | Trigger Condition |
|---|---|---|---|
| `emergency_created` | `emergency_<id>`, `admin_feed` | Full emergency object | When new SOS incident is initiated |
| `emergency_status_updated` | `emergency_<id>`, `hospital_<id>`, `admin_feed` | Updated emergency object | Lifecycle status transitions (e.g. `ON_THE_WAY`, `COMPLETED`) |
| `ambulance_telemetry_updated` | `emergency_<id>`, `ambulance_<id>` | Coordinates, speed, heading, ETA | When simulated or live ambulance step progresses |
| `ambulance_arrived` | `emergency_<id>` | `{ ambulanceId, status: 'AT_SCENE' }` | When ambulance reaches scene or hospital |
| `hospital_beds_updated` | `hospital_<id>`, `admin_feed` | `{ hospitalId, beds, updatedAt }` | When hospital admin updates bed telemetry |
| `hospital_ed_status_updated` | `hospital_<id>`, `admin_feed` | `{ hospitalId, ed_status, updatedAt }` | When emergency department status toggles |
| `hospital_verification_updated`| `hospital_<id>`, `admin_feed` | `{ hospitalId, verification_status }` | When super admin verifies or suspends hospital |
| `doctor_duty_updated` | `hospital_<id>` | `{ doctorId, isOnDuty, updatedAt }` | When doctor shift changes |
