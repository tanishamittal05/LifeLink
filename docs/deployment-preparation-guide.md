# LifeLink – Production Deployment Preparation Guide

This deployment guide establishes the operational runbooks, environment variable contracts, credential isolation safeguards, and service orchestration procedures required to deploy the LifeLink Smart Emergency Healthcare Assistance & Hospital Intelligence Platform.

---

## 1. Multi-Tier System Topology

```mermaid
graph TD
    Client["Client Browsers / Mobile Viewports"] -->|HTTPS / WSS| ReverseProxy["Reverse Proxy / Ingress (Nginx / Caddy)"]
    
    subgraph "DMZ & Web Layer"
        ReverseProxy -->|Static Assets| FrontendSPA["Frontend SPA (Vite / React 18)"]
        ReverseProxy -->|/api/v1 & WebSockets| NodeBackend["Node.js / Express API Gateway (Port 5000)"]
    end
    
    subgraph "Internal Services Network"
        NodeBackend -->|Internal HTTP| FastAPIService["Python FastAPI AI Service (Port 8000)"]
        NodeBackend -->|Routing HTTP| OSRM["OSRM Routing Engine (Port 5001)"]
        NodeBackend -->|TCP 5432| PostgresDB[("PostgreSQL 16 + PostGIS")]
    end
```

---

## 2. Service Component Specifications

| Service Tier | Technology Stack | Runtime Port | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | React 18, Vite, Tailwind CSS, Lucide, Recharts | `5173` (Dev) / `80, 443` (Prod) | Citizen portal, 5 role-based dashboards, Emergency SOS tracker, AI chat interface |
| **API Gateway & Real-Time Engine** | Node.js 20+, Express 4, Socket.IO 4 | `5000` | REST API routing, JWT auth, RBAC authorization, Two-Stage hospital ranking, Socket.IO rooms |
| **AI & ML Forecasting Service** | Python 3.11+, FastAPI, Scikit-Learn, Pandas | `8000` | Non-diagnostic emergency triage, red-flag detection, Random Forest bed demand forecasting |
| **Geospatial Routing Engine** | OSRM (Open Source Routing Machine) | `5001` (or public) | Turn-by-turn emergency vehicle driving time and distance matrix calculation |
| **Relational & Spatial Database** | PostgreSQL 16 + PostGIS 3.4 | `5432` | ACID transactional persistence, geospatial queries (`ST_DWithin`, `ST_DistanceSphere`) |

---

## 3. Environment Variable Contracts

### 3.1 Frontend Environment (`.env.production`)
Variables consumed by the Vite browser build **must** be prefixed with `VITE_`:

```ini
# Production REST API Base URL
VITE_API_BASE_URL=https://api.lifelink.org/api/v1

# Production Socket.IO Base URL
VITE_SOCKET_URL=https://api.lifelink.org

# Runtime Environment
VITE_APP_ENV=production

# Security Safeguard: Disable Demo Persona Switcher and Prefilled Credentials
VITE_ENABLE_DEMO_PERSONAS=false
```

### 3.2 Backend Environment (`backend/.env`)
Runtime environment for Node.js API Gateway:

```ini
# Server Configuration
PORT=5000
NODE_ENV=production

# Security & Session Secrets
JWT_SECRET=generate_minimum_64_char_high_entropy_random_secret_in_prod
JWT_EXPIRES_IN=1h

# Allowed Origins (Comma-separated HTTPS origins)
CORS_ORIGIN=https://lifelink.org,https://admin.lifelink.org

# Microservice & External Integration Endpoints
FASTAPI_AI_URL=http://ai-service:8000/api/v1
OSRM_BASE_URL=http://osrm:5001

# Rate Limiting Guardrails
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
SOS_RATE_LIMIT_MAX=20

# Active Datastore Configuration
# 'memory' for demo/in-memory evaluation; 'postgres' for production persistence
DATA_STORE=postgres
ENABLE_DEMO_MODE=false

# PostgreSQL Database Connection (Production Application User - Restricted DML)
DATABASE_URL="postgresql://lifelink_app:SECURE_PASSWORD@postgres:5432/lifelink_db?schema=public"
```

