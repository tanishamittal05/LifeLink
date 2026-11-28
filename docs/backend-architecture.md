# LifeLink – Backend Architecture Document (BAD)

| Specification | Details |
| :--- | :--- |
| **System** | LifeLink Emergency Healthcare & Intelligence Platform |
| **Primary Backend** | Node.js 20 LTS, Express.js, Socket.IO |
| **AI/ML Microservice** | Python 3.11, FastAPI, Uvicorn |
| **Document Version** | 1.1.0 (Phase 1 Refinement Deliverable) |
| **Status** | Approved Specification |

---

## 1. Backend Structural Overview

LifeLink separates its server-side execution into two distinct runtime services:
1. **Primary Node.js & Express Application Service:** Orchestrates authentication, CSRF validation, business transactions, PostGIS spatial queries, configurable OSRM routing with geodesic fallback, dual-mode ambulance tracking, and authorized Socket.IO rooms.
2. **Python FastAPI Intelligence Microservice:** Handles computationally heavy machine learning inference (Random Forest, Linear Regression, XGBoost) and safe NLP emergency triage without blocking the Node.js event loop.

---

## 2. Directory Structure & Key Files

```
lifelink-backend/
├── package.json
├── .env.example
├── server.js                     # HTTP & Socket.IO server bootstrap
├── src/
│   ├── app.js                    # Express app configuration & middleware mount
│   ├── config/
│   │   ├── database.js           # pg connection pooler & PostGIS
│   │   ├── env.js                # Environment variable validator (OSRM_BASE_URL, etc.)
│   │   ├── constants.js          # Enums (TrackingModes, Roles, Categories)
│   │   └── osrm.js               # Configurable OSRM client
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT verification & claims extraction
│   │   ├── csrfMiddleware.js     # Anti-CSRF verification for cookie requests
│   │   ├── roleMiddleware.js     # RBAC role authorization check
│   │   ├── rateLimiter.js        # express-rate-limit configuration
│   │   ├── validationMiddleware.js # Joi schema validator
│   │   └── errorMiddleware.js    # Global centralized error handler
│   ├── routes/
│   │   ├── index.js              # Aggregated API router (/api/v1)
│   │   ├── authRoutes.js
│   │   ├── emergencyRoutes.js    # Public zero-reg SOS endpoints
│   │   ├── hospitalRoutes.js     # Ranking & details
│   │   ├── bedRoutes.js
│   │   ├── doctorRoutes.js
│   │   ├── ambulanceRoutes.js    # Live telemetry & simulation endpoints
│   │   ├── aiRoutes.js           # Bridge to FastAPI with disclaimer wrapper
│   │   ├── analyticsRoutes.js    # Bridge to FastAPI ML forecaster
│   │   ├── adminRoutes.js
│   │   └── helplineRoutes.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── emergencyController.js
│   │   ├── hospitalController.js
│   │   ├── bedController.js
│   │   ├── doctorController.js
│   │   ├── ambulanceController.js
│   │   ├── aiController.js
│   │   ├── analyticsController.js
│   │   └── adminController.js
│   ├── services/
│   │   ├── rankingEngine.js      # Two-Stage Ranking + Stale Data Penalty
│   │   ├── osrmService.js        # OSRM Driving Time with Haversine Fallback
│   │   ├── dispatchService.js    # Smart Ambulance Dispatch Algorithm
│   │   ├── simulationEngine.js   # Automated Demo Ambulance Waypoint Simulator
│   │   ├── fastApiClient.js      # Internal HTTP bridge to Python microservice
│   │   └── auditService.js       # Database audit logger
│   └── sockets/
│       ├── socketManager.js      # Handshake auth & room authorization guards
│       ├── emergencyHandlers.js  # emergency:create, status_change
│       └── ambulanceHandlers.js  # ambulance:telemetry (live vs simulated)
```

---

## 3. Middleware Pipeline with CSRF Defense