### 3.3 Python AI Service Environment (`ai-service/.env`)
Runtime environment for the FastAPI intelligence service:

```ini
FASTAPI_PORT=8000
FASTAPI_HOST=0.0.0.0
ENVIRONMENT=production
```

---

## 4. Production Security & Hardening Checklist

- [x] **Zero Credentials in Code**: Verified that demo account passwords (`LifeLink@2026!`) are isolated in `seedData.js` and excluded from git commits and production builds.
- [x] **Disabled Demo Persona Switcher**: Setting `VITE_ENABLE_DEMO_PERSONAS=false` or `VITE_APP_ENV=production` strips demo persona switching buttons from the UI.
- [x] **Strict CORS Origins**: Production CORS strictly checks against allowlisted HTTPS origins. Mismatched origins are rejected.
- [x] **Rate Limiting**:
  - General API: 100 requests per 15 minutes per IP.
  - SOS Creation: 20 requests per 15 minutes per IP to mitigate DoS spoofing.
- [x] **Security Headers**: Helmet enabled with Cross-Origin Resource Policy and secure framing directives.
- [x] **Socket.IO Room Authorization**:
  - Emergency rooms require verified caller ownership or single-incident signed `guestAccessToken`.
  - Operational hospital, doctor, and ambulance rooms strictly enforce token claims and affiliation.
  - Global admin feed strictly restricted to `SUPER_ADMIN`.
- [x] **AI Safety Protections**:
  - Assistant strictly disclaims medical diagnostic or prescribing capability.
  - Immediate red-flag interceptors automatically prompt emergency SOS escalation.

---

## 5. Startup & Health-Check Runbooks

### 5.1 Service Startup Commands

#### Node.js Backend
```bash
cd backend
npm install --production
npm start
```

#### Python AI Microservice
```bash
cd ai-service
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

#### Frontend SPA Build & Serve
```bash
# Build production bundle
npm install
npm run build

# Serve with static file server or Nginx
# Assets generated in dist/
```

### 5.2 Health-Check Verification

#### Node.js API Gateway Health Check
```bash
curl -f http://localhost:5000/api/v1/health
```
Expected response:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "LifeLink Health Intelligence API is operational",
  "data": {
    "status": "ONLINE",
    "environment": "production",
    "version": "1.0.0-phase3"
  }
}
```

#### Python FastAPI Microservice Health Check
```bash
curl -f http://localhost:8000/api/v1/health
```
Expected response:
```json
{
  "status": "ONLINE",
  "service": "LifeLink-AI-FastAPI",
  "model_loaded": true,
  "is_synthetic_training_data": true
}
```

---

## 6. Docker Compose Orchestration Specification

For multi-container production environments, the following compose structure isolates networks:

```yaml
version: '3.8'

services:
  postgres:
    image: postgis/postgis:16-3.4
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - lifelink-internal
    restart: always

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      - NODE_ENV=production
      - DATA_STORE=postgres
      - DATABASE_URL=${DATABASE_URL}
      - JWT_SECRET=${JWT_SECRET}
      - FASTAPI_AI_URL=http://ai-service:8000/api/v1
    ports:
      - "5000:5000"
    depends_on:
      - postgres
      - ai-service
    networks:
      - lifelink-internal
      - lifelink-public
    restart: always

  ai-service:
    build:
      context: ./ai-service
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    networks:
      - lifelink-internal
    restart: always

  frontend:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "80:80"
      - "443:443"
    networks:
      - lifelink-public
    restart: always

networks:
  lifelink-internal:
    internal: true
  lifelink-public:
    driver: bridge

volumes:
  pgdata:
```

---

## 7. Pre-Production Verification Checklist

1. [ ] Confirm all environment secrets are rotated and generated with cryptographically secure PRNG.
2. [ ] Validate SSL/TLS certificates on all public endpoints.
3. [ ] Verify that `VITE_ENABLE_DEMO_PERSONAS=false` is compiled into the production frontend bundle.
4. [ ] Run `npm run build` to ensure 0 build errors and verify bundle sizes.
5. [ ] Execute end-to-end regression test suite (`npm test` in backend, `pytest` in ai-service).
6. [ ] Confirm database connection pool sizes are appropriately tuned for anticipated concurrent traffic.