```mermaid
graph TD
    Request[Incoming HTTP Request] --> M1[1. Security Headers: helmet]
    M1 --> M2[2. Cross-Origin Whitelist: cors credentials: true]
    M2 --> M3[3. Body Parsing: express.json limit: 500kb]
    M3 --> M4[4. Rate Limiting: express-rate-limit]
    M4 --> M5[5. CSRF Verification: X-Requested-With / X-CSRF-Token]
    M5 --> M6{Route Requires Auth?}
    
    M6 -->|No: e.g. /emergencies, /helplines, /hospitals/rank| M8[7. Schema Validation: Joi]
    M6 -->|Yes| M7[6. Auth & RBAC: Verify JWT & Role Claims]
    M7 --> M8
    
    M8 --> Controller[8. Business Logic Controller]
    Controller --> Service[9. Domain Services: Ranking / DB / OSRM]
    Service --> Response[10. Standardized JSON Response Formatter]
```

---

## 4. Configurable OSRM Routing with Automatic Fallback

```javascript
// src/services/osrmService.js
import axios from 'axios';
import { calculateHaversineDistance } from '../utils/geoUtils.js';

export const getTravelTimeAndDistance = async (origin, destination) => {
  const osrmBaseUrl = process.env.OSRM_BASE_URL || 'https://router.project-osrm.org';
  
  try {
    // 800ms Circuit Breaker Timeout
    const response = await axios.get(
      `${osrmBaseUrl}/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=full&geometries=geojson`,
      { timeout: 800 }
    );

    if (response.data && response.data.routes && response.data.routes[0]) {
      const route = response.data.routes[0];
      return {
        distanceKm: (route.distance / 1000).toFixed(1),
        durationMin: Math.ceil(route.duration / 60),
        geometry: route.geometry,
        routingMode: 'OSRM_REAL_ROAD_NETWORK'
      };
    }
  } catch (error) {
    console.warn(`[ROUTING_FALLBACK] OSRM unavailable or timed out. Falling back to Geodesic Haversine.`);
  }

  // Automatic Fallback: Haversine distance * urban tortuosity (1.41)
  const aerialDistanceKm = calculateHaversineDistance(origin.lat, origin.lon, destination.lat, destination.lon);
  const roadEstimatedDistanceKm = (aerialDistanceKm * 1.41).toFixed(1);
  const estimatedDurationMin = Math.ceil((roadEstimatedDistanceKm / 30) * 60); // 30 km/h avg urban speed

  return {
    distanceKm: roadEstimatedDistanceKm,
    durationMin: estimatedDurationMin,
    geometry: null,
    routingMode: 'HAVERSINE_FALLBACK'
  };
};
```

---

## 5. Authorized Socket.IO Handshake & Room Security

```javascript
// src/sockets/socketManager.js
import jwt from 'jsonwebtoken';

export const configureSocketServer = (io) => {
  // Handshake Authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    const guestSessionId = socket.handshake.auth?.guestSessionId;

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = decoded;
        return next();
      } catch (err) {
        return next(new Error('AUTHENTICATION_ERROR: Invalid JWT'));
      }
    } else if (guestSessionId) {
      socket.guestSessionId = guestSessionId;
      return next();
    }
    return next(new Error('AUTHENTICATION_ERROR: Token or Guest Session ID required'));
  });

  io.on('connection', (socket) => {
    socket.on('join_room', async ({ room }) => {
      // Authorization Check: emergency_{id}
      if (room.startsWith('emergency_')) {
        const emergencyId = room.replace('emergency_', '');
        const isAuthorized = await verifyEmergencyRoomAccess(socket, emergencyId);
        if (isAuthorized) {
          socket.join(room);
          socket.emit('room_joined', { room });
        } else {
          socket.emit('error', { code: 'FORBIDDEN_ROOM_ACCESS' });
        }
      }
      // Authorization Check: hospital_{id}
      else if (room.startsWith('hospital_')) {
        const hospitalId = room.replace('hospital_', '');
        if (socket.user?.hospital_id === hospitalId || socket.user?.role === 'SUPER_ADMIN') {
          socket.join(room);
          socket.emit('room_joined', { room });
        } else {
          socket.emit('error', { code: 'FORBIDDEN_ROOM_ACCESS' });
        }
      }
      // Authorization Check: admin_feed
      else if (room === 'admin_feed') {
        if (socket.user?.role === 'SUPER_ADMIN') {
          socket.join(room);
        } else {
          socket.emit('error', { code: 'FORBIDDEN_ROOM_ACCESS' });
        }
      }
    });
  });
};
```
